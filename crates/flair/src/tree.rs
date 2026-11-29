//! Token trees in source (SPEC 2.1, 2.4, 6.1): a static object literal read
//! into its leaves in JavaScript property order, without running any code.

use oxc_ast::ast::{Expression, ObjectExpression, ObjectPropertyKind, PropertyKey, UnaryOperator};
use oxc_span::{GetSpan, Span};

pub struct Leaf {
    pub path: Vec<String>,
    pub value: String,
    /// The whole `key: value` property.
    pub span: Span,
}

/// A part of the literal that is not a static token tree (F006).
pub struct Problem {
    pub span: Span,
    pub message: &'static str,
    pub help: &'static str,
}

enum Node {
    Leaf(String, Span),
    Tree(Vec<(String, Node)>),
}

pub fn leaves(object: &ObjectExpression, problems: &mut Vec<Problem>) -> Vec<Leaf> {
    let mut out = Vec::new();
    flatten(read(object, problems), &mut Vec::new(), &mut out);
    out
}

fn read(object: &ObjectExpression, problems: &mut Vec<Problem>) -> Vec<(String, Node)> {
    let mut entries: Vec<(String, Node)> = Vec::new();
    for property in &object.properties {
        let ObjectPropertyKind::ObjectProperty(property) = property else {
            problems.push(not_static(property.span()));
            continue;
        };
        let Some(key) = key(&property.key) else {
            problems.push(not_static(property.key.span()));
            continue;
        };
        if key.is_empty() || !key.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_') {
            problems.push(Problem {
                span: property.key.span(),
                message: "Token keys use only letters, digits and `_`.",
                help: "Rename the key, for example `brandHover` instead of `brand-hover`.",
            });
            continue;
        }
        let node = match &property.value {
            Expression::ObjectExpression(object) => Node::Tree(read(object, problems)),
            value => match leaf(value) {
                Some(value) => Node::Leaf(value, property.span),
                None => {
                    problems.push(not_static(value.span()));
                    continue;
                }
            },
        };
        // A repeated key keeps its first position and takes the last value.
        match entries.iter_mut().find(|(k, _)| *k == key) {
            Some(entry) => entry.1 = node,
            None => entries.push((key, node)),
        }
    }
    // Array indexes first, in ascending order, then the rest in insertion order.
    entries.sort_by_key(|(key, _)| index(key).map_or((1, 0), |i| (0, i)));
    entries
}

fn flatten(entries: Vec<(String, Node)>, path: &mut Vec<String>, out: &mut Vec<Leaf>) {
    for (key, node) in entries {
        path.push(key);
        match node {
            Node::Leaf(value, span) => out.push(Leaf {
                path: path.clone(),
                value,
                span,
            }),
            Node::Tree(children) => flatten(children, path, out),
        }
        path.pop();
    }
}

fn not_static(span: Span) -> Problem {
    Problem {
        span,
        message: "theme() and layer() take object literals of string and number literals.",
        help: "Write the value as a literal, for example `brand: '#5b5bd6'`. To build on another token, reference it: `brandHover: 'color-mix(in oklch, {color.brand}, black 15%)'`.",
    }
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
