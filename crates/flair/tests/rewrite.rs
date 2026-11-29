//! SPEC 6.5: the rewrite replaces only blocks and the `'flair'` specifier,
//! keeps every other byte, and keeps every line number.

use flair::{Analysis, analyze};

/// The source with each rule's span and each `'flair'` specifier replaced as
/// SPEC 6.5 says. The analysis must produce exactly this.
fn expected(source: &str, analysis: &Analysis) -> String {
    let mut edits: Vec<(usize, usize, String)> = analysis
        .rules
        .iter()
        .map(|rule| {
            let (start, end) = (
                rule.span.start.offset as usize,
                rule.span.end.offset as usize,
            );
            let literal = rule
                .class
                .as_ref()
                .map_or("void 0".into(), |class| format!("\"{class}\""));
            (
                start,
                end,
                literal + &"\n".repeat(source[start..end].matches('\n').count()),
            )
        })
        .collect();
    for quote in ["'", "\""] {
        let specifier = format!("{quote}flair{quote}");
        edits.extend(
            source
                .match_indices(&specifier)
                .map(|(at, _)| (at + 1, at + 6, "flair/static".into())),
        );
    }
    edits.sort();
    let mut out = String::new();
    let mut at = 0;
    for (start, end, text) in edits {
        out.push_str(&source[at..start]);
        out.push_str(&text);
        at = end;
    }
    out + &source[at..]
}

fn check(path: &str, source: &str, blocks: usize) -> Analysis {
    let analysis = analyze(path, source);
    assert_eq!(analysis.diagnostics, [], "{path}");
    assert_eq!(analysis.rules.len(), blocks, "{path}");
    assert_eq!(analysis.code, expected(source, &analysis), "{path}");
    // Every line keeps its number, and a line no block touches keeps its text.
    let (before, after): (Vec<_>, Vec<_>) = (
        source.split('\n').collect(),
        analysis.code.split('\n').collect(),
    );
    assert_eq!(before.len(), after.len(), "{path}");
    let touched = |line: usize| {
        analysis
            .rules
            .iter()
            .any(|r| (r.span.start.line as usize..=r.span.end.line as usize).contains(&(line + 1)))
    };
    for (line, (b, a)) in before.iter().zip(&after).enumerate() {
        if !touched(line) && !b.contains("'flair'") && !b.contains("\"flair\"") {
            assert_eq!(b, a, "{path}:{}", line + 1);
        }
    }
    analysis
}

#[test]
fn a_typescript_file() {
    let source = "import { css, theme } from 'flair';\r\n\
                  export const t = theme({ space: { md: '16px' } });\r\n\
                  const card = css`\r\n  padding: ${t.space.md};\r\n`;\r\n\
                  css.global`\n  body { margin: 0; }\n`;\n\
                  export const Card = () => <div className={card} />;\n";
    let a = check("src/Card.tsx", source, 2);
    let class = a.rules[0].class.as_deref().unwrap();
    assert_eq!(
        a.code,
        format!(
            "import {{ css, theme }} from 'flair/static';\r\n\
             export const t = theme({{ space: {{ md: '16px' }} }});\r\n\
             const card = \"{class}\"\n\n;\r\n\
             void 0\n\n;\n\
             export const Card = () => <div className={{card}} />;\n"
        )
    );
}

#[test]
fn a_vue_file() {
    let source = r#"<template>
  <div :class="card">{{ msg }}</div>
</template>

<!-- <script>broken(</script> -->
<script setup lang="ts">
import { css } from "flair";
import { t } from './theme';
const card = css`
  padding: ${t.space.md};
`;
</script>

<style scoped>
.x { color: red; }
</style>
"#;
    let a = check("src/Card.vue", source, 1);
    assert_eq!(a.rules[0].span.start.line, 9);
    assert_eq!(a.imports, ["flair", "./theme"]);
}

#[test]
fn a_svelte_file_with_two_scripts() {
    let source = r#"<script context="module" lang="ts">
  import { theme } from 'flair';
  export const t = theme({ space: { md: '16px' } });
</script>

<script lang="ts">
  import { css } from 'flair';
  const box = css`padding: ${t.space.md};`;
</script>

<div class={box}>hi</div>
"#;
    let a = check("src/Box.svelte", source, 1);
    assert_eq!(a.rules[0].text, "padding: var(--space-md);");
    assert_eq!(a.themes[0].span.start.line, 3);
}

#[test]
fn an_astro_file() {
    let source = r#"---
import { css } from 'flair';
import { t } from '../theme';
const hero = css`
  padding: ${t.space.lg};
`;
---
<section class={hero}><slot /></section>
<script>
  import { css } from 'flair';
  css.global`body { margin: 0; }`;
</script>
<script type="application/ld+json">{"@context": "https://schema.org"}</script>
"#;
    let a = check("src/pages/index.astro", source, 2);
    assert_eq!(a.rules[1].text, "body { margin: 0; }");
    assert_eq!(a.references[0].span.start.line, 5);
}

#[test]
fn a_file_without_flair_is_unchanged() {
    let source = "import { css } from 'styled';\nexport const x = css`color: red;`;\n";
    let a = check("src/plain.js", source, 0);
    assert_eq!(a.code, source);
}
