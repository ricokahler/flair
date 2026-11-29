//! The colors a rule's text declares: color literals in color-bearing
//! declarations (SPEC 7.1) and the text and background pair of each rule
//! (SPEC 7.2), with the rule comments that turn them off. All ranges are
//! byte ranges in the text.

use std::ops::Range;

use crate::check::RATIOS;
use crate::css::{Item, Rule};

pub struct Pair {
    /// The values of the nearest `color` and background declarations.
    pub color: Range<usize>,
    pub background: Range<usize>,
    /// From a `/* contrast: N */` comment.
    pub contrast: Option<f64>,
    /// The declaration that makes the rule a pair.
    pub declaration: Range<usize>,
}

#[derive(Default)]
pub struct Colors {
    pub pairs: Vec<Pair>,
    pub literals: Vec<Range<usize>>,
    /// `/* contrast: N */` comments whose N is not a ratio from 1 to 21 (F011).
    pub invalid: Vec<Range<usize>>,
}

pub fn colors(rule: &Rule, text: &str) -> Colors {
    let mut colors = Colors::default();
    walk(rule, text, &Scope::default(), &mut colors);
    colors
}

/// What a rule takes from its enclosing rules.
#[derive(Clone, Default)]
struct Scope {
    color: Option<Range<usize>>,
    background: Option<Range<usize>>,
    pseudo_element: bool,
}

/// A declaration's value without `!important`, the whole declaration, and
/// whether it was important.
type Declared = (Range<usize>, Range<usize>, bool);

fn walk(rule: &Rule, text: &str, outer: &Scope, colors: &mut Colors) {
    let mut scope = outer.clone();
    scope.pseudo_element |= pseudo_element(&text[rule.prelude.clone()]);
    // A check comment applies to its own rule, wherever in the rule it stands.
    let (mut contrast, mut contrast_off, mut tokens_off) = (None, false, false);
    for range in &rule.comments {
        match directive(&text[range.clone()]) {
            Some(("contrast", "off")) => contrast_off = true,
            Some(("contrast", ratio)) => match ratio.parse() {
                Ok(ratio) if RATIOS.contains(&ratio) => contrast = Some(ratio),
                _ => colors.invalid.push(range.clone()),
            },
            Some(("tokens", "off")) => tokens_off = true,
            _ => {}
        }
    }
    // The winning `color` and background: the last one, unless an earlier
    // one is `!important` and it is not.
    let (mut color, mut background): (Option<Declared>, Option<Declared>) = (None, None);
    for item in &rule.items {
        let Item::Declaration { property, value } = item else {
            continue;
        };
        let name = text[property.clone()].to_ascii_lowercase();
        let (value, important) = important(text, value.clone());
        let declared = (value.clone(), property.start..value.end, important);
        let side = match name.as_str() {
            "color" => Some(&mut color),
            "background" | "background-color" => Some(&mut background),
            _ => None,
        };
        if let Some(side) = side
            && side.as_ref().is_none_or(|(.., was)| important || !was)
        {
            *side = Some(declared);
        }
        if color_bearing(&name) && !tokens_off {
            let literals = flair_color::literals(&text[value.clone()]);
            let start = value.start;
            colors.literals.extend(
                literals
                    .into_iter()
                    .map(|(r, _)| start + r.start..start + r.end),
            );
        }
    }
    let declaration = color
        .as_ref()
        .or(background.as_ref())
        .map(|(_, d, _)| d.clone());
    // A pseudo-element may draw no text, so it inherits neither side.
    let inherit = |side: &Option<Range<usize>>| side.clone().filter(|_| !scope.pseudo_element);
    let color = color
        .map(|(value, ..)| value)
        .or_else(|| inherit(&scope.color));
    let background = background
        .map(|(value, ..)| value)
        .or_else(|| inherit(&scope.background));
    if let (Some(declaration), Some(color), Some(background)) = (declaration, &color, &background)
        && !contrast_off
    {
        let (color, background) = (color.clone(), background.clone());
        colors.pairs.push(Pair {
            color,
            background,
            contrast,
            declaration,
        });
    }
    (scope.color, scope.background) = (color, background);
    for item in &rule.items {
        match item {
            Item::Rule(child) => walk(child, text, &scope, colors),
            // Too deep to read: a pair with neither side known, so that it
            // counts as unverified rather than vanishing.
            Item::Deep(range) => colors.pairs.push(Pair {
                color: range.start..range.start,
                background: range.start..range.start,
                contrast: None,
                declaration: range.clone(),
            }),
            _ => {}
        }
    }
}

