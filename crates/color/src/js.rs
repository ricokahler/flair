//! The JavaScript that color2k's results depend on, so the port computes
//! and writes them byte for byte: `String(number)`, `number.toFixed(digits)`,
//! `Math.round`, `Math.pow` and `String.prototype.trim`.

mod pow;

pub use pow::pow;

/// JavaScript's `String(number)`: the shortest digits that read back as the
/// number, laid out by the rules of Number::toString.
pub fn string(value: f64) -> String {
    if value == 0.0 {
        return "0".into();
    }
    if !value.is_finite() {
        return if value.is_nan() {
            "NaN"
        } else if value > 0.0 {
            "Infinity"
        } else {
            "-Infinity"
        }
        .into();
    }
    if value < 0.0 {
        return format!("-{}", string(-value));
    }
    let (digits, exponent) = shortest(value);
    let k = digits.len() as i32;
    let n = exponent + 1;
    if k <= n && n <= 21 {
        format!("{digits}{}", "0".repeat((n - k) as usize))
    } else if 0 < n && n <= 21 {
        format!("{}.{}", &digits[..n as usize], &digits[n as usize..])
    } else if -6 < n && n <= 0 {
        format!("0.{}{digits}", "0".repeat(-n as usize))
    } else {
        let sign = if n > 0 { '+' } else { '-' };
        let point = if k > 1 { "." } else { "" };
        format!(
            "{}{point}{}e{sign}{}",
            &digits[..1],
            &digits[1..],
            (n - 1).abs()
        )
    }
}

/// The shortest digits that read back as a positive `value`, and the
/// exponent of the first. Of two such digit strings equally near the value,
/// ECMAScript takes the even one, and Rust's the upper: that is a value whose
/// exact decimal has one digit more, a 5.
fn shortest(value: f64) -> (String, i32) {
    let split = |text: &str| {
        let (mantissa, exponent) = text.split_once('e').unwrap_or((text, "0"));
        let digits = mantissa.replace('.', "");
        (digits, exponent.parse::<i32>().unwrap_or_default())
    };
    let (digits, exponent) = split(&format!("{value:e}"));
    // 767 places hold every digit of any f64.
    let (exact, exact_exponent) = split(&format!("{value:.767e}"));
    let exact = exact.trim_end_matches('0');
    if exact.len() != digits.len() + 1 || !exact.ends_with('5') || exact_exponent != exponent {
        return (digits, exponent);
    }
    let lower = &exact[..digits.len()];
    let last = lower.as_bytes()[lower.len() - 1];
    let even = match last {
        b'0' | b'2' | b'4' | b'6' | b'8' => lower.to_owned(),
        b'9' => return (digits, exponent),
        _ => format!("{}{}", &lower[..lower.len() - 1], char::from(last + 1)),
    };
    let reads_back = format!("{}.{}e{exponent}", &even[..1], &even[1..]).parse() == Ok(value);
    (if reads_back { even } else { digits }, exponent)
}

/// JavaScript's `value.toFixed(digits)`: the decimal nearest the exact
/// value, a tie rounded away from zero, where Rust rounds a tie to even.
pub fn to_fixed(value: f64, digits: i32) -> String {
    let magnitude = value.abs();
    if magnitude.is_nan() || magnitude >= 1e21 {
        return string(value);
    }
    // A tie is an odd multiple of half the last place. Scaling by a power
    // of two is exact, so this finds it without rounding.
    let halves = magnitude * 2f64.powi(digits + 1);
    let tie = halves.fract() == 0.0 && halves % 2.0 == 1.0;
    let magnitude = if tie { magnitude.next_up() } else { magnitude };
    let text = format!("{magnitude:.*}", digits as usize);
    if value < 0.0 {
        format!("-{text}")
    } else {
        text
    }
}

/// JavaScript's `Math.round`: the nearest integer, a tie toward +∞.
pub fn round(value: f64) -> f64 {
    let up = value.ceil();
    if up - 0.5 > value {
        up - 1.0
    } else {
        up
    }
}

/// JavaScript's `String.prototype.trim`.
pub fn trim(text: &str) -> &str {
    text.trim_matches(is_space)
}

/// JavaScript's white space and line terminators, which `trim` removes and
/// `\s` matches. They differ from Rust's by U+FEFF (in) and U+0085 (out).
pub fn is_space(c: char) -> bool {
    (c.is_whitespace() && c != '\u{85}') || c == '\u{feff}'
}
