//! Color function calls (SPEC 2.7): each one's formula, the CSS a browser
//! computes its color with, and its value in a rule, which is color2k's
//! result where the rule knows every color the call takes.

use std::collections::HashMap;

use flair_color::{color2k, js};

use crate::model::{Call, Function, Input, Token};

/// Each function by color2k's name, with how many colors it takes, then how
/// many numbers at least and at most.
#[rustfmt::skip]
const FUNCTIONS: [(&str, Function, usize, usize, usize); 16] = [
    ("mix", Function::Mix, 2, 1, 1),
    ("darken", Function::Darken, 1, 1, 1),
    ("lighten", Function::Lighten, 1, 1, 1),
    ("saturate", Function::Saturate, 1, 1, 1),
    ("desaturate", Function::Desaturate, 1, 1, 1),
    ("adjustHue", Function::AdjustHue, 1, 1, 1),
    ("complement", Function::Complement, 1, 0, 0),
    ("invert", Function::Invert, 1, 0, 1),
    ("transparentize", Function::Transparentize, 1, 1, 1),
    ("opacify", Function::Opacify, 1, 1, 1),
    ("readableColor", Function::ReadableColor, 1, 0, 0),
    ("toHex", Function::ToHex, 1, 0, 0),
    ("toRgba", Function::ToRgba, 1, 0, 0),
    ("toHsla", Function::ToHsla, 1, 0, 0),
    ("hsla", Function::Hsla, 0, 4, 4),
    ("rgba", Function::Rgba, 0, 4, 4),
];

impl Function {
    pub fn named(name: &str) -> Option<Function> {
        FUNCTIONS.iter().find(|f| f.0 == name).map(|f| f.1)
    }

    fn entry(self) -> &'static (&'static str, Function, usize, usize, usize) {
        FUNCTIONS
            .iter()
            .find(|f| f.1 == self)
            .unwrap_or(&FUNCTIONS[0])
    }

    pub fn name(self) -> &'static str {
        self.entry().0
    }

    /// How many colors it takes, and how many numbers at least and at most.
    pub fn arity(self) -> (usize, usize, usize) {
        let (_, _, colors, least, most) = *self.entry();
        (colors, least, most)
    }
}

/// An analysis names a function by its name in the table.
impl TryFrom<String> for Function {
    type Error = String;

    fn try_from(name: String) -> Result<Self, String> {
        Function::named(&name).ok_or_else(|| format!("`{name}` is no color function"))
    }
}

impl From<Function> for &'static str {
    fn from(function: Function) -> Self {
        function.name()
    }
}

/// color2k's result, or None where color2k throws.
pub fn apply(function: Function, colors: &[&str], numbers: &[f64]) -> Option<String> {
    let color = |i: usize| colors.get(i).copied();
    let number = |i: usize| numbers.get(i).copied();
    let (c, n) = (color(0), number(0));
    match function {
        Function::Mix => color2k::mix(c?, color(1)?, n?),
        Function::Darken => color2k::darken(c?, n?),
        Function::Lighten => color2k::lighten(c?, n?),
        Function::Saturate => color2k::saturate(c?, n?),
        Function::Desaturate => color2k::desaturate(c?, n?),
        Function::AdjustHue => color2k::adjust_hue(c?, n?),
        Function::Complement => color2k::complement(c?),
        Function::Invert => color2k::invert(c?, n?),
        Function::Transparentize => color2k::transparentize(c?, n?),
        Function::Opacify => color2k::opacify(c?, n?),
        Function::ReadableColor => color2k::readable_color(c?),
        Function::ToHex => color2k::to_hex(c?),
        Function::ToRgba => color2k::to_rgba(c?),
        Function::ToHsla => color2k::to_hsla(c?),
        Function::Hsla => Some(color2k::hsla(n?, number(1)?, number(2)?, number(3)?)),
        Function::Rgba => Some(color2k::rgba(n?, number(1)?, number(2)?, number(3)?)),
    }
}

/// Each channel is 1 below luminance 0.179 and 0 above it, so the color is
/// white or black, as color2k picks. The factor is large enough that no
/// 8-bit color lands in between: the closest one is 1.27e-8 from 0.179.
const READABLE: &str = "clamp(0, (0.179 - (0.2126 * r + 0.7152 * g + 0.0722 * b)) * 1000000000, 1)";

