//! The port matches color2k 2.2.0 on every case in color2k/cases.tsv, which
//! color2k itself wrote (color2k/generate.mjs), and the contrast check gives
//! color2k's getContrast for the colors both read.

use flair_color::color2k::{self, *};
use flair_color::{contrast, evaluate, js, Context, Scheme};

/// Each case's function, its arguments and what color2k returned, with the
/// escapes of generate.mjs undone.
fn cases() -> Vec<Vec<String>> {
    let unescape = |field: &str| {
        let mut out = String::new();
        let mut chars = field.chars();
        while let Some(c) = chars.next() {
            out.push(match c {
                '\\' => match chars.next() {
                    Some('t') => '\t',
                    Some('n') => '\n',
                    Some('r') => '\r',
                    other => other.unwrap_or('\\'),
                },
                c => c,
            });
        }
        out
    };
    include_str!("color2k/cases.tsv")
        .lines()
        .filter(|line| !line.starts_with('#'))
        .map(|line| line.split('\t').map(unescape).collect())
        .collect()
}

fn number(text: &str) -> f64 {
    text.parse()
        .unwrap_or_else(|_| panic!("{text} is not a number"))
}

/// What the port returns for one case, written as generate.mjs writes it.
fn run(name: &str, args: &[String]) -> Option<String> {
    let n = |i: usize| number(&args[i]);
    let tuple = |values: [f64; 4]| values.map(js::string).join(" ");
    let a = args[0].as_str();
    match name {
        "parseToRgba" => parse_to_rgba(a).map(tuple),
        "parseToHsla" => parse_to_hsla(a).map(tuple),
        "toHex" => to_hex(a),
        "toRgba" => to_rgba(a),
        "toHsla" => to_hsla(a),
        "getLuminance" => get_luminance(a).map(js::string),
        "getContrast" => get_contrast(a, &args[1]).map(js::string),
        "readableColor" => readable_color(a),
        "mix" => mix(a, &args[1], n(2)),
        "darken" => darken(a, n(1)),
        "lighten" => lighten(a, n(1)),
        "saturate" => saturate(a, n(1)),
        "desaturate" => desaturate(a, n(1)),
        "transparentize" => transparentize(a, n(1)),
        "opacify" => opacify(a, n(1)),
        "adjustHue" => adjust_hue(a, n(1)),
        "complement" => complement(a),
        "invert" => invert(a, if args.len() > 1 { n(1) } else { 1.0 }),
        "hsla" => Some(color2k::hsla(n(0), n(1), n(2), n(3))),
        "rgba" => Some(color2k::rgba(n(0), n(1), n(2), n(3))),
        "String" => Some(js::string(n(0))),
        _ => panic!("no case runs {name}"),
    }
}

#[test]
fn every_case_matches_color2k() {
    let cases = cases();
    let failures: Vec<String> = cases
        .iter()
        .filter_map(|case| {
            let (name, rest) = case.split_first()?;
            let (expected, args) = rest.split_last()?;
            let actual = run(name, args).unwrap_or_else(|| "throws".into());
            (actual != *expected).then(|| format!("{name}{args:?}: {actual}, not {expected}"))
        })
        .collect();
    assert!(cases.len() > 7000);
    assert!(
        failures.is_empty(),
        "{} of {} cases differ:\n{}",
        failures.len(),
        cases.len(),
        failures.join("\n")
    );
}

/// SPEC 7.2: the contrast of two opaque colors is color2k's getContrast.
/// Each case's colors are ones that CSS and color2k read alike.
#[test]
fn contrast_is_get_contrast() {
    let none = |_: &str| None;
    let context = Context {
        scheme: Scheme::Light,
        variable: &none,
    };
    let color = |text: &str| evaluate(text, &context).unwrap_or_else(|| panic!("{text}"));
    let mut checked = 0;
    for case in cases().iter().filter(|case| case[0] == "getContrast") {
        let ratio = contrast(color(&case[1]), color(&case[2])).unwrap();
        assert_eq!(js::string(ratio), case[3], "{case:?}");
        checked += 1;
    }
    assert_eq!(checked, 300);
}
