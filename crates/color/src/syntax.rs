//! Tokenizes a CSS value into component values: tokens, functions and
//! parenthesized blocks, each with its byte range. It covers the part of CSS
//! Syntax 3 that color values use and never fails; whitespace and comments
//! separate tokens and are dropped.

/// Blocks nested deeper are skipped whole, so no value can exhaust the stack.
const MAX_DEPTH: usize = 64;

use std::ops::Range;

#[derive(Clone, Debug, PartialEq)]
pub(crate) struct Node<'a> {
    pub kind: Kind<'a>,
    pub span: Range<usize>,
    /// The text `span` covers.
    pub text: &'a str,
}

#[derive(Clone, Debug, PartialEq)]
pub(crate) enum Kind<'a> {
    Ident(&'a str),
    Function(&'a str, Vec<Node<'a>>),
    Parens(Vec<Node<'a>>),
    Hash(&'a str),
    Number(f64),
    Percentage(f64),
    Dimension(f64, &'a str),
    String,
    Comma,
    Delim(u8),
    /// A function or block nested deeper than `MAX_DEPTH`. Nothing evaluates it.
    Deep,
}

impl<'a> Node<'a> {
    pub(crate) fn ident(&self) -> Option<&'a str> {
        match self.kind {
            Kind::Ident(name) => Some(name),
            _ => None,
        }
    }

    /// Whether this is the identifier `name`, ignoring ASCII case.
    pub(crate) fn is(&self, name: &str) -> bool {
        self.ident()
            .is_some_and(|ident| ident.eq_ignore_ascii_case(name))
    }
}

pub(crate) fn parse(text: &str) -> Vec<Node<'_>> {
    Lexer {
        text,
        at: 0,
        depth: 0,
    }
    .list(false)
}

struct Lexer<'a> {
    text: &'a str,
    at: usize,
    depth: usize,
}

