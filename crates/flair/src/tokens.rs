//! Tokens as CSS (SPEC 2 and 3): variable names, references, and the theme
//! and layer rules, matching `variable`, `flatten`, `themeRule` and
//! `layerRule` in packages/flair/src/core.ts.

use std::collections::{HashMap, HashSet};

use flair_color::js::trim;

use crate::calls::Rule;
use crate::model::Token;

/// `--` plus the path's segments joined with `-`, camelCase split (SPEC 2.2).
pub fn variable<'a>(path: impl IntoIterator<Item = &'a str>) -> String {
    let mut name = String::from("-");
    for segment in path {
        name.push('-');
        let mut chars = segment.chars().peekable();
        while let Some(c) = chars.next() {
            name.extend(c.to_lowercase());
            let lower = c.is_ascii_lowercase() || c.is_ascii_digit();
            if lower && chars.peek().is_some_and(char::is_ascii_uppercase) {
                name.push('-');
            }
        }
    }
    name
}

/// A leaf as CSS: trimmed, each `{path.to.token}` replaced by `var(--path-to-token)`
/// (SPEC 2.3).
pub fn value(leaf: &str) -> String {
    let leaf = trim(leaf);
    let mut out = String::with_capacity(leaf.len());
    let mut at = 0;
    for (open, path) in braces(leaf) {
        out.push_str(&leaf[at..open]);
        out.push_str(&format!("var({})", variable(path.split('.'))));
        at = open + path.len() + 2;
    }
    out + &leaf[at..]
}

/// The paths a leaf's `{path.to.token}` references name.
pub fn references(leaf: &str) -> Vec<String> {
    braces(trim(leaf))
        .map(|(_, path)| path.to_owned())
        .collect()
}

/// Each match of /\{([A-Za-z0-9_.]+)\}/g: where its `{` is, and the path.
fn braces(leaf: &str) -> impl Iterator<Item = (usize, &str)> {
    leaf.match_indices('{').filter_map(|(open, _)| {
        let after = &leaf[open + 1..];
        let length = after
            .bytes()
            .take_while(|&b| b.is_ascii_alphanumeric() || b == b'_' || b == b'.')
            .count();
        (length > 0 && after[length..].starts_with('}')).then(|| (open, &after[..length]))
    })
}

/// Whether a token uses another of its theme's variables (SPEC 2.3).
pub fn derived(token: &Token, variables: &HashSet<&str>) -> bool {
    uses(&token.value)
        .into_iter()
        .any(|used| used != token.variable && variables.contains(used))
}

/// Whether a value uses `light-dark()`, in any letter case, as CSS allows.
pub fn uses_light_dark(value: &str) -> bool {
    value.to_ascii_lowercase().contains("light-dark(")
}

/// `:root{color-scheme:VALUE;NAME:VALUE;...}` (SPEC 2.5), and each token's
/// value in it: a color function call's is color2k's result, since the
/// theme rule knows every token (SPEC 2.7).
pub fn theme_rule(color_scheme: Option<&str>, tokens: &[Token]) -> (String, Vec<String>) {
    let rule = Rule::new(tokens);
    let values: Vec<String> = tokens.iter().map(|token| rule.value(token)).collect();
    let declarations = tokens
        .iter()
        .zip(&values)
        .map(|(token, value)| format!("{}:{value};", token.variable));
    (rule_text(":root", color_scheme, declarations), values)
}

/// A layer's rule (SPEC 3), what it declares and which theme tokens it
/// re-declares.
pub struct LayerRule<'a> {
    pub css: String,
    /// The value of each token it sets, by variable: the overrides, then the
    /// re-declared tokens with the value they take where no pin is set.
    pub declared: Vec<(&'a str, String)>,
    /// The indexes in the theme of the tokens it re-declares.
    pub affected: Vec<usize>,
}

