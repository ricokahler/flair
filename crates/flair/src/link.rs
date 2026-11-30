//! `link` (SPEC 5, 6.4): the stylesheet in cascade order, the checks that
//! need the whole project, and the manifest.

use std::collections::{HashMap, HashSet};

use crate::analyze::INTERPOLATION_HELP;
use crate::check::RATIOS;
use crate::model::{
    Analysis, Code, Contrast, Diagnostic, LayerSummary, Manifest, Options, Origin, Output,
    Reference, Span, Token, TokenSummary,
};
use crate::{order::order, tokens};
use colors::Scope;
use project::{Project, Target};

mod colors;
mod project;

/// The stylesheet, diagnostics and manifest of a project, or what makes the
/// input impossible to link: an analysis that names a theme it does not
/// have, or a contrast option that is no ratio.
pub fn link(analyses: &[Analysis], options: &Options) -> Result<Output, String> {
    validate(analyses, options)?;
    let mut files: Vec<&Analysis> = analyses.iter().collect();
    files.sort_by(|a, b| a.path.cmp(&b.path));
    files.dedup_by(|a, b| a.path == b.path);
    let index = files
        .iter()
        .enumerate()
        .map(|(i, file)| (file.path.as_str(), i))
        .collect();
    let project = Project {
        files,
        index,
        options,
    };
    let files = &project.files;

    let lib: Vec<bool> = files
        .iter()
        .map(|file| options.libs.iter().any(|lib| within(&file.path, lib)))
        .collect();
    // A library never imports the project, and an edge that says so would
    // pull a project file in among the libraries.
    let imports: Vec<Vec<usize>> = files
        .iter()
        .enumerate()
        .map(|(f, file)| {
            file.imports
                .iter()
                .filter_map(|specifier| project.resolve(&file.path, specifier))
                .filter(|&target| lib[target] || !lib[f])
                .collect()
        })
        .collect();
    let order = order(&imports, &lib);

    let mut css = String::new();
    let mut diagnostics: Vec<Diagnostic> = order
        .iter()
        .flat_map(|&f| files[f].diagnostics.iter().cloned())
        .collect();
    let mut manifest = Manifest {
        files: files.len(),
        ..Manifest::default()
    };
    let error = |code, f: usize, span, message, help: String| {
        Diagnostic::error(code, &files[f].path, span, message, help)
    };

    // Each theme, with the value of each of its tokens in its rule.
    let mut themes = Vec::new();
    let mut declared: HashMap<(usize, usize), Declared> = HashMap::new();
    let mut variables: HashMap<&str, (usize, &Token)> = HashMap::new();
    for &f in &order {
        for (i, theme) in files[f].themes.iter().enumerate() {
            let known = declared
                .entry((f, i))
                .or_insert(Declared::of(&theme.tokens));
            let (rule, values) = tokens::theme_rule(theme.color_scheme.as_deref(), &theme.tokens);
            css.push_str(&rule);
            css.push('\n');
            // Every variable is declared once (SPEC 2.2).
            for token in &theme.tokens {
                let Some(&(first_file, first)) = variables.get(token.variable.as_str()) else {
                    variables.insert(&token.variable, (f, token));
                    continue;
                };
                let other = place(&files[first_file].path, first.span);
                let (message, help) = if first.path == token.path {
                    let message = format!("`{}` is declared by two themes.", token.path);
                    (
                        message,
                        format!(
                            "The other is at {other}. Declare each token in one theme, and change it for part of a page with t.layer()."
                        ),
                    )
                } else {
                    let message = format!(
                        "`{}` and `{}` both become `{}`.",
                        first.path, token.path, token.variable
                    );
                    (
                        message,
                        format!("The other is at {other}. Rename one of the two tokens."),
                    )
                };
                diagnostics.push(error(Code::F003, f, token.span, message, help));
            }
            for (token, value) in theme.tokens.iter().zip(&values) {
                for reference in token.references.iter().filter(|r| !known.token(r)) {
                    diagnostics.push(unknown_token(
                        &files[f].path,
                        token.span,
                        reference,
                        &theme.tokens,
                    ));
                }
                manifest.tokens.push(summary(token, value, known));
            }
            themes.push(((f, i), values));
        }
    }

    // Every block's class, to find two that collide (F010).
    let mut classes: HashMap<&str, (usize, Span)> = HashMap::new();
    for &f in &order {
        for rule in &files[f].rules {
            let Some(class) = &rule.class else { continue };
            let Some(&(first_file, first)) = classes.get(class.as_str()) else {
                classes.insert(class, (f, rule.span));
                continue;
            };
            let message = format!(
                "This block and the block at {} both get the class `{class}`.",
                place(&files[first_file].path, first)
            );
            let help = "Change either block by any character, a space is enough, and each gets a class of its own.".into();
            diagnostics.push(error(Code::F010, f, rule.span, message, help));
        }
    }

    let mut scopes = vec![Scope {
        name: "theme".into(),
        scheme: None,
        declared: HashMap::new(),
    }];
    let mut names: HashMap<&str, (usize, Span)> = HashMap::new();
    let nothing = Declared::of(&[]);
    for &f in &order {
        for layer in &files[f].layers {
            let (theme, known): (&[Token], _) = match project.theme(f, &layer.theme) {
                Target::Theme(file, theme) => {
                    diagnostics.extend(layer.diagnostics.iter().cloned());
                    let known = &declared[&(file, theme)];
                    let theme = &files[file].themes[theme];
                    if layer.color_scheme.is_some() && theme.color_scheme.is_none() {
                        let message =
                            "This theme has no colorScheme for the layer to change.".into();
                        let help = "Add colorScheme: 'light dark' to the theme, or remove it from the layer.".into();
                        diagnostics.push(error(Code::F001, f, layer.span, message, help));
                    }
                    let unknown = layer
                        .overrides
                        .iter()
                        .filter(|o| !known.token(&o.path))
                        .map(|o| (o.span, o.path.as_str()));
                    let groups = layer
                        .groups
                        .iter()
                        .filter(|g| !known.groups.contains(g.path.as_str()))
                        .map(|g| (g.span, g.path.as_str()));
                    let references = layer.overrides.iter().flat_map(|o| {
                        o.references
                            .iter()
                            .filter(|r| !known.token(r))
                            .map(|r| (o.span, r.as_str()))
                    });
                    for (span, path) in unknown.chain(groups).chain(references) {
                        diagnostics.push(unknown_token(&files[f].path, span, path, &theme.tokens));
                    }
                    (&theme.tokens, known)
                }
                // Not a theme, or not known to be one and not written like a
                // layer: `x.layer()` is another library's API.
                Target::Missing => continue,
                Target::Unknown if !layer.diagnostics.is_empty() => continue,
                Target::Unknown => (&[], &nothing),
            };
            let references = layer.references.iter();
            diagnostics.extend(references.filter_map(|r| project.check(f, r, &declared)));
            if layer.name.is_empty() {
                continue;
            }
            if let Some(&(file, span)) = names.get(layer.name.as_str()) {
                let message = format!("The layer `{}` is declared twice.", layer.name);
                let help = format!(
                    "The other is at {}. Layer names are global classes. Rename one of the two layers.",
                    place(&files[file].path, span)
                );
                diagnostics.push(error(Code::F005, f, layer.span, message, help));
            }
            names.entry(&layer.name).or_insert((f, layer.span));
            if let Some(&(file, span)) = classes.get(layer.name.as_str()) {
                let message = format!(
                    "The layer `{}` has the class of the block at {}.",
                    layer.name,
                    place(&files[file].path, span)
                );
                let help = "Rename the layer, or change the block by any character.".into();
                diagnostics.push(error(Code::F010, f, layer.span, message, help));
            }
            let color_scheme = layer.color_scheme.as_deref();
            let rule = tokens::layer_rule(theme, &layer.name, color_scheme, &layer.overrides);
            css.push_str(&rule.css);
            css.push('\n');
            let overrides = layer.overrides.iter().zip(&rule.declared);
            manifest.layers.push(LayerSummary {
                name: layer.name.clone(),
                color_scheme: layer.color_scheme.clone(),
                overrides: overrides
                    .map(|(o, (_, value))| summary(o, value, known))
                    .collect(),
                affected: rule
                    .affected
                    .iter()
                    .map(|&i| theme[i].path.clone())
                    .collect(),
            });
            // In a layer alone no other layer sets a pin, so a re-declared
            // token takes the value it falls back to.
            scopes.push(Scope {
                name: format!("layer {}", layer.name),
                scheme: color_scheme,
                declared: rule.declared.into_iter().collect(),
            });
        }
    }

    for &f in &order {
        for rule in &files[f].rules {
            match &rule.class {
                Some(class) => {
                    css.push_str(&format!(".{class}{{{}}}\n", rule.text));
                    manifest.blocks += 1;
                }
                None => css.push_str(&format!("{}\n", rule.text)),
            }
        }
        let references = files[f].references.iter();
        diagnostics.extend(references.filter_map(|r| project.check(f, r, &declared)));
    }

    project.colors(&order, &themes, &scopes, &mut diagnostics, &mut manifest);
    if let Some(name) = &options.cascade_layer {
        css = format!("@layer {name}{{\n{css}}}\n");
    }
    diagnostics.sort_by(|a, b| (&a.path, a.span.start.offset).cmp(&(&b.path, b.span.start.offset)));
    Ok(Output {
        css,
        diagnostics,
        manifest,
    })
}

