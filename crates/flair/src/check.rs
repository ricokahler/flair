//! The color checks: F101 over a list of literals (SPEC 7.1) and F201 over a
//! list of pairs (SPEC 7.2), evaluated in a list of contexts. Nothing here
//! knows where a literal or a pair was written, so any source of them can
//! use the same checks.

use std::collections::HashMap;
use std::ops::RangeInclusive;

use flair_color::{Color, Scheme};

use crate::model::{Code, Diagnostic, Fix, Literal, Pair, Token};

/// The contrast ratios there are, so the ones a threshold may be.
pub const RATIOS: RangeInclusive<f64> = 1.0..=21.0;

/// The theme alone or under one layer, in one color scheme.
pub struct Context<'a> {
    /// How diagnostics name it: `theme (light)`, `layer sale (dark)`.
    pub name: String,
    pub scheme: Scheme,
    /// What the context's own rule declares, by variable: nothing for the
    /// theme alone, and a layer's overrides and the tokens it re-declares.
    pub declared: &'a HashMap<&'a str, &'a str>,
    /// Every token's computed value in `:root`, which is what a context
    /// inherits for a token it does not declare. So a token of another
    /// theme keeps the value it has outside the layer. None when the value
    /// uses a variable that is not a token.
    pub inherited: &'a HashMap<&'a str, Option<String>>,
}

impl Context<'_> {
    /// Only tokens resolve: any other variable may be set inline at run time.
    fn variable(&self, name: &str) -> Option<String> {
        match self.declared.get(name) {
            Some(value) => Some(value.to_string()),
            None => self.inherited.get(name)?.clone(),
        }
    }

    fn evaluate(
        &self,
        value: &str,
        how: fn(&str, &flair_color::Context) -> Option<Color>,
    ) -> Option<Color> {
        let variable = |name: &str| self.variable(name);
        let context = flair_color::Context {
            scheme: self.scheme,
            variable: &variable,
        };
        how(value, &context)
    }

    fn color(&self, value: &str) -> Option<Color> {
        self.evaluate(value, flair_color::evaluate)
    }

    fn background(&self, value: &str) -> Option<Color> {
        self.evaluate(value, flair_color::background)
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

/// A pair's colors in one context, and their contrast.
type Known<'c> = (f64, &'c Context<'c>, Color, Color);

/// F201: one diagnostic per pair below its threshold in some context, naming
/// the worst context and the theme colors that would pass.
pub fn contrast<'a>(
    pairs: impl IntoIterator<Item = (&'a str, &'a Pair)>,
    contexts: &[Context],
    swatches: &[Swatch],
    threshold: f64,
) -> Contrast {
    let mut out = Contrast::default();
    for (path, pair) in pairs {
        // Each context stands alone: a layer that points a token at a
        // run-time variable must not hide a failure in another layer.
        let known: Vec<Known> = contexts
            .iter()
            .filter_map(|context| {
                let text = context.color(&pair.color)?;
                let background = context.background(&pair.background)?;
                let ratio = flair_color::contrast(text, background)?;
                Some((ratio, context, text, background))
            })
            .collect();
        if known.len() == contexts.len() {
            out.checked += 1;
        } else {
            out.unverified += 1;
        }
        let threshold = pair.contrast.unwrap_or(threshold);
        let mut failing: Vec<&Known> = known.iter().filter(|k| k.0 < threshold).collect();
        failing.sort_by(|a, b| a.0.total_cmp(&b.0));
        let Some(((ratio, context, text, background), others)) = failing.split_first() else {
            continue;
        };
        let message = format!(
            "Contrast {}:1 is below {threshold}:1: {} on {} in {}.",
            floor(*ratio),
            text.to_hex(),
            background.to_hex(),
            context.name
        );
        // A context whose colors read as those of one already named says
        // nothing new, as under a layer that changes neither side.
        let mut named = vec![(text.to_hex(), background.to_hex())];
        let mut listed = Vec::new();
        for (ratio, context, text, background) in others {
            let colors = (text.to_hex(), background.to_hex());
            if !named.contains(&colors) {
                listed.push(format!(
                    "{}: {}:1, {} on {}",
                    context.name,
                    floor(*ratio),
                    colors.0,
                    colors.1
                ));
                named.push(colors);
            }
        }
        let also = match listed.as_slice() {
            [] => String::new(),
            listed => format!("Also below in {}. ", listed.join("; ")),
        };
        let help = match passing(&known, swatches, threshold) {
            Some(passing) => {
                format!("{also}{passing} For large text, write /* contrast: 3 */ in the rule.")
            }
            None => format!(
                "{also}Use a text or background token with more contrast, or for large text write /* contrast: 3 */ in the rule."
            ),
        };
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

/// Up to three theme colors that pass in every context where the pair is
/// known: as its text on its background, or else as a background under its
/// text. Each comes with its worst ratio.
fn passing(known: &[Known], swatches: &[Swatch], threshold: f64) -> Option<String> {
    let sides = [
        (true, "Text colors that pass on this background:"),
        (false, "Backgrounds that pass under this text color:"),
    ];
    sides.into_iter().find_map(|(text_side, lead)| {
        let worst = |swatch: &Swatch| {
            let token = format!("var({})", swatch.token.variable);
            known
                .iter()
                .map(|(_, context, text, background)| {
                    let color = context.color(&token)?;
                    match text_side {
                        true => flair_color::contrast(color, *background),
                        false => flair_color::contrast(*text, color),
                    }
                })
                .try_fold(f64::INFINITY, |worst, ratio| Some(worst.min(ratio?)))
        };
        let found: Vec<String> = swatches
            .iter()
            .filter_map(|swatch| Some((swatch, worst(swatch).filter(|w| *w >= threshold)?)))
            .take(3)
            .map(|(swatch, worst)| format!("`{}` ({}:1)", swatch.token.path, floor(worst)))
            .collect();
        (!found.is_empty()).then(|| format!("{lead} {}.", found.join(", ")))
    })
}

/// Rounded down to two decimals, so a ratio just below a threshold never
/// prints as equal to it.
fn floor(ratio: f64) -> f64 {
    (ratio * 100.0).floor() / 100.0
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
        let variable = format!("var({})", token.variable);
        let colors = theme
            .iter()
            .map(|context| Some((context.scheme, context.color(&variable)?)));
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
/// where the literal is, when a name in scope there refers to it; then a
/// literal that equals the token in every scheme, unrounded, gets a fix.
pub fn literals<'a>(
    literals: impl IntoIterator<Item = (&'a str, &'a Literal)>,
    swatches: &[Swatch],
    reference: impl Fn(&str, &Literal, &Swatch) -> Option<String>,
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
                let equal = swatch.colors.iter().all(|(_, c)| *c == color);
                match reference(path, literal, swatch) {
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
