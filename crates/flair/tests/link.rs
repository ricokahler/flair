//! `link` through its public surface. Each test names the spec section it proves.

use flair::{Analysis, Code, Options, Output, analyze};

/// `link`, which succeeds on whatever `analyze` returns.
fn link(analyses: &[Analysis], options: &Options) -> Output {
    flair::link(analyses, options).unwrap()
}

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
    assert!(output.css.contains(
        ".sale{--color-brand--pin:var(--color-sales-brand);--color-brand:var(--color-brand--pin);}"
    ));
}

#[test]
fn an_import_that_is_not_a_theme_is_f002() {
    // SPEC 4.3: an imported constant is not a token. An import from a module
    // Flair has not read is F002 too: its variable would be a guess.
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
    assert_eq!(codes(&output), [Code::F002, Code::F002]);
    assert!(
        output.diagnostics[0]
            .message
            .contains("`sizes` from \"./sizes\" is not a theme")
    );
    let unread = &output.diagnostics[1];
    assert!(unread.message.contains("a module Flair has not read"));
    assert!(unread.help.as_deref().unwrap().contains("`libs`"));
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
    // SPEC 7: the help names the other place.
    let help = output.diagnostics[1].help.as_deref().unwrap();
    assert!(help.starts_with("The other is at a.ts:2."), "{help}");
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
    let help = output.diagnostics[0].help.as_deref().unwrap();
    assert!(help.starts_with("The other is at a.ts:3."), "{help}");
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

#[test]
fn input_that_cannot_be_linked_is_an_error() {
    // An analysis read back from JSON may name a theme it does not have, and
    // a contrast option may be no ratio: `link` says so instead of failing.
    let mut analysis = analyze(
        "a.ts",
        "import { theme } from 'flair';\nconst t = theme({ x: '1' });\nt.layer('l', {});",
    );
    analysis.layers[0].theme = flair::Origin::Theme(3);
    assert_eq!(
        flair::link(&[analysis], &Options::default()),
        Err(
            "the analysis of a.ts names theme 3, but it has only 1. Analyze the file again.".into()
        )
    );
    let options: Options = serde_json::from_str(r#"{"contrast": 0.5}"#).unwrap();
    let error = flair::link(&[], &options).unwrap_err();
    assert!(error.contains("Write a ratio from 1 to 21"), "{error}");
}

#[test]
fn a_library_is_its_own_folder_and_imports_no_project_file() {
    // SPEC 6.4: `libs` names a path, so `pkg` holds `pkg/a.ts` but not
    // `pkg-other.ts`, and an edge from a library to a project file is
    // dropped, so the project file stays after every library.
    let files = [
        ("pkg/a.ts", marker(&["../app"], "a")),
        ("pkg-other.ts", marker(&[], "other")),
        ("app.ts", marker(&["./pkg/a"], "app")),
    ];
    let files: Vec<_> = files.iter().map(|(p, s)| (*p, s.as_str())).collect();
    let options = Options {
        libs: vec!["pkg".into()],
        ..Options::default()
    };
    assert_eq!(
        markers(&project(&files, &options).css),
        ["a", "app", "other"]
    );
}

#[test]
fn the_longest_paths_prefix_wins_and_ties_go_to_the_first() {
    // SPEC 6.4: as TypeScript picks a `compilerOptions.paths` entry.
    let main = marker(&["@/box", "@/ui/button"], "main");
    let files = [
        ("main.ts", main),
        ("first/box.ts", marker(&[], "first")),
        ("second/bo.ts", marker(&[], "second")),
        ("ui/button.ts", marker(&[], "ui")),
        ("a/ui/button.ts", marker(&[], "a-ui")),
    ];
    let files: Vec<_> = files.iter().map(|(p, s)| (*p, s.as_str())).collect();
    let options: Options = serde_json::from_str(
        r#"{"paths": {"@/*": ["first/*", "a/*"], "@/*x": ["second/*"], "@/ui/*": ["ui/*"]}}"#,
    )
    .unwrap();
    assert_eq!(
        markers(&project(&files, &options).css),
        ["a-ui", "first", "ui", "main", "second"]
    );
}

#[test]
fn an_explicit_export_hides_an_export_star() {
    // SPEC 6.4: as in JavaScript, a name a module exports itself, or as
    // `export * as name`, wins over the same name from `export *`.
    let theme =
        "import { theme } from 'flair';\nexport const t = theme({ color: { brand: 'a' } });";
    let files = [
        ("theme.ts", theme),
        ("value.ts", "export const t = 1;\nexport * from './theme';"),
        (
            "space.ts",
            "export * as t from './theme';\nexport * from './theme';",
        ),
        ("star.ts", "export * from './theme';"),
        (
            "card.ts",
            "import { css } from 'flair';\nimport { t as a } from './value';\nimport { t as b } from './space';\nimport { t as c } from './star';\n\
             css`x: ${a.color.brand}; y: ${b.color.brand}; z: ${c.color.brand};`;",
        ),
    ];
    let output = project(&files, &Options::default());
    let found: Vec<_> = output
        .diagnostics
        .iter()
        .map(|d| (d.code, d.span.start.column))
        .collect();
    assert_eq!(found, [(Code::F002, 10), (Code::F002, 31)]);
}

#[test]
fn class_names_that_collide_are_f010() {
    // SPEC 6.3: two blocks whose class is one, and a layer named like a
    // block's class. These two texts hash alike in `x.ts`.
    let source = "import { css, theme } from 'flair';\n\
                  export const a = css`z-index:1234991;`;\n\
                  export const b = css`z-index:1475950;`;\n\
                  const t = theme({ x: '1' });\n\
                  t.layer('fwbx4dc38', {});";
    let output = project(&[("x.ts", source)], &Options::default());
    let found: Vec<_> = output
        .diagnostics
        .iter()
        .map(|d| (d.code, d.span.start.line, d.message.as_str()))
        .collect();
    assert_eq!(
        found,
        [
            (
                Code::F010,
                3,
                "This block and the block at x.ts:2 both get the class `fwbx4dc38`."
            ),
            (
                Code::F010,
                5,
                "The layer `fwbx4dc38` has the class of the block at x.ts:2."
            ),
        ]
    );
}

#[test]
fn paths_a_theme_or_layer_names_must_exist() {
    // SPEC 2.3, 3: a `{reference}` names a token, and an empty override group
    // names a group of the theme (F001). A layer's own problems are reported
    // once its theme is known (F006), and only then.
    let theme = "import { theme } from 'flair';\n\
                 export const t = theme({ color: { brand: 'a', hover: 'mix({color.brnd})' } });\n\
                 t.layer('sale', { color: { brand: '{color.hovr}' }, colour: {} });\n\
                 t.layer('fine', { color: {} });";
    let card = "import { t } from './theme';\nimport { maps } from './maps';\n\
                t.layer(name, { color: { brand: value } });\n\
                maps.layer('pins', { visible: true });";
    let files = [
        ("theme.ts", theme),
        ("card.ts", card),
        ("maps.ts", "export const maps = {};"),
    ];
    let output = project(&files, &Options::default());
    let found: Vec<_> = output
        .diagnostics
        .iter()
        .map(|d| (d.path.as_str(), d.code, d.span.start.line))
        .collect();
    assert_eq!(
        found,
        [
            ("card.ts", Code::F006, 3),
            ("card.ts", Code::F006, 3),
            ("theme.ts", Code::F001, 2),
            ("theme.ts", Code::F001, 3),
            ("theme.ts", Code::F001, 3),
        ]
    );
    let messages: Vec<_> = output.diagnostics[2..]
        .iter()
        .map(|d| d.message.as_str())
        .collect();
    assert_eq!(
        messages,
        [
            "`color.brnd` is not a token of this theme.",
            "`color.hovr` is not a token of this theme.",
            "`colour` is not a token of this theme.",
        ]
    );
}

#[test]
fn a_layer_call_on_an_unread_module_is_judged_by_its_shape() {
    // SPEC 6.2: whether `x` from a module Flair has not read is a theme is
    // unknown, so `x.layer()` counts when it is written like a layer, and is
    // another library's API when it is not. Neither is an error.
    let card = "import { t, map } from 'some-lib';\nimport { store } from './store';\n\
                t.layer('sale', { color: { brand: '#e5484d' } });\n\
                map.layer('pins', { data: store.items, size: compute() });";
    let files = [("card.ts", card), ("store.ts", "export const store = {};")];
    let output = project(&files, &Options::default());
    assert_eq!(codes(&output), []);
    assert_eq!(
        output.css,
        ".sale{--color-brand--pin:#e5484d;--color-brand:var(--color-brand--pin);}\n"
    );
}

#[test]
fn a_variable_with_a_fallback_or_spaces_is_a_dependency() {
    // SPEC 3: what a token uses, as the runtime reads it: var() with or
    // without a fallback and spaces, light-dark() in any letter case.
    let theme = "import { theme } from 'flair';\n\
                 export const t = theme({ colorScheme: 'Light Dark', brand: 'a', ring: 'var(--brand, red)', edge: 'var( --brand )', ink: 'LIGHT-DARK(#000, #fff)' });\n\
                 t.layer('sale', { brand: 'b' });\nt.layer('dark', { colorScheme: 'dark' });";
    let output = project(&[("theme.ts", theme)], &Options::default());
    assert_eq!(codes(&output), []);
    let affected: Vec<_> = output
        .manifest
        .layers
        .iter()
        .map(|l| l.affected.clone())
        .collect();
    assert_eq!(affected, [vec!["ring", "edge"], vec!["ink"]]);
}

#[test]
fn a_long_chain_of_re_exports_is_followed() {
    // No input exhausts the stack: 28,000 files, each re-exporting the next.
    let count = 28_000;
    let mut analyses: Vec<Analysis> = (0..count)
        .map(|i| {
            let next = format!("./f{}", i + 1);
            analyze(&format!("f{i}.ts"), &format!("export * from '{next}';"))
        })
        .collect();
    analyses.push(analyze(
        &format!("f{count}.ts"),
        "import { theme } from 'flair';\nexport const t = theme({ x: '1' });",
    ));
    analyses.push(analyze(
        "card.ts",
        "import { css } from 'flair';\nimport { t } from './f0';\ncss`a: ${t.y};`;",
    ));
    let output = link(&analyses, &Options::default());
    assert_eq!(codes(&output), [Code::F001]);
}

#[test]
fn large_inputs_take_linear_time() {
    // No quadratic scans: a 20,000-key theme whose tokens build on each
    // other, and a file of 8,000 one-line blocks, each analyze, and both
    // link, well within a generous limit.
    let keys: String = (1..20_000)
        .map(|i| format!("k{i}: 'calc({{k{}}} + 1px)', ", i - 1))
        .collect();
    let theme = format!(
        "import {{ theme }} from 'flair';\nexport const t = theme({{ k0: '0px', {keys} }});\nt.layer('big', {{ k0: '1px' }});\n"
    );
    let blocks: String = (0..8_000)
        .map(|i| format!("export const b{i} = css`padding: ${{t.k{i}}};`;\n"))
        .collect();
    let blocks =
        format!("import {{ css }} from 'flair';\nimport {{ t }} from './theme';\n{blocks}");
    let limit = std::time::Duration::from_secs(5);
    let timed = |path: &str, source: &str| {
        let started = std::time::Instant::now();
        let analysis = analyze(path, source);
        assert!(started.elapsed() < limit, "{path}: {:?}", started.elapsed());
        analysis
    };
    let analyses = [timed("theme.ts", &theme), timed("blocks.ts", &blocks)];
    assert_eq!(analyses[0].themes[0].tokens.len(), 20_000);
    assert_eq!(analyses[1].rules.len(), 8_000);
    let started = std::time::Instant::now();
    let output = link(&analyses, &Options::default());
    assert!(started.elapsed() < limit, "link: {:?}", started.elapsed());
    assert_eq!(codes(&output), []);
    assert_eq!(output.manifest.layers[0].affected.len(), 19_999);
}
