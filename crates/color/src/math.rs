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

/// Operators of one precedence fold left, `a - b + c` as `(a - b) + c`,
/// in a loop so that a long chain cannot exhaust the stack.
fn sum(nodes: &[Node], scope: &Scope) -> Option<f64> {
    let is_operator = |node: &Node| matches!(node.kind, Kind::Delim(b'+' | b'-'));
    let mut terms = nodes.split(is_operator);
    let mut total = product(terms.next()?, scope)?;
    for (operator, term) in nodes.iter().filter(|n| is_operator(n)).zip(terms) {
        let value = product(term, scope)?;
        total = if operator.kind == Kind::Delim(b'+') {
            total + value
        } else {
            total - value
        };
    }
    Some(total)
}

fn product(nodes: &[Node], scope: &Scope) -> Option<f64> {
    let is_operator = |node: &Node| matches!(node.kind, Kind::Delim(b'*' | b'/'));
    let factor = |nodes: &[Node]| match nodes {
        [node] => operand(node, scope),
        _ => None,
    };
    let mut factors = nodes.split(is_operator);
    let mut total = factor(factors.next()?)?;
    for (operator, term) in nodes.iter().filter(|n| is_operator(n)).zip(factors) {
        let value = factor(term)?;
        total = if operator.kind == Kind::Delim(b'*') {
            total * value
        } else {
            total / value
        };
    }
    Some(total)
}
