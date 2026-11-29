//! `link` through its public surface. Each test names the spec section it proves.

use flair::{Analysis, Code, Options, Output, analyze, link};

fn project(files: &[(&str, &str)], options: &Options) -> Output {
    let analyses: Vec<Analysis> = files
        .iter()
        .map(|(path, source)| analyze(path, source))
        .collect();
    link(&analyses, options)
}

/// A file that only marks where its global CSS lands in the stylesheet.
fn marker(imports: &[&str], name: &str) -> String {
    let imports: String = imports.iter().map(|i| format!("import '{i}';\n")).collect();
    format!("{imports}import {{ css }} from 'flair';\ncss.global`/* {name} */`;\n")
}

fn markers(css: &str) -> Vec<&str> {
    css.lines()
        .filter_map(|line| line.strip_prefix("/* ")?.strip_suffix(" */"))
        .collect()
}

fn codes(output: &Output) -> Vec<Code> {
    output.diagnostics.iter().map(|d| d.code).collect()
}

#[test]
fn the_stylesheet_is_themes_then_layers_then_rules() {
    // SPEC 5 and 2.5, 3, 4.2: one rule per line in the runtime's format, a
    // layer before every block even when declared after one.
    let theme = "import { theme, css } from 'flair';\n\
                 css.global`:root { color-scheme: light dark; }`;\n\
                 export const t = theme({ color: { brand: '#5b5bd6', brandHover: 'color-mix(in oklch, {color.brand}, black 15%)', text: '#111' } });\n\
                 const early = css`color: ${t.color.text};`;\n\
                 export const sale = t.layer('sale', { color: { brand: '#e5484d' } });";
    let output = project(&[("theme.ts", theme)], &Options::default());
    let class = analyze("theme.ts", theme).rules[1].class.clone().unwrap();
    assert_eq!(
        output.css,
        format!(
            ":root{{--color-brand:#5b5bd6;--color-brand-hover:color-mix(in oklch, var(--color-brand), black 15%);--color-text:#111;}}\n\
             .sale{{--color-brand--pin:#e5484d;--color-brand:var(--color-brand--pin);--color-brand-hover:var(--color-brand-hover--pin, color-mix(in oklch, var(--color-brand), black 15%));}}\n\
             :root {{ color-scheme: light dark; }}\n\
             .{class}{{color: var(--color-text);}}\n"
        )
    );
    assert_eq!(codes(&output), []);
}

#[test]
fn a_file_comes_after_every_file_it_imports() {
    // SPEC 6.4: depth first from each file in ascending path order.
    let files = [
        ("z.ts", marker(&["./y"], "z")),
        ("a.ts", marker(&["./z", "./m"], "a")),
        ("y.ts", marker(&["./x"], "y")),
        ("x.ts", marker(&[], "x")),
        ("m.ts", marker(&["./x"], "m")),
    ];
    let files: Vec<_> = files.iter().map(|(p, s)| (*p, s.as_str())).collect();
    let output = project(&files, &Options::default());
    assert_eq!(markers(&output.css), ["x", "y", "z", "m", "a"]);
}

#[test]
fn the_walk_starts_at_the_files_nothing_imports() {
    // SPEC 6.4: like module evaluation, `y` visits `z` before `x`, though `x`
    // sorts first.
    let files = [
        ("x.ts", marker(&[], "x")),
        ("y.ts", marker(&["./z", "./x"], "y")),
        ("z.ts", marker(&[], "z")),
    ];
    let files: Vec<_> = files.iter().map(|(p, s)| (*p, s.as_str())).collect();
    assert_eq!(
        markers(&project(&files, &Options::default()).css),
        ["z", "x", "y"]
    );
}

#[test]
fn an_import_cycle_has_a_stable_order() {
    // SPEC 6.4: files in progress are skipped.
    let (a, b) = (marker(&["./b"], "a"), marker(&["./a"], "b"));
    let output = project(&[("b.ts", &b), ("a.ts", &a)], &Options::default());
    assert_eq!(markers(&output.css), ["b", "a"]);
}

