//! Which parts of a file are scripts: the whole of a JavaScript or TypeScript
//! file, the `<script>` elements of `.vue`, `.svelte` and `.astro` files, and
//! an `.astro` file's frontmatter.

use std::ops::Range;

use oxc_span::SourceType;

pub struct Script {
    pub range: Range<usize>,
    pub source_type: SourceType,
}

pub fn scripts(path: &str, source: &str) -> Vec<Script> {
    let extension = path.rsplit_once('.').map_or("", |(_, extension)| extension);
    let whole = |source_type: SourceType| {
        vec![Script {
            range: 0..source.len(),
            source_type,
        }]
    };
    match extension {
        "js" | "jsx" | "mjs" | "cjs" => whole(SourceType::from_extension(extension).map_or_else(
            |_| SourceType::mjs(),
            // JSX is common in .js files and never ambiguous in JavaScript.
            |source_type| source_type.with_jsx(true),
        )),
        "ts" | "tsx" | "mts" | "cts" => {
            whole(SourceType::from_extension(extension).unwrap_or_default())
        }
        "vue" | "svelte" => elements(source, 0),
        "astro" => {
            let (frontmatter, rest) = frontmatter(source);
            let mut scripts: Vec<Script> = frontmatter
                .map(|range| Script {
                    range,
                    source_type: SourceType::ts(),
                })
                .into_iter()
                .collect();
            scripts.extend(elements(source, rest));
            scripts
        }
        _ => Vec::new(),
    }
}

/// The code between an `.astro` file's `---` fences, and where the template starts.
fn frontmatter(source: &str) -> (Option<Range<usize>>, usize) {
    let fence = source.len() - source.trim_start().len();
    if !source[fence..].starts_with("---") {
        return (None, 0);
    }
    let start = source[fence..]
        .find('\n')
        .map_or(source.len(), |n| fence + n + 1);
    let end = source[start..]
        .find("\n---")
        .map_or(source.len(), |n| start + n + 1);
    (Some(start..end), end)
}

/// The content of every `<script>` element from `from` on, skipping HTML comments.
fn elements(source: &str, from: usize) -> Vec<Script> {
    let lower = source.to_ascii_lowercase();
    let find = |needle: &str, at: usize| lower.get(at..)?.find(needle).map(|i| at + i);
    let mut scripts = Vec::new();
    let mut at = from;
    while let Some(open) = find("<script", at) {
        if let Some(comment) = find("<!--", at).filter(|&c| c < open) {
            at = find("-->", comment + 4).map_or(source.len(), |end| end + 3);
            continue;
        }
        let name_end = open + "<script".len();
        if !lower[name_end..].starts_with(|c: char| c.is_ascii_whitespace() || c == '>' || c == '/')
        {
            at = name_end;
            continue;
        }
        let tag_end = tag_end(source, name_end);
        let attributes = &source[name_end..tag_end];
        let content = (tag_end + 1).min(source.len());
        if attributes.ends_with('/') {
            at = content;
            continue;
        }
        let close = find("</script", content).unwrap_or(source.len());
        let javascript =
            attribute(attributes, "type").is_none_or(|t| t == "module" || t == "text/javascript");
        if javascript {
            let jsx = matches!(attribute(attributes, "lang"), Some("tsx" | "jsx"));
            let source_type = if jsx {
                SourceType::tsx()
            } else {
                SourceType::ts()
            };
            scripts.push(Script {
                range: content..close,
                source_type,
            });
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
