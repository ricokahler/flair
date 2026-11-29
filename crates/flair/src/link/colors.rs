//! The color checks of a project (SPEC 7.1, 7.2): the contexts its themes
//! and layers make, and how a fix names a token in a file.

use std::collections::HashMap;

use flair_color::Scheme;

use super::project::{Project, Target};
use crate::check::{self, Context, Swatch};
use crate::model::{Contrast, Diagnostic, Layer, Literal, Manifest, Origin, Token};

/// The theme alone, or a layer: what its rule declares (SPEC 7.2).
pub struct Scope<'a> {
    /// How a context names it: `theme`, `layer sale`.
    pub name: String,
    /// Its own `color-scheme`, if it sets one.
    pub scheme: Option<&'a str>,
    pub declared: HashMap<&'a str, &'a str>,
}

impl<'a> Scope<'a> {
    /// A layer's overrides and the tokens it re-declares. In a layer alone
    /// no other layer sets a pin, so a re-declared token takes the theme's
    /// value, computed again inside the layer.
    pub fn of(layer: &'a Layer, theme: &'a [Token], affected: &[usize]) -> Self {
        let declared = layer
            .overrides
            .iter()
            .chain(affected.iter().map(|&i| &theme[i]))
            .map(|token| (token.variable.as_str(), token.value.as_str()))
            .collect();
        Scope {
            name: format!("layer {}", layer.name),
            scheme: layer.color_scheme.as_deref(),
            declared,
        }
    }
}

impl Project<'_> {
    /// F101 and F201 (SPEC 7.1, 7.2): contexts from the emitted themes and
    /// layers, swatches from the theme's colors.
    pub fn colors(
        &self,
        order: &[usize],
        themes: &[(usize, usize)],
        scopes: &[Scope],
        diagnostics: &mut Vec<Diagnostic>,
        manifest: &mut Manifest,
    ) {
        let files = &self.files;
        let tokens = || {
            themes.iter().enumerate().flat_map(|(i, &(file, theme))| {
                files[file].themes[theme]
                    .tokens
                    .iter()
                    .map(move |token| (i, token))
            })
        };
        let root: HashMap<&str, &str> = tokens()
            .map(|(_, token)| (token.variable.as_str(), token.value.as_str()))
            .collect();
        let names: Vec<&str> = tokens().map(|(_, t)| t.variable.as_str()).collect();
        let computed = flair_color::computed(&names, &|name| Some(root.get(name)?.to_string()));
        let inherited: HashMap<&str, Option<String>> = names.into_iter().zip(computed).collect();
        // A layer that sets no color scheme keeps the theme's, and the last
        // theme to set one wins, as in the cascade.
        let scheme = themes
            .iter()
            .rev()
            .find_map(|&(f, t)| files[f].themes[t].color_scheme.as_deref());
        let contexts: Vec<Context> = scopes
            .iter()
            .flat_map(|scope| {
                let inherited = &inherited;
                schemes(scope.scheme.or(scheme))
                    .into_iter()
                    .map(move |scheme| Context {
                        name: format!("{} ({})", scope.name, check::word(scheme)),
                        scheme,
                        declared: &scope.declared,
                        inherited,
                    })
            })
            .collect();
        let swatches = check::swatches(tokens(), &contexts[..schemes(scheme).len()]);
        let found = |f: &usize| (files[*f].path.as_str(), *f);
        if let Contrast::Ratio(threshold) = self.options.contrast {
            let pairs = order
                .iter()
                .map(found)
                .flat_map(|(path, f)| files[f].pairs.iter().map(move |pair| (path, pair)));
            let contrast = check::contrast(pairs, &contexts, &swatches, threshold);
            diagnostics.extend(contrast.diagnostics);
            (manifest.pairs, manifest.unverified) = (contrast.checked, contrast.unverified);
        }
        if themes.is_empty() {
            return;
        }
        let literals = order
            .iter()
            .map(found)
            .flat_map(|(path, f)| files[f].literals.iter().map(move |literal| (path, literal)));
        let reference = |path: &str, literal: &Literal, swatch: &Swatch| {
            let file = self.index[path];
            let (f, t) = themes[swatch.theme];
            let root = files[file]
                .bindings
                .iter()
                .filter(|binding| binding.module == literal.module)
                .find_map(|binding| match &binding.origin {
                    // A namespace: the export of its module that is the theme.
                    Origin::Import { from, name } if name == "*" => {
                        let target = self.resolve(&files[file].path, from)?;
                        let export = files[target].exports.iter().find(|export| {
                            identifier(&export.name)
                                && self.theme(target, &export.origin) == Target::Theme(f, t)
                        })?;
                        Some(format!("{}.{}", binding.name, export.name))
                    }
                    origin => (self.theme(file, origin) == Target::Theme(f, t))
                        .then(|| binding.name.clone()),
                })?;
            Some(format!("${{{root}{}}}", accessor(&swatch.token.path)))
        };
        diagnostics.extend(check::literals(literals, &swatches, reference));
    }
}

/// The color schemes a `color-scheme` value allows (SPEC 7.2), in any
/// letter case. With none, a page is light.
fn schemes(color_scheme: Option<&str>) -> Vec<Scheme> {
    let words: Vec<String> = color_scheme
        .unwrap_or_default()
        .split_ascii_whitespace()
        .map(str::to_ascii_lowercase)
        .collect();
    let dark = words.iter().any(|word| word == "dark");
    let light = words.iter().any(|word| word == "light") || !dark;
    let allowed = [(light, Scheme::Light), (dark, Scheme::Dark)];
    allowed
        .into_iter()
        .filter_map(|(on, scheme)| on.then_some(scheme))
        .collect()
}

/// Whether an export name can follow a `.` in JavaScript.
fn identifier(name: &str) -> bool {
    name.starts_with(|c: char| c.is_ascii_alphabetic() || c == '_' || c == '$')
        && name
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'$')
}

/// A token path as JavaScript member access: `.color.brand`, `.space[2]`.
fn accessor(path: &str) -> String {
    path.split('.')
        .map(|key| match key.parse::<u32>() {
            Ok(index) if index.to_string() == key => format!("[{key}]"),
            _ if key.starts_with(|c: char| c.is_ascii_digit()) => format!("['{key}']"),
            _ => format!(".{key}"),
        })
        .collect()
}
