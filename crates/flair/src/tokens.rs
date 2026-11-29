//! Tokens as CSS (SPEC 2 and 3): variable names, references, and the theme
//! and layer rules, matching `variable`, `flatten`, `themeRule` and
//! `layerRule` in packages/flair/src/core.ts.

use std::collections::{HashMap, HashSet};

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
    let mut rest = leaf;
    while let Some(open) = rest.find('{') {
        let after = &rest[open + 1..];
        let length = after
            .bytes()
            .take_while(|&b| b.is_ascii_alphanumeric() || b == b'_' || b == b'.')
            .count();
        out.push_str(&rest[..open]);
        if length > 0 && after[length..].starts_with('}') {
            out.push_str(&format!("var({})", variable(after[..length].split('.'))));
            rest = &after[length + 1..];
        } else {
            out.push('{');
            rest = after;
        }
    }
    out.push_str(rest);
    out
}

/// Whether a token uses another token of its theme (SPEC 2.3).
pub fn derived(token: &Token, theme: &[Token]) -> bool {
    uses(&token.value)
        .any(|used| used != token.variable && theme.iter().any(|t| t.variable == used))
}

/// JavaScript's `String.prototype.trim`, whose whitespace differs from Rust's
/// by U+FEFF (trimmed) and U+0085 (kept).
fn trim(text: &str) -> &str {
    text.trim_matches(|c: char| (c.is_whitespace() && c != '\u{85}') || c == '\u{feff}')
}

/// `:root{color-scheme:VALUE;NAME:VALUE;...}` (SPEC 2.5).
pub fn theme_rule(color_scheme: Option<&str>, tokens: &[Token]) -> String {
    rule(":root", color_scheme, tokens.iter())
}

/// A layer's rule and the indexes of the theme tokens it re-declares (SPEC 3):
/// its color scheme and overrides, then every token that depends on one of
/// them. A token that uses `light-dark()` depends on the color scheme.
pub fn layer_rule(
    theme: &[Token],
    name: &str,
    color_scheme: Option<&str>,
    overrides: &[Token],
) -> (String, Vec<usize>) {
    let changed: HashSet<&str> = overrides.iter().map(|o| o.variable.as_str()).collect();
    let values: HashMap<&str, &str> = theme
        .iter()
        .chain(overrides)
        .map(|t| (t.variable.as_str(), t.value.as_str()))
        .collect();
    let mut affected: HashSet<&str> = HashSet::new();
    let mut size = usize::MAX;
    while size != affected.len() {
        size = affected.len();
        for token in theme {
            let stale = |name: &str| changed.contains(name) || affected.contains(name);
            if stale(&token.variable) {
                continue;
            }
            let value = values[token.variable.as_str()];
            if uses(value).any(stale) || (color_scheme.is_some() && value.contains("light-dark(")) {
                affected.insert(&token.variable);
            }
        }
    }
    let redeclared: Vec<usize> = (0..theme.len())
        .filter(|&i| affected.contains(theme[i].variable.as_str()))
        .collect();
    let declarations = overrides
        .iter()
        .chain(redeclared.iter().map(|&i| &theme[i]));
    (
        rule(&format!(".{name}"), color_scheme, declarations),
        redeclared,
    )
}

/// The variables a value reads, like the runtime's /var\((--[A-Za-z0-9_-]+)\)/g.
fn uses(value: &str) -> impl Iterator<Item = &str> {
    value.match_indices("var(--").filter_map(|(at, _)| {
        let name = &value[at + 4..];
        let length = 2 + name[2..]
            .bytes()
            .take_while(|&b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
            .count();
        (length > 2 && name[length..].starts_with(')')).then(|| &name[..length])
    })
}

fn rule<'t>(
    selector: &str,
    color_scheme: Option<&str>,
    declarations: impl Iterator<Item = &'t Token>,
) -> String {
    let mut out = format!("{selector}{{");
    if let Some(color_scheme) = color_scheme {
        out.push_str(&format!("color-scheme:{color_scheme};"));
    }
    for token in declarations {
        out.push_str(&format!("{}:{};", token.variable, token.value));
    }
    out.push('}');
    out
}
