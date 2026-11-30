use std::time::{Duration, Instant};

use flair_color::{
    background, computed, contrast, distance, evaluate, literals, Color, Context, Scheme,
};

fn variable(name: &str) -> Option<String> {
    let value = match name {
        "--accent" => "oklch(0.7 0.1 200)",
        "--brand" => "#5b5bd6",
        "--brand-hover" => "color-mix(in oklch, var(--brand), black 15%)",
        "--rgb" => "255 0 0",
        "--cap" => "0.52",
        "--a" => "var(--b)",
        "--b" => "var(--a)",
        "--self" => "var(--self, red)",
        "--broken" => "var(--unknown)",
        _ => return None,
    };
    Some(value.to_string())
}

fn eval_in(scheme: Scheme, css: &str) -> Option<Color> {
    evaluate(
        css,
        &Context {
            scheme,
            variable: &variable,
        },
    )
}

fn eval(css: &str) -> Option<Color> {
    eval_in(Scheme::Light, css)
}

/// Half an 8-bit step, the tolerance for comparing colors.
const STEP: f64 = 0.5 / 255.0;

fn assert_close(input: &str, actual: Color, expected: Color) {
    let pairs = [
        (actual.r, expected.r),
        (actual.g, expected.g),
        (actual.b, expected.b),
        (actual.a, expected.a),
    ];
    let close = pairs.iter().all(|(a, e)| (a - e).abs() <= STEP);
    assert!(
        close,
        "{input}\n  actual:   {actual:?}\n  expected: {expected:?}"
    );
}

/// Each input evaluates to the color its expected CSS evaluates to.
fn assert_table(table: &[(&str, &str)]) {
    for &(input, expected) in table {
        let actual = eval(input).unwrap_or_else(|| panic!("{input} gave None"));
        let expected = eval(expected).unwrap_or_else(|| panic!("{expected} gave None"));
        assert_close(input, actual, expected);
    }
}

#[test]
fn hex_and_named_colors() {
    let table = [
        ("#f00", [255, 0, 0, 255]),
        ("#F00A", [255, 0, 0, 170]),
        ("#5b5bd6", [91, 91, 214, 255]),
        ("#FF000080", [255, 0, 0, 128]),
        ("rebeccapurple", [102, 51, 153, 255]),
        ("AliceBlue", [240, 248, 255, 255]),
        ("yellowgreen", [154, 205, 50, 255]),
        ("Transparent", [0, 0, 0, 0]),
        ("  /* brand */ #f00 /* end */ ", [255, 0, 0, 255]),
    ];
    for (input, rgba) in table {
        let [r, g, b, a] = rgba.map(|v: u8| f64::from(v) / 255.0);
        assert_close(input, eval(input).unwrap(), Color { r, g, b, a });
    }
}

#[rustfmt::skip]
const SRGB_FUNCTIONS: &[(&str, &str)] = &[
    ("rgb(255, 0, 0)", "#f00"),
    ("rgba(255, 0, 0, 0.5)", "#ff000080"),
    ("rgb(100%, 0%, 0%, 50%)", "#ff000080"),
    ("RGB(255 0 0 / 50%)", "#ff000080"),
    ("rgb(none 128 0)", "#008000"),
    ("rgb(300 -10 0)", "#f00"),
    ("rgb(calc(255 / 2) 0 0)", "rgb(127.5 0 0)"),
    ("hsl(120deg 100% 50%)", "#0f0"),
    ("hsl(120, 100%, 25%)", "rgb(0% 50% 0%)"),
    ("hsl(120 100 50)", "#0f0"),
    ("hsla(0.5turn 100% 50% / 0.5)", "#00ffff80"),
    ("hsl(200grad 100% 50%)", "#0ff"),
    ("hsl(3.14159265rad 100% 50%)", "#0ff"),
    ("hsl(-120 100% 50%)", "#00f"),
    ("hsl(480 100% 50%)", "#0f0"),
    ("hsl(0 -50% 50%)", "rgb(50% 50% 50%)"),
    ("hwb(0 0% 0%)", "#f00"),
    ("hwb(120 20% 30%)", "rgb(20% 70% 20%)"),
    ("hwb(45 40% 80%)", "rgb(33.333% 33.333% 33.333%)"),
    ("hwb(none 100% 0%)", "#fff"),
];

