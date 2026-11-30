//! `color-mix()`: CSS Color 5, section 3, interpolating as CSS Color 4,
//! section 13 describes.

use crate::eval;
use crate::math::{self, Scope};
use crate::space::{Coords, Space};
use crate::syntax::{Kind, Node};
use crate::Scheme;

/// `color-mix(in <space> [<method> hue]?, <color> <percentage>?, <color> <percentage>?)`.
pub(crate) fn color_mix(args: &[Node], scheme: Scheme) -> Option<Coords> {
    let parts: Vec<_> = args.split(|node| node.kind == Kind::Comma).collect();
    let [method, first, second] = parts.as_slice() else {
        return None;
    };
    let (space, hue) = interpolation(method)?;
    let (a, pa) = item(first, scheme)?;
    let (b, pb) = item(second, scheme)?;
    let (progress, opacity) = weights(pa, pb);
    let mixed = interpolate(a.to(space), b.to(space), progress, hue);
    let alpha = mixed.alpha.map(|alpha| alpha * opacity);
    Some(Coords { alpha, ..mixed })
}

#[derive(Clone, Copy)]
enum Hue {
    Shorter,
    Longer,
    Increasing,
    Decreasing,
}

fn interpolation(nodes: &[Node]) -> Option<(Space, Hue)> {
    let (space, hue) = match nodes {
        [word, space] if word.is("in") => (Space::named(space.ident()?)?, Hue::Shorter),
        [word, space, method, hue] if word.is("in") && hue.is("hue") => {
            let hue = match method.ident()?.to_ascii_lowercase().as_str() {
                "shorter" => Hue::Shorter,
                "longer" => Hue::Longer,
                "increasing" => Hue::Increasing,
                "decreasing" => Hue::Decreasing,
                _ => return None,
            };
            let space = Space::named(space.ident()?)?;
            // Only a polar space has a hue to interpolate.
            space.hue()?;
            (space, hue)
        }
        _ => return None,
    };
    Some((space, hue))
}

fn item(nodes: &[Node], scheme: Scheme) -> Option<(Coords, Option<f64>)> {
    let (color, percentage) = match nodes {
        [color] => (color, None),
        [a, b] => match (percentage(a), percentage(b)) {
            (None, Some(p)) => (a, Some(p)),
            (Some(p), None) => (b, Some(p)),
            _ => return None,
        },
        _ => return None,
    };
    Some((eval::color(color, scheme)?, percentage))
}

/// A mix percentage from 0% to 100%: a percentage, or a math function of
/// one, such as Flair's `calc(100% * 0.35)`, clamped to that range as CSS
/// clamps a calculation. A math function that reads without a percentage
/// is a number, which is no mix percentage.
fn percentage(node: &Node) -> Option<f64> {
    let scope = |percent| Scope {
        percent,
        keyword: &|_| None,
    };
    match node.kind {
        Kind::Percentage(p) => (0.0..=100.0).contains(&p).then_some(p),
        Kind::Function(..) if math::operand(node, &scope(None)).is_none() => {
            Some(math::operand(node, &scope(Some(100.0)))?.clamp(0.0, 100.0))
        }
        _ => None,
    }
}

/// The progress from the first color to the second and the factor for the
/// result's alpha, from the mix percentages (CSS Values 5, section 6.1). An
/// omitted percentage takes what is left of 100%. Only their ratio sets the
/// progress, and a sum under 100% leaves the rest transparent.
fn weights(a: Option<f64>, b: Option<f64>) -> (f64, f64) {
    let (a, b) = match (a, b) {
        (Some(a), Some(b)) => (a, b),
        (Some(a), None) => (a, 100.0 - a),
        (None, Some(b)) => (100.0 - b, b),
        (None, None) => (50.0, 50.0),
    };
    let progress = if a + b > 0.0 { b / (a + b) } else { 0.5 };
    (progress, ((a + b) / 100.0).min(1.0))
}

/// Interpolates two colors in one space at `progress` (0 is `a`, 1 is `b`),
/// with premultiplied alpha. A component missing in one color takes the
/// other's value; missing in both, it stays missing.
fn interpolate(a: Coords, b: Coords, progress: f64, method: Hue) -> Coords {
    let fill = |x: Option<f64>, y: Option<f64>| (x.or(y), y.or(x));
    let mut c = [0, 1, 2].map(|i| fill(a.c[i], b.c[i]));
    let (alpha_a, alpha_b) = fill(a.alpha, b.alpha);
    let hue = a.space.hue();
    if let Some((h, (Some(x), Some(y)))) = hue.map(|h| (h, c[h])) {
        let (x, y) = fix_hues(x, y, method);
        c[h] = (Some(x), Some(y));
    }
    // Lerping as x + (y - x) * t keeps equal values exact, so two opaque
    // colors mix to an alpha of exactly 1.
    let lerp = |x: Option<f64>, y: Option<f64>| x.zip(y).map(|(x, y)| x + (y - x) * progress);
    let alpha = lerp(alpha_a, alpha_b);
    let c = [0, 1, 2].map(|i| {
        let (x, y) = c[i];
        if Some(i) == hue {
            return lerp(x, y).map(|h| h.rem_euclid(360.0));
        }
        let premultiplied = lerp(
            x.map(|x| x * alpha_a.unwrap_or(1.0)),
            y.map(|y| y * alpha_b.unwrap_or(1.0)),
        )?;
        Some(match alpha {
            Some(alpha) if alpha != 0.0 => premultiplied / alpha,
            _ => premultiplied,
        })
    });
    Coords {
        space: a.space,
        c,
        alpha,
    }
}

/// Adjusts two hues in degrees so that interpolating between them follows
/// `method` (CSS Color 4, section 13.6).
fn fix_hues(x: f64, y: f64, method: Hue) -> (f64, f64) {
    let d = y - x;
    match method {
        Hue::Shorter if d > 180.0 => (x + 360.0, y),
        Hue::Shorter if d < -180.0 => (x, y + 360.0),
        Hue::Longer if 0.0 < d && d < 180.0 => (x + 360.0, y),
        Hue::Longer if -180.0 < d && d <= 0.0 => (x, y + 360.0),
        Hue::Increasing if d < 0.0 => (x, y + 360.0),
        Hue::Decreasing if d > 0.0 => (x + 360.0, y),
        _ => (x, y),
    }
}
