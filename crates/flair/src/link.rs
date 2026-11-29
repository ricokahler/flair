//! `link` (SPEC 5, 6.4): the stylesheet in cascade order, the checks that
//! need the whole project, and the manifest.

use std::collections::{HashMap, HashSet};

use crate::analyze::INTERPOLATION_HELP;
use crate::model::{
    Analysis, Code, Diagnostic, LayerSummary, Manifest, Options, Origin, Output, Span, Token,
    TokenSummary,
};
use crate::{order::order, resolve::resolve, tokens};

pub fn link(analyses: &[Analysis], options: &Options) -> Output {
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

    let imports: Vec<Vec<usize>> = files
        .iter()
        .map(|file| {
            file.imports
                .iter()
                .filter_map(|specifier| project.resolve(&file.path, specifier))
                .collect()
        })
        .collect();
    let lib: Vec<bool> = files
        .iter()
        .map(|file| {
            options
                .libs
                .iter()
                .any(|prefix| file.path.starts_with(prefix.as_str()))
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

    let mut variables: HashMap<&str, &Token> = HashMap::new();
    for &f in &order {
        for theme in &files[f].themes {
            css.push_str(&tokens::theme_rule(
                theme.color_scheme.as_deref(),
                &theme.tokens,
            ));
            css.push('\n');
            // Every variable is declared once (SPEC 2.2).
            for token in &theme.tokens {
                let Some(first) = variables.get(token.variable.as_str()) else {
                    variables.insert(&token.variable, token);
                    continue;
                };
                let (message, help) = if first.path == token.path {
                    let message = format!("`{}` is declared by two themes.", token.path);
                    (
                        message,
                        "Declare each token in one theme, and change it for part of a page with t.layer().",
                    )
                } else {
                    let message = format!(
                        "`{}` and `{}` both become `{}`.",
                        first.path, token.path, token.variable
                    );
                    (message, "Rename one of the two tokens.")
                };
                let diagnostic =
                    Diagnostic::error(Code::F003, &files[f].path, token.span, message, help.into());
                diagnostics.push(diagnostic);
            }
            let summaries = theme
                .tokens
                .iter()
                .map(|token| summary(token, &theme.tokens));
            manifest.tokens.extend(summaries);
        }
    }

    let mut layers = HashSet::new();
    for &f in &order {
        for layer in &files[f].layers {
            let theme: &[Token] = match project.theme(f, &layer.theme) {
                Target::Theme(file, theme) => {
                    let theme = &files[file].themes[theme];
                    if layer.color_scheme.is_some() && theme.color_scheme.is_none() {
                        let message =
                            "This theme has no colorScheme for the layer to change.".into();
                        let help = "Add colorScheme: 'light dark' to the theme, or remove it from the layer.".into();
                        diagnostics.push(Diagnostic::error(
                            Code::F001,
                            &files[f].path,
                            layer.span,
                            message,
                            help,
                        ));
                    }
                    let theme = &theme.tokens;
                    for unknown in layer
                        .overrides
                        .iter()
                        .filter(|o| !theme.iter().any(|t| t.path == o.path))
                    {
                        diagnostics.push(unknown_token(
                            &files[f].path,
                            unknown.span,
                            &unknown.path,
                            theme,
                        ));
                    }
                    theme
                }
                Target::Missing => continue,
                Target::Unknown => &[],
            };
            if !layers.insert(layer.name.as_str()) {
                let message = format!("The layer `{}` is declared twice.", layer.name);
                let help = "Layer names are global classes. Rename one of the two layers.".into();
                diagnostics.push(Diagnostic::error(
                    Code::F005,
                    &files[f].path,
                    layer.span,
                    message,
                    help,
                ));
            }
            let color_scheme = layer.color_scheme.as_deref();
            let (rule, affected) =
                tokens::layer_rule(theme, &layer.name, color_scheme, &layer.overrides);
            css.push_str(&rule);
            css.push('\n');
            manifest.layers.push(LayerSummary {
                name: layer.name.clone(),
                color_scheme: layer.color_scheme.clone(),
                overrides: layer.overrides.iter().map(|o| summary(o, theme)).collect(),
                affected: affected
                    .into_iter()
                    .map(|i| theme[i].path.clone())
                    .collect(),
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
        for reference in &files[f].references {
            match (project.theme(f, &reference.theme), &reference.theme) {
                (Target::Theme(file, theme), _) => {
                    let theme = &files[file].themes[theme].tokens;
                    if !theme.iter().any(|t| t.path == reference.path) {
                        diagnostics.push(unknown_token(
                            &files[f].path,
                            reference.span,
                            &reference.path,
                            theme,
                        ));
                    }
                }
                (Target::Missing, Origin::Import { from, name }) => {
                    let message = format!(
                        "`{name}` from \"{from}\" is not a theme, so `{}` is not a token.",
                        reference.path
                    );
                    let help = INTERPOLATION_HELP.into();
                    diagnostics.push(Diagnostic::error(
                        Code::F002,
                        &files[f].path,
                        reference.span,
                        message,
                        help,
                    ));
                }
                _ => {}
            }
        }
    }

    if let Some(name) = &options.cascade_layer {
        css = format!("@layer {name}{{\n{css}}}\n");
    }
    diagnostics.sort_by(|a, b| (&a.path, a.span.start.offset).cmp(&(&b.path, b.span.start.offset)));
    Output {
        css,
        diagnostics,
        manifest,
    }
}

struct Project<'a> {
    files: Vec<&'a Analysis>,
    index: HashMap<&'a str, usize>,
    options: &'a Options,
}

enum Target {
    /// A file and the index of one of its themes.
    Theme(usize, usize),
    /// The name leads to an analyzed file that exports no theme by that name.
    Missing,
    /// The name leads outside the analyzed files.
    Unknown,
}

impl Project<'_> {
    fn resolve(&self, importer: &str, specifier: &str) -> Option<usize> {
        resolve(importer, specifier, self.options, &self.index)
    }

    fn theme(&self, file: usize, origin: &Origin) -> Target {
        self.follow(file, origin, &mut HashSet::new())
    }

    /// Follows imports and re-exports to the theme a name holds.
    fn follow(&self, file: usize, origin: &Origin, seen: &mut HashSet<(usize, String)>) -> Target {
        let (from, name) = match origin {
            Origin::Theme(theme) => return Target::Theme(file, *theme),
            Origin::Import { name, .. } if name == "*" => return Target::Missing,
            Origin::Import { from, name } => (from, name),
        };
        let Some(target) = self.resolve(&self.files[file].path, from) else {
            return Target::Unknown;
        };
        if !seen.insert((target, name.clone())) {
            return Target::Missing;
        }
        let exports = &self.files[target].exports;
        if let Some(export) = exports.iter().find(|export| export.name == *name) {
            return self.follow(target, &export.origin, seen);
        }
        let mut found = Target::Missing;
        let stars = exports
            .iter()
            .filter(|export| export.name == "*" && name != "default");
        for star in stars {
            let Origin::Import { from, .. } = &star.origin else {
                continue;
            };
            let through = Origin::Import {
                from: from.clone(),
                name: name.clone(),
            };
            match self.follow(target, &through, seen) {
                Target::Missing => {}
                Target::Unknown => found = Target::Unknown,
                theme => return theme,
            }
        }
        found
    }
}

fn summary(token: &Token, theme: &[Token]) -> TokenSummary {
    TokenSummary {
        path: token.path.clone(),
        variable: token.variable.clone(),
        value: token.value.clone(),
        derived: tokens::derived(token, theme),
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