#[test]
fn rgb_hsl_and_hwb() {
    assert_table(SRGB_FUNCTIONS);
}

/// Published conversions of sRGB colors into each space.
#[rustfmt::skip]
const SPACES: &[(&str, &str)] = &[
    ("lab(29.2345% 39.3825 20.0664)", "#7d2329"),
    ("lab(54.29 80.82 69.91)", "#f00"),
    ("lab(54.29% 64.656% 55.928%)", "#f00"),
    ("lch(54.29% 106.84 40.85)", "#f00"),
    ("lch(29.2345% 44.2 26.99)", "#7d2329"),
    ("lab(150% 0 0)", "#fff"),
    ("oklab(62.8% 0.2249 0.1258)", "#f00"),
    ("oklab(0.628 56.2% 31.45%)", "#f00"),
    ("oklch(62.8% 0.2577 29.23)", "#f00"),
    ("oklch(0.628 0.2577 0.0812turn)", "#f00"),
    ("oklch(0.452 0.313 264.05)", "#00f"),
    ("oklch(1 0 none)", "#fff"),
    ("color(srgb 1 0 0 / 0.5)", "#ff000080"),
    ("color(srgb 100% 0% 0%)", "#f00"),
    ("color(srgb-linear 0.21404 0.21404 0.21404)", "rgb(50% 50% 50%)"),
    ("color(display-p3 0.91749 0.20029 0.13856)", "#f00"),
    ("color(xyz 0.41239 0.21264 0.01933)", "#f00"),
    ("color(xyz-d65 0.41239 0.21264 0.01933)", "#f00"),
    ("color(xyz-d50 0.43607 0.22250 0.01393)", "#f00"),
];

#[test]
fn lab_lch_oklab_oklch_and_color() {
    assert_table(SPACES);
}

#[test]
fn wide_gamut_results_stay_unclamped() {
    let p3_red = eval("color(display-p3 1 0 0)").unwrap();
    assert!(
        p3_red.r > 1.09 && p3_red.g < -0.22 && p3_red.b < -0.15,
        "{p3_red:?}"
    );
    assert_eq!(p3_red.to_hex(), "#ff0000");
}

/// The examples of CSS Color 5, section 3, and plain mixes in each space.
#[rustfmt::skip]
const MIX: &[(&str, &str)] = &[
    ("color-mix(in lch, purple 50%, plum 50%)", "rgb(68.51% 36.01% 68.29%)"),
    ("color-mix(in lch, purple, plum)", "rgb(68.51% 36.01% 68.29%)"),
    ("color-mix(in lch, plum, purple)", "rgb(68.51% 36.01% 68.29%)"),
    ("color-mix(in lch, purple 80%, plum 80%)", "rgb(68.51% 36.01% 68.29%)"),
    ("color-mix(in lch, purple 30%, plum 30%)", "rgb(68.51% 36.01% 68.29% / 0.6)"),
    ("color-mix(in lch, peru 40%, palegoldenrod)", "lch(79.7256% 40.448 84.771)"),
    ("color-mix(in lch, teal 65%, olive)", "rgb(7.7377% 52.5730% 37.3213%)"),
    ("color-mix(in oklch, teal 0%, olive 0%)", "oklch(from color-mix(in oklch, teal, olive) l c h / 0)"),
    ("color-mix(in lch, white, black)", "lch(50% 0 0)"),
    ("color-mix(in xyz, white, black)", "lch(76.07% 0 0)"),
    ("color-mix(in srgb, white, black)", "rgb(50% 50% 50%)"),
    ("color-mix(in srgb, red 25%, blue)", "rgb(25% 0% 75%)"),
    ("color-mix(in srgb, 25% red, blue 75%)", "rgb(25% 0% 75%)"),
    ("color-mix(in srgb-linear, red, blue)", "color(srgb-linear 0.5 0 0.5)"),
    ("color-mix(in oklab, red, blue)", "oklab(0.54 0.096 -0.0927)"),
    ("color-mix(in lab, white, black)", "lab(50% 0 0)"),
    ("color-mix(in hsl, red, lime)", "hsl(60 100% 50%)"),
    ("color-mix(in hwb, red, blue)", "hwb(300 0% 0%)"),
    ("color-mix(in display-p3, red, red)", "red"),
    ("color-mix(in xyz-d50, red, red)", "red"),
    ("color-mix(in oklch, var(--brand), black 15%)", "var(--brand-hover)"),
    // Flair's formula for mix() (SPEC 2.7).
    ("color-mix(in srgb, red, blue calc(100% * 0.25))", "rgb(75% 0% 25%)"),
    ("color-mix(in srgb, red, blue calc(100% * 1.5))", "blue"),
    ("color-mix(in srgb, calc(25%) red, blue)", "rgb(25% 0% 75%)"),
];

