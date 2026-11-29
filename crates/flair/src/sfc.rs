//! Which parts of a file are modules (SPEC 6.2): the whole of a JavaScript
//! or TypeScript file; the `<script>` elements of a `.vue` or `.svelte`
//! file, which share one scope; and an `.astro` file's frontmatter and each
//! of its `<script>` elements, which are modules of their own.

use std::borrow::Cow;
use std::ops::Range;

use oxc_span::SourceType;

pub struct Module<'s> {
    /// The file's text with everything outside the module blanked, so that
    /// an offset in it is an offset in the file.
    pub text: Cow<'s, str>,
    pub source_type: SourceType,
    /// An `.astro` frontmatter, the one module that may `return`.
    pub frontmatter: bool,
}

pub fn modules<'s>(path: &str, source: &'s str) -> Vec<Module<'s>> {
    let extension = path.rsplit_once('.').map_or("", |(_, extension)| extension);
    let whole = |source_type: SourceType| Module {
        text: Cow::Borrowed(source),
        source_type,
        frontmatter: false,
    };
    match extension {
        "js" | "jsx" | "mjs" | "cjs" => {
            vec![whole(SourceType::from_extension(extension).map_or_else(
                |_| SourceType::mjs(),
                // JSX is common in .js files and never ambiguous in JavaScript.
                |source_type| source_type.with_jsx(true),
            ))]
        }
        "ts" | "tsx" | "mts" | "cts" => {
            vec![whole(
                SourceType::from_extension(extension).unwrap_or_default(),
            )]
        }
        "vue" | "svelte" => {
            let scripts = scripts(source, 0);
            let jsx = scripts.iter().any(|(_, jsx)| *jsx);
            let ranges: Vec<_> = scripts.into_iter().map(|(range, _)| range).collect();
            let module = (!ranges.is_empty()).then(|| Module {
                text: Cow::Owned(blank(source, &ranges)),
                source_type: if jsx {
                    SourceType::tsx()
                } else {
                    SourceType::ts()
                },
                frontmatter: false,
            });
            module.into_iter().collect()
        }
        "astro" => {
            let (frontmatter, template) = frontmatter(source);
            let frontmatter = frontmatter.map(|range| (range, true));
            let scripts = scripts(source, template)
                .into_iter()
                .map(|(range, _)| (range, false));
            frontmatter
                .into_iter()
                .chain(scripts)
                .map(|(range, frontmatter)| Module {
                    text: Cow::Owned(blank(source, &[range])),
                    source_type: SourceType::ts(),
                    frontmatter,
                })
                .collect()
        }
        _ => Vec::new(),
    }
}

/// `source` with spaces outside `scripts`. A line feed and a `;` stand
/// before each script, in its start tag, so that neither a comment nor a
/// statement of the script before it runs into it.
fn blank(source: &str, scripts: &[Range<usize>]) -> String {
    let mut text = " ".repeat(source.len());
    for script in scripts {
        text.replace_range(script.clone(), &source[script.clone()]);
        if let Some(tag) = script.start.checked_sub(2) {
            text.replace_range(tag..script.start, "\n;");
        }
    }
    text
}

/// The code between an `.astro` file's `---` fences, and where the template starts.
fn frontmatter(source: &str) -> (Option<Range<usize>>, usize) {
    let fence = source.len() - source.trim_start().len();
    let line = source[fence..].find('\n');
    let Some(line) = line.filter(|_| source[fence..].starts_with("---")) else {
        return (None, 0);
    };
    let start = fence + line + 1;
    // The closing fence is the next line that starts with `---`, which may
    // be the very next one.
    let end = source[start - 1..]
        .find("\n---")
        .map_or(source.len(), |n| start + n);
    (Some(start..end), end)
}

/// The content of every JavaScript `<script>` element from `from` on, and
/// whether it is JSX. Comments, attribute values and `<style>` elements
/// are skipped, so a `<script>` inside them is not one.
fn scripts(source: &str, from: usize) -> Vec<(Range<usize>, bool)> {
    let lower = source.to_ascii_lowercase();
    let find = |needle: &str, at: usize| lower.get(at..)?.find(needle).map(|i| at + i);
    let mut scripts = Vec::new();
    let mut at = from;
    while let Some(open) = find("<", at) {
        if lower[open..].starts_with("<!--") {
            at = find("-->", open + 4).map_or(source.len(), |end| end + 3);
            continue;
        }
        let name = lower[open + 1..]
            .bytes()
            .take_while(u8::is_ascii_alphanumeric)
            .count();
        // A `<` that does not start a tag name is text, as in `{a < b}`.
        if !lower[open + 1..].starts_with(|c: char| c.is_ascii_alphabetic()) {
            at = open + 1;
            continue;
        }
        let name_end = open + 1 + name;
        let tag_end = tag_end(source, name_end);
        at = (tag_end + 1).min(source.len());
        let name = &lower[open + 1..name_end];
        let attributes = &source[name_end..tag_end];
        if !matches!(name, "script" | "style") || attributes.ends_with('/') {
            continue;
        }
        let close = find(&format!("</{name}"), at).unwrap_or(source.len());
        let javascript =
            attribute(attributes, "type").is_none_or(|t| t == "module" || t == "text/javascript");
        if name == "script" && javascript {
            let jsx = matches!(attribute(attributes, "lang"), Some("tsx" | "jsx"));
            scripts.push((at..close, jsx));
        }
        at = close;
    }
    scripts
}

/// The `>` that ends a start tag, skipping quoted attribute values.
fn tag_end(source: &str, from: usize) -> usize {
    let mut quote = None;
    for (i, c) in source[from..].char_indices() {
        match (quote, c) {
            (None, '"' | '\'') => quote = Some(c),
            (Some(q), c) if c == q => quote = None,
            (None, '>') => return from + i,
            _ => {}
        }
    }
    source.len()
}

fn attribute<'a>(attributes: &'a str, name: &str) -> Option<&'a str> {
    let mut rest = attributes;
    loop {
        rest = rest.trim_start_matches(|c: char| c.is_ascii_whitespace() || c == '/');
        if rest.is_empty() {
            return None;
        }
        let key_end = rest
            .find(|c: char| c.is_ascii_whitespace() || c == '=')
            .unwrap_or(rest.len());
        let key = &rest[..key_end];
        rest = rest[key_end..].trim_start();
        let mut value = "";
        if let Some(after) = rest.strip_prefix('=') {
            let after = after.trim_start();
            let (v, tail) = match after.chars().next() {
                Some(q @ ('"' | '\'')) => after[1..].split_once(q).unwrap_or((&after[1..], "")),
                _ => after.split_at(
                    after
                        .find(|c: char| c.is_ascii_whitespace())
                        .unwrap_or(after.len()),
                ),
            };
            value = v;
            rest = tail;
        }
        if key.eq_ignore_ascii_case(name) {
            return Some(value);
        }
    }
}
