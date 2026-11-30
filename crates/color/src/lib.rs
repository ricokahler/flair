//! Evaluates CSS color values statically, so the Flair compiler can check
//! colors without a browser (SPEC section 7): the WCAG contrast of a text
//! color on a background in every theme context, and the nearest token to
//! a raw color literal. `color2k` is an exact port of the color functions
//! Flair derives colors with (SPEC 2.7). It knows nothing about files,
//! tokens or diagnostics.

#![forbid(unsafe_code)]

pub mod color2k;
mod eval;
pub mod js;
mod literals;
mod math;
mod mix;
mod named;
mod space;
mod syntax;
mod var;

use std::ops::Range;

use space::Space;
use syntax::Kind;
use var::Substitution;

/// A color in sRGB, gamma encoded, channels nominally 0..=1, alpha 0..=1.
/// A color from a wider space, such as `display-p3` or `oklch`, may have
/// channels outside 0..=1; they are kept unclamped.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Color {
    pub r: f64,
    pub g: f64,
    pub b: f64,
    pub a: f64,
}

/// The color scheme a value is evaluated in.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Scheme {
    Light,
    Dark,
}

/// What the evaluator may ask about its surroundings.
pub struct Context<'a> {
    /// Which side `light-dark()` takes.
    pub scheme: Scheme,
    /// The value of a custom property (`--color-brand`), or None when it is
    /// not known statically (for example set inline at run time).
    pub variable: &'a dyn Fn(&str) -> Option<String>,
}

/// The color a CSS value resolves to, or None when it cannot be known
/// statically. Never guesses.
///
/// It follows CSS Color 4 and 5: hex colors, the named colors,
/// `transparent`, `rgb()`, `rgba()`, `hsl()`, `hsla()`, `hwb()`, `lab()`,
/// `lch()`, `oklab()`, `oklch()` and `color()` (`srgb`, `srgb-linear`,
/// `display-p3`, `xyz`, `xyz-d50`, `xyz-d65`), relative color syntax with
/// `calc()`, `min()`, `max()` and `clamp()`, `color-mix()` with two colors,
/// `light-dark()` and `contrast-color()`, which picks white or black by WCAG
/// 2 contrast.
///
/// `var()` may appear anywhere and resolves through `context.variable`,
/// recursively. A variable the context does not know gives None even when
/// it has a fallback, because it may be set inline at run time. So does a
/// value that does not resolve, or a cycle of variables.
/// `currentcolor`, system colors, CSS-wide keywords, gradients, `url()` and
/// anything else also give None.
///
/// A value nested deeper than 64 functions, one whose variables nest
/// deeper than 64, and one longer than 65,536 bytes once its variables are
/// replaced are not evaluable either.
pub fn evaluate(value: &str, context: &Context) -> Option<Color> {
    let text = Substitution::new(context.variable).text(value)?;
    match syntax::parse(&text).as_slice() {
        [node] => eval::paint(node, context.scheme).map(|color| color.srgb()),
        _ => None,
    }
}

/// The color a `background` shorthand paints: its color, when it has one
/// layer and no image. Every other component must be a keyword, a number,
/// a length or a percentage, as in `#fff no-repeat center / cover`.
pub fn background(value: &str, context: &Context) -> Option<Color> {
    let text = Substitution::new(context.variable).text(value)?;
    let mut color = None;
    for node in syntax::parse(&text) {
        let other = matches!(
            node.kind,
            Kind::Ident(_)
                | Kind::Number(_)
                | Kind::Percentage(_)
                | Kind::Dimension(..)
                | Kind::Delim(b'/')
        );
        match eval::paint(&node, context.scheme) {
            Some(found) if color.is_none() => color = Some(found.srgb()),
            None if other => {}
            _ => return None,
        }
    }
    color
}

/// The computed value of each of the variables `names`: its value with
/// every `var()` replaced, as CSS does at computed-value time, so it names
/// no variable. None when `variable` does not know it or one it uses, for a
/// cycle, or past the limits of `evaluate`. Each variable is worked out
/// once, however many of the others use it.
pub fn computed(names: &[&str], variable: &dyn Fn(&str) -> Option<String>) -> Vec<Option<String>> {
    let mut substitution = Substitution::new(variable);
    names
        .iter()
        .map(|name| substitution.variable(name))
        .collect()
}

/// WCAG 2 contrast ratio (1.0..=21.0) of `text` drawn on `background`, as
/// color2k's getContrast works it out, so for two opaque colors color2k
/// reads it is the number color2k gives. Both colors are clamped to the
/// sRGB gamut first. A translucent text color is composited over the
/// background. None when the background itself is translucent.
pub fn contrast(text: Color, background: Color) -> Option<f64> {
    if background.a < 1.0 {
        return None;
    }
    let (text, background) = (text.clamped(), background.clamped().rgb());
    let drawn = [0, 1, 2].map(|i| text.rgb()[i] * text.a + background[i] * (1.0 - text.a));
    let [a, b] = [drawn, background].map(color2k::luminance);
    Some((a.max(b) + 0.05) / (a.min(b) + 0.05))
}

/// Perceptual distance between two colors: Euclidean distance in OKLab.
/// Alpha is ignored, and colors outside the sRGB gamut are measured as
/// they are.
pub fn distance(a: Color, b: Color) -> f64 {
    let [a, b] = [a, b].map(|c| space::convert(Space::Srgb, Space::Oklab, c.rgb()));
    (0..3).map(|i| (a[i] - b[i]).powi(2)).sum::<f64>().sqrt()
}

/// The color literals written directly in a declaration value (SPEC 7.1),
/// each with its byte range in `value`.
///
/// A literal is a hex color, a named color other than `transparent`, or a
/// `rgb()`, `rgba()`, `hsl()`, `hsla()`, `hwb()`, `lab()`, `lch()`,
/// `oklab()`, `oklch()` or `color()` function with no `var()` in its
/// arguments. Literals are the items of the value's space and comma
/// separated lists, including the lists inside other functions such as
/// `linear-gradient()` and a `var()` fallback, but never anything inside
/// `color-mix()`, `light-dark()`, `contrast-color()`, a relative color
/// (`from`), `url()` or a string.
///
/// A named color counts wherever its identifier stands alone as a list
/// item, whatever the property means by it, so the caller passes only the
/// values of color-bearing properties.
pub fn literals(value: &str) -> Vec<(Range<usize>, Color)> {
    literals::literals(value)
}

impl Color {
    /// `#rrggbb`, or `#rrggbbaa` when translucent, clamped to the sRGB gamut.
    pub fn to_hex(self) -> String {
        let c = self.clamped();
        let [r, g, b, a] = [c.r, c.g, c.b, c.a].map(|v| (v * 255.0).round() as u8);
        if a == u8::MAX {
            format!("#{r:02x}{g:02x}{b:02x}")
        } else {
            format!("#{r:02x}{g:02x}{b:02x}{a:02x}")
        }
    }

    fn rgb(self) -> [f64; 3] {
        [self.r, self.g, self.b]
    }

    fn clamped(self) -> Color {
        let [r, g, b, a] = [self.r, self.g, self.b, self.a].map(|v| v.clamp(0.0, 1.0));
        Color { r, g, b, a }
    }
}
