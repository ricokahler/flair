//! SPEC 2.7: color functions in themes, layers and blocks, through the
//! public surface. Each test names the spec section it proves.

use std::time::{Duration, Instant};

use flair::{Analysis, Code, Options, Output, analyze, link};
use flair_color::{Context, Scheme, color2k, evaluate};

fn project(files: &[(&str, &str)]) -> Output {
    let analyses: Vec<Analysis> = files.iter().map(|(p, s)| analyze(p, s)).collect();
    link(&analyses, &Options::default()).unwrap()
}

fn codes(diagnostics: &[flair::Diagnostic]) -> Vec<Code> {
    diagnostics.iter().map(|d| d.code).collect()
}

/// The theme of the examples in SPEC 2.7.
const THEME: &str = "import { theme, darken, readableColor, mix } from 'flair';\n\
    export const t = theme({\n\
      colorScheme: 'light dark',\n\
      color: {\n\
        brand: '#5b5bd6',\n\
        brandHover: darken('{color.brand}', 0.08),\n\
        onBrand: readableColor('{color.brand}'),\n\
        text: 'light-dark(#18181b, #ececf1)',\n\
        surface: 'light-dark(#ffffff, #111318)',\n\
        muted: mix('{color.text}', '{color.surface}', 0.35),\n\
      },\n\
    });\n";

#[test]
fn the_theme_rule_works_out_every_call() {
    // SPEC 2.7, the examples: the theme rule knows every token.
    let output = project(&[("theme.ts", THEME)]);
    assert_eq!(codes(&output.diagnostics), []);
    let root = output.css.lines().next().unwrap();
    for declaration in [
        "--color-brand-hover:hsla(240, 60%, 52%, 1);",
        "--color-on-brand:#fff;",
        "--color-muted:light-dark(rgba(105, 105, 107, 1), rgba(159, 160, 165, 1));",
    ] {
        assert!(root.contains(declaration), "{declaration} in {root}");
    }
}

#[test]
fn a_layer_writes_every_call_as_its_formula() {
    // SPEC 2.7: a layer rule knows only literal colors, so a re-declared
    // token keeps its formula; uses and affected tokens come from it.
    let layers = "import { t } from './theme';\n\
        export const sale = t.layer('sale', { color: { brand: '#d13438' } });\n";
    let output = project(&[("theme.ts", THEME), ("layers.ts", layers)]);
    assert_eq!(codes(&output.diagnostics), []);
    let sale = output.css.lines().nth(1).unwrap();
    assert!(sale.contains(
        "--color-brand-hover:var(--color-brand-hover--pin, hsl(from rgb(from var(--color-brand) r g b / alpha) h s clamp(0, l - 100 * 0.08, 100) / alpha));"
    ), "{sale}");
    assert!(sale.contains(
        "--color-on-brand:var(--color-on-brand--pin, color(from var(--color-brand) srgb-linear"
    ));
    // `muted` reads no override, so the layer does not declare it again.
    assert!(!sale.contains("--color-muted"));
    assert_eq!(
        output.manifest.layers[0].affected,
        ["color.brandHover", "color.onBrand"]
    );
    // The manifest shows each value as its rule declares it.
    let hover = &output.manifest.tokens[1];
    assert_eq!(
        (hover.value.as_str(), hover.derived),
        ("hsla(240, 60%, 52%, 1)", true)
    );
}

#[test]
fn a_layer_knows_no_token_even_one_it_sets() {
    // SPEC 2.7: a token's value is decided on the element, where another
    // layer class may change it. On an element with both classes `y` is blue,
    // so `z` must be worked out in the browser from it, not from `a`'s red.
    let theme = "import { theme, darken } from 'flair';\n\
        const t = theme({ x: 'red', y: 'green', z: darken('{y}', 0.1) });\n\
        t.layer('a', { x: 'red', y: '{x}' });\n\
        t.layer('b', { x: 'blue' });\n";
    let output = project(&[("theme.ts", theme)]);
    let a = output.css.lines().nth(1).unwrap();
    assert_eq!(
        a,
        ".a{--x--pin:red;--x:var(--x--pin);--y--pin:var(--x);--y:var(--y--pin);--z:var(--z--pin, hsl(from rgb(from var(--y) r g b / alpha) h s clamp(0, l - 100 * 0.1, 100) / alpha));}"
    );
}

