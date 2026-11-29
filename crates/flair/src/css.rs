//! A small CSS scanner for block and global text. It finds rules,
//! declarations, comments and at-rules for the checks (SPEC 4.4, 7.1, 7.2)
//! and never rewrites CSS.

use std::ops::Range;

pub struct Rule {
    /// The selector or at-rule prelude. Empty for the top level of a text.
    pub prelude: Range<usize>,
    pub items: Vec<Item>,
    /// Every comment in the rule's own text, with its `/*` and `*/`: in the
    /// prelude, between items and inside declarations, but not in nested rules.
    pub comments: Vec<Range<usize>>,
}

pub enum Item {
    Declaration {
        property: Range<usize>,
        /// Trimmed, without the `;`.
        value: Range<usize>,
    },
    Rule(Rule),
    /// An at-rule without a block, like `@import url(a.css);`.
    Statement(Range<usize>),
    /// A rule nested deeper than `MAX_DEPTH`, skipped whole.
    Deep(Range<usize>),
}

pub fn scan(text: &str) -> Rule {
    let mut scanner = Scanner {
        text: text.as_bytes(),
        at: 0,
        comments: Vec::new(),
    };
    let items = scanner.items(0);
    Rule {
        prelude: 0..0,
        items,
        comments: scanner.comments,
    }
}

/// At-rules that cannot nest inside a style rule (SPEC 4.4), anywhere in a
/// scanned text, with their names in lowercase. `@layer` counts only as a
/// statement: a nested `@layer name { ... }` block is valid nesting.
pub fn global_at_rules(rule: &Rule, text: &str) -> Vec<(Range<usize>, String)> {
    const GLOBAL: [&str; 6] = [
        "keyframes",
        "font-face",
        "property",
        "import",
        "namespace",
        "charset",
    ];
    let mut found = Vec::new();
    let mut rules = vec![rule];
    while let Some(rule) = rules.pop() {
        for item in &rule.items {
            let (range, statement) = match item {
                Item::Rule(rule) => {
                    rules.push(rule);
                    (&rule.prelude, false)
                }
                Item::Statement(range) => (range, true),
                _ => continue,
            };
            let name = text[range.clone()].strip_prefix('@').map(|name| {
                let end = name.find(|c: char| !(c.is_ascii_alphanumeric() || c == '-' || c == '_'));
                name[..end.unwrap_or(name.len())].to_ascii_lowercase()
            });
            let global =
                |name: &String| GLOBAL.contains(&name.as_str()) || (statement && name == "layer");
            if let Some(name) = name.filter(global) {
                found.push((range.clone(), name));
            }
        }
    }
    found.sort_by_key(|(range, _)| range.start);
    found
}

/// Deeper rules are skipped whole, so hostile input cannot exhaust the stack.
const MAX_DEPTH: usize = 64;

struct Scanner<'t> {
    text: &'t [u8],
    at: usize,
    /// Comments read so far that no rule has taken yet.
    comments: Vec<Range<usize>>,
}

