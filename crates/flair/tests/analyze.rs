//! `analyze` through its public surface. Each test names the spec section it proves.

use flair::{Analysis, Binding, Code, Origin, analyze};

fn codes(analysis: &Analysis) -> Vec<Code> {
    analysis.diagnostics.iter().map(|d| d.code).collect()
}

fn tokens(analysis: &Analysis) -> Vec<(&str, &str, &str)> {
    let theme = &analysis.themes[0];
    theme
        .tokens
        .iter()
        .map(|t| (t.path.as_str(), t.variable.as_str(), t.value.as_str()))
        .collect()
}

fn texts(analysis: &Analysis) -> Vec<&str> {
    analysis.rules.iter().map(|r| r.text.as_str()).collect()
}

#[test]
fn tokens_follow_javascript_property_order() {
    // SPEC 2.4: array indexes first in numeric order, then insertion order;
    // a repeated key keeps its first place and takes its last value.
    let a = analyze(
        "theme.ts",
        "import { theme } from 'flair';\n\
         theme({ b: { lg: '3', 10: '2', 2: '1', '01': '0', 4294967295: 'x', 4294967294: 'y' }, a: '1', b2: '2', a: '3' });",
    );
    let paths: Vec<_> = tokens(&a).iter().map(|t| t.0).collect();
    assert_eq!(
        paths,
        [
            "b.2",
            "b.10",
            "b.4294967294",
            "b.lg",
            "b.01",
            "b.4294967295",
            "a",
            "b2"
        ]
    );
    assert_eq!(tokens(&a)[6].2, "3");
}

#[test]
fn variable_names_split_camel_case() {
    // SPEC 2.2, the table.
    let a = analyze(
        "theme.ts",
        "import { theme } from 'flair';\n\
         theme({ color: { brand: 'a', brandHover: 'b', onBrand: 'c' }, space: { 2: 'd' }, font: { sizeXL: 'e' }, radius: 'f', a1B2C: 'g' });",
    );
    let variables: Vec<_> = tokens(&a).iter().map(|t| t.1).collect();
    assert_eq!(
        variables,
        [
            "--color-brand",
            "--color-brand-hover",
            "--color-on-brand",
            "--space-2",
            "--font-size-xl",
            "--radius",
            "--a1-b2-c"
        ]
    );
}

#[test]
fn values_are_strings_with_references_resolved() {
    // SPEC 2.3: String(value), trimmed, `{path}` becomes var(--path).
    let a = analyze(
        "theme.ts",
        "import { theme } from 'flair';\n\
         theme({ a: '  #fff\\n', b: 'color-mix(in oklch, {color.brandHover}, {{x}} {no-match})', c: `plain`,\n\
         d: 1.5, e: 600, f: -1, g: 1e21, h: 0.000001, i: 1e-7, j: 0x10 });",
    );
    let values: Vec<_> = tokens(&a).iter().map(|t| t.2).collect();
    assert_eq!(
        values,
        [
            "#fff",
            "color-mix(in oklch, var(--color-brand-hover), {var(--x)} {no-match})",
            "plain",
            "1.5",
            "600",
            "-1",
            "1e+21",
            "0.000001",
            "1e-7",
            "16"
        ]
    );
}

#[test]
fn theme_arguments_must_be_static() {
    // SPEC 6.1 and 2.1: F006 for anything that is not a literal or a bad
    // key, F007 for the reserved top-level key `layer`.
    let a = analyze(
        "theme.ts",
        "import { theme } from 'flair';\n\
         const brand = '#fff';\n\
         theme({ ok: 'x', a: brand, b: `x${brand}`, ...rest, ['c']: 'y', 'bad-key': 'z', layer: 'w', nested: { layer: 'fine' } });\n\
         theme(tokens);",
    );
    let f007 = a.diagnostics.iter().position(|d| d.code == Code::F007);
    assert_eq!(f007, Some(4));
    assert_eq!(codes(&a).iter().filter(|c| **c == Code::F006).count(), 5);
    let paths: Vec<_> = tokens(&a).iter().map(|t| t.0).collect();
    assert_eq!(paths, ["ok", "c", "nested.layer"]);
    assert_eq!(a.themes.len(), 1);
}