#[test]
fn light_dark_is_worked_out_once_for_each_scheme() {
    // SPEC 2.7: `light-dark(x, y)` of two known values, references too; a
    // nested light-dark() is not known.
    let theme = "import { theme, darken, toHex } from 'flair';\n\
        export const t = theme({ colorScheme: 'light dark', ink: '#000', snow: '#fff', paper: 'light-dark({snow}, {ink})', \
        deep: darken('{paper}', 0.1), nested: 'light-dark(light-dark(#fff, #000), #000)', odd: toHex('{nested}') });\n";
    let output = project(&[("theme.ts", theme)]);
    let root = output.css.lines().next().unwrap();
    assert!(
        root.contains("--deep:light-dark(hsla(0, 0%, 90%, 1), hsla(0, 0%, 0%, 1));"),
        "{root}"
    );
    assert!(root.contains("--odd:var(--nested);"), "{root}");
}

#[test]
fn a_long_chain_of_references_is_worked_out_once() {
    // SPEC 2.7: each token once, after the ones it reads, by a walk with its
    // own stack. A chain written backwards, with a call at its end and
    // without one, takes no time and no deep recursion.
    let chain = |first: &str| {
        let links: String = (1..4000)
            .map(|i| format!(", t{i}: '{{t{}}}'", i + 1))
            .collect();
        format!(
            "import {{ theme, darken }} from 'flair';\n\
             const t = theme({{ t0: {first}{links}, t4000: '#ffffff' }});\n\
             t.layer('end', {{ t4000: '#000' }});\n"
        )
    };
    let start = Instant::now();
    let called = project(&[("theme.ts", &chain("darken('{t1}', 0.1)"))]);
    assert!(called.css.starts_with(":root{--t0:hsla(0, 0%, 90%, 1);"));
    let plain = project(&[("theme.ts", &chain("'{t1}'"))]);
    assert!(plain.css.starts_with(":root{--t0:var(--t1);"));
    assert!(
        start.elapsed() < Duration::from_secs(10),
        "{:?}",
        start.elapsed()
    );
}

#[test]
fn nested_calls_and_run_time_variables() {
    // SPEC 2.7: a call of a call; a bare var() of a variable that is no
    // token is a color too, never known, so its call is a formula, which
    // reads an HSL function's color through RGB.
    let theme = "import { theme, darken, mix, transparentize } from 'flair';\n\
        export const t = theme({ brand: '#5b5bd6', deep: darken(mix('{brand}', '#000', 0.5), 0.1), \
        user: mix('var(--user-brand)', '#fff', 0.2), soft: transparentize(darken('var(--user-brand)', 0.1), 0.5) });\n";
    let output = project(&[("theme.ts", theme)]);
    assert_eq!(codes(&output.diagnostics), []);
    let root = output.css.lines().next().unwrap();
    assert!(root.contains("--deep:hsla(240, 40%, 20%, 1);"), "{root}");
    assert!(root.contains("--user:color-mix(in srgb, var(--user-brand), #fff calc(100% * 0.2));"));
    assert!(root.contains(
        "--soft:rgb(from hsl(from rgb(from var(--user-brand) r g b / alpha) h s clamp(0, l - 100 * 0.1, 100) / alpha) r g b / clamp(0, alpha - 0.5, 1));"
    ), "{root}");
}