impl Scanner<'_> {
    /// Items up to the `}` that closes the current block, which is consumed.
    fn items(&mut self, depth: usize) -> Vec<Item> {
        let mut items = Vec::new();
        loop {
            while self
                .peek()
                .is_some_and(|b| b.is_ascii_whitespace() || b == b';')
            {
                self.at += 1;
            }
            match self.peek() {
                None => return items,
                Some(b'}') => {
                    self.at += 1;
                    return items;
                }
                Some(b'/') if self.text.get(self.at + 1) == Some(&b'*') => self.comment(),
                Some(b'@') => items.push(self.at_rule(depth)),
                Some(_) => {
                    let (start, comments) = (self.at, self.comments.len());
                    if let Some(declaration) = self.declaration() {
                        items.push(declaration);
                    } else {
                        // Read again as a rule, which takes its own comments.
                        self.at = start;
                        self.comments.truncate(comments);
                        items.extend(self.rule(depth));
                    }
                }
            }
        }
    }

    /// `property: value`, unless it reads as a nested rule the way native
    /// nesting decides: no `:` after the name, or a `{` in the value of a
    /// property that is not a custom property.
    fn declaration(&mut self) -> Option<Item> {
        let start = self.at;
        while self
            .peek()
            .is_some_and(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_' || b >= 0x80)
        {
            self.at += 1;
        }
        let property = start..self.at;
        if property.is_empty() || self.text[start].is_ascii_digit() {
            return None;
        }
        self.trivia();
        if self.peek() != Some(b':') {
            return None;
        }
        self.at += 1;
        let custom = self.text[property.clone()].starts_with(b"--");
        let value = self.at;
        let stop = self.until(if custom { b";}" } else { b";}{" });
        if stop == Some(b'{') {
            return None;
        }
        let value = self.trim(value..self.at);
        if stop == Some(b';') {
            self.at += 1;
        }
        Some(Item::Declaration { property, value })
    }

    fn rule(&mut self, depth: usize) -> Option<Item> {
        let (start, comments) = (self.at, self.comments.len());
        match self.until(b"{;}") {
            Some(b'{') => Some(self.block(start, comments, depth)),
            Some(b';') => {
                self.at += 1;
                None
            }
            _ => None,
        }
    }

    fn at_rule(&mut self, depth: usize) -> Item {
        let (start, comments) = (self.at, self.comments.len());
        match self.until(b"{;}") {
            Some(b'{') => self.block(start, comments, depth),
            Some(b';') => {
                self.at += 1;
                Item::Statement(start..self.at - 1)
            }
            _ => Item::Statement(self.trim(start..self.at)),
        }
    }

    /// The rule whose prelude starts at `start` and whose `{` is next. It
    /// takes the comments read since there were `comments` of them.
    fn block(&mut self, start: usize, comments: usize, depth: usize) -> Item {
        let prelude = self.trim(start..self.at);
        self.at += 1;
        if depth == MAX_DEPTH {
            self.until(b"}");
            self.at = (self.at + 1).min(self.text.len());
            self.comments.truncate(comments);
            return Item::Deep(prelude.start..self.at);
        }
        let items = self.items(depth + 1);
        Item::Rule(Rule {
            prelude,
            items,
            comments: self.comments.split_off(comments),
        })
    }

    /// Moves to the first of `stops` outside parentheses, brackets, braces,
    /// strings and comments, and returns it. `None` at the end of the text.
    fn until(&mut self, stops: &[u8]) -> Option<u8> {
        let mut open: Vec<u8> = Vec::new();
        while let Some(byte) = self.peek() {
            if open.is_empty() && stops.contains(&byte) {
                return Some(byte);
            }
            match byte {
                b'"' | b'\'' => {
                    self.string(byte);
                    continue;
                }
                b'/' if self.text.get(self.at + 1) == Some(&b'*') => {
                    self.comment();
                    continue;
                }
                b'\\' => self.at += 1,
                b'(' => open.push(b')'),
                b'[' => open.push(b']'),
                b'{' => open.push(b'}'),
                _ if open.last() == Some(&byte) => {
                    open.pop();
                }
                _ => {}
            }
            self.at = (self.at + 1).min(self.text.len());
        }
        None
    }

    fn string(&mut self, quote: u8) {
        self.at += 1;
        while let Some(byte) = self.peek() {
            self.at += 1;
            match byte {
                b'\\' => self.at = (self.at + 1).min(self.text.len()),
                b'\n' => return,
                _ if byte == quote => return,
                _ => {}
            }
        }
    }

    fn comment(&mut self) {
        let (start, rest) = (self.at, &self.text[self.at + 2..]);
        self.at += 2 + rest
            .windows(2)
            .position(|w| w == b"*/")
            .map_or(rest.len(), |end| end + 2);
        self.comments.push(start..self.at);
    }

    /// Whitespace and comments.
    fn trivia(&mut self) {
        loop {
            match self.peek() {
                Some(b) if b.is_ascii_whitespace() => self.at += 1,
                Some(b'/') if self.text.get(self.at + 1) == Some(&b'*') => self.comment(),
                _ => return,
            }
        }
    }

    fn trim(&self, range: Range<usize>) -> Range<usize> {
        let text = &self.text[range.clone()];
        let start = range.start + text.iter().take_while(|b| b.is_ascii_whitespace()).count();
        let end = range.end
            - text
                .iter()
                .rev()
                .take_while(|b| b.is_ascii_whitespace())
                .count();
        start..end.max(start)
    }

    fn peek(&self) -> Option<u8> {
        self.text.get(self.at).copied()
    }
}