/// Deserialized input may name anything: `link` indexes only what exists.
fn validate(analyses: &[Analysis], options: &Options) -> Result<(), String> {
    if let Contrast::Ratio(ratio) = options.contrast
        && !RATIOS.contains(&ratio)
    {
        return Err(format!(
            "the contrast option is {ratio}. Write a ratio from 1 to 21, or \"off\"."
        ));
    }
    for analysis in analyses {
        let origins = analysis
            .layers
            .iter()
            .map(|layer| &layer.theme)
            .chain(
                analysis
                    .layers
                    .iter()
                    .flat_map(|layer| &layer.references)
                    .map(|r| &r.theme),
            )
            .chain(analysis.references.iter().map(|reference| &reference.theme))
            .chain(analysis.bindings.iter().map(|binding| &binding.origin))
            .chain(analysis.exports.iter().map(|binding| &binding.origin));
        for origin in origins {
            if let Origin::Theme(i) = origin
                && *i >= analysis.themes.len()
            {
                return Err(format!(
                    "the analysis of {} names theme {i}, but it has only {}. Analyze the file again.",
                    analysis.path,
                    analysis.themes.len()
                ));
            }
        }
    }
    Ok(())
}

/// Whether a path is inside a library: the library's own path, or a path
/// under it, never a sibling that only starts the same (`pkg-other.ts`).
fn within(path: &str, lib: &str) -> bool {
    let lib = lib.trim_end_matches('/');
    path.strip_prefix(lib)
        .is_some_and(|rest| rest.is_empty() || rest.starts_with('/'))
}

