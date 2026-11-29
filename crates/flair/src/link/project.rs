//! The analyzed files of a project, and the theme that a name in one of
//! them holds (SPEC 6.2, 6.4).

use std::collections::{HashMap, HashSet};

use crate::model::{Analysis, Options, Origin};
use crate::resolve::resolve;

pub struct Project<'a> {
    /// In ascending path order.
    pub files: Vec<&'a Analysis>,
    pub index: HashMap<&'a str, usize>,
    pub options: &'a Options,
}

#[derive(PartialEq)]
pub enum Target {
    /// A file and the index of one of its themes.
    Theme(usize, usize),
    /// The name leads to an analyzed file that exports no theme by that name.
    Missing,
    /// The name leads outside the analyzed files.
    Unknown,
}

impl Project<'_> {
    pub fn resolve(&self, importer: &str, specifier: &str) -> Option<usize> {
        resolve(importer, specifier, self.options, &self.index)
    }

    /// Follows imports and re-exports to the theme a name holds. A loop with
    /// a visited set, since a chain of re-exports may be long or circular.
    pub fn theme(&self, file: usize, origin: &Origin) -> Target {
        let mut seen = HashSet::new();
        let mut found = Target::Missing;
        let mut pending = vec![(file, origin.clone())];
        while let Some((file, origin)) = pending.pop() {
            let (from, name) = match origin {
                Origin::Theme(theme) => return Target::Theme(file, theme),
                Origin::Import { from, name } if name != "*" => (from, name),
                _ => continue,
            };
            let Some(target) = self.resolve(&self.files[file].path, &from) else {
                found = Target::Unknown;
                continue;
            };
            if !seen.insert((target, name.clone())) {
                continue;
            }
            let exports = &self.files[target].exports;
            if let Some(export) = exports.iter().find(|export| export.name == name) {
                pending.push((target, export.origin.clone()));
                continue;
            }
            if name == "default" {
                continue;
            }
            // Pushed in reverse, so the first `export *` is followed first.
            for star in exports.iter().rev().filter(|export| export.name == "*") {
                if let Origin::Import { from, .. } = &star.origin {
                    let name = name.clone();
                    pending.push((
                        target,
                        Origin::Import {
                            from: from.clone(),
                            name,
                        },
                    ));
                }
            }
        }
        found
    }
}
