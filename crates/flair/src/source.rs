//! A file's text: positions in it, its rewrite (SPEC 6.5), and where a rule's
//! text came from.

use crate::model::{Position, Span};

pub struct Source<'s> {
    pub text: &'s str,
    /// The byte offset where each line starts.
    lines: Vec<usize>,
    /// Where each character past ASCII ends, with how many more bytes than
    /// UTF-16 code units the text has up to there, so that a column takes a
    /// binary search instead of a count from the start of its line.
    wide: Vec<(usize, usize)>,
    edits: Vec<(usize, usize, String)>,
}

impl<'s> Source<'s> {
    pub fn new(text: &'s str) -> Self {
        let lines = std::iter::once(0)
            .chain(text.match_indices('\n').map(|(at, _)| at + 1))
            .collect();
        let mut extra = 0;
        let wide = text
            .char_indices()
            .filter(|(_, c)| !c.is_ascii())
            .map(|(at, c)| {
                extra += c.len_utf8() - c.len_utf16();
                (at + c.len_utf8(), extra)
            })
            .collect();
        Source {
            text,
            lines,
            wide,
            edits: Vec::new(),
        }
    }

    pub fn span(&self, start: usize, end: usize) -> Span {
        Span {
            start: self.position(start),
            end: self.position(end),
        }
    }

    fn position(&self, offset: usize) -> Position {
        let line = self.lines.partition_point(|&start| start <= offset);
        let start = self.lines[line - 1];
        Position {
            offset: offset as u32,
            line: line as u32,
            column: (self.units(offset) - self.units(start) + 1) as u32,
        }
    }

    /// How many UTF-16 code units the text has before byte `offset`.
    fn units(&self, offset: usize) -> usize {
        let before = self.wide.partition_point(|&(end, _)| end <= offset);
        offset - before.checked_sub(1).map_or(0, |i| self.wide[i].1)
    }

    /// Replaces bytes `start..end`, which hold no line break.
    pub fn replace(&mut self, start: usize, end: usize, text: &str) {
        self.edits.push((start, end, text.to_owned()));
    }

    /// Replaces the expression at bytes `start..end` with `(value)`, keeping
    /// its line breaks inside the parentheses, so that every later line keeps
    /// its number and the code around it reads as before (SPEC 6.5). An
    /// expression that is a whole statement gets `void ` first: a line that
    /// starts with `(` would continue a line before it that has no `;`.
    pub fn replace_expression(&mut self, start: usize, end: usize, value: &str, statement: bool) {
        let replaced = &self.text[start..end];
        // Line terminators as JavaScript counts them, CRLF as one.
        let breaks = replaced
            .matches(['\n', '\r', '\u{2028}', '\u{2029}'])
            .count()
            - replaced.matches("\r\n").count();
        let lead = if statement { "void " } else { "" };
        let text = format!("{lead}({value}{})", "\n".repeat(breaks));
        self.edits.push((start, end, text));
    }

    pub fn rewritten(mut self) -> String {
        self.edits.sort_by_key(|edit| edit.0);
        let mut code = String::with_capacity(self.text.len());
        let mut at = 0;
        for (start, end, text) in &self.edits {
            code.push_str(&self.text[at..*start]);
            code.push_str(text);
            at = *end;
        }
        code + &self.text[at..]
    }
}

/// A rule's text built from raw template pieces and interpolations, with the
/// file offset where each piece starts.
#[derive(Default)]
pub struct Text {
    pub text: String,
    pieces: Vec<(usize, usize)>,
}

impl Text {
    /// Raw template text, with line endings made LF as `String.raw` does.
    pub fn raw(&mut self, raw: &str, start: usize) {
        self.pieces.push((self.text.len(), start));
        let mut piece = 0;
        for (cr, _) in raw.match_indices('\r') {
            self.text.push_str(&raw[piece..cr]);
            self.text.push('\n');
            piece = cr + 1 + usize::from(raw[cr + 1..].starts_with('\n'));
            self.pieces.push((self.text.len(), start + piece));
        }
        self.text.push_str(&raw[piece..]);
    }

    /// What an interpolation written at file offset `start` contributes.
    pub fn interpolation(&mut self, value: &str, start: usize) {
        self.pieces.push((self.text.len(), start));
        self.text.push_str(value);
    }

    /// The file offset of a text offset. An offset inside an interpolation
    /// maps into its `${...}`.
    pub fn file(&self, at: usize) -> usize {
        let i = self
            .pieces
            .partition_point(|&(text, _)| text <= at)
            .saturating_sub(1);
        let (text, file) = self.pieces[i];
        let next = self.pieces.get(i + 1).map_or(usize::MAX, |&(_, file)| file);
        (file + at - text).min(next)
    }
}