#[test]
fn color_mix() {
    assert_table(MIX);
}

/// The examples of CSS Color 4, section 13.6, each way round.
#[rustfmt::skip]
const HUE_METHODS: &[(&str, &str)] = &[
    ("color-mix(in oklch, oklch(0.6 0.24 30), oklch(0.8 0.15 90))", "oklch(0.7 0.195 60)"),
    ("color-mix(in oklch shorter hue, oklch(0.6 0.24 30), oklch(0.8 0.15 90))", "oklch(0.7 0.195 60)"),
    ("color-mix(in oklch, oklch(0.6 0.24 350), oklch(0.8 0.15 30))", "oklch(0.7 0.195 10)"),
    ("color-mix(in oklch longer hue, oklch(0.6 0.24 30), oklch(0.8 0.15 90))", "oklch(0.7 0.195 240)"),
    ("color-mix(in oklch longer hue, oklch(0.6 0.24 90), oklch(0.8 0.15 30))", "oklch(0.7 0.195 240)"),
    ("color-mix(in oklch increasing hue, oklch(0.5 0.1 30), oklch(0.7 0.1 190))", "oklch(0.6 0.1 110)"),
    ("color-mix(in oklch increasing hue, oklch(0.5 0.1 190), oklch(0.7 0.1 30))", "oklch(0.6 0.1 290)"),
    ("color-mix(in oklch decreasing hue, oklch(0.5 0.1 30), oklch(0.7 0.1 190))", "oklch(0.6 0.1 290)"),
    ("color-mix(in oklch decreasing hue, oklch(0.5 0.1 190), oklch(0.7 0.1 30))", "oklch(0.6 0.1 110)"),
    ("color-mix(in lch longer hue, lch(50% 40 10), lch(50% 40 20))", "lch(50% 40 195)"),
    ("color-mix(in hsl increasing hue, hsl(300 100% 50%), hsl(60 100% 50%))", "hsl(0 100% 50%)"),
    // Hues are normalized to 0..360 before they are fixed up.
    ("color-mix(in oklch increasing hue, oklch(0.5 0.1 400), oklch(0.5 0.1 0))", "oklch(0.5 0.1 200)"),
];

#[test]
fn color_mix_hue_methods() {
    assert_table(HUE_METHODS);
}

