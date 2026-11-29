//! The color checks through `analyze` and `link`: F101 (SPEC 7.1) and F201
//! (SPEC 7.2).

use flair::{Code, Contrast, Diagnostic, Off, Options, Output, analyze, link};

const THEME: &str = "import { theme } from 'flair';\n\
    export const t = theme({\n\
      colorScheme: 'light dark',\n\
      color: { brand: '#5b5bd6', text: '#777777', surface: '#ffffff', ink: 'light-dark(#111111, #eeeeee)', paper: 'light-dark(#ffffff, #111111)' },\n\
      gray: { 900: '#222222' },\n\
    });\n\
    export const dim = t.layer('dim', { color: { surface: '#eeeeee' } });\n";

fn project(card: &str, options: &Options) -> (Output, String) {
    let source =
        format!("import {{ css }} from 'flair';\nimport {{ t as theme }} from './theme';\n{card}");
    let output = link(
        &[analyze("theme.ts", THEME), analyze("card.ts", &source)],
        options,
    );
    (output, source)
}

fn only(output: &Output, code: Code) -> Vec<&Diagnostic> {
    output
        .diagnostics
        .iter()
        .filter(|d| d.code == code)
        .collect()
}

#[test]
fn color_literals_are_f101_with_the_nearest_token() {
    // SPEC 7.1: in color-bearing declarations, inside gradients and var()
    // fallbacks too, but not inside color-mix(), and never in other properties.
    let (output, source) = project(
        "css`color: #5b5bd7; border: 1px solid #5B5BD6; background: linear-gradient(red, ${theme.color.surface});\n\
         box-shadow: 0 0 2px color-mix(in oklch, #f00, ${theme.color.brand}); outline-color: rgb(34 34 34);\n\
         caret-color: var(--x, #fff); width: red; border-radius: 4px;`;",
        &Options::default(),
    );
    let found: Vec<(&str, Option<&str>)> = only(&output, Code::F101)
        .iter()
        .map(|d| {
            (
                &source[d.span.start.offset as usize..d.span.end.offset as usize],
                d.fix.as_ref().map(|f| f.text.as_str()),
            )
        })
        .collect();
    assert_eq!(
        found,
        [
            ("#5b5bd7", None),
            ("#5B5BD6", Some("${theme.color.brand}")),
            ("red", None),
            ("rgb(34 34 34)", Some("${theme.gray[900]}")),
            ("#fff", Some("${theme.color.surface}"))
        ]
    );
    let [near, equal, ..] = &only(&output, Code::F101)[..] else {
        unreachable!()
    };
    assert_eq!(
        near.help.as_deref(),
        Some(
            "Write ${theme.color.brand}, the nearest theme color (#5b5bd6), or add a token for this color."
        )
    );
    assert_eq!(
        equal.help.as_deref(),
        Some("Write ${theme.color.brand}, the token with this color.")
    );
    let fix = equal.fix.as_ref().unwrap();
    assert_eq!(&source[fix.start as usize..fix.end as usize], "#5B5BD6");
}

#[test]
fn f101_respects_tokens_off_and_needs_a_theme() {
    // SPEC 7.1: `/* tokens: off */` skips its rule and the rules inside it.
    let (output, _) = project(
        "css`/* tokens: off */ color: #123456; & .a { color: #654321; }`;\ncss.global`body { color: #abcdef; }`;",
        &Options::default(),
    );
    assert_eq!(only(&output, Code::F101).len(), 1);
    let alone = link(
        &[analyze(
            "a.ts",
            "import { css } from 'flair';\ncss`color: #abcdef;`;",
        )],
        &Options::default(),
    );
    assert_eq!(alone.diagnostics, []);
}

#[test]
fn a_literal_without_a_theme_binding_names_the_token_path() {
    let other = "import { css } from 'flair';\ncss`color: #5b5bd6;`;";
    let output = link(
        &[analyze("theme.ts", THEME), analyze("other.ts", other)],
        &Options::default(),
    );
    let [diagnostic] = &only(&output, Code::F101)[..] else {
        unreachable!()
    };
    assert_eq!(diagnostic.fix, None);
    assert!(
        diagnostic
            .help
            .as_deref()
            .unwrap()
            .starts_with("The nearest theme color is `color.brand` (#5b5bd6).")
    );
}