#[test]
fn library_sources_come_first() {
    // SPEC 6.4: option `libs`.
    let (app, lib) = (
        marker(&["@acme/ui"], "app"),
        marker(&["./tokens"], "button"),
    );
    let tokens = marker(&[], "tokens");
    let files = [
        ("app.ts", app.as_str()),
        ("@acme/ui/src/button.ts", &lib),
        ("@acme/ui/src/tokens.ts", &tokens),
    ];
    let options = Options {
        libs: vec!["@acme/ui".into()],
        ..Options::default()
    };
    assert_eq!(
        markers(&project(&files, &options).css),
        ["tokens", "button", "app"]
    );
    assert_eq!(
        markers(&project(&files, &Options::default()).css),
        ["tokens", "button", "app"]
    );
    let options = Options {
        libs: vec!["zz".into()],
        ..Options::default()
    };
    let files = [("app.ts", app.as_str()), ("zz/b.ts", &tokens)];
    assert_eq!(markers(&project(&files, &options).css), ["tokens", "app"]);
}

#[test]
fn specifiers_resolve_against_analyzed_files() {
    // SPEC 6.4: relative specifiers with extension and index probing, the
    // TypeScript `.js` spelling, tsconfig paths and baseUrl. Others add no edge.
    let main = marker(
        &[
            "react",
            "@/late",
            "lib/util",
            "./src/dir",
            "./src/card.js",
            "./src/view",
            "~exact",
        ],
        "main",
    );
    let files = [
        ("main.ts", main),
        ("src/late.ts", marker(&[], "late")),
        ("src/lib/util.ts", marker(&[], "util")),
        ("src/dir/index.ts", marker(&["../card"], "index")),
        ("src/card.ts", marker(&[], "card")),
        ("src/view.vue", "<script setup lang=\"ts\">\nimport { css } from 'flair';\ncss.global`/* view */`;\n</script>\n".into()),
        ("x/exact.ts", marker(&[], "exact")),
    ];
    let files: Vec<_> = files.iter().map(|(p, s)| (*p, s.as_str())).collect();
    // `paths` targets are relative to `baseUrl`.
    let paths = [
        ("@/*".to_string(), vec!["*".into()]),
        ("~exact".to_string(), vec!["../x/exact".into()]),
    ];
    let options = Options {
        base_url: Some("src".into()),
        paths: paths.into(),
        ..Options::default()
    };
    let output = project(&files, &options);
    assert_eq!(
        markers(&output.css),
        ["late", "util", "card", "index", "view", "exact", "main"]
    );
}

#[test]
fn cascade_layer_wraps_everything() {
    // SPEC 6.4: option `cascadeLayer`.
    let options = Options {
        cascade_layer: Some("components".into()),
        ..Options::default()
    };
    let output = project(&[("a.ts", &marker(&[], "a"))], &options);
    assert_eq!(output.css, "@layer components{\n/* a */\n}\n");
}

#[test]
fn unknown_tokens_are_f001_with_the_closest_paths() {
    // SPEC 7 F001, for a reference and for a layer override, through an
    // import, a default export and a barrel's `export *`.
    let theme = "import { theme } from 'flair';\n\
                 const t = theme({ color: { brand: 'a', brandHover: 'b', text: 'c', surface: 'd' }, space: { sm: 'e' } });\n\
                 export default t;";
    let files = [
        ("theme.ts", theme),
        (
            "index.ts",
            "export { default as t } from './theme';\nexport * from './more';",
        ),
        ("more.ts", "export const unrelated = 1;"),
        (
            "card.ts",
            "import { css } from 'flair';\nimport { t } from './index';\n\
             css`color: ${t.color.brnd}; padding: ${t.space.sm};`;\n\
             export const x = t.layer('x', { color: { txt: 'z' } });",
        ),
    ];
    let output = project(&files, &Options::default());
    assert_eq!(codes(&output), [Code::F001, Code::F001]);
    let [reference, layer] = &output.diagnostics[..] else {
        unreachable!()
    };
    assert_eq!(reference.path, "card.ts");
    assert_eq!(
        reference.message,
        "`color.brnd` is not a token of this theme."
    );
    assert_eq!(
        reference.help.as_deref(),
        Some(
            "Did you mean `color.brand`, `color.text` or `color.brandHover`? Or declare `color.brnd` in the theme."
        )
    );
    assert_eq!((reference.span.start.line, layer.span.start.line), (3, 4));
    assert!(layer.message.contains("`color.txt`"));
}