#[test]
fn a_block_knows_only_literal_colors() {
    // SPEC 4.3: a call in a block is its formula, or color2k's result of
    // literal colors, which F101 reports as a raw color.
    let block = "import { css, transparentize, darken, rgba } from 'flair';\n\
        import { t } from './theme';\n\
        export const ring = css`outline-color: ${transparentize(t.color.brand, 0.5)};`;\n\
        export const raw = css`color: ${darken('#ffffff', 0.1)}; background: ${rgba(0, 0, 0, 0.5)};`;\n";
    let a = analyze("block.ts", block);
    assert_eq!(
        a.rules[0].text,
        "outline-color: rgb(from var(--color-brand) r g b / clamp(0, alpha - 0.5, 1));"
    );
    assert_eq!(
        a.rules[1].text,
        "color: hsla(0, 0%, 90%, 1); background: rgba(0, 0, 0, 0.5);"
    );
    let output = project(&[("theme.ts", THEME), ("block.ts", block)]);
    let literals: Vec<_> = output
        .diagnostics
        .iter()
        .filter(|d| d.code == Code::F101)
        .map(|d| &block[d.span.start.offset as usize..d.span.end.offset as usize])
        .collect();
    // A literal from a call spans its whole interpolation.
    assert_eq!(
        literals,
        ["${darken('#ffffff', 0.1)}", "${rgba(0, 0, 0, 0.5)}"]
    );
}

#[test]
fn color_functions_come_from_flair() {
    // SPEC 6.2: imported from flair, renamed or through a namespace. The
    // same names from color2k take no token, so a call of one is plain
    // JavaScript, which theme() does not take (F006), and so is a local of
    // the same name.
    let source = "import * as f from 'flair';\n\
        import { darken as dim } from 'flair';\n\
        import { darken } from 'color2k';\n\
        const t = f.theme({ a: '#5b5bd6', b: dim('{a}', 0.08), d: f.toHex('{a}') });\n\
        f.theme({ base: 'red', e: darken('{base}', 0.1) });\n\
        function local(dim) { return f.theme({ x: dim('{a}', 0.1) }); }\n";
    let a = analyze("theme.ts", source);
    let values: Vec<_> = a.themes[0]
        .tokens
        .iter()
        .map(|t| t.value.as_str())
        .collect();
    assert_eq!(
        values[1..],
        [
            "hsl(from rgb(from var(--a) r g b / alpha) h s clamp(0, l - 100 * 0.08, 100) / alpha)",
            "var(--a)",
        ]
    );
    let found: Vec<_> = a
        .diagnostics
        .iter()
        .map(|d| {
            (
                d.code,
                &source[d.span.start.offset as usize..d.span.end.offset as usize],
            )
        })
        .collect();
    assert_eq!(
        found,
        [
            (Code::F006, "darken('{base}', 0.1)"),
            (Code::F006, "dim('{a}', 0.1)")
        ]
    );
}

#[test]
fn a_call_flair_cannot_read_is_f012() {
    // SPEC 6.1 and 7: an argument that is no literal, token or call, a
    // literal color2k cannot read, or the wrong number of arguments.
    let source = "import { theme, css, darken, mix, invert } from 'flair';\n\
        const amount = 0.1;\n\
        export const t = theme({ a: '#fff', b: darken('{a}', amount), c: darken('oklch(0.6 0.2 270)', 0.1), \
        d: mix('{a}', 0.5), e: darken(t.a, 0.1), f: invert('{a}', 1e999), g: darken('{a}', 0.1) });\n\
        export const block = css`color: ${darken('{a}', 0.1)};`;\n";
    let a = analyze("theme.ts", source);
    let found: Vec<_> = a
        .diagnostics
        .iter()
        .map(|d| {
            (
                d.code,
                &source[d.span.start.offset as usize..d.span.end.offset as usize],
            )
        })
        .collect();
    assert_eq!(
        found,
        [
            (Code::F012, "amount"),
            (Code::F012, "'oklch(0.6 0.2 270)'"),
            (Code::F012, "mix('{a}', 0.5)"),
            (Code::F012, "t.a"),
            (Code::F012, "1e999"),
            (Code::F012, "'{a}'"),
        ]
    );
    assert_eq!(a.themes[0].tokens.len(), 2, "a and g");
    let help = a.diagnostics[2].help.as_deref().unwrap();
    assert!(
        help.ends_with("mix('{color.text}', '{color.surface}', 0.35)."),
        "{help}"
    );
    let block = a.diagnostics[5].help.as_deref().unwrap();
    assert!(
        block.ends_with("${darken(t.color.brand, 0.08)}."),
        "{block}"
    );
}

