//! `theme()` and `t.layer()` arguments (SPEC 2.1, 2.4, 3, 6.1): static object
//! literals read into their leaves in JavaScript property order, without
//! running any code.

use std::collections::HashMap;

use flair_color::js;
use oxc_ast::ast::{
    Argument, CallExpression, Expression, ObjectExpression, ObjectPropertyKind, PropertyKey,
    UnaryOperator,
};
use oxc_span::{GetSpan, Span};

use crate::model::{Call, Code};

pub struct Leaf {
    pub path: Vec<String>,
    pub value: Value,
    /// The whole `key: value` property.
    pub span: Span,
}

/// What a leaf holds.
#[derive(Default)]
pub struct Value {
    /// A literal as written, or what a reference or a color function call
    /// reads as: its formula, or color2k's result for literal colors.
    pub text: String,
    /// The color function call it comes from, unless it takes only literal
    /// colors (SPEC 2.7).
    pub call: Option<Call>,
    /// The `{path}` references among a call's colors.
    pub references: Vec<String>,
    /// Where a color function call is written, for the rewrite (SPEC 6.5).
    pub call_span: Option<Span>,
}

/// An argument that breaks the rules: F006, F012, or F007 for the reserved key.
pub struct Problem {
    pub code: Code,
    pub span: Span,
    pub message: String,
    pub help: String,
}

/// A theme's or a layer's leaves, with the top-level `colorScheme`, which is
/// the color scheme and not a token (SPEC 2.1), set apart.
#[derive(Default)]
pub struct Tree {
    pub color_scheme: Option<Leaf>,
    pub tokens: Vec<Leaf>,
    /// Empty objects, which hold no leaf but still name a group.
    pub groups: Vec<(Vec<String>, Span)>,
    /// Color function calls in values that a repeated key overwrote, which
    /// the rewrite still replaces, so that none is left to run.
    pub dropped: Vec<Value>,
}

enum Node {
    Leaf(Value, Span),
    Tree(Vec<(String, Node)>, Span),
}

/// Reads a value that is no literal: a color function call (SPEC 2.7), and
/// in a layer a token reference. None when it is neither, and a problem for
/// a color function call Flair cannot read (F012).
pub type Read<'r> = &'r mut dyn FnMut(&Expression) -> Option<Result<Value, Problem>>;

/// The tokens of `theme(tokens)`, or none when it is not given an object literal.
pub fn theme(call: &CallExpression, problems: &mut Vec<Problem>, read: Read) -> Option<Tree> {
    let Some(Argument::ObjectExpression(object)) = call.arguments.first() else {
        problems.push(Problem {
            code: Code::F006,
            span: call.span,
            message: "theme() takes an object literal of tokens.".into(),
            help: "Write the tokens inline: theme({ color: { brand: '#5b5bd6' } }).".into(),
        });
        return None;
    };
    Some(tree(object, problems, read, false))
}

/// The name and overrides of `t.layer(name, overrides)`.
pub fn layer(
    call: &CallExpression,
    problems: &mut Vec<Problem>,
    read: Read,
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
            message: "A layer name is a string literal that matches [A-Za-z_][A-Za-z0-9_-]*."
                .into(),
            help:
                "Name the layer with a literal: t.layer('sale', { color: { brand: '#e5484d' } })."
                    .into(),
        });
    }
    let overrides = match call.arguments.get(1) {
        Some(Argument::ObjectExpression(object)) => tree(object, problems, read, true),
        _ => {
            problems.push(Problem {
                code: Code::F006,
                span: call.span,
                message: "t.layer() takes a name and an object literal of overrides.".into(),
                help:
                    "Write the overrides inline: t.layer('sale', { color: { brand: '#e5484d' } })."
                        .into(),
            });
            Tree::default()
        }
    };
    (name, overrides)
}

fn tree(object: &ObjectExpression, problems: &mut Vec<Problem>, read: Read, layer: bool) -> Tree {
    let mut tree = Tree::default();
    let entries = properties(object, problems, read, layer, true, &mut tree.dropped);
    flatten(entries, &mut Vec::new(), &mut tree);
    if let Some(i) = tree.tokens.iter().position(|l| l.path == ["colorScheme"]) {
        tree.color_scheme = Some(tree.tokens.remove(i));
    }
    tree
}

/// The entries of an object literal. `top` is its top level, where a
/// theme reserves the key `layer`.
fn properties(
    object: &ObjectExpression,
    problems: &mut Vec<Problem>,
    read: Read,
    layer: bool,
    top: bool,
    dropped: &mut Vec<Value>,
) -> Vec<(String, Node)> {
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
                message: "The top-level token key `layer` is reserved for t.layer().".into(),
                help: "Rename the key, for example `layers` or `level`.".into(),
            });
            continue;
        }
        if !is_key(&key) {
            problems.push(Problem {
                code: Code::F006,
                span: property.key.span(),
                message: "A token key uses only letters, digits and `_`, and is not `__proto__`."
                    .into(),
                help: "Rename the key: theme({ color: { brandHover: '#4a4ac4' } }), not `brand-hover`."
                    .into(),
            });
            continue;
        }
        // The color scheme becomes a property, not a token (SPEC 2.1).
        if top && key == "colorScheme" && leaf(&property.value).is_none() {
            problems.push(Problem {
                code: Code::F006,
                span: property.value.span(),
                message: "colorScheme is a plain string, like 'light dark'.".into(),
                help: "Write the color scheme as a string literal: colorScheme: 'light dark'."
                    .into(),
            });
            continue;
        }
        let node = match &property.value {
            Expression::ObjectExpression(object) => Node::Tree(
                properties(object, problems, read, layer, false, dropped),
                property.span,
            ),
            value => {
                let text = leaf(value).map(|text| Value {
                    text,
                    ..Value::default()
                });
                match text.map(Ok).or_else(|| read(value)) {
                    Some(Ok(value)) => Node::Leaf(value, property.span),
                    Some(Err(problem)) => {
                        problems.push(problem);
                        continue;
                    }
                    None => {
                        problems.push(not_static(value.span()));
                        continue;
                    }
                }
            }
        };
        // A repeated key keeps its first position and takes the last value.
        match positions.get(&key) {
            Some(&i) => overwritten(std::mem::replace(&mut entries[i].1, node), dropped),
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

/// Keeps the color function calls of a value that a repeated key replaced.
fn overwritten(node: Node, dropped: &mut Vec<Value>) {
    match node {
        Node::Leaf(value, _) if value.call_span.is_some() => dropped.push(value),
        Node::Leaf(..) => {}
        Node::Tree(children, _) => {
            for (_, child) in children {
                overwritten(child, dropped);
            }
        }
    }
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
        message: message.into(),
        help: help.into(),
    }
}

pub fn key(key: &PropertyKey) -> Option<String> {
    match key {
        PropertyKey::StaticIdentifier(identifier) => Some(identifier.name.to_string()),
        PropertyKey::StringLiteral(literal) => literal.value.as_str().map(str::to_owned),
        PropertyKey::NumericLiteral(literal) => Some(js::string(literal.value)),
        _ => None,
    }
}

/// A string, number or plain template literal, as `String(value)` would give it.
pub fn leaf(value: &Expression) -> Option<String> {
    match value {
        Expression::StringLiteral(literal) => literal.value.as_str().map(str::to_owned),
        Expression::NumericLiteral(literal) => Some(js::string(literal.value)),
        Expression::UnaryExpression(unary) if unary.operator == UnaryOperator::UnaryNegation => {
            match &unary.argument {
                Expression::NumericLiteral(literal) => Some(js::string(-literal.value)),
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