/// CSS Color 4, sections 13.4 and 13.5.
#[rustfmt::skip]
const MISSING: &[(&str, &str)] = &[
    // A missing hue takes the other color's hue.
    ("color-mix(in oklch, oklch(78.3% 0.108 326.5), oklch(39.2% 0.4 none))",
     "color-mix(in oklch, oklch(78.3% 0.108 326.5), oklch(39.2% 0.4 326.5))"),
    // A missing alpha takes the other color's alpha before premultiplying.
    ("color-mix(in oklch, oklch(0.783 0.108 326.5 / 0.5), oklch(0.392 0.4 0 / none))",
     "oklch(0.5875 0.254 343.25 / 0.5)"),
    // lab(50% none none) carries both chroma and hue forward as missing.
    ("color-mix(in lch, lab(50% none none), lch(70% 40 120))", "lch(60% 40 120)"),
    // An analogous component stays missing through conversion: r becomes x.
    ("color-mix(in xyz, color(srgb-linear none 0.5 0.5), color(xyz 0.4 0.2 0.1))",
     "color-mix(in xyz, color(xyz 0.4 0.393680 0.534863), color(xyz 0.4 0.2 0.1))"),
    ("color-mix(in srgb, rgb(none 10 20), rgb(100 10 20))", "rgb(100 10 20)"),
    ("color-mix(in srgb, rgb(none none none), rgb(100 10 20))", "rgb(100 10 20)"),
    ("color-mix(in srgb, rgb(none 10 20), rgb(none 30 40))", "rgb(0 20 30)"),
    // White converts with a powerless hue, so blue's hue is kept.
    ("color-mix(in oklch, white, blue)", "oklch(from blue calc((l + 1) / 2) calc(c / 2) h)"),
    ("color-mix(in lch, #808080, blue)", "lch(from blue calc((l + 53.585) / 2) calc(c / 2) h)"),
    ("color-mix(in hsl, white, blue)", "hsl(240 50% 75%)"),
    ("color-mix(in hwb, white, blue)", "hwb(240 50% 0%)"),
    // A hue written by hand counts even where it is powerless.
    ("color-mix(in oklch, oklch(0.5 0 90), oklch(0.5 0.2 30))", "oklch(0.5 0.1 60)"),
    // Premultiplied alpha: a transparent color adds no tint.
    ("color-mix(in srgb, rgb(255 0 0 / 0), blue)", "rgb(0 0 255 / 0.5)"),
    ("color-mix(in srgb, transparent, rgb(0 0 255 / 50%))", "rgb(0 0 255 / 0.25)"),
];

#[test]
fn color_mix_missing_and_powerless_components() {
    assert_table(MISSING);
}

/// The examples of CSS Color 5, section 4, and round trips through each
/// space.
#[rustfmt::skip]
const RELATIVE: &[(&str, &str)] = &[
    ("lch(from peru calc(l * 0.8) c h)", "lch(49.80256 54.0114 63.6769)"),
    ("oklab(from oklab(54.3% -22.5% -5%) calc(1.0 - l) calc(a * 0.8) b)", "oklab(0.457 -0.072 -0.02)"),
    ("oklch(from oklch(52.6% 0.115 44.6deg) l c calc(h + 90))", "oklch(0.526 0.115 134.6)"),
    ("rgb(from indianred 255 g b)", "rgb(255 92 92)"),
    ("rgb(from rgb(0 0 0 / 60%) alpha 153 153 / 0.9)", "rgb(0.6 153 153 / 0.9)"),
    ("color(from color(srgb 0 0 0 / 60%) srgb alpha 0.6 0.6 / 0.9)", "color(srgb 0.6 0.6 0.6 / 0.9)"),
    ("color(from color(display-p3 1 1 0) srgb r g calc(b + 0.5))", "rgb(100% 100% 15.37%)"),
    ("hsl(from lightseagreen calc(h + 180) s l)", "hsl(from lightseagreen calc(h - 180) s l)"),
    ("hwb(from #f00 h w calc(b + 50))", "hwb(0 0% 50%)"),
    ("rgb(from var(--brand) r g b)", "#5b5bd6"),
    ("hsl(from var(--brand) h s l)", "#5b5bd6"),
    ("hwb(from var(--brand) h w b)", "#5b5bd6"),
    ("lab(from var(--brand) l a b)", "#5b5bd6"),
    ("lch(from var(--brand) l c h)", "#5b5bd6"),
    ("oklab(from var(--brand) l a b)", "#5b5bd6"),
    ("oklch(from var(--brand) l c h)", "#5b5bd6"),
    ("color(from var(--brand) display-p3 r g b)", "#5b5bd6"),
    ("color(from var(--brand) xyz-d50 x y z)", "#5b5bd6"),
    ("rgb(from blue r g b / 80%)", "rgb(0 0 255 / 0.8)"),
    // An origin already in the space keeps its own channels, as in Chromium,
    // and through RGB a gray has hue 0 (SPEC 2.7).
    ("hsl(from hsl(180, 0%, 50%) h 100% l)", "#00ffff"),
    ("hsl(from rgb(from hsl(180, 0%, 50%) r g b / alpha) h 100% l)", "red"),
    ("oklch(from oklch(78% 0.06 75 / 0.7) l c h / calc(alpha * 2))", "oklch(78% 0.06 75)"),
    ("oklch(from oklch(0.7 0.1 200 / 0.5) l c h)", "oklch(0.7 0.1 200 / 0.5)"),
    ("oklch(from red 50% c h)", "oklch(from red 0.5 c h)"),
    ("rgb(from #000 calc(r + 300) g b)", "color(srgb 1.1765 0 0)"),
    ("oklch(from var(--accent) calc(l - 0.1) c h)", "oklch(0.6 0.1 200)"),
    ("oklch(from var(--accent) calc((l - 0.1) / 2 - c + 0.4) c h)", "oklch(0.6 0.1 200)"),
    // In math a missing component counts as zero; alone it stays missing.
    ("rgb(from rgb(none 10 20) calc(r + 5) g b)", "rgb(5 10 20)"),
    ("color-mix(in srgb, rgb(from rgb(none 10 20) r g b), rgb(100 10 20))", "rgb(100 10 20)"),
];