/// A layer's rule: its color scheme and overrides, then every token that
/// depends on one of them. A token that uses `light-dark()` depends on the
/// color scheme. An override also pins its token, and a re-declared token
/// yields to a pin, so a layer never undoes what a layer around it set
/// directly. A color function call is worked out with only the overrides
/// known, since a layer around this one may have changed any other token
/// (SPEC 2.7).
pub fn layer_rule<'a>(
    theme: &'a [Token],
    name: &str,
    color_scheme: Option<&str>,
    overrides: &'a [Token],
) -> LayerRule<'a> {
    let changed: HashSet<&str> = overrides.iter().map(|o| o.variable.as_str()).collect();
    // Who uses each variable, so that what is affected spreads in one pass.
    let mut users: HashMap<&str, Vec<&str>> = HashMap::new();
    for token in theme
        .iter()
        .filter(|t| !changed.contains(t.variable.as_str()))
    {
        for used in uses(&token.value) {
            users.entry(used).or_default().push(&token.variable);
        }
    }
    let mut affected: HashSet<&str> = theme
        .iter()
        .filter(|t| color_scheme.is_some() && uses_light_dark(&t.value))
        .map(|t| t.variable.as_str())
        .filter(|name| !changed.contains(name))
        .collect();
    let mut stale: Vec<&str> = changed.iter().chain(&affected).copied().collect();
    while let Some(name) = stale.pop() {
        for &user in users.get(name).into_iter().flatten() {
            if affected.insert(user) {
                stale.push(user);
            }
        }
    }
    let redeclared: Vec<usize> = (0..theme.len())
        .filter(|&i| affected.contains(theme[i].variable.as_str()))
        .collect();
    let rule = Rule::new(overrides);
    let value = |token: &'a Token| (token.variable.as_str(), rule.value(token));
    let pinned: Vec<_> = overrides.iter().map(value).collect();
    let yielding: Vec<_> = redeclared.iter().map(|&i| value(&theme[i])).collect();
    let declarations = pinned
        .iter()
        .map(|(name, value)| format!("{name}--pin:{value};{name}:var({name}--pin);"))
        .chain(
            yielding
                .iter()
                .map(|(name, value)| format!("{name}:var({name}--pin, {value});")),
        );
    LayerRule {
        css: rule_text(&format!(".{name}"), color_scheme, declarations),
        declared: pinned.into_iter().chain(yielding).collect(),
        affected: redeclared,
    }
}

/// The variables a value reads, like the runtime's
/// /var\([ \t\n\r\f]*(--[\w-]+)[ \t\n\r\f]*[,)]/gi: with or without a
/// fallback, with spaces inside, in any letter case.
fn uses(value: &str) -> Vec<&str> {
    let bytes = value.as_bytes();
    let skip = |at: &mut usize| {
        while bytes.get(*at).is_some_and(|b| b" \t\n\r\x0c".contains(b)) {
            *at += 1;
        }
    };
    let name = |b: &u8| b.is_ascii_alphanumeric() || *b == b'_' || *b == b'-';
    let lower = value.to_ascii_lowercase();
    lower
        .match_indices("var(")
        .filter_map(|(open, _)| {
            let mut at = open + 4;
            skip(&mut at);
            let start = at;
            if !value[at..].starts_with("--") {
                return None;
            }
            at += 2 + bytes[at + 2..].iter().take_while(|b| name(b)).count();
            let variable = &value[start..at];
            skip(&mut at);
            (variable.len() > 2 && matches!(bytes.get(at), Some(b',' | b')'))).then_some(variable)
        })
        .collect()
}

fn rule_text(
    selector: &str,
    color_scheme: Option<&str>,
    declarations: impl Iterator<Item = String>,
) -> String {
    let mut out = format!("{selector}{{");
    if let Some(color_scheme) = color_scheme {
        out.push_str(&format!("color-scheme:{color_scheme};"));
    }
    out.extend(declarations);
    out.push('}');
    out
}
