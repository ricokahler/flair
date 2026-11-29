//! `theme()` and `t.layer()` arguments (SPEC 2.1, 2.4, 3, 6.1): static object
//! literals read into their leaves in JavaScript property order, without
//! running any code.

use std::collections::HashMap;

use oxc_ast::ast::{
    Argument, CallExpression, Expression, ObjectExpression, ObjectPropertyKind, PropertyKey,
    UnaryOperator,
};
use oxc_span::{GetSpan, Span};

use crate::model::Code;

pub struct Leaf {
    pub path: Vec<String>,
    pub value: String,
    /// The whole `key: value` property.
    pub span: Span,
}

/// An argument that breaks the rules: F006, or F007 for the reserved key.
pub struct Problem {
    pub code: Code,
    pub span: Span,
    pub message: &'static str,
    pub help: &'static str,
}

/// A theme's or a layer's leaves, with the top-level `colorScheme`, which is
/// the color scheme and not a token (SPEC 2.1), set apart.
#[derive(Default)]
pub struct Tree {
    pub color_scheme: Option<Leaf>,
    pub tokens: Vec<Leaf>,
    /// Empty objects, which hold no leaf but still name a group.
    pub groups: Vec<(Vec<String>, Span)>,
}

enum Node {
    Leaf(String, Span),
    Tree(Vec<(String, Node)>, Span),
}

/// Reads a token reference such as `t.color.brand` as `var(--color-brand)`.
/// Only a layer's overrides may use one: a theme cannot refer to itself.
pub type References<'r> = Option<&'r mut dyn FnMut(&Expression) -> Option<String>>;

/// The tokens of `theme(tokens)`, or none when it is not given an object literal.
pub fn theme(call: &CallExpression, problems: &mut Vec<Problem>) -> Option<Tree> {
    let Some(Argument::ObjectExpression(object)) = call.arguments.first() else {
        problems.push(Problem {
            code: Code::F006,
            span: call.span,
            message: "theme() takes an object literal of tokens.",
            help: "Write the tokens inline: theme({ color: { brand: '#5b5bd6' } }).",
        });
        return None;
    };
    Some(tree(object, problems, None))
}

/// The name and overrides of `t.layer(name, overrides)`.
pub fn layer(
    call: &CallExpression,
    problems: &mut Vec<Problem>,
    references: References,
) -> (Option<String>, Tree) {
    let name = call
        .arguments
        .first()
        .and_then(Argument::as_expression)
        .and_then(leaf);
    let name = name.filter(|name| {
        name.starts_with(|c: char| c.is_ascii_alphabetic() || c == '_')
            && name
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
    });
    if name.is_none() {
        problems.push(Problem {
            code: Code::F006,
            span: call.span,
            message: "A layer name is a string literal that matches [A-Za-z_][A-Za-z0-9_-]*.",
            help: "Name the layer with a literal: t.layer('sale', { color: { brand: '#e5484d' } }).",
        });
    }
    let overrides = match call.arguments.get(1) {
        Some(Argument::ObjectExpression(object)) => tree(object, problems, references),
        _ => {
            problems.push(Problem {
                code: Code::F006,
                span: call.span,
                message: "t.layer() takes a name and an object literal of overrides.",
                help: "Write the overrides inline: t.layer('sale', { color: { brand: '#e5484d' } }).",
            });
            Tree::default()
        }
    };
    (name, overrides)
}

fn tree(
    object: &ObjectExpression,
    problems: &mut Vec<Problem>,
    mut references: References,
) -> Tree {
    let mut tree = Tree::default();
    let entries = read(object, problems, &mut references, true);
    flatten(entries, &mut Vec::new(), &mut tree);
    if let Some(i) = tree.tokens.iter().position(|l| l.path == ["colorScheme"]) {
        tree.color_scheme = Some(tree.tokens.remove(i));
    }
    tree
}

/// The entries of an object literal. `top` is the top level of a theme,
/// where the key `layer` is reserved.
fn read(
    object: &ObjectExpression,
    problems: &mut Vec<Problem>,
    references: &mut References,
    top: bool,
) -> Vec<(String, Node)> {
    let layer = references.is_some();
    let not_static = |span| not_static(span, layer);
    let mut entries: Vec<(String, Node)> = Vec::new();
    let mut positions: HashMap<String, usize> = HashMap::new();
    for property in &object.properties {
        let ObjectPropertyKind::ObjectProperty(property) = property else {
            problems.push(not_static(property.span()));
            continue;
        };
        let Some(key) = key(&property.key) else {
            problems.push(not_static(property.key.span()));
            continue;
        };
        if top && !layer && key == "layer" {
            problems.push(Problem {
                code: Code::F007,
                span: property.span,
                message: "The top-level token key `layer` is reserved for t.layer().",
                help: "Rename the key, for example `layers` or `level`.",
            });
            continue;
        }
        if !is_key(&key) {
            problems.push(Problem {
                code: Code::F006,
                span: property.key.span(),
                message: "A token key uses only letters, digits and `_`, and is not `__proto__`.",
                help: "Rename the key: theme({ color: { brandHover: '#4a4ac4' } }), not `brand-hover`.",
            });
            continue;
        }
        let node = match &property.value {
            Expression::ObjectExpression(object) => {
                Node::Tree(read(object, problems, references, false), property.span)
            }
            value => match leaf(value).or_else(|| referring(value, references)) {
                Some(value) => Node::Leaf(value, property.span),
                None => {
                    problems.push(not_static(value.span()));
                    continue;
                }
            },
        };
        // A repeated key keeps its first position and takes the last value.
        match positions.get(&key) {
            Some(&i) => entries[i].1 = node,
            None => {
                positions.insert(key.clone(), entries.len());
                entries.push((key, node));
            }
        }
    }
    // Array indexes first, in ascending order, then the rest in insertion order.
    entries.sort_by_key(|(key, _)| index(key).map_or((1, 0), |i| (0, i)));
    entries
}