/// The CSS that computes a call's color in the browser (SPEC 2.7), for a
/// call `analyze` read. Numbers are written as JavaScript's `String()`.
pub fn formula(call: &Call) -> String {
    let c = |i: usize| match &call.colors[i] {
        Input::Css(color) => color.clone(),
        Input::Call(call) => formula(call),
    };
    let n = js::string(call.numbers.first().copied().unwrap_or_default());
    match call.function {
        Function::Mix => format!("color-mix(in srgb, {}, {} calc(100% * {n}))", c(0), c(1)),
        Function::Darken => format!(
            "hsl(from {} h s clamp(0, l - 100 * {n}, 100) / alpha)",
            c(0)
        ),
        Function::Lighten => format!(
            "hsl(from {} h s clamp(0, l + 100 * {n}, 100) / alpha)",
            c(0)
        ),
        Function::Saturate => format!(
            "hsl(from {} h clamp(0, s + 100 * {n}, 100) l / alpha)",
            c(0)
        ),
        Function::Desaturate => {
            format!(
                "hsl(from {} h clamp(0, s - 100 * {n}, 100) l / alpha)",
                c(0)
            )
        }
        Function::AdjustHue => format!("hsl(from {} calc(h + {n}) s l / alpha)", c(0)),
        Function::Complement => format!("hsl(from {} calc(h + 180) s l / alpha)", c(0)),
        Function::Invert => {
            // color2k clamps the weight to 0 to 1.
            let w = js::string(call.numbers[0].clamp(0.0, 1.0));
            let channel = |x: &str| format!("calc({x} + (255 - 2 * {x}) * {w})");
            let [r, g, b] = ["r", "g", "b"].map(channel);
            format!("rgb(from {} {r} {g} {b} / alpha)", c(0))
        }
        Function::Transparentize => format!("rgb(from {} r g b / clamp(0, alpha - {n}, 1))", c(0)),
        Function::Opacify => format!("rgb(from {} r g b / clamp(0, alpha + {n}, 1))", c(0)),
        Function::ReadableColor => {
            format!(
                "color(from {} srgb-linear {READABLE} {READABLE} {READABLE} / 1)",
                c(0)
            )
        }
        Function::ToHex | Function::ToRgba | Function::ToHsla => c(0),
        // A call of numbers takes no variable, so it is always its result.
        Function::Hsla | Function::Rgba => {
            apply(call.function, &[], &call.numbers).unwrap_or_default()
        }
    }
}

/// A color a rule knows: one, or one for each color scheme.
#[derive(Clone)]
enum Known {
    One(String),
    Both(String, String),
}

/// A token the rule sets that has not been worked out yet.
struct Waiting;

type Lookup<'l> = &'l dyn Fn(&str) -> Result<Option<Known>, Waiting>;

/// What one rule knows (SPEC 2.7): the colors of the tokens it sets itself.
/// That is every token in the theme rule, and only its overrides in a
/// layer, because a layer around it may have changed every other token.
pub struct Rule<'a> {
    /// The color of each token the rule sets, by variable: None when it is
    /// not known, and missing when it waits on itself in a cycle.
    known: HashMap<&'a str, Option<Known>>,
}

impl<'a> Rule<'a> {
    /// The rule that sets `tokens`. Each is worked out once the tokens it
    /// reads are, in passes rather than by recursion, so that no chain of
    /// tokens is too long. A variable set twice takes its last value.
    pub fn new(tokens: &'a [Token]) -> Self {
        let sets: HashMap<&str, &Token> = tokens.iter().map(|t| (t.variable.as_str(), t)).collect();
        let mut known: HashMap<&str, Option<Known>> = HashMap::new();
        loop {
            let before = known.len();
            for token in tokens {
                let name = token.variable.as_str();
                if known.contains_key(name) || !std::ptr::eq(sets[name], token) {
                    continue;
                }
                let lookup = |name: &str| match known.get(name) {
                    Some(color) => Ok(color.clone()),
                    None if sets.contains_key(name) => Err(Waiting),
                    None => Ok(None),
                };
                if let Ok(color) = token_color(token, &lookup) {
                    known.insert(name, color);
                }
            }
            if known.len() == before {
                return Rule { known };
            }
        }
    }