#[test]
fn layers_record_their_theme_and_overrides() {
    // SPEC 3 and 6.2: `X.layer('name', { ... })` where X is a theme binding.
    let a = analyze(
        "theme.ts",
        "import { theme } from 'flair';\n\
         import * as ns from './other';\n\
         import { u } from './other';\n\
         export const t = theme({ color: { brand: 'a' } });\n\
         export const sale = t.layer('sale', { color: { brand: '{color.brand}' } });\n\
         ns.t.layer('other', { x: 'y' });\n\
         u.layer('maps', { visible: true });\n\
         t.layer('bad name', {});\n\
         t.layer(name, {});",
    );
    let layers: Vec<_> = a
        .layers
        .iter()
        .map(|l| (l.name.as_str(), &l.theme))
        .collect();
    let other = Origin::Import {
        from: "./other".into(),
        name: "t".into(),
    };
    assert_eq!(layers, [("sale", &Origin::Theme(0)), ("other", &other)]);
    assert_eq!(a.layers[0].overrides[0].value, "var(--color-brand)");
    // Only a local theme's layers are held to the rules: `u.layer` may be
    // another library's API.
    assert_eq!(codes(&a), [Code::F006, Code::F006]);
}

#[test]
fn layer_overrides_may_refer_to_tokens() {
    // SPEC 6.1: a token reference, or a template literal of token references,
    // in a layer's overrides. A theme stays strictly literal.
    let a = analyze(
        "theme.ts",
        "import { theme } from 'flair';\n\
         import { u } from './other';\n\
         export const t = theme({ color: { brand: 'a', saleBrand: 'b' }, bad: t.color.brand });\n\
         t.layer('sale', { color: { brand: t.color.saleBrand } });\n\
         t.layer('mix', { color: { brand: `color-mix(in oklch, ${t.color.saleBrand}, ${u.x} 20%)` } });\n\
         t.layer('runtime', { color: { brand: someValue, saleBrand: `x ${n}` } });",
    );
    let overrides: Vec<_> = a
        .layers
        .iter()
        .map(|l| {
            l.overrides
                .iter()
                .map(|o| o.value.as_str())
                .collect::<Vec<_>>()
        })
        .collect();
    assert_eq!(
        overrides,
        [
            vec!["var(--color-sale-brand)"],
            vec!["color-mix(in oklch, var(--color-sale-brand), var(--x) 20%)"],
            vec![]
        ]
    );
    let references: Vec<_> = a
        .references
        .iter()
        .map(|r| (r.path.as_str(), r.span.start.line))
        .collect();
    assert_eq!(
        references,
        [("color.saleBrand", 4), ("color.saleBrand", 5), ("x", 5)]
    );
    let helps: Vec<_> = a
        .diagnostics
        .iter()
        .map(|d| (d.code, d.span.start.line, d.help.as_deref().unwrap()))
        .collect();
    let layer =
        "Write the value literally, or refer to a token with '{color.name}' or ${t.color.name}.";
    assert_eq!(helps[1..], [(Code::F006, 6, layer), (Code::F006, 6, layer)]);
    assert_eq!((helps[0].0, helps[0].1), (Code::F006, 3));
    assert!(helps[0].2.contains("{color.brand}"));
}