#[test]
fn a_nearest_token_shows_both_schemes_when_they_differ() {
    let theme = "import { theme } from 'flair';\nexport const t = theme({ colorScheme: 'light dark', ink: 'light-dark(#111111, #eeeeee)' });";
    let card = "import { css } from 'flair';\nimport { t } from './theme';\ncss`color: #808080;`;";
    let output = link(
        &[analyze("theme.ts", theme), analyze("card.ts", card)],
        &Options::default(),
    );
    let help = only(&output, Code::F101)[0].help.clone().unwrap();
    assert_eq!(
        help,
        "Write ${t.ink}, the nearest theme color (#111111 in light, #eeeeee in dark), or add a token for this color."
    );
}

#[test]
fn low_contrast_is_f201_naming_the_worst_context() {
    // SPEC 7.2: every context, the theme alone and under each layer, light and dark.
    let (output, source) = project(
        "css`color: ${theme.color.text}; background: ${theme.color.surface};`;",
        &Options::default(),
    );
    let [diagnostic] = &only(&output, Code::F201)[..] else {
        unreachable!()
    };
    assert_eq!(
        diagnostic.message,
        "Contrast 3.85:1 is below 4.5:1: #777777 on #eeeeee in layer dim (light)."
    );
    assert!(
        diagnostic
            .help
            .as_deref()
            .unwrap()
            .starts_with("Also below in layer dim (dark), theme (light), theme (dark). ")
    );
    let span = &source[diagnostic.span.start.offset as usize..diagnostic.span.end.offset as usize];
    assert_eq!(span, "color: ${theme.color.text}");
    assert_eq!((output.manifest.pairs, output.manifest.unverified), (1, 0));
}

#[test]
fn light_dark_picks_its_side() {
    let (output, _) = project(
        "css`color: ${theme.color.ink}; background: ${theme.color.paper};`;\n\
         css`color: #111111; background: ${theme.color.paper};`;",
        &Options::default(),
    );
    let failures: Vec<_> = only(&output, Code::F201)
        .iter()
        .map(|d| d.message.clone())
        .collect();
    assert_eq!(
        failures,
        ["Contrast 1:1 is below 4.5:1: #111111 on #111111 in theme (dark)."]
    );
}

#[test]
fn contexts_follow_the_color_scheme() {
    // SPEC 7.2: a context is checked in the schemes its color-scheme allows;
    // a layer that sets none keeps the theme's. #777777 fails only on white.
    let theme = "import { theme } from 'flair';\n\
        export const t = theme({ colorScheme: 'light dark', bg: 'light-dark(#ffffff, #000000)' });\n\
        t.layer('dark', { colorScheme: 'dark' });\nt.layer('light', { colorScheme: 'light' });\nt.layer('plain', {});";
    let card = "import { css } from 'flair';\nimport { t } from './theme';\ncss`/* tokens: off */ color: #777777; background: ${t.bg};`;";
    let output = link(
        &[analyze("theme.ts", theme), analyze("card.ts", card)],
        &Options::default(),
    );
    let [diagnostic] = &only(&output, Code::F201)[..] else {
        unreachable!()
    };
    assert_eq!(
        diagnostic.message,
        "Contrast 4.47:1 is below 4.5:1: #777777 on #ffffff in theme (light)."
    );
    assert!(
        diagnostic
            .help
            .as_deref()
            .unwrap()
            .starts_with("Also below in layer light (light), layer plain (light). ")
    );
    let without = "import { theme } from 'flair';\nexport const t = theme({ bg: '#000000' });";
    let output = link(
        &[analyze("theme.ts", without), analyze("card.ts", card)],
        &Options::default(),
    );
    assert_eq!(
        only(&output, Code::F201),
        Vec::<&Diagnostic>::new(),
        "no color scheme is light only"
    );
}

