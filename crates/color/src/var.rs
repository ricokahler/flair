//! Substitutes `var()` references before a value is parsed, as CSS does at
//! computed-value time, so a variable may stand for a whole color, one
//! component or several.

use std::collections::HashMap;
use std::ops::Range;

use crate::syntax::{self, Kind, Node};

/// A value whose variables nest deeper than this, or that is longer than
/// this many bytes once they are replaced, is not evaluable. Real themes
/// stay far below both, and the limits keep a chain or a diamond of
/// variables cheap.
const MAX_DEPTH: usize = 64;
const MAX_LENGTH: usize = 1 << 16;

/// Replaces `var()` with each variable's value, working each one out once.
/// A fallback is never taken: a variable that `variable` does not know may
/// be set inline at run time, so its fallback would be a guess.
pub(crate) struct Substitution<'v> {
    variable: &'v dyn Fn(&str) -> Option<String>,
    /// Each variable's substituted value and how deep its variables nest.
    memo: HashMap<String, Option<(String, usize)>>,
}

impl<'v> Substitution<'v> {
    pub(crate) fn new(variable: &'v dyn Fn(&str) -> Option<String>) -> Self {
        let memo = HashMap::new();
        Substitution { variable, memo }
    }

    /// `text` with every `var()` replaced. None when a variable is not
    /// known, when variables refer to each other in a cycle, or past the
    /// limits.
    pub(crate) fn text(&mut self, text: &str) -> Option<String> {
        self.learn(uses(text));
        self.replaced(text).map(|(text, _)| text)
    }

    /// The value of the variable `name`, with every `var()` replaced.
    pub(crate) fn variable(&mut self, name: &str) -> Option<String> {
        self.learn(vec![name.to_owned()]);
        let (text, _) = self.memo.get(name)?.as_ref()?;
        Some(text.clone())
    }

    /// Works out every variable in `waiting` and every one they use. They
    /// wait on a stack, not in recursion, so no chain is too long.
    fn learn(&mut self, mut waiting: Vec<String>) {
        // The value of each variable whose own variables are being worked out.
        let mut pending: HashMap<String, String> = HashMap::new();
        while let Some(name) = waiting.last().cloned() {
            if self.memo.contains_key(&name) {
                waiting.pop();
            } else if let Some(value) = pending.remove(&name) {
                let known = self
                    .replaced(&value)
                    .map(|(text, depth)| (text, depth + 1))
                    .filter(|(_, depth)| *depth <= MAX_DEPTH);
                self.memo.insert(name, known);
            } else {
                let value = (self.variable)(&name).filter(|_| name.starts_with("--"));
                let uses = value.as_deref().map(uses).unwrap_or_default();
                // Using itself, or a variable that is waiting for it, is a cycle.
                let cycle = |used: &String| *used == name || pending.contains_key(used);
                match value {
                    Some(value) if !uses.iter().any(cycle) => {
                        pending.insert(name, value);
                        waiting.extend(uses);
                    }
                    _ => {
                        self.memo.insert(name, None);
                    }
                }
            }
        }
    }

    /// `text` with each `var()` replaced by what `learn` worked out, and how
    /// deep its variables nest.
    fn replaced(&self, text: &str) -> Option<(String, usize)> {
        let nodes = syntax::parse(text);
        let mut found = Vec::new();
        calls(&nodes, &mut found);
        let mut out = String::with_capacity(text.len());
        let (mut at, mut depth) = (0, 0);
        for (span, args) in found {
            let (value, nested) = self.memo.get(name(args)?)?.as_ref()?;
            out.push_str(&text[at..span.start]);
            // Spaces keep the value from merging with the tokens around it.
            out.push(' ');
            out.push_str(value);
            out.push(' ');
            (at, depth) = (span.end, depth.max(*nested));
            if out.len() > MAX_LENGTH {
                return None;
            }
        }
        out.push_str(&text[at..]);
        (out.len() <= MAX_LENGTH).then_some((out, depth))
    }
}

/// The variables that the outermost `var()` calls of a text name.
fn uses(text: &str) -> Vec<String> {
    let nodes = syntax::parse(text);
    let mut found = Vec::new();
    calls(&nodes, &mut found);
    let names = found.iter().filter_map(|(_, args)| name(args));
    names.map(str::to_owned).collect()
}

/// The variable a `var()` call names, whether or not it has a fallback.
fn name<'a>(args: &[Node<'a>]) -> Option<&'a str> {
    match args {
        [name] => name.ident(),
        [name, comma, ..] if comma.kind == Kind::Comma => name.ident(),
        _ => None,
    }
}

/// The outermost `var()` calls, with their spans and arguments.
fn calls<'n, 'a>(nodes: &'n [Node<'a>], found: &mut Vec<(&'n Range<usize>, &'n [Node<'a>])>) {
    for node in nodes {
        match &node.kind {
            Kind::Function(name, args) if name.eq_ignore_ascii_case("var") => {
                found.push((&node.span, args))
            }
            Kind::Function(_, children) | Kind::Parens(children) => calls(children, found),
            _ => {}
        }
    }
}
