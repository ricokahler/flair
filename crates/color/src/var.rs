//! Substitutes `var()` references before a value is parsed, as CSS does at
//! computed-value time, so a variable may stand for a whole color, one
//! component or several.

use std::ops::Range;

use crate::syntax::{self, Kind, Node};
use crate::Context;

/// `text` with every `var()` replaced by the variable's value, or by its
/// fallback when the context does not know the variable. None when neither
/// is available, or when variables refer to each other in a cycle. `stack`
/// holds the variables being substituted.
pub(crate) fn substitute(text: &str, context: &Context, stack: &mut Vec<String>) -> Option<String> {
    let nodes = syntax::parse(text);
    let mut found = Vec::new();
    calls(&nodes, &mut found);
    let mut out = String::with_capacity(text.len());
    let mut at = 0;
    for (span, args) in found {
        out.push_str(&text[at..span.start]);
        // Spaces keep the value from merging with the tokens around it.
        out.push(' ');
        out.push_str(&value(text, args, context, stack)?);
        out.push(' ');
        at = span.end;
    }
    out.push_str(&text[at..]);
    Some(out)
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

fn value(text: &str, args: &[Node], context: &Context, stack: &mut Vec<String>) -> Option<String> {
    let (name, fallback) = match args {
        [name] => (name.ident()?, None),
        [name, comma, fallback @ ..] if comma.kind == Kind::Comma => {
            let span = fallback.first().zip(fallback.last());
            let text = span.map_or("", |(first, last)| &text[first.span.start..last.span.end]);
            (name.ident()?, Some(text))
        }
        _ => return None,
    };
    if !name.starts_with("--") || stack.iter().any(|seen| seen == name) {
        return None;
    }
    match (context.variable)(name) {
        Some(value) => {
            stack.push(name.to_string());
            let out = substitute(&value, context, stack);
            stack.pop();
            out
        }
        None => substitute(fallback?, context, stack),
    }
}