#[test]
fn a_layer_reports_f012_only_on_a_theme() {
    // SPEC 6.1: what is wrong with `.layer()` arguments is reported by link,
    // and only when the name leads to a theme.
    let theme = "import { theme } from 'flair';\nexport const t = theme({ a: '#fff' });\n";
    let layers = "import { darken } from 'flair';\n\
        import { t } from './theme';\n\
        import { x } from 'elsewhere';\n\
        export const one = t.layer('one', { a: darken(1, 0.1) });\n\
        export const two = x.layer('two', { a: darken(1, 0.1) });\n";
    let output = project(&[("theme.ts", theme), ("layers.ts", layers)]);
    assert_eq!(codes(&output.diagnostics), [Code::F012]);
    assert_eq!(output.diagnostics[0].span.start.line, 4);
}

#[test]
fn layer_overrides_take_calls_of_tokens() {
    // SPEC 6.1: a layer value may be a call of `t.color.x` or `'{path}'`;
    // each reference is checked like any other (F001).
    let layers = "import { darken, mix } from 'flair';\n\
        import { t } from './theme';\n\
        export const deep = t.layer('deep', { color: { brand: '#000080', brandHover: mix(t.color.brand, '{color.surface}', 0.5), text: darken('{color.missing}', 0.1) } });\n";
    let output = project(&[("theme.ts", THEME), ("layers.ts", layers)]);
    assert_eq!(codes(&output.diagnostics), [Code::F001]);
    let deep = output.css.lines().nth(1).unwrap();
    assert!(deep.contains(
        "--color-brand-hover--pin:color-mix(in srgb, var(--color-brand), var(--color-surface) calc(100% * 0.5));"
    ), "{deep}");
}

#[test]
fn the_rewrite_writes_each_call_as_its_value_in_its_rule() {
    // SPEC 6.5: a parenthesized string literal that keeps the line count:
    // color2k's result in the theme rule, the formula in a layer.
    let source = "import { theme, darken, mix } from 'flair';\n\
        export const t = theme({ a: '#5b5bd6', b: darken(\n'{a}',\n0.08), c: mix('{a}', 'var(--x)', 0.5) });\n\
        export const l = t.layer('l', { a: darken('#fff', 0.1), b: darken('{a}', 0.1) });\n";
    let a = analyze("theme.ts", source);
    assert_eq!(
        a.code,
        "import { theme, darken, mix } from 'flair/static';\n\
         export const t = theme({ a: '#5b5bd6', b: (\"hsla(240, 60%, 52%, 1)\"\n\n), c: (\"color-mix(in srgb, var(--a), var(--x) calc(100% * 0.5))\") });\n\
         export const l = t.layer('l', { a: (\"hsla(0, 0%, 90%, 1)\"), b: (\"hsl(from rgb(from var(--a) r g b / alpha) h s clamp(0, l - 100 * 0.1, 100) / alpha)\") });\n"
    );
}

#[test]
fn the_rewrite_leaves_a_layer_of_another_file_alone() {
    // SPEC 6.5: only `.layer()` on a theme declared in the same file; on an
    // import it may be another library's API.
    let source = "import { darken } from 'flair';\n\
        import { other } from 'elsewhere';\n\
        other.layer('x', { base: 'red', d: darken('var(--base)', 0.1) });\n";
    assert!(
        analyze("a.ts", source)
            .code
            .contains("d: darken('var(--base)', 0.1)")
    );
}

#[test]
fn a_call_a_repeated_key_overwrites_is_rewritten_too() {
    // SPEC 6.5: no call is left behind in theme() arguments, where it would
    // run at load time.
    let source = "import { theme, darken } from 'flair';\n\
        theme({ a: darken('#fff', 0.1), a: '#000', b: { c: darken('{a}', 0.2) }, b: '#111' });\n";
    let a = analyze("theme.ts", source);
    assert_eq!(
        a.code,
        "import { theme, darken } from 'flair/static';\n\
         theme({ a: (\"hsla(0, 0%, 90%, 1)\"), a: '#000', b: { c: (\"hsl(from rgb(from var(--a) r g b / alpha) h s clamp(0, l - 100 * 0.2, 100) / alpha)\") }, b: '#111' });\n"
    );
}

