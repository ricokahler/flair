//! The math functions a color channel may use: `calc()`, `min()`, `max()`
//! and `clamp()`, over numbers, percentages, channel keywords, parentheses
//! and each other. Anything else, such as a length or an angle, gives None.

use crate::syntax::{Kind, Node};

/// What the operands of one channel mean.
pub(crate) struct Scope<'s> {
    /// What 100% means, or None where the channel takes no percentages.
    pub percent: Option<f64>,
    /// The value of a channel keyword: None when the word is not one,
    /// Some(None) when the origin color is missing that component.
    pub keyword: &'s dyn Fn(&str) -> Option<Option<f64>>,
}

/// The number one operand stands for. A missing keyword value counts as
/// zero, as relative color syntax requires.
pub(crate) fn operand(node: &Node, scope: &Scope) -> Option<f64> {
    let value = match &node.kind {
        Kind::Number(n) => *n,
        Kind::Percentage(p) => p / 100.0 * scope.percent?,
        Kind::Ident(word) => (scope.keyword)(word)?.unwrap_or(0.0),
        Kind::Parens(nodes) => sum(nodes, scope)?,
        Kind::Function(name, args) => function(name, args, scope)?,
        _ => return None,
    };
    value.is_finite().then_some(value)
}

fn function(name: &str, args: &[Node], scope: &Scope) -> Option<f64> {
    let values = args
        .split(|node| node.kind == Kind::Comma)
        .map(|arg| sum(arg, scope))
        .collect::<Option<Vec<_>>>()?;
    match (name.to_ascii_lowercase().as_str(), values.as_slice()) {
        ("calc", &[value]) => Some(value),
        ("min", [first, rest @ ..]) => Some(rest.iter().fold(*first, |a, &b| a.min(b))),
        ("max", [first, rest @ ..]) => Some(rest.iter().fold(*first, |a, &b| a.max(b))),
        ("clamp", &[low, value, high]) => Some(value.min(high).max(low)),
        _ => None,
    }
}

/// Splitting at the last operator of the lowest precedence keeps the
/// operators left associative.
fn sum(nodes: &[Node], scope: &Scope) -> Option<f64> {
    let Some(i) = nodes
        .iter()
        .rposition(|n| matches!(n.kind, Kind::Delim(b'+' | b'-')))
    else {
        return product(nodes, scope);
    };
    let (a, b) = (sum(&nodes[..i], scope)?, product(&nodes[i + 1..], scope)?);
    Some(if nodes[i].kind == Kind::Delim(b'+') {
        a + b
    } else {
        a - b
    })
}

fn product(nodes: &[Node], scope: &Scope) -> Option<f64> {
    let Some(i) = nodes
        .iter()
        .rposition(|n| matches!(n.kind, Kind::Delim(b'*' | b'/')))
    else {
        return match nodes {
            [node] => operand(node, scope),
            _ => None,
        };
    };
    let (a, b) = (
        product(&nodes[..i], scope)?,
        product(&nodes[i + 1..], scope)?,
    );
    Some(if nodes[i].kind == Kind::Delim(b'*') {
        a * b
    } else {
        a / b
    })
}
