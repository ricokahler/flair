//! No input makes `analyze` or `link` panic, and the rewrite of a file that
//! parses parses too. Thousands of deterministic random mutations of the
//! fixture programs and of a few component files.

use std::{fs, path::Path};

use flair::{Analysis, Code, Options, analyze, link};

/// xorshift64*: small, deterministic, and good enough to pick mutations.
struct Random(u64);

impl Random {
    fn below(&mut self, n: usize) -> usize {
        self.0 ^= self.0 >> 12;
        self.0 ^= self.0 << 25;
        self.0 ^= self.0 >> 27;
        (self.0.wrapping_mul(0x2545F4914F6CDD1D) % n.max(1) as u64) as usize
    }
}

/// Fragments that matter to the parser, the scanner and the script extractor.
const PIECES: [&str; 31] = [
    "`",
    "${",
    "}",
    "{",
    "'",
    "\"",
    "/*",
    "*/",
    "\\",
    "\r\n",
    "\r",
    "\n",
    "\u{2028}",
    "<script>",
    "</script>",
    "<!--",
    "---\n",
    "css`",
    "css.global`",
    "theme({",
    "t.layer('x', {",
    "t.",
    "@keyframes x {",
    ";",
    ":",
    "(",
    "é",
    "😀",
    "\0",
    "import { css, theme } from 'flair';",
    "export * from './a';",
];

const COMPONENTS: [(&str, &str); 3] = [
    (
        "Card.vue",
        "<template><div :class=\"card\" /></template>\n<script setup lang=\"ts\">\nimport { css } from 'flair';\nimport { t } from './theme';\nconst card = css`\n  color: ${t.color.text};\n  &:hover { @media (width > 1px) { padding: 0; } }\n`;\n</script>\n",
    ),
    (
        "Box.svelte",
        "<script context=\"module\">\n  import { theme } from 'flair';\n  export const t = theme({ a: { b: '1', c: '{a.b}' } });\n  export const l = t.layer('l', { a: { b: '2' } });\n</script>\n<script>\n  import { css } from 'flair';\n  const box = css`a: ${t.a.b};`;\n</script>\n",
    ),
    (
        "index.astro",
        "---\nimport { css } from 'flair';\nconst hero = { lg: css`padding: 8px;` };\n---\n<section class={hero.lg}></section>\n<script>\n  import { css } from 'flair';\n  css.global`body { margin: 0; }`;\n</script>\n",
    ),
];

fn samples() -> Vec<(String, String)> {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../spec/fixtures");
    let mut samples: Vec<(String, String)> = COMPONENTS
        .iter()
        .map(|(p, s)| (p.to_string(), s.to_string()))
        .collect();
    for fixture in fs::read_dir(root).into_iter().flatten().flatten() {
        for file in fs::read_dir(fixture.path()).into_iter().flatten().flatten() {
            let name = file.file_name().to_string_lossy().into_owned();
            if name.ends_with(".ts") {
                samples.push((name, fs::read_to_string(file.path()).unwrap()));
            }
        }
    }
    samples.sort();
    samples
}

/// How many lines JavaScript sees: CRLF, CR, LF, U+2028 and U+2029 each end one.
fn lines(text: &str) -> usize {
    text.replace("\r\n", "\n")
        .split(['\n', '\r', '\u{2028}', '\u{2029}'])
        .count()
}

fn parses(analysis: &Analysis) -> bool {
    !analysis.diagnostics.iter().any(|d| d.code == Code::F000)
}

fn mutate(source: &str, random: &mut Random) -> String {
    let mut text = source.to_owned();
    for _ in 0..=random.below(4) {
        let at = text.floor_char_boundary(random.below(text.len() + 1));
        let end = text.floor_char_boundary(at + random.below(16));
        match random.below(3) {
            0 => text.insert_str(at, PIECES[random.below(PIECES.len())]),
            1 => text.replace_range(at..end.max(at), ""),
            _ => {
                let copy = text[at..end.max(at)].to_owned();
                text.insert_str(
                    text.floor_char_boundary(random.below(text.len() + 1)),
                    &copy,
                );
            }
        }
    }
    text
}

#[test]
fn no_mutation_makes_the_compiler_panic() {
    let samples = samples();
    let mut random = Random(0x5eed);
    let mut batch: Vec<Analysis> = Vec::new();
    for round in 0..4000 {
        let (path, source) = &samples[round % samples.len()];
        let source = mutate(source, &mut random);
        let analysis = analyze(path, &source);
        // SPEC 6.5: whatever the input, the rewrite keeps every line number,
        // and the rewrite of a file that parses parses too.
        assert_eq!(lines(&analysis.code), lines(&source), "{path}: {source:?}");
        if parses(&analysis) {
            let rewritten = analyze(path, &analysis.code);
            assert!(parses(&rewritten), "{path}: {source:?}\n{}", analysis.code);
        }
        batch.push(analysis);
        if batch.len() == 25 {
            let options = Options {
                cascade_layer: Some("x".into()),
                ..Options::default()
            };
            link(&batch, &options).unwrap();
            batch.clear();
        }
    }
}
