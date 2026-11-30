//! Evaluates one component value, after `var()` substitution, to a color:
//! hex and named colors, the color functions of CSS Color 4 with relative
//! color syntax, and `light-dark()` and `contrast-color()` of CSS Color 5.

use crate::math::{self, Scope};
use crate::space::{Coords, Space};
use crate::syntax::{Kind, Node};
use crate::{color2k, mix, named, Color, Scheme};

/// The color a whole value paints. A legacy `hsl()` that color2k reads is
/// read as color2k reads it, each channel rounded to a whole number:
/// Flair's colors come from color2k, so contrast is then the number color2k
/// gives (SPEC 7.2). Inside another function a color is read as CSS reads
/// it, so a relative color's origin keeps its own channels, as in Chromium.
pub(crate) fn paint(node: &Node, scheme: Scheme) -> Option<Coords> {
    match light_dark(node, scheme) {
        Some(side) => paint(side, scheme),
        None => color2k_hsl(node).or_else(|| color(node, scheme)),
    }
}

pub(crate) fn color(node: &Node, scheme: Scheme) -> Option<Coords> {
    if let Some(side) = light_dark(node, scheme) {
        return color(side, scheme);
    }
    match &node.kind {
        Kind::Hash(hex) => hex_color(hex),
        Kind::Ident(name) if name.eq_ignore_ascii_case("transparent") => Some(srgb([0.0; 3], 0.0)),
        Kind::Ident(name) => {
            named::rgb(name).map(|rgb| srgb(rgb.map(|b| f64::from(b) / 255.0), 1.0))
        }
        Kind::Function(name, args) => match (name.to_ascii_lowercase().as_str(), args.as_slice()) {
            ("color-mix", args) => mix::color_mix(args, scheme),
            ("contrast-color", [background]) => contrast_color(color(background, scheme)?.srgb()),
            (name, args) => function(name, args, scheme),
        },
        _ => None,
    }
}

/// The side of `light-dark(light, dark)` that `scheme` takes.
fn light_dark<'n, 'a>(node: &'n Node<'a>, scheme: Scheme) -> Option<&'n Node<'a>> {
    match &node.kind {
        Kind::Function(name, args) if name.eq_ignore_ascii_case("light-dark") => {
            match args.as_slice() {
                [light, comma, dark] if comma.kind == Kind::Comma => {
                    Some(if scheme == Scheme::Light { light } else { dark })
                }
                _ => None,
            }
        }
        _ => None,
    }
}

fn color2k_hsl(node: &Node) -> Option<Coords> {
    let Kind::Function(name, _) = node.kind else {
        return None;
    };
    if !(name.eq_ignore_ascii_case("hsl") || name.eq_ignore_ascii_case("hsla")) {
        return None;
    }
    let [r, g, b, a] = color2k::parse_to_rgba(node.text)?;
    Some(srgb([r, g, b].map(|v| v / 255.0), a.min(1.0)))
}

fn srgb(c: [f64; 3], alpha: f64) -> Coords {
    Coords {
        space: Space::Srgb,
        c: c.map(Some),
        alpha: Some(alpha),
    }
}

fn hex_color(hex: &str) -> Option<Coords> {
    let digits = hex
        .chars()
        .map(|c| c.to_digit(16))
        .collect::<Option<Vec<_>>>()?;
    let bytes: Vec<_> = match digits.len() {
        3 | 4 => digits.iter().map(|d| d * 17).collect(),
        6 | 8 => digits
            .chunks(2)
            .map(|pair| pair[0] * 16 + pair[1])
            .collect(),
        _ => return None,
    };
    let [r, g, b, a] = [0, 1, 2, 3].map(|i| bytes.get(i).map_or(1.0, |&v| f64::from(v) / 255.0));
    Some(srgb([r, g, b], a))
}

/// White or black, whichever contrasts more with `background` drawn as a
/// solid color; white on a tie.
fn contrast_color(mut background: Color) -> Option<Coords> {
    background.a = 1.0;
    let [white, black] = [1.0, 0.0].map(|v| srgb([v; 3], 1.0));
    let ratio = |text: Coords| crate::contrast(text.srgb(), background);
    Some(if ratio(white)? >= ratio(black)? {
        white
    } else {
        black
    })
}

/// One argument position of a color function.
#[derive(Clone, Copy)]
struct Channel {
    /// The keyword that names it in relative color syntax.
    name: &'static str,
    /// What 100% means, or None for a hue, which takes angles instead.
    percent: Option<f64>,
    /// The range that absolute (not relative) syntax clamps it to.
    range: (f64, f64),
}

/// A channel that absolute syntax does not clamp.
const fn free(name: &'static str, percent: f64) -> Channel {
    Channel {
        name,
        percent: Some(percent),
        range: (f64::NEG_INFINITY, f64::INFINITY),
    }
}

/// A channel that absolute syntax clamps to zero or more.
const fn positive(name: &'static str, percent: f64) -> Channel {
    Channel {
        range: (0.0, f64::INFINITY),
        ..free(name, percent)
    }
}

/// A channel that absolute syntax clamps to 0% to 100%.
const fn bounded(name: &'static str, percent: f64) -> Channel {
    Channel {
        range: (0.0, percent),
        ..free(name, percent)
    }
}

const HUE: Channel = Channel {
    name: "h",
    percent: None,
    range: (f64::NEG_INFINITY, f64::INFINITY),
};
const ALPHA: Channel = bounded("alpha", 1.0);