#[test]
fn relative_colors() {
    assert_table(RELATIVE);
}

#[rustfmt::skip]
const MIN_MAX_CLAMP: &[(&str, &str)] = &[
    ("oklch(from var(--accent) min(l, 0.52) c h)", "oklch(0.52 0.1 200)"),
    ("oklch(from var(--accent) max(l, 0.72) c h)", "oklch(0.72 0.1 200)"),
    ("oklch(from var(--accent) max(l, 0.5) c h)", "oklch(0.7 0.1 200)"),
    ("oklch(from var(--accent) clamp(0.3, l, 0.5) c h)", "oklch(0.5 0.1 200)"),
    ("oklch(from var(--accent) clamp(0.8, l, 0.9) c h)", "oklch(0.8 0.1 200)"),
    ("oklch(from var(--accent) min(l, var(--cap)) c h)", "oklch(0.52 0.1 200)"),
    ("oklch(from var(--accent) clamp(0.3, l, var(--cap)) c h)", "oklch(0.52 0.1 200)"),
    ("oklch(from var(--accent) min(calc(l * 2), 0.9, 0.95) c h)", "oklch(0.9 0.1 200)"),
    ("oklch(from var(--accent) calc(min(l, 0.6) - 0.1) c h)", "oklch(0.5 0.1 200)"),
    ("oklch(from var(--accent) max(l, 50%) c h)", "oklch(0.7 0.1 200)"),
    ("oklch(from var(--accent) l c max(h, 210))", "oklch(0.7 0.1 210)"),
    ("rgb(min(255, 300) clamp(0, -5, 255) 0)", "#f00"),
    ("rgb(0 0 0 / max(10%, 0.5))", "rgb(0 0 0 / 0.5)"),
];

#[test]
fn min_max_and_clamp() {
    assert_table(MIN_MAX_CLAMP);
    let readable = "light-dark(oklch(from var(--accent) min(l, 0.52) c h), \
                    oklch(from var(--accent) max(l, 0.72) c h))";
    let light = eval_in(Scheme::Light, readable).unwrap();
    let dark = eval_in(Scheme::Dark, readable).unwrap();
    assert_close(readable, light, eval("oklch(0.52 0.1 200)").unwrap());
    assert_close(readable, dark, eval("oklch(0.72 0.1 200)").unwrap());
}

#[rustfmt::skip]
const VARIABLES: &[(&str, &str)] = &[
    ("var(--brand)", "#5b5bd6"),
    ("var( --brand )", "#5b5bd6"),
    ("var(--brand, #fff)", "#5b5bd6"),
    ("rgb(var(--rgb))", "#f00"),
    ("rgb(var(--rgb) / 50%)", "#ff000080"),
    ("oklch(var(--cap) 0 0)", "oklch(0.52 0 0)"),
    ("var(--brand-hover)", "color-mix(in oklch, #5b5bd6, black 15%)"),
];

