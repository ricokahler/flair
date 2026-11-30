//! What a module imports and exports (SPEC 6.2, 6.4): the specifiers that
//! order the stylesheet, what each imported name holds, and every name the
//! module exports, which `link` follows to the theme behind an import.

use oxc_ast::ast::*;

use super::{File, Flair, import};
use crate::model::{Binding, Function, Origin};

impl File<'_> {
    /// A static module specifier, rewriting `'flair'` to `'flair/static'`.
    fn module_specifier(&mut self, literal: &StringLiteral) -> String {
        let specifier = literal.value.as_str().unwrap_or_default().to_owned();
        if specifier == "flair" {
            let (start, end) = (literal.span.start + 1, literal.span.end - 1);
            self.source
                .replace(start as usize, end as usize, "flair/static");
        }
        specifier
    }

    pub(super) fn import(&mut self, it: &ImportDeclaration) {
        let from = self.module_specifier(&it.source);
        let specifiers = it.specifiers.as_ref().map_or(&[][..], |s| s.as_slice());
        let values: Vec<_> = specifiers
            .iter()
            .filter(|s| !matches!(s, ImportDeclarationSpecifier::ImportSpecifier(s) if s.import_kind.is_type()))
            .collect();
        if it.import_kind.is_type() || (values.is_empty() && !specifiers.is_empty()) {
            return;
        }
        self.out.imports.push(from.clone());
        for specifier in values {
            let name = match specifier {
                ImportDeclarationSpecifier::ImportSpecifier(s) => s.imported.name().as_str(),
                ImportDeclarationSpecifier::ImportDefaultSpecifier(_) => "default",
                ImportDeclarationSpecifier::ImportNamespaceSpecifier(_) => "*",
            };
            // color2k's color functions are Flair's (SPEC 6.2).
            if from != "flair" && from != "color2k" {
                self.bind(specifier.local(), import(&from, name));
                continue;
            }
            let export = match (from.as_str(), name) {
                ("flair", "css") => Flair::Css,
                ("flair", "theme") => Flair::Theme,
                ("flair", "*") => Flair::Namespace,
                (_, "*") => Flair::Colors,
                (_, name) => match Function::named(name) {
                    Some(function) => Flair::Color(function),
                    None => continue,
                },
            };
            if let Some(symbol) = specifier.local().symbol_id.get() {
                self.names.flair.insert(symbol, export);
            }
        }
    }

    pub(super) fn reexport(&mut self, it: &ExportFromDeclaration) {
        let from = self.module_specifier(&it.source);
        let values: Vec<_> = it
            .specifiers
            .iter()
            .filter(|s| !s.export_kind.is_type())
            .collect();
        if it.export_kind.is_type() || (values.is_empty() && !it.specifiers.is_empty()) {
            return;
        }
        self.out.imports.push(from.clone());
        for specifier in values {
            let origin = import(&from, &specifier.local.name());
            self.exported(&specifier.exported.name(), origin);
        }
    }

    pub(super) fn reexport_all(&mut self, it: &ExportAllDeclaration) {
        let from = self.module_specifier(&it.source);
        if it.export_kind.is_type() {
            return;
        }
        // `export * as ns` exports a namespace, which is no theme.
        let name = it.exported.as_ref().map_or("*".into(), |name| name.name());
        self.exported(&name, import(&from, "*"));
        self.out.imports.push(from);
    }

    /// `export { t }`, once the module is read: it may come before `t`.
    pub(super) fn export(&mut self, it: &ExportNamedDeclaration) {
        if it.export_kind.is_type() {
            return;
        }
        for specifier in it.specifiers.iter().filter(|s| !s.export_kind.is_type()) {
            let symbol = match &specifier.local {
                ModuleExportName::IdentifierReference(local) => self.symbol(local),
                _ => None,
            };
            self.exported(&specifier.exported.name(), self.holds(symbol));
        }
    }

    /// `export const t = ...`, `export function f() {}` and `export class C {}`.
    pub(super) fn export_declaration(&mut self, it: &ExportDeclaration) {
        let declared = match &it.declaration {
            Declaration::VariableDeclaration(declaration) => declaration
                .declarations
                .iter()
                .flat_map(|d| d.id.get_binding_identifiers())
                .collect(),
            Declaration::FunctionDeclaration(_) | Declaration::ClassDeclaration(_) => {
                it.declaration.id().into_iter().collect()
            }
            _ => Vec::new(),
        };
        for identifier in declared {
            self.exported(&identifier.name, self.holds(identifier.symbol_id.get()));
        }
    }

    /// `export default t` or `export default theme(...)`. An `export *`
    /// never exports `default`, so another default needs no record.
    pub(super) fn export_default(&mut self, it: &ExportDefaultDeclaration) {
        let origin = match it
            .declaration
            .as_expression()
            .map(Expression::get_inner_expression)
        {
            Some(Expression::Identifier(identifier)) => self.holds(self.symbol(identifier)),
            Some(Expression::CallExpression(call)) => self
                .theme_at(call.span)
                .map_or(Origin::Other, Origin::Theme),
            _ => return,
        };
        if origin != Origin::Other {
            self.exported("default", origin);
        }
    }

    fn exported(&mut self, name: &str, origin: Origin) {
        self.out.exports.push(Binding {
            name: name.to_owned(),
            origin,
            module: self.module,
        });
    }
}