/// A value without a trailing `!important`, and whether it had one.
fn important(text: &str, value: Range<usize>) -> (Range<usize>, bool) {
    let written = &text[value.clone()];
    match written.to_ascii_lowercase().strip_suffix("!important") {
        Some(rest) => (value.start..value.start + rest.trim_end().len(), true),
        None => (value, false),
    }
}

/// `/* key: value */` as `(key, value)`.
fn directive(comment: &str) -> Option<(&str, &str)> {
    let inside = comment.strip_prefix("/*")?.strip_suffix("*/")?;
    let (key, value) = inside.split_once(':')?;
    Some((key.trim(), value.trim()))
}

/// Whether a selector names a pseudo-element: `::before`, or the legacy
/// one-colon `:before`, `:after`, `:first-line` and `:first-letter`. A colon
/// inside an attribute selector, a string or a comment does not count.
fn pseudo_element(selector: &str) -> bool {
    const LEGACY: [&str; 4] = ["before", "after", "first-line", "first-letter"];
    let bytes = selector.as_bytes();
    let (mut at, mut quote, mut brackets) = (0, None, 0usize);
    while at < bytes.len() {
        match (quote, bytes[at]) {
            (_, b'\\') => at += 1,
            (Some(q), b) if b == q => quote = None,
            (Some(_), _) => {}
            (None, b'"' | b'\'') => quote = Some(bytes[at]),
            (None, b'/') if bytes.get(at + 1) == Some(&b'*') => {
                at = selector[at + 2..]
                    .find("*/")
                    .map_or(bytes.len(), |end| at + end + 3);
            }
            (None, b'[') => brackets += 1,
            (None, b']') => brackets = brackets.saturating_sub(1),
            (None, b':') if brackets == 0 => {
                let name = &selector[at + 1..];
                let length = name
                    .bytes()
                    .take_while(|b| b.is_ascii_alphanumeric() || *b == b'-')
                    .count();
                let legacy = LEGACY
                    .iter()
                    .any(|l| name[..length].eq_ignore_ascii_case(l));
                if name.starts_with(':') || legacy {
                    return true;
                }
            }
            _ => {}
        }
        at += 1;
    }
    false
}

/// SPEC 7.1: `color`, `background`, `background-color`, `border` and
/// `outline` and their longhands, and the other properties listed there.
fn color_bearing(property: &str) -> bool {
    const PROPERTIES: [&str; 13] = [
        "color",
        "background",
        "background-color",
        "box-shadow",
        "text-shadow",
        "text-decoration",
        "text-decoration-color",
        "column-rule",
        "column-rule-color",
        "caret-color",
        "accent-color",
        "fill",
        "stroke",
    ];
    // A longhand of `border` or `outline` adds sides and parts, as in
    // `border-inline-start-color`, never `border-radius` or `border-image`.
    const PARTS: [&str; 11] = [
        "top", "right", "bottom", "left", "block", "inline", "start", "end", "color", "style",
        "width",
    ];
    let longhand = |shorthand: &str| {
        property.strip_prefix(shorthand).is_some_and(|rest| {
            let parts = rest.strip_prefix('-');
            rest.is_empty()
                || parts.is_some_and(|parts| parts.split('-').all(|p| PARTS.contains(&p)))
        })
    };
    PROPERTIES.contains(&property) || longhand("border") || longhand("outline")
}