#[test]
fn rules_inherit_one_side_from_enclosing_rules() {
    // SPEC 7.2: the nearest color and background from the rule or its
    // enclosing rules; a pseudo-element pairs only what it declares itself.
    let (output, _) = project(
        "css`background: ${theme.color.surface};\n\
           & .title { color: ${theme.color.text}; }\n\
           &::before { color: ${theme.color.text}; }\n\
           @media (width > 1px) { & .x { color: ${theme.color.brand}; } }`;\n\
         css`color: ${theme.color.text};`;",
        &Options::default(),
    );
    // `.title` and `.x` are pairs; only `.title` (#777777 on #ffffff) fails.
    assert_eq!(only(&output, Code::F201).len(), 1);
    assert_eq!(output.manifest.pairs, 2);
}

#[test]
fn rule_comments_set_or_skip_the_threshold() {
    // SPEC 7.2: `/* contrast: 3 */` and `/* contrast: off */` inside a rule.
    let (output, _) = project(
        "css`color: ${theme.color.text}; background: ${theme.color.surface}; /* contrast: 3 */`;\n\
         css`/* contrast: off */ color: ${theme.color.text}; background: ${theme.color.surface};`;\n\
         css`/* contrast: 4 */ color: ${theme.color.text}; background: ${theme.color.surface};`;",
        &Options::default(),
    );
    let failures: Vec<_> = only(&output, Code::F201)
        .iter()
        .map(|d| d.message.clone())
        .collect();
    assert_eq!(
        failures,
        ["Contrast 3.85:1 is below 4:1: #777777 on #eeeeee in layer dim (light)."]
    );
}

#[test]
fn the_contrast_option_sets_or_turns_off_the_threshold() {
    let card = "css`color: ${theme.color.text}; background: ${theme.color.surface};`;";
    let three = Options {
        contrast: Contrast::Ratio(3.0),
        ..Options::default()
    };
    assert_eq!(only(&project(card, &three).0, Code::F201).len(), 0);
    let off = Options {
        contrast: Contrast::Off(Off::Off),
        ..Options::default()
    };
    let (output, _) = project(card, &off);
    assert_eq!(only(&output, Code::F201).len(), 0);
    assert_eq!((output.manifest.pairs, output.manifest.unverified), (0, 0));
    let options: Options = serde_json::from_str(r#"{"contrast":"off"}"#).unwrap();
    assert_eq!(options.contrast, Contrast::Off(Off::Off));
}

#[test]
fn pairs_that_cannot_be_known_are_unverified() {
    // SPEC 7.2: a variable that is not a token, currentcolor, an image, a
    // translucent background.
    let (output, _) = project(
        "css`color: var(--user, #000); background: ${theme.color.surface};`;\n\
         css`color: currentcolor; background: ${theme.color.surface};`;\n\
         css`color: ${theme.color.ink}; background: url(a.png);`;\n\
         css`color: ${theme.color.ink}; background: rgb(0 0 0 / 50%);`;\n\
         css`color: rgb(0 0 0 / 50%); background: ${theme.color.surface} !important;`;",
        &Options::default(),
    );
    assert_eq!((output.manifest.pairs, output.manifest.unverified), (1, 4));
}

#[test]
fn global_rules_are_checked_too() {
    let (output, _) = project(
        "css.global`body { color: #777777; background: #ffffff; }`;",
        &Options::default(),
    );
    let codes: Vec<_> = output.diagnostics.iter().map(|d| d.code).collect();
    assert_eq!(codes, [Code::F201, Code::F101, Code::F101]);
}

#[test]
fn a_run_time_layer_does_not_hide_a_failure_in_another_layer() {
    // SPEC 7.2: a pair is evaluated in each context on its own.
    let theme = "import { theme } from 'flair';\n\
        export const t = theme({ color: { brand: '#5b5bd6', onBrand: '#ffffff' } });\n\
        export const sale = t.layer('sale', { color: { brand: '#e5484d' } });\n\
        export const branded = t.layer('branded', { color: { brand: 'var(--user-brand)' } });\n";
    let card = "import { css } from 'flair';\nimport { t } from './theme';\n\
        css`background: ${t.color.brand}; color: ${t.color.onBrand};`;";
    let output = link(
        &[analyze("theme.ts", theme), analyze("card.ts", card)],
        &Options::default(),
    );
    let found = only(&output, Code::F201);
    assert_eq!(found.len(), 1);
    assert!(found[0].message.contains("in layer sale (light)"));
    assert_eq!((output.manifest.pairs, output.manifest.unverified), (0, 1));
}