#[test]
fn variables() {
    assert_table(VARIABLES);
    // A computed value names no variable, and one that cannot be known is None.
    let values = computed(
        &["--brand-hover", "--a", "--broken", "--missing"],
        &variable,
    );
    let hover = values[0].as_deref().unwrap();
    assert!(!hover.contains("var("), "{hover}");
    assert_eq!(eval(hover), eval("var(--brand-hover)"));
    assert_eq!(values[1..], [None, None, None]);
    let unresolved = [
        "var(--missing)",
        "var(--missing, #fff)",
        "color-mix(in srgb, var(--brand), var(--missing, white))",
        "var(--a)",
        "var(--self)",
        "var(--self, blue)",
        "var(--broken, red)",
        "var(brand)",
        "var(--missing,)",
    ];
    for input in unresolved {
        assert_eq!(eval(input), None, "{input}");
    }
}

#[test]
fn light_dark() {
    let both = "light-dark(#fff, #111)";
    assert_eq!(eval_in(Scheme::Light, both), eval("#fff"));
    assert_eq!(eval_in(Scheme::Dark, both), eval("#111"));
    let nested = "color-mix(in srgb, light-dark(white, black), red)";
    let dark = eval("color-mix(in srgb, black, red)");
    assert_eq!(eval_in(Scheme::Dark, nested), dark);
    // Only the side the scheme picks is evaluated (SPEC 7.2).
    let one_side = "light-dark(#fff, currentcolor)";
    assert_eq!(eval_in(Scheme::Light, one_side), eval("#fff"));
    assert_eq!(eval_in(Scheme::Dark, one_side), None);
}

#[rustfmt::skip]
const CONTRAST_COLOR: &[(&str, &str)] = &[
    ("contrast-color(white)", "black"),
    ("contrast-color(yellow)", "black"),
    ("contrast-color(#767676)", "black"),
    ("contrast-color(black)", "white"),
    ("contrast-color(blue)", "white"),
    ("contrast-color(#757575)", "white"),
    ("contrast-color(rgb(0 0 0 / 10%))", "white"),
    ("contrast-color(var(--brand))", "white"),
];

#[test]
fn contrast_color() {
    assert_table(CONTRAST_COLOR);
}

#[rustfmt::skip]
const UNKNOWABLE_OR_INVALID: &[&str] = &[
    "", "currentcolor", "currentColor", "inherit", "initial", "unset", "revert", "revert-layer",
    "Canvas", "CanvasText", "linear-gradient(red, blue)", "url(red.png)", "\"red\"", "notacolor",
    "red blue", "#12345", "#ggg", "#", "rgb(1 2)", "rgb(1 2 3 4)", "rgb(1px 0 0)",
    "rgb(255 0 0) red", "rgb(r 0 0)", "hsl(10% 50% 50%)", "hsl(1px 50% 50%)",
    // Legacy syntax: mixed numbers and percentages, none, numbers in hsl().
    "rgb(255, 50%, 0)", "rgb(255 0 0, 1)", "rgb(none, 0, 0)", "hsl(120, 100, 50)",
    "color(rec2020 1 0 0)", "color(lab 50 0 0)", "alpha(from red / 0.5)",
    "rgb(from red r g)", "rgb(from red r g b, 1)", "oklch(from notacolor l c h)",
    "oklch(from red x c h)", "oklch(from red calc(l + 1px) c h)",
    "oklch(from red l c calc(h + 30deg))", "oklch(from red calc(sin(l)) c h)",
    "oklch(from red calc(l + none) c h)", "oklch(from red calc(1 / 0) c h)",
    "oklch(from red calc() c h)", "oklch(from red min() c h)", "oklch(from red clamp(0, l) c h)",
    "color-mix(red, blue)", "color-mix(in srgb, red)", "color-mix(in srgb, red, blue, lime)",
    "color-mix(in srgb, red 120%, blue)", "color-mix(in srgb, red -10%, blue)",
    "color-mix(in srgb, red calc(0.5), blue)", "color-mix(in srgb, red 10% 20%, blue)",
    "color-mix(in srgb longer hue, red, blue)", "color-mix(in rec2020, red, blue)",
    "light-dark(red)", "light-dark(notacolor, red)",
    "contrast-color(red, blue)", "contrast-color(currentcolor)",
];

#[test]
fn unknowable_or_invalid_values_give_none() {
    for input in UNKNOWABLE_OR_INVALID {
        assert_eq!(eval(input), None, "{input}");
    }
}