/// The space each color function writes in, what 1 in that space is
/// written as, and its channels (CSS Color 4 and 5).
#[rustfmt::skip]
fn signature(name: &str) -> Option<(Space, f64, [Channel; 3])> {
    Some(match name {
        "rgb" | "rgba" => (Space::Srgb, 255.0, ["r", "g", "b"].map(|name| bounded(name, 255.0))),
        "hsl" | "hsla" => (Space::Hsl, 1.0, [HUE, positive("s", 100.0), free("l", 100.0)]),
        "hwb" => (Space::Hwb, 1.0, [HUE, free("w", 100.0), free("b", 100.0)]),
        "lab" => (Space::Lab, 1.0, [bounded("l", 100.0), free("a", 125.0), free("b", 125.0)]),
        "lch" => (Space::Lch, 1.0, [bounded("l", 100.0), positive("c", 150.0), HUE]),
        "oklab" => (Space::Oklab, 1.0, [bounded("l", 1.0), free("a", 0.4), free("b", 0.4)]),
        "oklch" => (Space::Oklch, 1.0, [bounded("l", 1.0), positive("c", 0.4), HUE]),
        _ => return None,
    })
}

/// `rgb()`, `hsl()`, `hwb()`, `lab()`, `lch()`, `oklab()`, `oklch()` and
/// `color()`, in modern, legacy (comma) or relative (`from`) syntax.
fn function(name: &str, args: &[Node], scheme: Scheme) -> Option<Coords> {
    let (origin, args) = match args {
        [from, origin, rest @ ..] if from.is("from") => (Some(color(origin, scheme)?), rest),
        _ => (None, args),
    };
    let (space, scale, channels, args) = match (name, args) {
        ("color", [space, args @ ..]) => {
            let space = Space::named(space.ident()?)?;
            let names = match space {
                Space::Srgb | Space::SrgbLinear | Space::DisplayP3 => ["r", "g", "b"],
                Space::XyzD50 | Space::XyzD65 => ["x", "y", "z"],
                _ => return None,
            };
            (space, 1.0, names.map(|name| free(name, 1.0)), args)
        }
        _ => {
            let (space, scale, channels) = signature(name)?;
            (space, scale, channels, args)
        }
    };
    let comma = |node: &Node| node.kind == Kind::Comma;
    let (nodes, alpha, legacy) = match args {
        [a, b, c] => ([a, b, c], None, false),
        [a, b, c, slash, d] if slash.kind == Kind::Delim(b'/') => ([a, b, c], Some(d), false),
        [a, x, b, y, c] if comma(x) && comma(y) => ([a, b, c], None, true),
        [a, x, b, y, c, z, d] if comma(x) && comma(y) && comma(z) => ([a, b, c], Some(d), true),
        _ => return None,
    };
    if legacy && !(origin.is_none() && legacy_allows(name, &nodes, alpha)) {
        return None;
    }
    let origin = origin.map(|origin| origin.to(space));
    let keyword = |word: &str| -> Option<Option<f64>> {
        let origin = origin?;
        if word.eq_ignore_ascii_case("alpha") {
            return Some(origin.alpha);
        }
        let i = channels
            .iter()
            .position(|ch| word.eq_ignore_ascii_case(ch.name))?;
        Some(origin.c[i].map(|v| v * scale))
    };
    let absolute = origin.is_none();
    let mut c = [None; 3];
    for i in 0..3 {
        c[i] = value(nodes[i], channels[i], &keyword, absolute)?.map(|v| v / scale);
    }
    let alpha = match alpha {
        Some(node) => value(node, ALPHA, &keyword, true)?,
        None => origin.map_or(Some(1.0), |origin| origin.alpha),
    };
    Some(Coords { space, c, alpha })
}

/// The legacy comma syntax exists only for `rgb()` and `hsl()`: no `none`,
/// `rgb()` channels all numbers or all percentages, `hsl()` saturation and
/// lightness as percentages.
fn legacy_allows(name: &str, nodes: &[&Node; 3], alpha: Option<&Node>) -> bool {
    let number = |node: &&Node| matches!(node.kind, Kind::Number(_));
    let percentage = |node: &&Node| matches!(node.kind, Kind::Percentage(_));
    let no_idents = !nodes
        .iter()
        .copied()
        .chain(alpha)
        .any(|node| node.ident().is_some());
    no_idents
        && match name {
            "rgb" | "rgba" => !(nodes.iter().any(number) && nodes.iter().any(percentage)),
            "hsl" | "hsla" => !nodes[1..].iter().any(number),
            _ => false,
        }
}

/// The value of one channel argument, Some(None) when it is missing.
/// Hues come out in degrees, normalized to 0..360.
fn value(
    node: &Node,
    channel: Channel,
    keyword: &dyn Fn(&str) -> Option<Option<f64>>,
    clamp: bool,
) -> Option<Option<f64>> {
    let value = match &node.kind {
        Kind::Ident(word) if word.eq_ignore_ascii_case("none") => return Some(None),
        Kind::Ident(word) => match keyword(word)? {
            Some(value) => value,
            None => return Some(None),
        },
        Kind::Dimension(n, unit) if channel.percent.is_none() => degrees(*n, unit)?,
        Kind::Number(_) | Kind::Percentage(_) | Kind::Function(..) => math::operand(
            node,
            &Scope {
                percent: channel.percent,
                keyword,
            },
        )?,
        _ => return None,
    };
    Some(Some(match channel.percent {
        None => value.rem_euclid(360.0),
        Some(_) if clamp => value.clamp(channel.range.0, channel.range.1),
        Some(_) => value,
    }))
}

fn degrees(n: f64, unit: &str) -> Option<f64> {
    let degrees = match unit.to_ascii_lowercase().as_str() {
        "deg" => n,
        "rad" => n.to_degrees(),
        "grad" => n * 0.9,
        "turn" => n * 360.0,
        _ => return None,
    };
    degrees.is_finite().then_some(degrees)
}
