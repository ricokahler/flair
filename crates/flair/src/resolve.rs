//! Import specifiers resolved against the set of analyzed paths (SPEC 6.4):
//! relative specifiers, then tsconfig `paths`, then `baseUrl`. Anything else
//! names no analyzed file.

use std::collections::HashMap;

use crate::model::Options;

/// The extensions an import may leave out, in the order they are tried.
const EXTENSIONS: [&str; 11] = [
    "ts", "tsx", "mts", "cts", "js", "jsx", "mjs", "cjs", "vue", "svelte", "astro",
];

pub fn resolve(
    importer: &str,
    specifier: &str,
    options: &Options,
    files: &HashMap<&str, usize>,
) -> Option<usize> {
    if specifier == "."
        || specifier == ".."
        || specifier.starts_with("./")
        || specifier.starts_with("../")
    {
        let directory = importer
            .rsplit_once('/')
            .map_or("", |(directory, _)| directory);
        return probe(&join(directory, specifier), files);
    }
    let base = options.base_url.as_deref().unwrap_or("");
    if let Some((star, targets)) = pattern(specifier, options) {
        let found = targets
            .iter()
            .find_map(|target| probe(&join(base, &target.replacen('*', star, 1)), files));
        if found.is_some() {
            return found;
        }
    }
    options
        .base_url
        .as_ref()
        .and_then(|_| probe(&join(base, specifier), files))
}

/// The `paths` entry for a specifier, as TypeScript picks it: an exact key,
/// else the `*` pattern with the longest prefix, the first of equals in the
/// order tsconfig.json lists them. Returns what `*` matched.
fn pattern<'s, 'o>(specifier: &'s str, options: &'o Options) -> Option<(&'s str, &'o [String])> {
    let mut best: Option<(usize, &str, &[String])> = None;
    for (key, targets) in &options.paths {
        let matched = match key.split_once('*') {
            None => (key == specifier).then_some((usize::MAX, "")),
            Some((prefix, suffix)) => specifier
                .strip_prefix(prefix)
                .and_then(|rest| rest.strip_suffix(suffix))
                .map(|star| (prefix.len(), star)),
        };
        if let Some((length, star)) = matched
            && best.is_none_or(|(longest, ..)| length > longest)
        {
            best = Some((length, star, targets));
        }
    }
    best.map(|(_, star, targets)| (star, targets))
}

/// The first analyzed file among `path`, its TypeScript twin (`./a.js` for
/// `a.ts`), `path` plus an extension, and `path/index` plus an extension.
fn probe(path: &str, files: &HashMap<&str, usize>) -> Option<usize> {
    let twins: &[&str] = match path.rsplit_once('.').map(|(_, extension)| extension) {
        Some("js") => &["ts", "tsx"],
        Some("jsx") => &["tsx"],
        Some("mjs") => &["mts"],
        Some("cjs") => &["cts"],
        _ => &[],
    };
    let stem = path.rsplit_once('.').map_or(path, |(stem, _)| stem);
    std::iter::once(path.to_owned())
        .chain(twins.iter().map(|twin| format!("{stem}.{twin}")))
        .chain(
            EXTENSIONS
                .iter()
                .map(|extension| format!("{path}.{extension}")),
        )
        .chain(
            EXTENSIONS
                .iter()
                .map(|extension| format!("{path}/index.{extension}")),
        )
        .find_map(|candidate| files.get(candidate.as_str()).copied())
}

/// `directory/specifier` with `.` and `..` segments applied.
fn join(directory: &str, specifier: &str) -> String {
    let mut segments: Vec<&str> = Vec::new();
    for segment in directory.split('/').chain(specifier.split('/')) {
        match segment {
            "" | "." => {}
            ".." if segments.last().is_some_and(|last| *last != "..") => {
                segments.pop();
            }
            segment => segments.push(segment),
        }
    }
    segments.join("/")
}