#[test]
fn wcag_contrast() {
    let pairs = [
        ("#000", "#fff", 21.0),
        ("#fff", "#000", 21.0),
        ("#767676", "#fff", 4.54),
        ("#777", "#fff", 4.48),
        ("#5b5bd6", "#5b5bd6", 1.0),
        ("blue", "white", 8.59),
        ("#81d9fe", "black", 13.29),
        // Translucent text is composited first: half black on white is #808080.
        ("rgb(0 0 0 / 50%)", "#fff", 3.98),
        ("rgb(0 0 0 / 0%)", "#fff", 1.0),
        // Channels outside the sRGB gamut are clamped.
        ("color(srgb 1.5 1.5 1.5)", "#000", 21.0),
        ("color(display-p3 0 0 0)", "#fff", 21.0),
    ];
    for (text, background, expected) in pairs {
        let ratio = contrast(eval(text).unwrap(), eval(background).unwrap()).unwrap();
        assert!(
            (ratio - expected).abs() < 0.005,
            "{text} on {background}: {ratio}"
        );
    }
    // SPEC 7.2: WCAG 2's own luminance weights, not CSS Color 4's XYZ.
    let red = contrast(eval("#f00").unwrap(), eval("#000").unwrap()).unwrap();
    assert!((red - (0.2126 + 0.05) / 0.05).abs() < 1e-12, "{red}");
    let translucent = eval("rgb(255 255 255 / 0.9)").unwrap();
    assert_eq!(contrast(eval("#000").unwrap(), translucent), None);
}

#[test]
fn oklab_distance() {
    let colors = [
        "red",
        "rgb(255 0 0 / 0.2)",
        "black",
        "white",
        "#5b5bd6",
        "#5c5cd6",
        "#e5484d",
    ];
    let [red, faint_red, black, white, brand, near, sale] = colors.map(|css| eval(css).unwrap());
    assert_eq!(distance(red, red), 0.0);
    assert_eq!(distance(red, faint_red), 0.0);
    assert!((distance(black, white) - 1.0).abs() < 1e-4);
    assert_eq!(distance(brand, sale), distance(sale, brand));
    assert!(distance(brand, near) < 0.01);
    assert!(distance(brand, near) < distance(brand, sale));
}

#[test]
fn hex_output() {
    let table = [
        ("#5b5bd6", "#5b5bd6"),
        ("RED", "#ff0000"),
        ("rgb(255 0 0 / 50%)", "#ff000080"),
        ("transparent", "#00000000"),
        ("color(display-p3 1 0 0)", "#ff0000"),
        ("rgb(127.4 127.6 0)", "#7f8000"),
    ];
    for (input, expected) in table {
        assert_eq!(eval(input).unwrap().to_hex(), expected, "{input}");
    }
}

/// Each value with the text and hex of every literal found in it.
#[rustfmt::skip]
const LITERALS: &[(&str, &[(&str, &str)])] = &[
    ("#ccc", &[("#ccc", "#cccccc")]),
    ("1px solid #ccc", &[("#ccc", "#cccccc")]),
    ("0 1px 2px rgb(0 0 0 / 20%)", &[("rgb(0 0 0 / 20%)", "#00000033")]),
    ("0 0 0 RED, inset 0 0 0 1px #fff", &[("RED", "#ff0000"), ("#fff", "#ffffff")]),
    ("underline dotted oklch(62.8% 0.2577 29.23)", &[("oklch(62.8% 0.2577 29.23)", "#ff0000")]),
    ("linear-gradient(to right, red, #00f 50%)", &[("red", "#ff0000"), ("#00f", "#0000ff")]),
    ("\"ünï\" #fff", &[("#fff", "#ffffff")]),
    ("transparent", &[]),
    ("currentcolor", &[]),
    ("inherit", &[]),
    ("2px solid", &[]),
    ("#ggg", &[]),
    ("var(--color-brand)", &[]),
    ("var(--x, #fff)", &[("#fff", "#ffffff")]),
    ("var(--x, var(--y, 1px solid red))", &[("red", "#ff0000")]),
    ("var(--red)", &[]),
    ("rgb(var(--r) 0 0)", &[]),
    ("color-mix(in oklch, var(--brand), black 15%)", &[]),
    ("light-dark(#fff, #000)", &[]),
    ("contrast-color(#fff)", &[]),
    ("oklch(from #fff l c h)", &[]),
    ("url(#fff) no-repeat", &[]),
    ("url(img/*.png) red", &[("red", "#ff0000")]),
    ("url(\"red.png\")", &[]),
    ("'red'", &[]),
    ("\"a\\\"b\" red", &[("red", "#ff0000")]),
];