fn flatten(entries: Vec<(String, Node)>, path: &mut Vec<String>, tree: &mut Tree) {
    for (key, node) in entries {
        path.push(key);
        match node {
            Node::Leaf(value, span) => tree.tokens.push(Leaf {
                path: path.clone(),
                value,
                span,
            }),
            Node::Tree(children, span) if children.is_empty() => {
                tree.groups.push((path.clone(), span));
            }
            Node::Tree(children, _) => flatten(children, path, tree),
        }
        path.pop();
    }
}

/// A key a token path may use (SPEC 2.1). `__proto__` in an object literal
/// sets the prototype instead of making a key.
pub fn is_key(key: &str) -> bool {
    !key.is_empty()
        && key != "__proto__"
        && key.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_')
}

fn not_static(span: Span, layer: bool) -> Problem {
    let (message, help) = if layer {
        (
            "t.layer() takes an object literal of literals and token references.",
            "Write each value as a literal or a token: t.layer('sale', { color: { brand: '#e5484d', text: t.color.onBrand } }).",
        )
    } else {
        (
            "theme() takes an object literal of string and number literals.",
            "Write each value as a literal, and build on another token with {path}: theme({ color: { brand: '#5b5bd6', brandHover: 'color-mix(in oklch, {color.brand}, black 15%)' } }).",
        )
    };
    Problem {
        code: Code::F006,
        span,
        message,
        help,
    }
}

/// A layer value that refers to tokens: `t.color.brand`, or a template
/// literal whose only interpolations are token references.
fn referring(value: &Expression, references: &mut References) -> Option<String> {
    let reference = references.as_deref_mut()?;
    let Expression::TemplateLiteral(template) = value else {
        return reference(value);
    };
    let mut out = String::new();
    for (i, quasi) in template.quasis.iter().enumerate() {
        out.push_str(quasi.value.cooked?.as_str()?);
        if let Some(expression) = template.expressions.get(i) {
            out.push_str(&reference(expression)?);
        }
    }
    Some(out)
}

pub fn key(key: &PropertyKey) -> Option<String> {
    match key {
        PropertyKey::StaticIdentifier(identifier) => Some(identifier.name.to_string()),
        PropertyKey::StringLiteral(literal) => literal.value.as_str().map(str::to_owned),
        PropertyKey::NumericLiteral(literal) => Some(number(literal.value)),
        _ => None,
    }
}

/// A string, number or plain template literal, as `String(value)` would give it.
pub fn leaf(value: &Expression) -> Option<String> {
    match value {
        Expression::StringLiteral(literal) => literal.value.as_str().map(str::to_owned),
        Expression::NumericLiteral(literal) => Some(number(literal.value)),
        Expression::UnaryExpression(unary) if unary.operator == UnaryOperator::UnaryNegation => {
            match &unary.argument {
                Expression::NumericLiteral(literal) => Some(number(-literal.value)),
                _ => None,
            }
        }
        Expression::TemplateLiteral(template) if template.expressions.is_empty() => template
            .quasis
            .first()?
            .value
            .cooked?
            .as_str()
            .map(str::to_owned),
        _ => None,
    }
}

/// A canonical array index: "0", "1", ... up to 2^32 - 2.
fn index(key: &str) -> Option<u32> {
    let canonical = key == "0" || !key.starts_with('0');
    let value: u32 = key
        .parse()
        .ok()
        .filter(|_| canonical && key.bytes().all(|b| b.is_ascii_digit()))?;
    (value != u32::MAX).then_some(value)
}

/// JavaScript's `String(number)`.
fn number(value: f64) -> String {
    if value == 0.0 {
        return "0".into();
    }
    if !value.is_finite() {
        return if value.is_nan() {
            "NaN"
        } else if value > 0.0 {
            "Infinity"
        } else {
            "-Infinity"
        }
        .into();
    }
    if value < 0.0 {
        return format!("-{}", number(-value));
    }
    // Rust's shortest round-trip digits, laid out by Number::toString's rules.
    let scientific = format!("{value:e}");
    let (mantissa, exponent) = scientific.split_once('e').unwrap_or((&scientific, "0"));
    let digits = mantissa.replace('.', "");
    let k = digits.len() as i32;
    let n = exponent.parse::<i32>().unwrap_or_default() + 1;
    if k <= n && n <= 21 {
        format!("{digits}{}", "0".repeat((n - k) as usize))
    } else if 0 < n && n <= 21 {
        format!("{}.{}", &digits[..n as usize], &digits[n as usize..])
    } else if -6 < n && n <= 0 {
        format!("0.{}{digits}", "0".repeat(-n as usize))
    } else {
        let sign = if n > 0 { '+' } else { '-' };
        format!("{mantissa}e{sign}{}", (n - 1).abs())
    }
}
