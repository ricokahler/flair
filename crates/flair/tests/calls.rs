//! SPEC 2.7: color functions in themes, layers and blocks, through the
//! public surface. Each test names the spec section it proves.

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
fn a_layer_works_out_a_call_from_what_it_sets() {
    // SPEC 2.7: a layer knows only the values it sets itself, and a call is
    // otherwise its formula; uses and affected tokens come from the formula.
    let layers = "import { t } from './theme';\n\
        export const sale = t.layer('sale', { color: { brand: '#d13438' } });\n\
        export const branded = t.layer('branded', { color: { brand: 'var(--user-brand)' } });\n";
    let output = project(&[("theme.ts", THEME), ("layers.ts", layers)]);
    assert_eq!(codes(&output.diagnostics), []);
    let rule = |name: &str| {
        let start = format!(".{name}{{");
        output
            .css
            .lines()
            .find(|l| l.starts_with(&start))
            .unwrap()
            .to_owned()
    };
    assert!(
        rule("sale")
            .contains("--color-brand-hover:var(--color-brand-hover--pin, hsla(358, 63%, 43%, 1));")
    );
    assert!(rule("sale").contains("--color-on-brand:var(--color-on-brand--pin, #fff);"));
    assert!(rule("branded").contains(
        "--color-brand-hover:var(--color-brand-hover--pin, hsl(from var(--color-brand) h s clamp(0, l - 100 * 0.08, 100) / alpha));"
    ));
    // `muted` reads neither override, so neither layer declares it again.
    assert!(!rule("sale").contains("--color-muted"));
    let sale = &output.manifest.layers[0];
    assert_eq!(sale.affected, ["color.brandHover", "color.onBrand"]);
    // The manifest shows each value as its rule declares it.
    let hover = &output.manifest.tokens[1];
    assert_eq!(
        (hover.value.as_str(), hover.derived),
        ("hsla(240, 60%, 52%, 1)", true)
    );
}

#[test]
fn a_layer_does_not_know_a_token_it_does_not_set() {
    // SPEC 2.7: a layer around this one may have changed `surface`, so a
    // call that also reads it stays a formula; one of `text` alone does not.
    let theme = "import { theme, mix, lighten } from 'flair';\n\
        export const t = theme({ text: '#111111', surface: '#ffffff', muted: mix('{text}', '{surface}', 0.5), soft: lighten('{text}', 0.5) });\n\
        export const ink = t.layer('ink', { text: '#000080', surface: 'var(--paper)' });\n";
    let output = project(&[("theme.ts", theme)]);
    let ink = output.css.lines().nth(1).unwrap();
    assert!(ink.contains(
        "--muted:var(--muted--pin, color-mix(in srgb, var(--text), var(--surface) calc(100% * 0.5)));"
    ));
    assert!(
        ink.contains("--soft:var(--soft--pin, hsla(240, 100%, 75%, 1));"),
        "{ink}"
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
fn nested_calls_and_run_time_variables() {
    // SPEC 2.7: a call of a call; a bare var() of a variable that is no
    // token is a color too, never known, so its call is a formula.
    let theme = "import { theme, darken, mix, transparentize } from 'flair';\n\
        export const t = theme({ brand: '#5b5bd6', deep: darken(mix('{brand}', '#000', 0.5), 0.1), \
        user: mix('var(--user-brand)', '#fff', 0.2), soft: transparentize(darken('var(--user-brand)', 0.1), 0.5) });\n";
    let output = project(&[("theme.ts", theme)]);
    assert_eq!(codes(&output.diagnostics), []);
    let root = output.css.lines().next().unwrap();
    assert!(root.contains("--deep:hsla(240, 40%, 20%, 1);"), "{root}");
    assert!(root.contains("--user:color-mix(in srgb, var(--user-brand), #fff calc(100% * 0.2));"));
    assert!(root.contains(
        "--soft:rgb(from hsl(from var(--user-brand) h s clamp(0, l - 100 * 0.1, 100) / alpha) r g b / clamp(0, alpha - 0.5, 1));"
    ));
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
fn color_functions_come_from_flair_or_color2k() {
    // SPEC 6.2: imported from either, renamed or through a namespace; a
    // local of the same name is no color function.
    let source = "import * as f from 'flair';\n\
        import { darken as dim } from 'color2k';\n\
        import * as c2k from 'color2k';\n\
        const t = f.theme({ a: '#5b5bd6', b: dim('{a}', 0.08), c: c2k.complement('{a}'), d: f.toHex('{a}') });\n\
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
            "hsl(from var(--a) h s clamp(0, l - 100 * 0.08, 100) / alpha)",
            "hsl(from var(--a) calc(h + 180) s l / alpha)",
            "var(--a)",
        ]
    );
    assert_eq!(codes(&a.diagnostics), [Code::F006]);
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
    // SPEC 6.5: a parenthesized string literal that keeps the line count.
    let source = "import { theme, darken, mix } from 'flair';\n\
        export const t = theme({ a: '#5b5bd6', b: darken(\n'{a}',\n0.08), c: mix('{a}', 'var(--x)', 0.5) });\n\
        export const l = t.layer('l', { a: darken('#fff', 0.1), b: darken('{a}', 0.1), c: darken(t.b, 0.1) });\n";
    let a = analyze("theme.ts", source);
    assert_eq!(
        a.code,
        "import { theme, darken, mix } from 'flair/static';\n\
         export const t = theme({ a: '#5b5bd6', b: (\"hsla(240, 60%, 52%, 1)\"\n\n), c: (\"color-mix(in srgb, var(--a), var(--x) calc(100% * 0.5))\") });\n\
         export const l = t.layer('l', { a: (\"hsla(0, 0%, 90%, 1)\"), b: (\"hsla(0, 0%, 80%, 1)\"), c: (\"hsla(0, 0%, 70%, 1)\") });\n"
    );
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
    // Opaque, in range, and read alike by CSS and color2k.
    let plain = |color: &str| {
        let read = color2k::parse_to_rgba(color);
        let in_range = read.is_some_and(|[r, g, b, a]| r.max(g).max(b) <= 255.0 && a == 1.0);
        in_range && css(color).is_some()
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
        let actual = evaluate(formula, &context).unwrap_or_else(|| panic!("{formula}"));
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
fn readable_color_is_black_or_white_for_every_8_bit_color() {
    // SPEC 2.7: the 8-bit color nearest luminance 0.179, just above it, and
    // one just below that a factor of 100000 turned gray.
    let source = "import { css, readableColor } from 'flair';\n\
        export const x = css`color: ${readableColor('var(--a)')};`;";
    let formula = analyze("x.ts", source).rules[0].text[7..]
        .trim_end_matches(';')
        .to_owned();
    for (color, expected) in [
        ("rgb(104, 117, 151)", "#000"),
        ("rgb(176, 46, 247)", "#fff"),
    ] {
        assert_eq!(color2k::readable_color(color).unwrap(), expected, "{color}");
        let variable = |_: &str| Some(color.to_owned());
        let context = Context {
            scheme: Scheme::Light,
            variable: &variable,
        };
        let hex = evaluate(&formula, &context).unwrap().to_hex();
        assert_eq!(
            hex,
            if expected == "#000" {
                "#000000"
            } else {
                "#ffffff"
            }
        );
    }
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