#[test]
fn a_token_reference_in_a_layer_is_checked() {
    // SPEC 6.1 and F001.
    let theme = "import { theme } from 'flair';\nexport const t = theme({ color: { brand: 'a', saleBrand: 'b' } });\n\
                 t.layer('sale', { color: { brand: t.color.salesBrand } });";
    let output = project(&[("theme.ts", theme)], &Options::default());
    assert_eq!(codes(&output), [Code::F001]);
    assert!(
        output.diagnostics[0]
            .help
            .as_deref()
            .unwrap()
            .starts_with("Did you mean `color.saleBrand`")
    );
    assert!(
        output
            .css
            .contains(".sale{--color-brand--pin:var(--color-sales-brand);--color-brand:var(--color-brand--pin);}")
    );
}

#[test]
fn an_import_that_is_not_a_theme_is_f002() {
    // SPEC 4.3: an imported constant is not a token. An import from outside
    // the analyzed files cannot be checked.
    let files = [
        ("sizes.ts", "export const sizes = { sm: '4px' };"),
        (
            "card.ts",
            "import { css } from 'flair';\nimport { sizes } from './sizes';\nimport { t } from 'some-lib';\n\
             css`padding: ${sizes.sm}; color: ${t.color.brand};`;\n\
             sizes.layer('not-a-layer', {});",
        ),
    ];
    let output = project(&files, &Options::default());
    assert_eq!(codes(&output), [Code::F002]);
    assert!(
        output.diagnostics[0]
            .message
            .contains("`sizes` from \"./sizes\" is not a theme")
    );
    assert!(!output.css.contains("not-a-layer"));
}

#[test]
fn colliding_variables_are_f003() {
    // SPEC 2.2: every variable is declared once, so two paths for one
    // variable and one path in two themes are both F003.
    let theme = "import { theme } from 'flair';\ntheme({ color: { brand: 'a' }, colorBrand: 'b', other: { x: 'c' } });";
    let again = "import { theme } from 'flair';\ntheme({ color: { brand: 'override' } });";
    let output = project(&[("a.ts", theme), ("b.ts", again)], &Options::default());
    let messages: Vec<_> = output
        .diagnostics
        .iter()
        .map(|d| (d.code, d.message.as_str()))
        .collect();
    assert_eq!(
        messages,
        [
            (
                Code::F003,
                "`color.brand` and `colorBrand` both become `--color-brand`."
            ),
            (Code::F003, "`color.brand` is declared by two themes."),
        ]
    );
}

#[test]
fn the_color_scheme_belongs_to_the_theme() {
    // SPEC 2.1, 2.5, 3: `colorScheme` leads the rule and is not a token; a
    // layer may change it only when the theme has one (F001); a token that
    // uses light-dark() needs one (F008).
    let theme = "import { theme, css } from 'flair';\n\
                 export const t = theme({ ink: 'light-dark(#000, #fff)', colorScheme: 'light dark' });\n\
                 t.layer('dark', { colorScheme: 'dark' });\n\
                 css`color: ${t.colorScheme};`;";
    let bare = "import { theme } from 'flair';\nconst u = theme({ paper: 'light-dark(#fff, #000)' });\nu.layer('night', { colorScheme: 'dark' });";
    let output = project(&[("a.ts", theme), ("b.ts", bare)], &Options::default());
    let lines: Vec<_> = output.css.lines().take(4).collect();
    assert_eq!(
        lines,
        [
            ":root{color-scheme:light dark;--ink:light-dark(#000, #fff);}",
            ":root{--paper:light-dark(#fff, #000);}",
            ".dark{color-scheme:dark;--ink:var(--ink--pin, light-dark(#000, #fff));}",
            ".night{color-scheme:dark;--paper:var(--paper--pin, light-dark(#fff, #000));}",
        ]
    );
    let found: Vec<_> = output
        .diagnostics
        .iter()
        .map(|d| (d.path.as_str(), d.code, d.span.start.line))
        .collect();
    assert_eq!(
        found,
        [
            ("a.ts", Code::F001, 4),
            ("b.ts", Code::F008, 2),
            ("b.ts", Code::F001, 3)
        ]
    );
    assert_eq!(
        output.manifest.layers[0].color_scheme.as_deref(),
        Some("dark")
    );
    assert!(
        output
            .manifest
            .tokens
            .iter()
            .all(|t| t.path != "colorScheme")
    );
}