#[test]
fn the_color_scheme_is_a_plain_string() {
    // SPEC 2.1: a call there is F006.
    let source = "import { theme, darken } from 'flair';\n\
        theme({ colorScheme: darken('#fff', 0.1), a: '#fff' });\n";
    let a = analyze("theme.ts", source);
    assert_eq!(codes(&a.diagnostics), [Code::F006]);
    assert_eq!(a.themes[0].color_scheme, None);
}

#[test]
fn a_call_survives_a_json_round_trip() {
    // SPEC 6.1: front doors cache each analysis as JSON, its calls too, and
    // a function name must be one of SPEC 2.7.
    let analysis = analyze("theme.ts", THEME);
    let json = serde_json::to_string(&analysis).unwrap();
    assert!(
        json.contains(
            r#"{"function":"readableColor","colors":[{"css":"var(--color-brand)"}],"numbers":[]}"#
        ),
        "{json}"
    );
    let back: Analysis = serde_json::from_str(&json).unwrap();
    assert_eq!(back, analysis);
    let unknown = json.replace("readableColor", "readable");
    assert!(serde_json::from_str::<Analysis>(&unknown).is_err());
}

/// The color2k cases of crates/color: function, arguments, result.
fn cases() -> Vec<Vec<String>> {
    include_str!("../../color/tests/color2k/cases.tsv")
        .lines()
        .filter(|line| !line.starts_with('#') && !line.contains('\\'))
        .map(|line| line.split('\t').map(str::to_owned).collect())
        .collect()
}

#[test]
fn a_formula_computes_color2ks_color_in_the_browser() {
    // SPEC 2.7: for opaque colors the formulas give color2k's colors,
    // within color2k's rounding to whole percents and channels.
    let none = |_: &str| None;
    let css = |color: &str| {
        let context = Context {
            scheme: Scheme::Light,
            variable: &none,
        };
        evaluate(color, &context)
    };
    // Opaque, and read to the same channels by color2k and by CSS inside
    // another function, as the browser reads it: color2k rounds a color to
    // whole channels before it works on it, which the spec allows for.
    let plain = |color: &str| {
        let (Some([r, g, b, a]), Some(read)) = (
            color2k::parse_to_rgba(color),
            css(&format!("rgb(from {color} r g b)")),
        ) else {
            return false;
        };
        let alike = [(r, read.r), (g, read.g), (b, read.b)]
            .iter()
            .all(|(ours, theirs)| (ours / 255.0 - theirs).abs() < 1e-9);
        a == 1.0 && alike
    };
    let mut checked = 0;
    for case in cases() {
        let (name, args, result) = (&case[0], &case[1..case.len() - 1], &case[case.len() - 1]);
        // How many colors it takes, and how close the formula comes: color2k
        // rounds hsla() to whole degrees and percents.
        let (colors, step) = match name.as_str() {
            "mix" => (2, 1.0),
            "invert" | "toHex" | "toRgba" | "transparentize" | "opacify" => (1, 1.0),
            "readableColor" => (1, 0.0),
            "darken" | "lighten" | "saturate" | "desaturate" | "adjustHue" | "complement"
            | "toHsla" => (1, 6.0),
            _ => continue,
        };
        let weight = (name == "mix").then(|| args[2].parse::<f64>().unwrap());
        // Near luminance 0.179 either side may be picked (SPEC 2.7).
        let luminance = color2k::get_luminance(&args[0]).unwrap_or(0.0);
        if name == "readableColor" && (luminance - 0.179).abs() < 1e-4 {
            continue;
        }
        let Some(expected) = css(result) else {
            continue;
        };
        if !args[..colors].iter().all(|c| plain(c))
            || weight.is_some_and(|w| !(0.0..=1.0).contains(&w))
        {
            continue;
        }
        // Each color through a variable, so the block writes the formula.
        let names = ["--a", "--b"];
        let call: Vec<String> = names[..colors]
            .iter()
            .map(|n| format!("'var({n})'"))
            .chain(args[colors..].iter().cloned())
            .collect();
        let source = format!(
            "import {{ css, {name} }} from 'flair';\nexport const x = css`color: ${{{name}({})}};`;",
            call.join(", ")
        );
        let a = analyze("x.ts", &source);
        let formula = a.rules[0]
            .text
            .strip_prefix("color: ")
            .unwrap()
            .trim_end_matches(';');
        let variable = |v: &str| Some(args[names.iter().position(|n| *n == v)?].clone());
        let context = Context {
            scheme: Scheme::Light,
            variable: &variable,
        };
        let actual = evaluate(formula, &context).unwrap_or_else(|| panic!("{case:?}: {formula}"));
        let pairs = [
            (actual.r, expected.r, step / 255.0),
            (actual.g, expected.g, step / 255.0),
            (actual.b, expected.b, step / 255.0),
            (actual.a, expected.a, 0.0005),
        ];
        let close = pairs
            .iter()
            .all(|(a, e, tolerance)| (a - e).abs() <= tolerance + 1e-9);
        assert!(
            close,
            "{case:?}: {formula} is {actual:?}, color2k {expected:?}"
        );
        checked += 1;
    }
    assert!(checked > 1500, "{checked}");
}

