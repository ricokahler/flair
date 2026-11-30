//! Finds the color literals written directly in a declaration value
//! (SPEC 7.1).

use std::ops::Range;

use crate::syntax::{self, Kind, Node};
use crate::{eval, Color, Scheme};

const COLOR_FUNCTIONS: [&str; 10] = [
    "rgb", "rgba", "hsl", "hsla", "hwb", "lab", "lch", "oklab", "oklch", "color",
];

/// Functions whose arguments may hold colors that are not literals.
const DERIVING: [&str; 4] = ["color-mix", "light-dark", "contrast-color", "url"];

pub(crate) fn literals(value: &str) -> Vec<(Range<usize>, Color)> {
    let mut found = Vec::new();
    scan(&syntax::parse(value), &mut found);
    found
}

fn scan(nodes: &[Node], found: &mut Vec<(Range<usize>, Color)>) {
    for node in nodes {
        match &node.kind {
            Kind::Function(name, args) if is_any(name, &COLOR_FUNCTIONS) => {
                // A relative color derives from its origin. A function with
                // `var()` inside does not evaluate without a context.
                if !args.first().is_some_and(|arg| arg.is("from")) {
                    report(node, found);
                }
            }
            // A fallback is what the page shows while the variable is unset.
            Kind::Function(name, args) if name.eq_ignore_ascii_case("var") => {
                if let Some(comma) = args.iter().position(|arg| arg.kind == Kind::Comma) {
                    scan(&args[comma + 1..], found);
                }
            }
            Kind::Function(name, _) if is_any(name, &DERIVING) => {}
            Kind::Function(_, children) | Kind::Parens(children) => scan(children, found),
            Kind::Ident(name) if name.eq_ignore_ascii_case("transparent") => {}
            Kind::Ident(_) | Kind::Hash(_) => report(node, found),
            _ => {}
        }
    }
}

fn report(node: &Node, found: &mut Vec<(Range<usize>, Color)>) {
    // A literal holds no `light-dark()`, so the scheme cannot matter.
    if let Some(color) = eval::paint(node, Scheme::Light) {
        found.push((node.span.clone(), color.srgb()));
    }
}

fn is_any(name: &str, names: &[&str]) -> bool {
    names.iter().any(|n| name.eq_ignore_ascii_case(n))
}
