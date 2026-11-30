//! An exact port of color2k 2.2.0, Flair's color system (SPEC 2.7): the
//! same arguments, the same arithmetic in the same order, and the same
//! strings, byte for byte. Where color2k throws, a function returns None.
//! tests/color2k.rs checks every function against cases color2k wrote.

mod parse;

pub use parse::{parse_to_hsla, parse_to_rgba};

use crate::js;

/// `guard`: `value` clamped to `low..=high`, NaN as NaN, like
/// `Math.min(Math.max(low, value), high)`.
fn guard(low: f64, high: f64, value: f64) -> f64 {
    if value < low {
        low
    } else if value > high {
        high
    } else {
        value
    }
}

/// An alpha as color2k writes it: three decimals, trailing zeros dropped.
fn alpha(alpha: f64) -> String {
    let fixed = js::to_fixed(guard(0.0, 1.0, alpha), 3);
    js::string(fixed.parse().unwrap_or(f64::NAN))
}

/// `hsla(hue, saturation, lightness, alpha)`, as `hsla(240, 60%, 52%, 1)`.
pub fn hsla(hue: f64, saturation: f64, lightness: f64, alpha: f64) -> String {
    // A negative hue is rounded before 360 is added, so it can print 360.
    let wrapped = hue % 360.0;
    let hue = if wrapped < 0.0 {
        js::round(wrapped) + 360.0
    } else {
        wrapped
    };
    format!(
        "hsla({}, {}%, {}%, {})",
        js::to_fixed(hue, 0),
        js::to_fixed(guard(0.0, 100.0, saturation * 100.0), 0),
        js::to_fixed(guard(0.0, 100.0, lightness * 100.0), 0),
        self::alpha(alpha)
    )
}

/// `rgba(red, green, blue, alpha)`, as `rgba(255, 0, 0, 1)`.
pub fn rgba(red: f64, green: f64, blue: f64, alpha: f64) -> String {
    let [r, g, b] = [red, green, blue].map(|v| js::to_fixed(guard(0.0, 255.0, v), 0));
    format!("rgba({r}, {g}, {b}, {})", self::alpha(alpha))
}

/// `mix(color1, color2, weight)`, by Sass's algorithm.
pub fn mix(color1: &str, color2: &str, weight: f64) -> Option<String> {
    let normalize = |[r, g, b, a]: [f64; 4]| [r / 255.0, g / 255.0, b / 255.0, a];
    let [r1, g1, b1, a1] = normalize(parse_to_rgba(color1)?);
    let [r2, g2, b2, a2] = normalize(parse_to_rgba(color2)?);
    let alpha_delta = a2 - a1;
    let normalized_weight = weight * 2.0 - 1.0;
    let combined_weight = if normalized_weight * alpha_delta == -1.0 {
        normalized_weight
    } else {
        (normalized_weight + alpha_delta) / (1.0 + normalized_weight * alpha_delta)
    };
    let weight2 = (combined_weight + 1.0) / 2.0;
    let weight1 = 1.0 - weight2;
    let r = (r1 * weight1 + r2 * weight2) * 255.0;
    let g = (g1 * weight1 + g2 * weight2) * 255.0;
    let b = (b1 * weight1 + b2 * weight2) * 255.0;
    let a = a2 * weight + a1 * (1.0 - weight);
    Some(rgba(r, g, b, a))
}

pub fn darken(color: &str, amount: f64) -> Option<String> {
    let [h, s, l, a] = parse_to_hsla(color)?;
    Some(hsla(h, s, l - amount, a))
}

pub fn lighten(color: &str, amount: f64) -> Option<String> {
    darken(color, -amount)
}

pub fn desaturate(color: &str, amount: f64) -> Option<String> {
    let [h, s, l, a] = parse_to_hsla(color)?;
    Some(hsla(h, s - amount, l, a))
}

pub fn saturate(color: &str, amount: f64) -> Option<String> {
    desaturate(color, -amount)
}

pub fn adjust_hue(color: &str, degrees: f64) -> Option<String> {
    let [h, s, l, a] = parse_to_hsla(color)?;
    Some(hsla(h + degrees, s, l, a))
}

pub fn complement(color: &str) -> Option<String> {
    adjust_hue(color, 180.0)
}

/// `invert(color, weight)`; color2k's default weight is 1. color2k throws
/// for a weight that is not finite.
pub fn invert(color: &str, weight: f64) -> Option<String> {
    if !weight.is_finite() {
        return None;
    }
    let [red, green, blue, alpha] = parse_to_rgba(color)?;
    let amount = guard(0.0, 1.0, weight);
    let channel = |value: f64| value + (255.0 - 2.0 * value) * amount;
    Some(rgba(channel(red), channel(green), channel(blue), alpha))
}

pub fn transparentize(color: &str, amount: f64) -> Option<String> {
    let [r, g, b, a] = parse_to_rgba(color)?;
    Some(rgba(r, g, b, a - amount))
}

pub fn opacify(color: &str, amount: f64) -> Option<String> {
    transparentize(color, -amount)
}

/// `#000` or `#fff`, whichever reads better on `color`.
pub fn readable_color(color: &str) -> Option<String> {
    let black = get_luminance(color)? > 0.179;
    Some(if black { "#000" } else { "#fff" }.into())
}

pub fn to_hex(color: &str) -> Option<String> {
    let [r, g, b, a] = parse_to_rgba(color)?;
    // Every channel is a whole number, so its hex has no fraction.
    let hex = |v: f64| format!("{:02x}", guard(0.0, 255.0, v) as u8);
    let alpha = if a < 1.0 {
        hex(js::round(a * 255.0))
    } else {
        String::new()
    };
    Some(format!("#{}{}{}{alpha}", hex(r), hex(g), hex(b)))
}

pub fn to_rgba(color: &str) -> Option<String> {
    let [r, g, b, a] = parse_to_rgba(color)?;
    Some(rgba(r, g, b, a))
}

pub fn to_hsla(color: &str) -> Option<String> {
    let [h, s, l, a] = parse_to_hsla(color)?;
    Some(hsla(h, s, l, a))
}

/// WCAG 2 relative luminance from 0 to 1. Alpha is ignored.
pub fn get_luminance(color: &str) -> Option<f64> {
    if color == "transparent" {
        return Some(0.0);
    }
    let [r, g, b, _] = parse_to_rgba(color)?;
    Some(luminance([r, g, b].map(|x| x / 255.0)))
}

/// getLuminance's formula, for gamma-encoded sRGB channels from 0 to 1.
pub fn luminance([r, g, b]: [f64; 3]) -> f64 {
    let f = |channel: f64| {
        if channel <= 0.04045 {
            channel / 12.92
        } else {
            js::pow((channel + 0.055) / 1.055, 2.4)
        }
    };
    0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
}

/// The WCAG 2 contrast ratio of two colors.
pub fn get_contrast(color1: &str, color2: &str) -> Option<f64> {
    let luminance1 = get_luminance(color1)?;
    let luminance2 = get_luminance(color2)?;
    Some(if luminance1 > luminance2 {
        (luminance1 + 0.05) / (luminance2 + 0.05)
    } else {
        (luminance2 + 0.05) / (luminance1 + 0.05)
    })
}
