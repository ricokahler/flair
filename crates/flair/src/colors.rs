//! The colors a rule's text declares: color literals in color-bearing
//! declarations (SPEC 7.1) and the text and background pair of each rule
//! (SPEC 7.2), with the rule comments that turn them off. All ranges are
//! byte ranges in the text.

use std::ops::Range;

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
    contrast: Option<f64>,
    contrast_off: bool,
    tokens_off: bool,
    pseudo_element: bool,
}

fn walk(rule: &Rule, text: &str, outer: &Scope, colors: &mut Colors) {
    let mut scope = outer.clone();
    scope.pseudo_element |= text[rule.prelude.clone()].contains("::");
    // A directive applies to its whole rule, wherever in the rule it stands.
    for item in &rule.items {
        let Item::Comment(range) = item else { continue };
        match directive(&text[range.clone()]) {
            Some(("contrast", "off")) => scope.contrast_off = true,
            Some(("contrast", ratio)) => {
                if let Ok(ratio) = ratio.parse() {
                    (scope.contrast, scope.contrast_off) = (Some(ratio), false);
                }
            }
            Some(("tokens", "off")) => scope.tokens_off = true,
            _ => {}
        }
    }
    // The last `color` and the last background, each with its whole declaration.
    let (mut color, mut background) = (None, None);
    for item in &rule.items {
        let Item::Declaration { property, value } = item else {
            continue;
        };
        let name = text[property.clone()].to_ascii_lowercase();
        let value = important(text, value.clone());
        let declared = Some((value.clone(), property.start..value.end));
        match name.as_str() {
            "color" => color = declared,
            "background" | "background-color" => background = declared,
            _ => {}
        }
        if color_bearing(&name) && !scope.tokens_off {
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
        .map(|(_, d)| d.clone());
    // A pseudo-element may draw no text, so it inherits neither side.
    let inherit = |side: &Option<Range<usize>>| side.clone().filter(|_| !scope.pseudo_element);
    let color = color
        .map(|(value, _)| value)
        .or_else(|| inherit(&scope.color));
    let background = background
        .map(|(value, _)| value)
        .or_else(|| inherit(&scope.background));
    if let (Some(declaration), Some(color), Some(background)) = (declaration, &color, &background)
        && !scope.contrast_off
    {
        let (color, background, contrast) = (color.clone(), background.clone(), scope.contrast);
        colors.pairs.push(Pair {
            color,
            background,
            contrast,
            declaration,
        });
    }
    (scope.color, scope.background) = (color, background);
    for item in &rule.items {
        if let Item::Rule(child) = item {
            walk(child, text, &scope, colors);
        }
    }
}

/// A value without a trailing `!important`.
fn important(text: &str, value: Range<usize>) -> Range<usize> {
    let written = &text[value.clone()];
    match written.to_ascii_lowercase().strip_suffix("!important") {
        Some(rest) => value.start..value.start + rest.trim_end().len(),
        None => value,
    }
}

/// `/* key: value */` as `(key, value)`.
fn directive(comment: &str) -> Option<(&str, &str)> {
    let inside = comment.strip_prefix("/*")?.strip_suffix("*/")?;
    let (key, value) = inside.split_once(':')?;
    Some((key.trim(), value.trim()))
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