    /// The value `token` declares in this rule: color2k's result when the
    /// rule knows every color its call takes, its value otherwise.
    pub fn value(&self, token: &Token) -> String {
        let lookup = |name: &str| Ok(self.known.get(name).cloned().flatten());
        match token.call.as_ref().map(|call| call_color(call, &lookup)) {
            Some(Ok(Some(Known::One(color)))) => color,
            Some(Ok(Some(Known::Both(light, dark)))) => format!("light-dark({light}, {dark})"),
            _ => token.value.clone(),
        }
    }
}

fn token_color(token: &Token, lookup: Lookup) -> Result<Option<Known>, Waiting> {
    match &token.call {
        Some(call) => call_color(call, lookup),
        None => text_color(&token.value, lookup),
    }
}

/// A call's color: color2k's call on its colors, once for each scheme when
/// one of them is `light-dark()`. None when a color is not known, or color2k
/// throws on one.
fn call_color(call: &Call, lookup: Lookup) -> Result<Option<Known>, Waiting> {
    let mut colors = Vec::new();
    for input in &call.colors {
        colors.push(match input {
            Input::Css(color) => text_color(color, lookup)?,
            Input::Call(call) => call_color(call, lookup)?,
        });
    }
    let Some(colors) = colors.into_iter().collect::<Option<Vec<_>>>() else {
        return Ok(None);
    };
    let side = |dark: bool| {
        let colors: Vec<&str> = colors
            .iter()
            .map(|color| match color {
                Known::One(color) => color,
                Known::Both(light, _) if !dark => light,
                Known::Both(_, dark) => dark,
            })
            .map(String::as_str)
            .collect();
        apply(call.function, &colors, &call.numbers)
    };
    Ok(if colors.iter().all(|c| matches!(c, Known::One(_))) {
        side(false).map(Known::One)
    } else {
        side(false)
            .zip(side(true))
            .map(|(light, dark)| Known::Both(light, dark))
    })
}

/// The color of a token's value or of a color as CSS: a reference is its
/// token's color, `light-dark()` of two colors is both, and anything else is
/// itself, for color2k to read.
fn text_color(value: &str, lookup: Lookup) -> Result<Option<Known>, Waiting> {
    if let Some(name) = bare_var(value) {
        return lookup(name);
    }
    let Some((light, dark)) = light_dark(value) else {
        return Ok(Some(Known::One(value.to_owned())));
    };
    let (light, dark) = (
        text_color(js::trim(light), lookup)?,
        text_color(js::trim(dark), lookup)?,
    );
    Ok(match (light, dark) {
        (Some(Known::One(light)), Some(Known::One(dark))) => Some(Known::Both(light, dark)),
        _ => None,
    })
}

/// The variable of a bare `var(--name)`, with no fallback and nothing
/// around it, as JavaScript's /^var\((--[\w-]+)\)$/ reads it.
pub fn bare_var(value: &str) -> Option<&str> {
    let name = value.strip_prefix("var(")?.strip_suffix(')')?;
    let valid = name.len() > 2
        && name.starts_with("--")
        && name
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-');
    valid.then_some(name)
}

/// The two sides of `light-dark(x, y)`, in any letter case, each with no
/// comma outside one level of parentheses, which is all a color color2k
/// reads or a `var()` can have.
fn light_dark(value: &str) -> Option<(&str, &str)> {
    let head = value.get(..11)?;
    let inner = value[11..].strip_suffix(')')?;
    if !head.eq_ignore_ascii_case("light-dark(") {
        return None;
    }
    let (mut open, mut comma) = (false, None);
    for (i, byte) in inner.bytes().enumerate() {
        match byte {
            b'(' if !open => open = true,
            b')' if open => open = false,
            b'(' | b')' => return None,
            b',' if !open && comma.is_none() => comma = Some(i),
            b',' if !open => return None,
            _ => {}
        }
    }
    let (light, dark) = inner.split_at(comma?);
    let dark = &dark[1..];
    (!open && !light.is_empty() && !dark.is_empty()).then_some((light, dark))
}