#[test]
fn only_imports_from_flair_count() {
    // SPEC 6.2: renamed and namespace imports count; another module's css does not.
    let a = analyze(
        "a.ts",
        "import { css as c, theme as th } from 'flair';\n\
         import * as f from 'flair';\n\
         import { css } from 'other-lib';\n\
         const t = th({ x: '1' });\n\
         c`a: ${t.x};`; f.css`b: 1;`; f.css.global`c {}`; c.global`d {}`; css`not flair`;",
    );
    assert_eq!(texts(&a), ["a: var(--x);", "b: 1;", "c {}", "d {}"]);
    assert!(a.code.contains("css`not flair`"));
    assert_eq!(a.rules.iter().filter(|r| r.class.is_some()).count(), 2);
}

#[test]
fn block_text_is_the_raw_template_with_lf() {
    // SPEC 4.1: String.raw text, CSS escapes kept, line endings LF.
    let a = analyze(
        "a.ts",
        "import { css, theme } from 'flair';\r\n\
         const t = theme({ space: { 2: '8px' }, color: { brand: 'x' } });\r\n\
         css`\r\n  content: \"\\201C\";\r  padding: ${t.space[2]} ${t['color'].brand};\r\n`;",
    );
    assert_eq!(
        texts(&a),
        ["\n  content: \"\\201C\";\n  padding: var(--space-2) var(--color-brand);\n"]
    );
    let references: Vec<_> = a
        .references
        .iter()
        .map(|r| (r.path.as_str(), &r.theme))
        .collect();
    assert_eq!(
        references,
        [
            ("space.2", &Origin::Theme(0)),
            ("color.brand", &Origin::Theme(0))
        ]
    );
}

#[test]
fn same_file_blocks_interpolate_as_their_class() {
    // SPEC 4.3: the class name of a block declared in the same file,
    // also when an object literal holds it.
    let a = analyze(
        "a.ts",
        "import { css } from 'flair';\n\
         const title = css`font-weight: 600;`;\n\
         const size = { sm: css`padding: 4px;`, deep: { lg: css`padding: 8px;` } };\n\
         const card = css`.${title}:hover {} .${size.sm} {} .${size['deep'].lg} {}`;",
    );
    let class = |i: usize| a.rules[i].class.clone().unwrap();
    assert_eq!(
        texts(&a)[3],
        format!(
            ".{}:hover {{}} .{} {{}} .{} {{}}",
            class(0),
            class(1),
            class(2)
        )
    );
    assert_eq!(codes(&a), []);
}

#[test]
fn other_interpolations_are_f002_with_the_custom_property_pattern() {
    // SPEC 4.3: anything else is F002, and the help shows the pattern.
    let a = analyze(
        "a.ts",
        "import { css } from 'flair';\n\
         import { t } from './theme';\n\
         let later = css`a: 1;`;\n\
         const n = 4;\n\
         css`a: ${n}px; b: ${props.x}; c: ${later}; d: ${t}; e: ${t.x[y]}; f: ${t.ok};`;",
    );
    assert_eq!(codes(&a), [Code::F002; 5]);
    let help = a.diagnostics[0].help.as_deref().unwrap();
    assert!(help.contains("var(--progress)") && help.contains("'--progress'"));
    assert_eq!(a.diagnostics[0].span.start.line, 5);
    assert_eq!(texts(&a)[1], "a: px; b: ; c: ; d: ; e: ; f: var(--ok);");
}

/// The keys from spec/vectors/hash53.json, as blocks in `src/Card.tsx`.
#[test]
fn class_names_hash_path_index_and_text() {
    // SPEC 6.3: CLASS = f + base36(hash53(path \0 k \0 text)); k counts
    // earlier blocks with the same text in the file. Expected names come from
    // the TypeScript reference (spec/vectors/hash53.json).
    let a = analyze(
        "src/Card.tsx",
        "import { css, theme } from 'flair';\n\
         const t = theme({ space: { lg: '24px' } });\n\
         export const a = css`\n  padding: ${t.space.lg};\n`;\n\
         export const b = css`\n  padding: var(--space-lg);\n`;\n\
         css.global`\n  padding: var(--space-lg);\n`;",
    );
    let classes: Vec<_> = a.rules.iter().map(|r| r.class.as_deref()).collect();
    assert_eq!(classes, [Some("flsrfnqoc"), Some("fb6g1m1t1"), None]);
}