#[test]
fn duplicate_layer_names_are_f005() {
    // SPEC 3.
    let theme = "import { theme } from 'flair';\nconst t = theme({ a: '1' });\nt.layer('sale', { a: '2' });\nt.layer('sale', { a: '3' });";
    let output = project(&[("a.ts", theme)], &Options::default());
    assert_eq!(codes(&output), [Code::F005]);
    assert_eq!(output.diagnostics[0].span.start.line, 4);
}

#[test]
fn the_manifest_lists_tokens_layers_and_counts() {
    let theme = "import { theme, css } from 'flair';\n\
                 export const t = theme({ color: { brand: 'a', hover: 'mix({color.brand})', deeper: 'x var(--color-hover)', plain: 'p var(--other) var(--color-plain)' } });\n\
                 t.layer('sale', { color: { brand: 'b' } });\n\
                 css`a: 1;`; css`a: 1;`; css.global`b {}`;";
    let output = project(&[("a.ts", theme), ("b.ts", "")], &Options::default());
    let manifest = &output.manifest;
    // SPEC 2.3: a reference or a raw var(--name) of another token makes a token derived.
    let tokens: Vec<_> = manifest
        .tokens
        .iter()
        .map(|t| (t.path.as_str(), t.derived))
        .collect();
    assert_eq!(
        tokens,
        [
            ("color.brand", false),
            ("color.hover", true),
            ("color.deeper", true),
            ("color.plain", false)
        ]
    );
    assert_eq!(manifest.layers[0].name, "sale");
    assert_eq!(manifest.layers[0].overrides[0].value, "b");
    assert_eq!(manifest.layers[0].affected, ["color.hover", "color.deeper"]);
    assert_eq!((manifest.files, manifest.blocks), (2, 2));
}

#[test]
fn output_does_not_depend_on_input_order() {
    let files = [
        ("b.ts", marker(&["./a"], "b")),
        ("a.ts", "import { theme, css } from 'flair';\nconst t = theme({ x: '1' });\ncss`a: ${t.y};`;\nt.layer('l', {});".into()),
        ("c.ts", marker(&[], "c")),
    ];
    let analyses: Vec<Analysis> = files.iter().map(|(p, s)| analyze(p, s)).collect();
    let first = serde_json::to_string(&link(&analyses, &Options::default())).unwrap();
    for rotation in 1..analyses.len() {
        let mut shuffled = analyses.clone();
        shuffled.rotate_left(rotation);
        shuffled.reverse();
        assert_eq!(
            serde_json::to_string(&link(&shuffled, &Options::default())).unwrap(),
            first
        );
    }
}

#[test]
fn analyses_survive_a_json_round_trip() {
    // Front doors cache each analysis as JSON (SPEC 6.1).
    let source = "import { theme, css } from 'flair';\nconst t = theme({ x: '1' });\ncss`a: ${t.x} ${t.y};`;\nt.layer('l', { x: 2 });";
    let analysis = analyze("a.ts", source);
    let json = serde_json::to_string(&analysis).unwrap();
    let back: Analysis = serde_json::from_str(&json).unwrap();
    assert_eq!(back, analysis);
    let options: Options = serde_json::from_str(r#"{"cascadeLayer":"x","baseUrl":"."}"#).unwrap();
    assert_eq!(link(&[back], &options), link(&[analysis], &options));
}