#[test]
fn color_literals() {
    for &(value, expected) in LITERALS {
        let found: Vec<_> = literals(value)
            .into_iter()
            .map(|(range, color)| (&value[range], color.to_hex()))
            .collect();
        let expected: Vec<_> = expected
            .iter()
            .map(|&(text, hex)| (text, hex.to_string()))
            .collect();
        assert_eq!(found, expected, "{value}");
    }
}

#[test]
fn background_shorthands_paint_their_color() {
    // SPEC 7.2: a `background` with a solid color and no image is that color.
    let context = Context {
        scheme: Scheme::Light,
        variable: &variable,
    };
    let painted = |css: &str| background(css, &context);
    for css in [
        "#fff",
        "#fff no-repeat center / cover",
        "none white",
        "0 0 / 10px 50% white",
    ] {
        assert_eq!(painted(css), eval("#fff"), "{css}");
    }
    assert_eq!(painted("var(--brand) fixed"), eval("#5b5bd6"));
    for css in [
        "url(a.png) #fff",
        "linear-gradient(red, blue)",
        "#fff, #000",
        "red blue",
        "none",
        "currentcolor",
    ] {
        assert_eq!(painted(css), None, "{css}");
    }
}

/// The value of `--tN` in a chain where each token mixes the next one twice.
fn diamond(name: &str) -> Option<String> {
    let n: usize = name.strip_prefix("--t")?.parse().ok()?;
    Some(if n == 20 {
        "red".into()
    } else {
        format!("color-mix(in srgb, var(--t{}), var(--t{}))", n + 1, n + 1)
    })
}

#[test]
fn no_value_runs_away() {
    // SPEC 7.2: a value nested deeper than 64 is not evaluable, and nothing
    // takes long or exhausts the stack.
    let nested = |depth: usize| {
        format!(
            "rgb({}255{} 0 0)",
            "calc(".repeat(depth - 1),
            ")".repeat(depth - 1)
        )
    };
    let started = Instant::now();
    assert_eq!(eval(&nested(64)), eval("red"));
    assert_eq!(eval(&nested(65)), None);
    assert_eq!(eval(&nested(10_000)), None);
    assert_eq!(literals(&nested(10_000)), []);
    let sum = format!("rgb(calc(0{}) 0 0)", " + 1".repeat(10_000));
    assert_eq!(eval(&sum), eval("red"));
    let context = Context {
        scheme: Scheme::Light,
        variable: &diamond,
    };
    assert_eq!(evaluate("var(--t17)", &context), eval("red"));
    assert_eq!(evaluate("var(--t0)", &context), None);
    assert!(
        started.elapsed() < Duration::from_secs(1),
        "{:?}",
        started.elapsed()
    );
}

#[test]
fn a_chain_of_variables_is_worked_out_once() {
    // SPEC 7.2: of 10,000 variables that each use the one before, the first
    // 64 are evaluable, in whatever order they are asked for.
    let started = Instant::now();
    let chain = |name: &str| {
        let n: usize = name.strip_prefix("--c")?.parse().ok()?;
        Some(match n.checked_sub(1) {
            Some(before) => format!("calc(var(--c{before}) + 1)"),
            None => "1".into(),
        })
    };
    let names: Vec<String> = (0..10_000).map(|n| format!("--c{n}")).collect();
    let mut names: Vec<&str> = names.iter().map(String::as_str).collect();
    let forward = computed(&names, &chain);
    names.reverse();
    let mut backward = computed(&names, &chain);
    backward.reverse();
    assert_eq!(forward, backward);
    assert_eq!(forward.iter().filter(|value| value.is_some()).count(), 64);
    assert!(
        started.elapsed() < Duration::from_secs(5),
        "{:?}",
        started.elapsed()
    );
}
