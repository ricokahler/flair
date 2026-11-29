//! The color checks through `analyze` and `link`: F101 (SPEC 7.1) and F201
//! (SPEC 7.2).

use flair::{Analysis, Code, Contrast, Diagnostic, Off, Options, Output, analyze};

/// `link`, which succeeds on whatever `analyze` returns.
fn link(analyses: &[Analysis], options: &Options) -> Output {
    flair::link(analyses, options).unwrap()
}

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
    // SPEC 7.1: `/* tokens: off */` skips its own rule, wherever in the rule
    // it stands, and not the rules nested in it.
    let (output, source) = project(
        "css`/* tokens: off */ color: #123456; & .a { color: #654321; }`;\n\
         css`color: #111111 /* tokens: off */; & .b { color: #222222; }`;\n\
         css.global`body { color: #abcdef; }`;",
        &Options::default(),
    );
    let found: Vec<_> = only(&output, Code::F101)
        .iter()
        .map(|d| &source[d.span.start.offset as usize..d.span.end.offset as usize])
        .collect();
    assert_eq!(found, ["#654321", "#222222", "#abcdef"]);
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
    // The help lists the failing contexts with other colors, so not layer
    // dim (dark) nor theme (dark), and names theme colors that pass on this
    // background everywhere.
    assert_eq!(
        diagnostic.help.as_deref(),
        Some(
            "Also below in theme (light): 4.47:1, #777777 on #ffffff. \
             Text colors that pass on this background: `color.brand` (4.62:1), `gray.900` (13.71:1). \
             For large text, write /* contrast: 3 */ in the rule."
        )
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
    // Layers light and plain fail with the same colors, so they are not listed.
    assert_eq!(
        diagnostic.help.as_deref(),
        Some(
            "Use a text or background token with more contrast, or for large text write /* contrast: 3 */ in the rule."
        )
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
fn a_rule_comment_is_its_rules_own() {
    // SPEC 7.2: a comment counts inside a declaration too, and a nested rule
    // keeps the default threshold.
    let (output, _) = project(
        "css`color: ${theme.color.text} /* contrast: 3 */; background: ${theme.color.surface};\n\
         & .x { color: ${theme.color.text}; }`;",
        &Options::default(),
    );
    let lines: Vec<_> = only(&output, Code::F201)
        .iter()
        .map(|d| d.span.start.line)
        .collect();
    assert_eq!(lines, [4]);
}

#[test]
fn a_contrast_that_is_no_ratio_is_f011() {
    // SPEC 7: a check comment whose value is no ratio from 1 to 21.
    let (output, source) = project(
        "css`/* contrast: 50 */ color: red;`;\ncss`/* contrast: big */ color: red;`;\ncss`/* contrast: 21 */ /* contrast: 1 */ a: b;`;",
        &Options::default(),
    );
    let found: Vec<_> = only(&output, Code::F011)
        .iter()
        .map(|d| &source[d.span.start.offset as usize..d.span.end.offset as usize])
        .collect();
    assert_eq!(found, ["/* contrast: 50 */", "/* contrast: big */"]);
}

#[test]
fn a_pseudo_element_is_read_from_the_selector() {
    // SPEC 7.2: `::` in an attribute value is no pseudo-element, and the
    // legacy one-colon pseudo-elements are.
    let (output, _) = project(
        "css`background: ${theme.color.surface};\n\
         & [data-x=\"::\"] { color: ${theme.gray[900]}; }\n\
         & :before { color: ${theme.gray[900]}; }\n\
         & a:First-Letter { color: ${theme.gray[900]}; }`;",
        &Options::default(),
    );
    assert_eq!((output.manifest.pairs, output.manifest.unverified), (1, 0));
}

#[test]
fn important_wins_and_a_background_shorthand_is_its_color() {
    // SPEC 7.2: the declaration that applies is the one checked.
    let (output, _) = project(
        "css`color: ${theme.gray[900]} !important; color: ${theme.color.text};\n\
         background: ${theme.color.surface} no-repeat center / cover;`;",
        &Options::default(),
    );
    assert_eq!(only(&output, Code::F201), Vec::<&Diagnostic>::new());
    assert_eq!((output.manifest.pairs, output.manifest.unverified), (1, 0));
}

#[test]
fn a_layer_changes_only_its_own_themes_tokens() {
    // SPEC 3, 7.2: a layer re-declares the tokens of its own theme, so a
    // token of another theme keeps the value it inherits from :root.
    let theme = "import { theme } from 'flair';\n\
        export const t = theme({ color: { brand: '#5b5bd6', text: '#ffffff' } });\n\
        export const sale = t.layer('sale', { color: { brand: '#ffffff' } });\n";
    let other =
        "import { theme } from 'flair';\nexport const u = theme({ ring: 'var(--color-brand)' });";
    let card = "import { css } from 'flair';\nimport { t } from './theme';\nimport { u } from './other';\n\
        css`color: ${t.color.text}; background: ${u.ring};`;";
    let output = link(
        &[
            analyze("theme.ts", theme),
            analyze("other.ts", other),
            analyze("card.ts", card),
        ],
        &Options::default(),
    );
    assert_eq!(output.diagnostics, []);
    assert_eq!((output.manifest.pairs, output.manifest.unverified), (1, 0));
}

#[test]
fn a_fix_writes_a_name_in_scope() {
    // SPEC 7.1: the fix needs the literal's own color, unrounded, and a name
    // that the literal's module can use, a namespace import too. An Astro
    // client script is a module of its own.
    let card = "import { css } from 'flair';\nimport * as ns from './theme';\n\
        css`color: rgb(91.2 91 214); border-color: #5b5bd6;`;";
    let astro = "---\nimport { t } from './theme';\n---\n<script>import { css } from 'flair';\ncss.global`a { color: #5b5bd6; }`;</script>";
    let output = link(
        &[
            analyze("theme.ts", THEME),
            analyze("card.ts", card),
            analyze("page.astro", astro),
        ],
        &Options::default(),
    );
    let fixes: Vec<_> = only(&output, Code::F101)
        .iter()
        .map(|d| (d.path.as_str(), d.fix.as_ref().map(|f| f.text.as_str())))
        .collect();
    assert_eq!(
        fixes,
        [
            ("card.ts", None),
            ("card.ts", Some("${ns.t.color.brand}")),
            ("page.astro", None)
        ]
    );
}

#[test]
fn a_rule_too_deep_to_read_is_unverified() {
    // SPEC 7.2: never dropped without a word.
    let card = format!(
        "css`{}color: ${{theme.color.text}};{}`;",
        "& a { ".repeat(10_000),
        " }".repeat(10_000)
    );
    let (output, _) = project(&card, &Options::default());
    assert_eq!((output.manifest.pairs, output.manifest.unverified), (0, 1));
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
