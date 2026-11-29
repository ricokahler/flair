//! Substitutes `var()` references before a value is parsed, as CSS does at
//! computed-value time, so a variable may stand for a whole color, one
//! component or several.

use std::ops::Range;

use crate::syntax::{self, Kind, Node};
use crate::Context;

/// `text` with every `var()` replaced by the variable's value. None when the
/// context does not know a variable, or when variables refer to each other
/// in a cycle. A fallback is never taken: a variable the context does not
/// know may be set inline at run time, so its fallback would be a guess.
/// `stack` holds the variables being substituted.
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
        out.push_str(&value(args, context, stack)?);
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

fn value(args: &[Node], context: &Context, stack: &mut Vec<String>) -> Option<String> {
    let name = match args {
        [name] => name.ident()?,
        [name, comma, ..] if comma.kind == Kind::Comma => name.ident()?,
        _ => return None,
    };
    if !name.starts_with("--") || stack.iter().any(|seen| seen == name) {
        return None;
    }
    let value = (context.variable)(name)?;
    stack.push(name.to_string());
    let out = substitute(&value, context, stack);
    stack.pop();
    out
}
