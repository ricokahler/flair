//! The color checks: F101 over a list of literals (SPEC 7.1) and F201 over a
//! list of pairs (SPEC 7.2), evaluated in a list of contexts. Nothing here
//! knows where a literal or a pair was written, so any source of them can
//! use the same checks.

use std::collections::HashMap;

use flair_color::{Color, Scheme};

use crate::model::{Code, Diagnostic, Fix, Literal, Pair, Token};

/// The theme alone or under one layer, in one color scheme.
pub struct Context<'a> {
    /// How diagnostics name it: `theme (light)`, `layer sale (dark)`.
    pub name: String,
    pub scheme: Scheme,
    /// Every token's value by variable, with the layer's overrides applied.
    pub variables: &'a HashMap<&'a str, &'a str>,
}

impl Context<'_> {
    /// Only tokens resolve: any other variable may be set inline at run time.
    fn color(&self, value: &str) -> Option<Color> {
        let variable = |name: &str| self.variables.get(name).map(|value| value.to_string());
        let context = flair_color::Context {
            scheme: self.scheme,
            variable: &variable,
        };
        flair_color::evaluate(value, &context)
    }
}

#[derive(Default)]
pub struct Contrast {
    pub diagnostics: Vec<Diagnostic>,
    /// Pairs evaluated in every context.
    pub checked: usize,
    /// Pairs with a side that cannot be known statically in some context.
    /// They are still checked in the contexts where both sides are known.
    pub unverified: usize,
}

/// F201: one diagnostic per pair below its threshold in some context, naming
/// the worst context.
pub fn contrast<'a>(
    pairs: impl IntoIterator<Item = (&'a str, &'a Pair)>,
    contexts: &[Context],
    threshold: f64,
) -> Contrast {
    let mut out = Contrast::default();
    for (path, pair) in pairs {
        // Each context stands alone: a layer that points a token at a
        // run-time variable must not hide a failure in another layer.
        let mut results: Vec<_> = contexts
            .iter()
            .filter_map(|context| {
                let text = context.color(&pair.color)?;
                let background = context.color(&pair.background)?;
                let ratio = flair_color::contrast(text, background)?;
                Some((ratio, context, text, background))
            })
            .collect();
        if results.len() == contexts.len() {
            out.checked += 1;
        } else {
            out.unverified += 1;
        }
        let threshold = pair.contrast.unwrap_or(threshold);
        results.retain(|(ratio, ..)| *ratio < threshold);
        results.sort_by(|a, b| a.0.total_cmp(&b.0));
        let Some(((ratio, context, text, background), others)) = results.split_first() else {
            continue;
        };
        // Rounded down, so a ratio just below the threshold never prints as equal to it.
        let ratio = (ratio * 100.0).floor() / 100.0;
        let message = format!(
            "Contrast {ratio}:1 is below {threshold}:1: {} on {} in {}.",
            text.to_hex(),
            background.to_hex(),
            context.name
        );
        let others: Vec<&str> = others
            .iter()
            .map(|(_, context, ..)| context.name.as_str())
            .collect();
        let also = match others.as_slice() {
            [] => String::new(),
            others => format!("Also below in {}. ", others.join(", ")),
        };
        let help = format!(
            "{also}Use a text or background token with more contrast, or for large text write /* contrast: 3 */ in the rule."
        );
        out.diagnostics.push(Diagnostic::error(
            Code::F201,
            path,
            pair.span,
            message,
            help,
        ));
    }
    out
}

/// A theme color: a token whose value is a color in each of the theme's
/// color schemes.
pub struct Swatch<'a> {
    pub token: &'a Token,
    /// The caller's index of the token's theme.
    pub theme: usize,
    colors: Vec<(Scheme, Color)>,
}

/// The tokens that are colors in every one of the theme's contexts.
pub fn swatches<'a>(
    tokens: impl IntoIterator<Item = (usize, &'a Token)>,
    theme: &[Context],
) -> Vec<Swatch<'a>> {
    let swatch = |(theme_index, token): (usize, &'a Token)| {
        let colors = theme
            .iter()
            .map(|context| Some((context.scheme, context.color(&token.value)?)));
        Some(Swatch {
            token,
            theme: theme_index,
            colors: colors.collect::<Option<_>>()?,
        })
    };
    tokens.into_iter().filter_map(swatch).collect()
}

/// How a diagnostic names a color scheme.
pub fn word(scheme: Scheme) -> &'static str {
    match scheme {
        Scheme::Light => "light",
        Scheme::Dark => "dark",
    }
}

/// F101: each literal names the nearest swatch by OKLab distance, in the
/// scheme where it is farthest. `reference` writes a swatch's token as code
/// in a file, when that file can refer to it; then a literal equal to the
/// token in every scheme gets a fix.
pub fn literals<'a>(
    literals: impl IntoIterator<Item = (&'a str, &'a Literal)>,
    swatches: &[Swatch],
    reference: impl Fn(&str, &Swatch) -> Option<String>,
) -> Vec<Diagnostic> {
    let mut diagnostics = Vec::new();
    for (path, literal) in literals {
        let none = |_: &str| None;
        let context = flair_color::Context {
            scheme: Scheme::Light,
            variable: &none,
        };
        let Some(color) = flair_color::evaluate(&literal.text, &context) else {
            continue;
        };
        let away = |s: &Swatch| {
            s.colors
                .iter()
                .map(|(_, c)| flair_color::distance(color, *c))
                .fold(0.0, f64::max)
        };
        let nearest = swatches.iter().min_by(|a, b| away(a).total_cmp(&away(b)));
        let message = format!("`{}` is a color literal, not a token.", literal.text);
        let mut fix = None;
        let help = match nearest {
            None => "Add a color token to the theme and use it here.".to_owned(),
            Some(swatch) => {
                let hexes: Vec<_> = swatch
                    .colors
                    .iter()
                    .map(|(scheme, c)| (word(*scheme), c.to_hex()))
                    .collect();
                let hex = match hexes.as_slice() {
                    [(_, hex), rest @ ..] if rest.iter().all(|(_, other)| other == hex) => {
                        hex.clone()
                    }
                    hexes => hexes
                        .iter()
                        .map(|(word, hex)| format!("{hex} in {word}"))
                        .collect::<Vec<_>>()
                        .join(", "),
                };
                let equal = hexes.iter().all(|(_, hex)| *hex == color.to_hex());
                match reference(path, swatch) {
                    Some(code) if equal => {
                        let (start, end) = (literal.span.start.offset, literal.span.end.offset);
                        fix = Some(Fix {
                            start,
                            end,
                            text: code.clone(),
                        });
                        format!("Write {code}, the token with this color.")
                    }
                    Some(code) => format!(
                        "Write {code}, the nearest theme color ({hex}), or add a token for this color."
                    ),
                    None => format!(
                        "The nearest theme color is `{}` ({hex}). Use it through the theme, or add a token for this color.",
                        swatch.token.path
                    ),
                }
            }
        };
        let mut diagnostic = Diagnostic::error(Code::F101, path, literal.span, message, help);
        diagnostic.fix = fix;
        diagnostics.push(diagnostic);
    }
    diagnostics
}