#[test]
fn imports_list_value_imports_reexports_and_dynamic_imports() {
    // SPEC 6.4: in source order; type-only imports are ignored.
    let a = analyze(
        "a.ts",
        "import './side';\n\
         import type { T } from './types';\n\
         import { type U, type V } from './types2';\n\
         import { type W, x } from './mixed';\n\
         export { y } from './reexport';\n\
         export type { Z } from './types3';\n\
         export * from './star';\n\
         export * as ns from './ns';\n\
         const later = () => import('./lazy');\n\
         import(dynamic);",
    );
    assert_eq!(
        a.imports,
        [
            "./side",
            "./mixed",
            "./reexport",
            "./star",
            "./ns",
            "./lazy"
        ]
    );
}

#[test]
fn exports_name_the_bindings_that_may_hold_a_theme() {
    // SPEC 6.2: link follows these to find the theme behind an import.
    let a = analyze(
        "theme.ts",
        "import { theme } from 'flair';\n\
         import { base } from './base';\n\
         export { t as theme, base };\n\
         const t = theme({ x: '1' });\n\
         export const u = theme({ y: '2' });\n\
         export default t;\n\
         export { v } from './v';\n\
         export * from './w';\n\
         const notTheme = 1;\n\
         export { notTheme };",
    );
    let import = |from: &str, name: &str| Origin::Import {
        from: from.into(),
        name: name.into(),
    };
    let binding = |name: &str, origin: Origin| Binding {
        name: name.into(),
        origin,
    };
    assert_eq!(
        a.exports,
        [
            binding("v", import("./v", "v")),
            binding("*", import("./w", "*")),
            binding("theme", Origin::Theme(0)),
            binding("base", import("./base", "base")),
            binding("u", Origin::Theme(1)),
            binding("default", Origin::Theme(0)),
        ]
    );
}

#[test]
fn global_at_rules_in_a_block_are_f004() {
    // SPEC 4.4, also when nested, but not in strings, comments or css.global,
    // and `@layer` only as a statement: a nested `@layer x { }` block is fine.
    let a = analyze(
        "a.ts",
        "import { css } from 'flair';\n\
         css`@media (width > 1px) { @keyframes spin { to { rotate: 1turn; } } }\n\
         @import url(\"a;b.css\"); @LAYER base; content: \"@font-face\"; /* @property */ @container x { a: b } @layer x { a: b }`;\n\
         css.global`@keyframes ok { to { rotate: 1turn; } }`;",
    );
    assert_eq!(codes(&a), [Code::F004; 3]);
    let spans: Vec<_> = a
        .diagnostics
        .iter()
        .map(|d| (d.span.start.line, d.span.start.column))
        .collect();
    assert_eq!(spans, [(2, 28), (3, 1), (3, 25)]);
    assert!(a.diagnostics[0].message.contains("@keyframes"));
}

#[test]
fn a_syntax_error_is_a_diagnostic() {
    let a = analyze(
        "a.ts",
        "import { css } from 'flair';\nconst x = css`a: 1;`;\nconst = ;",
    );
    assert_eq!(codes(&a), [Code::F000]);
    assert_eq!(a.diagnostics[0].span.start.line, 3);
    assert_eq!(a.rules, []);
    assert_eq!(
        a.code,
        "import { css } from 'flair';\nconst x = css`a: 1;`;\nconst = ;"
    );
}

#[test]
fn positions_are_lines_and_utf16_columns() {
    let a = analyze(
        "a.ts",
        "import { css } from 'flair';\n/* é😀 */ css`a: ${x};`;",
    );
    let start = a.diagnostics[0].span.start;
    assert_eq!((start.offset, start.line, start.column), (51, 2, 20));
}