/// Where a diagnostic can say something else is: `src/theme.ts:3`.
fn place(path: &str, span: Span) -> String {
    format!("{path}:{}", span.start.line)
}

/// What a theme declares: its token paths, the groups they are in, and its
/// variables.
struct Declared<'a> {
    tokens: HashSet<&'a str>,
    groups: HashSet<&'a str>,
    variables: HashSet<&'a str>,
}

impl<'a> Declared<'a> {
    fn of(tokens: &'a [Token]) -> Self {
        let groups = tokens
            .iter()
            .flat_map(|t| t.path.match_indices('.').map(|(at, _)| &t.path[..at]))
            .collect();
        Declared {
            tokens: tokens.iter().map(|t| t.path.as_str()).collect(),
            groups,
            variables: tokens.iter().map(|t| t.variable.as_str()).collect(),
        }
    }

    fn token(&self, path: &str) -> bool {
        self.tokens.contains(path)
    }
}

impl Project<'_> {
    /// What is wrong with a token reference in file `f`, if anything: its
    /// path is no token of its theme (F001), or its theme is no theme or
    /// comes from a module that was not read (F002).
    fn check(
        &self,
        f: usize,
        reference: &Reference,
        declared: &HashMap<(usize, usize), Declared>,
    ) -> Option<Diagnostic> {
        let (path, token) = (&self.files[f].path, &reference.path);
        let (from, name) = match &reference.theme {
            Origin::Import { from, name } => (from.as_str(), name.as_str()),
            _ => ("", ""),
        };
        let (message, help) = match self.theme(f, &reference.theme) {
            Target::Theme(file, theme) => {
                let tokens = &self.files[file].themes[theme].tokens;
                let known = declared[&(file, theme)].token(token);
                return (!known).then(|| unknown_token(path, reference.span, token, tokens));
            }
            Target::Missing => (
                format!("`{name}` from \"{from}\" is not a theme, so `{token}` is not a token."),
                INTERPOLATION_HELP,
            ),
            Target::Unknown => (
                format!(
                    "`{name}` comes from \"{from}\", a module Flair has not read, so `{token}` cannot be checked."
                ),
                "Add the package to the `libs` option, or import the theme from a file in the project.",
            ),
        };
        let (code, span) = (Code::F002, reference.span);
        Some(Diagnostic::error(code, path, span, message, help.into()))
    }
}

/// A token with its value in its rule.
fn summary(token: &Token, value: &str, theme: &Declared) -> TokenSummary {
    TokenSummary {
        path: token.path.clone(),
        variable: token.variable.clone(),
        value: value.to_owned(),
        derived: tokens::derived(token, &theme.variables),
    }
}

/// F001, with the closest token paths by edit distance.
fn unknown_token(path: &str, span: Span, token: &str, theme: &[Token]) -> Diagnostic {
    let mut closest: Vec<(usize, &str)> = theme
        .iter()
        .map(|t| (distance(token, &t.path), t.path.as_str()))
        .collect();
    closest.sort_by_key(|&(distance, _)| distance);
    let names: Vec<String> = closest
        .iter()
        .take(3)
        .map(|(_, path)| format!("`{path}`"))
        .collect();
    let help = match names.as_slice() {
        [] => format!("Declare `{token}` in the theme."),
        [one] => format!("Did you mean {one}? Or declare `{token}` in the theme."),
        [rest @ .., last] => format!(
            "Did you mean {} or {last}? Or declare `{token}` in the theme.",
            rest.join(", ")
        ),
    };
    Diagnostic::error(
        Code::F001,
        path,
        span,
        format!("`{token}` is not a token of this theme."),
        help,
    )
}

/// Levenshtein distance over characters.
fn distance(a: &str, b: &str) -> usize {
    let b: Vec<char> = b.chars().collect();
    let mut row: Vec<usize> = (0..=b.len()).collect();
    for (i, ca) in a.chars().enumerate() {
        let mut diagonal = row[0];
        row[0] = i + 1;
        for (j, &cb) in b.iter().enumerate() {
            let substitution = diagonal + usize::from(ca != cb);
            diagonal = row[j + 1];
            row[j + 1] = substitution.min(row[j] + 1).min(diagonal + 1);
        }
    }
    row[b.len()]
}