#[test]
fn readable_color_picks_color2ks_side_away_from_its_threshold() {
    // SPEC 2.7: within about 0.00001 of luminance 0.179 either side may be
    // picked; at least 0.0001 away the formula is color2k's #000 or #fff.
    let source = "import { css, readableColor } from 'flair';\n\
        export const x = css`color: ${readableColor('var(--a)')};`;";
    let formula = analyze("x.ts", source).rules[0].text[7..]
        .trim_end_matches(';')
        .to_owned();
    let mut checked = 0;
    for r in (0..256).step_by(15) {
        for g in (0..256).step_by(15) {
            for b in (0..256).step_by(15) {
                let color = format!("rgb({r}, {g}, {b})");
                if (color2k::get_luminance(&color).unwrap() - 0.179).abs() < 1e-4 {
                    continue;
                }
                let variable = |_: &str| Some(color.clone());
                let context = Context {
                    scheme: Scheme::Light,
                    variable: &variable,
                };
                let hex = evaluate(&formula, &context).unwrap().to_hex();
                let expected = match color2k::readable_color(&color).unwrap().as_str() {
                    "#000" => "#000000",
                    _ => "#ffffff",
                };
                assert_eq!(hex, expected, "{color}");
                checked += 1;
            }
        }
    }
    assert!(checked > 5000, "{checked}");
}

#[test]
fn a_pair_that_uses_a_formula_is_checked() {
    // SPEC 7.2: a formula is evaluated wherever its inputs are known, so
    // only a layer that points `brand` at a run-time variable leaves the
    // pair unverified.
    let block = "import { css } from 'flair';\n\
        import { t } from './theme';\n\
        export const button = css`color: ${t.color.onBrand}; background: ${t.color.brandHover};`;\n";
    // `linked` knows no color, so brandHover and onBrand are formulas there.
    let linked = "import { t } from './theme';\n\
        export const linked = t.layer('linked', { color: { brand: t.color.text } });\n";
    let branded = "import { t } from './theme';\n\
        export const branded = t.layer('branded', { color: { brand: 'var(--user-brand)' } });\n";
    let output = project(&[
        ("theme.ts", THEME),
        ("block.ts", block),
        ("layers.ts", linked),
    ]);
    assert_eq!(codes(&output.diagnostics), []);
    assert_eq!((output.manifest.pairs, output.manifest.unverified), (1, 0));
    let output = project(&[
        ("theme.ts", THEME),
        ("block.ts", block),
        ("layers.ts", branded),
    ]);
    assert_eq!((output.manifest.pairs, output.manifest.unverified), (0, 1));
}
