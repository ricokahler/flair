//! Tokens as CSS (SPEC 2): variable names and references, matching
//! `variable` and `flatten` in packages/flair/src/core.ts.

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

/// JavaScript's `String.prototype.trim`, whose whitespace differs from Rust's
/// by U+FEFF (trimmed) and U+0085 (kept).
fn trim(text: &str) -> &str {
    text.trim_matches(|c: char| (c.is_whitespace() && c != '\u{85}') || c == '\u{feff}')
}
