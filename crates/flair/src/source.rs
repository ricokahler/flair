//! A file's text: positions in it, its rewrite (SPEC 6.5), and where a rule's
//! text came from.

use crate::model::{Position, Span};

pub struct Source<'s> {
    pub text: &'s str,
    /// The byte offset where each line starts.
    lines: Vec<usize>,
    edits: Vec<(usize, usize, String)>,
}

impl<'s> Source<'s> {
    pub fn new(text: &'s str) -> Self {
        let lines = std::iter::once(0)
            .chain(text.match_indices('\n').map(|(at, _)| at + 1))
            .collect();
        Source {
            text,
            lines,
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
        let units = self
            .text
            .get(start..offset)
            .map_or(offset - start, |s| s.encode_utf16().count());
        Position {
            offset: offset as u32,
            line: line as u32,
            column: units as u32 + 1,
        }
    }

    /// Replaces bytes `start..end`, keeping their line breaks so that every
    /// later line keeps its number.
    pub fn replace(&mut self, start: usize, end: usize, text: &str) {
        let newlines = self.text[start..end].matches('\n').count();
        self.edits
            .push((start, end, format!("{text}{}", "\n".repeat(newlines))));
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