impl<'a> Lexer<'a> {
    /// Reads nodes up to the end, or past the `)` that closes a nested list.
    fn list(&mut self, nested: bool) -> Vec<Node<'a>> {
        let mut nodes = Vec::new();
        loop {
            self.skip_space();
            if self.at >= self.text.len() {
                return nodes;
            }
            if nested && self.byte(0) == b')' {
                self.at += 1;
                return nodes;
            }
            nodes.push(self.node());
        }
    }

    fn node(&mut self) -> Node<'a> {
        let start = self.at;
        let kind = match self.byte(0) {
            b'"' | b'\'' => self.string(),
            b'#' if is_name(self.byte(1)) => {
                self.at += 1;
                Kind::Hash(self.name())
            }
            _ if self.starts_number() => self.number(),
            _ if self.starts_ident() => self.ident(),
            b'(' => {
                self.at += 1;
                self.block().map_or(Kind::Deep, Kind::Parens)
            }
            b',' => {
                self.at += 1;
                Kind::Comma
            }
            byte => {
                self.at += 1;
                Kind::Delim(byte)
            }
        };
        Node {
            kind,
            span: start..self.at,
            text: &self.text[start..self.at],
        }
    }

    fn string(&mut self) -> Kind<'a> {
        let quote = self.byte(0);
        self.at += 1;
        while self.at < self.text.len() {
            match self.byte(0) {
                b'\\' => self.at += 2,
                b'\n' => break,
                byte => {
                    self.at += 1;
                    if byte == quote {
                        break;
                    }
                }
            }
        }
        self.at = self.at.min(self.text.len());
        Kind::String
    }

    fn number(&mut self) -> Kind<'a> {
        let start = self.at;
        if matches!(self.byte(0), b'+' | b'-') {
            self.at += 1;
        }
        self.digits();
        if self.byte(0) == b'.' && self.byte(1).is_ascii_digit() {
            self.at += 1;
            self.digits();
        }
        let sign = matches!(self.byte(1), b'+' | b'-') as usize;
        if matches!(self.byte(0), b'e' | b'E') && self.byte(1 + sign).is_ascii_digit() {
            self.at += 1 + sign;
            self.digits();
        }
        let value = self.text[start..self.at].parse().unwrap_or(f64::NAN);
        if self.byte(0) == b'%' {
            self.at += 1;
            Kind::Percentage(value)
        } else if self.starts_ident() {
            Kind::Dimension(value, self.name())
        } else {
            Kind::Number(value)
        }
    }

    fn ident(&mut self) -> Kind<'a> {
        let name = self.name();
        if self.byte(0) != b'(' {
            return Kind::Ident(name);
        }
        self.at += 1;
        if name.eq_ignore_ascii_case("url") {
            // An unquoted URL is one raw token up to `)`, whatever it holds.
            let rest = &self.text[self.at..];
            if !rest.trim_start().starts_with(['"', '\'']) {
                self.at += rest.find(')').map_or(rest.len(), |end| end + 1);
                return Kind::Function(name, Vec::new());
            }
        }
        self.block()
            .map_or(Kind::Deep, |args| Kind::Function(name, args))
    }

    /// The nodes up to the `)` that closes a block, or None past `MAX_DEPTH`.
    fn block(&mut self) -> Option<Vec<Node<'a>>> {
        if self.depth == MAX_DEPTH {
            self.skip();
            return None;
        }
        self.depth += 1;
        let nodes = self.list(true);
        self.depth -= 1;
        Some(nodes)
    }

    /// Moves past the `)` that closes the current block without reading it.
    fn skip(&mut self) {
        let mut open = 1;
        while self.at < self.text.len() {
            match self.byte(0) {
                b'"' | b'\'' => {
                    self.string();
                    continue;
                }
                b'/' if self.byte(1) == b'*' => {
                    self.skip_space();
                    continue;
                }
                b'\\' => self.at += 1,
                b'(' => open += 1,
                b')' if open == 1 => {
                    self.at += 1;
                    return;
                }
                b')' => open -= 1,
                _ => {}
            }
            self.at += 1;
        }
        self.at = self.text.len();
    }

    fn name(&mut self) -> &'a str {
        let start = self.at;
        while is_name(self.byte(0)) {
            self.at += 1;
        }
        &self.text[start..self.at]
    }

    fn digits(&mut self) {
        while self.byte(0).is_ascii_digit() {
            self.at += 1;
        }
    }

    fn skip_space(&mut self) {
        loop {
            match self.byte(0) {
                b' ' | b'\t' | b'\n' | b'\r' | b'\x0c' => self.at += 1,
                b'/' if self.byte(1) == b'*' => {
                    let rest = &self.text[self.at + 2..];
                    self.at += 2 + rest.find("*/").map_or(rest.len(), |end| end + 2);
                }
                _ => return,
            }
        }
    }

    fn starts_number(&self) -> bool {
        let (b0, b1, b2) = (self.byte(0), self.byte(1), self.byte(2));
        let unsigned = |b: u8, next: u8| b.is_ascii_digit() || (b == b'.' && next.is_ascii_digit());
        unsigned(b0, b1) || (matches!(b0, b'+' | b'-') && unsigned(b1, b2))
    }

    fn starts_ident(&self) -> bool {
        match self.byte(0) {
            b'-' => is_name_start(self.byte(1)) || self.byte(1) == b'-',
            byte => is_name_start(byte),
        }
    }

    /// The byte `offset` bytes ahead, or 0 past the end.
    fn byte(&self, offset: usize) -> u8 {
        self.text
            .as_bytes()
            .get(self.at + offset)
            .copied()
            .unwrap_or(0)
    }
}

/// Non-ASCII bytes count as name bytes, so a name never splits a character.
fn is_name_start(byte: u8) -> bool {
    byte.is_ascii_alphabetic() || byte == b'_' || byte >= 0x80
}

fn is_name(byte: u8) -> bool {
    is_name_start(byte) || byte.is_ascii_digit() || byte == b'-'
}
