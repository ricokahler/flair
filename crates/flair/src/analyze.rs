//! `analyze` (SPEC 6.1, 6.2, 6.5): one file's imports, themes, layers, blocks
//! and global CSS, and its rewritten source.

use std::{collections::HashMap, ops::Range};

use oxc_allocator::Allocator;
use oxc_ast::ast::*;
use oxc_ast_visit::{Visit, walk};
use oxc_parser::{ParseOptions, Parser};
use oxc_span::GetSpan;

use crate::model::{
    Analysis, Binding, Code, Diagnostic, Layer, Literal, Origin, Pair, Reference, Rule, Span,
    Theme, Token,
};
use crate::source::{Source, Text};
use crate::{colors, css, hash, sfc, tokens, tree};

pub fn analyze(path: &str, source: &str) -> Analysis {
    let mut file = File {
        source: Source::new(source),
        base: 0,
        out: Analysis {
            path: path.to_owned(),
            ..Analysis::default()
        },
        flair: HashMap::new(),
        blocks: HashMap::new(),
        seen: HashMap::new(),
        exported: Vec::new(),
    };
    for script in sfc::scripts(path, source) {
        file.script(script);
    }
    file.finish()
}

pub const INTERPOLATION_HELP: &str = "Interpolate only a token, like ${t.color.brand}, or a block from this file, like .${title}. \
For a value known only at run time, use a custom property: css`width: var(--progress);` with style={{ '--progress': `${pct}%` }}.";

/// What a local name imported from `flair` is.
#[derive(Clone, Copy, PartialEq)]
enum Flair {
    Css,
    Theme,
    Namespace,
}

struct File<'s> {
    source: Source<'s>,
    /// Where the script being walked starts in the file.
    base: usize,
    out: Analysis,
    flair: HashMap<String, Flair>,
    /// Class names of blocks held in consts, by name: `title`, `size.sm`.
    blocks: HashMap<String, String>,
    /// How many blocks so far have each text, for `k` (SPEC 6.3).
    seen: HashMap<String, usize>,
    /// `(local, exported)` names, resolved once the whole file is read
    /// because `export { t }` may come before `t`.
    exported: Vec<(String, String)>,
}

impl File<'_> {
    fn script(&mut self, script: sfc::Script) {
        let allocator = Allocator::default();
        let text = &self.source.text[script.range.clone()];
        // An .astro frontmatter may `return`, and nothing here runs anyway.
        let options = ParseOptions {
            allow_return_outside_function: true,
            ..ParseOptions::default()
        };
        let parsed = Parser::new(&allocator, text, script.source_type)
            .with_options(options)
            .parse();
        self.base = script.range.start;
        if let Some(error) = parsed.diagnostics.errors().next() {
            let span = error
                .labels
                .first()
                .map_or(oxc_span::Span::empty(0), |label| label.span());
            let message = format!("Cannot parse this file: {}", error.message);
            let help = "Fix the syntax error. Flair reads a file only when it parses.";
            return self.report(Code::F000, self.span(span), message, help);
        }
        self.visit_program(&parsed.program);
    }

    fn finish(mut self) -> Analysis {
        for (local, exported) in std::mem::take(&mut self.exported) {
            if let Some(origin) = self.binding(&local).cloned() {
                self.out.exports.push(Binding {
                    name: exported,
                    origin,
                });
            }
        }
        self.out.diagnostics.sort_by_key(|d| d.span.start.offset);
        self.out.code = self.source.rewritten();
        self.out
    }

    /// The file offsets of a span in the script being walked.
    fn range(&self, span: oxc_span::Span) -> (usize, usize) {
        (
            self.base + span.start as usize,
            self.base + span.end as usize,
        )
    }

    fn span(&self, span: oxc_span::Span) -> Span {
        let (start, end) = self.range(span);
        self.source.span(start, end)
    }

    fn text(&self, span: oxc_span::Span) -> &str {
        let (start, end) = self.range(span);
        &self.source.text[start..end]
    }

    /// The span in the file of a range of a rule's text.
    fn located(&self, text: &Text, range: Range<usize>) -> Span {
        self.source
            .span(text.file(range.start), text.file(range.end))
    }

    fn report(&mut self, code: Code, span: Span, message: String, help: &str) {
        let diagnostic = Diagnostic::error(code, &self.out.path, span, message, help.into());
        self.out.diagnostics.push(diagnostic);
    }

    fn replace(&mut self, span: oxc_span::Span, text: &str) {
        let (start, end) = self.range(span);
        self.source.replace(start, end, text);
    }

    /// A module specifier, rewriting `'flair'` to `'flair/static'`.
    fn module(&mut self, literal: &StringLiteral) -> String {
        let specifier = literal.value.as_str().unwrap_or_default().to_owned();
        if specifier == "flair" {
            let inside = oxc_span::Span::new(literal.span.start + 1, literal.span.end - 1);
            self.replace(inside, "flair/static");
        }
        specifier
    }

    fn bind(&mut self, name: &str, origin: Origin) {
        self.out.bindings.push(Binding {
            name: name.to_owned(),
            origin,
        });
    }

    fn binding(&self, name: &str) -> Option<&Origin> {
        self.out
            .bindings
            .iter()
            .rev()
            .find(|b| b.name == name)
            .map(|b| &b.origin)
    }

    /// The index of the theme a `theme()` call at `span` declared.
    fn theme_at(&self, span: oxc_span::Span) -> Option<usize> {
        let offset = self.range(span).0 as u32;
        self.out
            .themes
            .iter()
            .rposition(|theme| theme.span.start.offset == offset)
    }

    fn is_flair(&self, expression: &Expression, export: Flair) -> bool {
        match expression {
            Expression::Identifier(identifier) => {
                self.flair.get(identifier.name.as_str()) == Some(&export)
            }
            Expression::StaticMemberExpression(member) => {
                let name = if export == Flair::Css { "css" } else { "theme" };
                member.property.name == name && self.is_flair(&member.object, Flair::Namespace)
            }
            _ => false,
        }
    }

    /// `Some(false)` for a `css` tag, `Some(true)` for `css.global`.
    fn tag(&self, tag: &Expression) -> Option<bool> {
        if self.is_flair(tag, Flair::Css) {
            return Some(false);
        }
        match tag {
            Expression::StaticMemberExpression(member) if member.property.name == "global" => {
                self.is_flair(&member.object, Flair::Css).then_some(true)
            }
            _ => None,
        }
    }

    /// Where the theme an expression names comes from: `t`, or `ns.t` for a namespace import.
    fn origin(&self, expression: &Expression) -> Option<Origin> {
        let (root, path) = members(expression)?;
        match (self.binding(root)?, path.as_slice()) {
            (Origin::Import { from, name }, [member]) if name == "*" => Some(import(from, member)),
            (Origin::Import { name, .. }, []) if name == "*" => None,
            (origin, []) => Some(origin.clone()),
            _ => None,
        }
    }

    fn theme(&mut self, call: &CallExpression) {
        let mut problems = Vec::new();
        if let Some(tree) = tree::theme(call, &mut problems) {
            let color_scheme = tree.color_scheme.map(|leaf| tokens::value(&leaf.value));
            let tokens: Vec<Token> = tree
                .tokens
                .into_iter()
                .map(|leaf| self.token(leaf))
                .collect();
            for token in tokens
                .iter()
                .filter(|t| color_scheme.is_none() && t.value.contains("light-dark("))
            {
                let message = format!(
                    "`{}` uses light-dark(), but the theme has no colorScheme.",
                    token.path
                );
                let help = "Add colorScheme: 'light dark' to the theme, so the page follows the system scheme.";
                self.report(Code::F008, token.span, message, help);
            }
            let span = self.span(call.span);
            self.out.themes.push(Theme {
                color_scheme,
                tokens,
                span,
            });
        }
        self.problems(problems);
    }

    fn layer(&mut self, call: &CallExpression, theme: Origin) {
        let mut problems = Vec::new();
        let mut references = Vec::new();
        let mut reference = |expression: &Expression| {
            let (value, reference) = self.reference(expression)?;
            references.push(reference);
            Some(value)
        };
        let (name, tree) = tree::layer(call, &mut problems, Some(&mut reference));
        // `x.layer()` on an import may be another library's API, so only a
        // local theme's layers are held to the rules.
        if !matches!(theme, Origin::Theme(_)) && !problems.is_empty() {
            return;
        }
        self.problems(problems);
        let Some(name) = name else {
            return;
        };
        self.out.references.extend(references);
        let color_scheme = tree.color_scheme.map(|leaf| tokens::value(&leaf.value));
        let overrides = tree
            .tokens
            .into_iter()
            .map(|leaf| self.token(leaf))
            .collect();
        let span = self.span(call.span);
        self.out.layers.push(Layer {
            name,
            theme,
            color_scheme,
            overrides,
            span,
        });
    }

    fn problems(&mut self, problems: Vec<tree::Problem>) {
        for problem in problems {
            let message = problem.message.into();
            self.report(problem.code, self.span(problem.span), message, problem.help);
        }
    }

    fn token(&self, leaf: tree::Leaf) -> Token {
        let value = tokens::value(&leaf.value);
        let variable = tokens::variable(leaf.path.iter().map(String::as_str));
        Token {
            path: leaf.path.join("."),
            variable,
            value,
            span: self.span(leaf.span),
        }
    }

    fn block(&mut self, template: &TaggedTemplateExpression, global: bool) {
        let mut text = Text::default();
        for (i, quasi) in template.quasi.quasis.iter().enumerate() {
            text.raw(self.text(quasi.span), self.range(quasi.span).0);
            let Some(expression) = template.quasi.expressions.get(i) else {
                continue;
            };
            match self.interpolation(expression) {
                Some(value) => text.interpolation(&value, self.range(quasi.span).1),
                None => {
                    let message = format!(
                        "`${{{}}}` is not a token or a block from this file.",
                        self.text(expression.span())
                    );
                    self.report(
                        Code::F002,
                        self.span(expression.span()),
                        message,
                        INTERPOLATION_HELP,
                    );
                }
            }
        }
        let rule = css::scan(&text.text);
        if !global {
            for (range, name) in css::global_at_rules(&rule, &text.text) {
                let message = format!("`@{name}` cannot be nested inside a style rule.");
                let help = "Move it to css.global`...` and refer to it from the block by name.";
                self.report(Code::F004, self.located(&text, range), message, help);
            }
        }
        let colors = colors::colors(&rule, &text.text);
        for pair in colors.pairs {
            self.out.pairs.push(Pair {
                color: text.text[pair.color].to_owned(),
                background: text.text[pair.background].to_owned(),
                contrast: pair.contrast,
                span: self.located(&text, pair.declaration),
            });
        }
        for literal in colors.literals {
            let literal_text = text.text[literal.clone()].to_owned();
            let span = self.located(&text, literal);
            self.out.literals.push(Literal {
                text: literal_text,
                span,
            });
        }
        let text = text.text;
        let class = (!global).then(|| {
            let k = self.seen.entry(text.clone()).or_default();
            *k += 1;
            hash::class_name(&self.out.path, *k - 1, &text)
        });
        let literal = class
            .as_ref()
            .map_or("void 0".into(), |class| format!("\"{class}\""));
        self.replace(template.span, &literal);
        let span = self.span(template.span);
        self.out.rules.push(Rule { class, text, span });
    }

    /// What an interpolation contributes: `var(--name)` for a token reference,
    /// or a same-file block's class name.
    fn interpolation(&mut self, expression: &Expression) -> Option<String> {
        let (root, path) = members(expression)?;
        let dotted = std::iter::once(root)
            .chain(path.iter().map(String::as_str))
            .collect::<Vec<_>>();
        if let Some(class) = self.blocks.get(&dotted.join(".")) {
            return Some(class.clone());
        }
        let (value, reference) = self.reference(expression)?;
        self.out.references.push(reference);
        Some(value)
    }

    /// A token reference (SPEC 6.2): `t.color.brand` as `var(--color-brand)`,
    /// with where it was written so `link` can check it.
    fn reference(&self, expression: &Expression) -> Option<(String, Reference)> {
        let (root, mut path) = members(expression)?;
        let theme = match self.binding(root)? {
            Origin::Import { from, name } if name == "*" && !path.is_empty() => {
                import(from, &path.remove(0))
            }
            origin => origin.clone(),
        };
        if path.is_empty() {
            return None;
        }
        let variable = tokens::variable(path.iter().map(String::as_str));
        let (path, span) = (path.join("."), self.span(expression.span()));
        Some((format!("var({variable})"), Reference { theme, path, span }))
    }

    /// Remembers the class of each block a `const` holds, directly or in an object literal.
    fn name_blocks(&mut self, name: &str, init: &Expression) {
        match init {
            Expression::TaggedTemplateExpression(template) => {
                let offset = self.range(template.span).0 as u32;
                let rule = self
                    .out
                    .rules
                    .iter()
                    .rev()
                    .find(|rule| rule.span.start.offset == offset);
                if let Some(class) = rule.and_then(|rule| rule.class.clone()) {
                    self.blocks.insert(name.to_owned(), class);
                }
            }
            Expression::ObjectExpression(object) => {
                for property in &object.properties {
                    if let ObjectPropertyKind::ObjectProperty(property) = property
                        && let Some(key) = tree::key(&property.key)
                    {
                        self.name_blocks(&format!("{name}.{key}"), &property.value);
                    }
                }
            }
            _ => {}
        }
    }
}

fn import(from: &str, name: &str) -> Origin {
    Origin::Import {
        from: from.to_owned(),
        name: name.to_owned(),
    }
}

/// `root.a['b'][2]` as `("root", ["a", "b", "2"])`.
fn members<'e>(expression: &'e Expression) -> Option<(&'e str, Vec<String>)> {
    let mut path = Vec::new();
    let mut at = expression;
    loop {
        match at {
            Expression::Identifier(identifier) => {
                path.reverse();
                return Some((identifier.name.as_str(), path));
            }
            Expression::StaticMemberExpression(member) => {
                path.push(member.property.name.to_string());
                at = &member.object;
            }
            Expression::ComputedMemberExpression(member) => {
                path.push(tree::leaf(&member.expression)?);
                at = &member.object;
            }
            _ => return None,
        }
    }
}

impl<'a> Visit<'a> for File<'_> {
    fn visit_import_declaration(&mut self, it: &ImportDeclaration<'a>) {
        let from = self.module(&it.source);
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
            let (local, name) = match specifier {
                ImportDeclarationSpecifier::ImportSpecifier(s) => {
                    (&s.local, s.imported.name().as_str())
                }
                ImportDeclarationSpecifier::ImportDefaultSpecifier(s) => (&s.local, "default"),
                ImportDeclarationSpecifier::ImportNamespaceSpecifier(s) => (&s.local, "*"),
            };
            if from != "flair" {
                self.bind(&local.name, import(&from, name));
                continue;
            }
            let export = match name {
                "css" => Flair::Css,
                "theme" => Flair::Theme,
                "*" => Flair::Namespace,
                _ => continue,
            };
            self.flair.insert(local.name.to_string(), export);
        }
    }

    fn visit_export_named_declaration(&mut self, it: &ExportNamedDeclaration<'a>) {
        if it.export_kind.is_type() {
            return;
        }
        for specifier in it.specifiers.iter().filter(|s| !s.export_kind.is_type()) {
            let names = (
                specifier.local.name().to_string(),
                specifier.exported.name().to_string(),
            );
            self.exported.push(names);
        }
    }

    fn visit_export_from_declaration(&mut self, it: &ExportFromDeclaration<'a>) {
        let from = self.module(&it.source);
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
            self.out.exports.push(Binding {
                name: specifier.exported.name().to_string(),
                origin,
            });
        }
    }

    fn visit_export_all_declaration(&mut self, it: &ExportAllDeclaration<'a>) {
        let from = self.module(&it.source);
        if it.export_kind.is_type() {
            return;
        }
        if it.exported.is_none() {
            self.out.exports.push(Binding {
                name: "*".into(),
                origin: import(&from, "*"),
            });
        }
        self.out.imports.push(from);
    }

    fn visit_export_default_declaration(&mut self, it: &ExportDefaultDeclaration<'a>) {
        walk::walk_export_default_declaration(self, it);
        match &it.declaration {
            ExportDefaultDeclarationKind::Identifier(identifier) => {
                self.exported
                    .push((identifier.name.to_string(), "default".into()));
            }
            ExportDefaultDeclarationKind::CallExpression(call) => {
                if let Some(i) = self.theme_at(call.span) {
                    self.out.exports.push(Binding {
                        name: "default".into(),
                        origin: Origin::Theme(i),
                    });
                }
            }
            _ => {}
        }
    }

    fn visit_export_declaration(&mut self, it: &ExportDeclaration<'a>) {
        walk::walk_export_declaration(self, it);
        if let Declaration::VariableDeclaration(declaration) = &it.declaration {
            for declarator in &declaration.declarations {
                if let BindingPattern::BindingIdentifier(identifier) = &declarator.id {
                    self.exported
                        .push((identifier.name.to_string(), identifier.name.to_string()));
                }
            }
        }
    }

    fn visit_import_expression(&mut self, it: &ImportExpression<'a>) {
        if let Expression::StringLiteral(source) = &it.source {
            let from = self.module(source);
            self.out.imports.push(from);
        }
        walk::walk_import_expression(self, it);
    }

    fn visit_variable_declaration(&mut self, it: &VariableDeclaration<'a>) {
        walk::walk_variable_declaration(self, it);
        if it.kind != VariableDeclarationKind::Const {
            return;
        }
        for declarator in &it.declarations {
            let (BindingPattern::BindingIdentifier(identifier), Some(init)) =
                (&declarator.id, &declarator.init)
            else {
                continue;
            };
            match init {
                Expression::CallExpression(call) => {
                    if let Some(i) = self.theme_at(call.span) {
                        self.bind(&identifier.name, Origin::Theme(i));
                    }
                }
                init => self.name_blocks(&identifier.name, init),
            }
        }
    }

    fn visit_tagged_template_expression(&mut self, it: &TaggedTemplateExpression<'a>) {
        match self.tag(&it.tag) {
            Some(global) => self.block(it, global),
            None => walk::walk_tagged_template_expression(self, it),
        }
    }

    fn visit_call_expression(&mut self, it: &CallExpression<'a>) {
        if self.is_flair(&it.callee, Flair::Theme) {
            return self.theme(it);
        }
        if let Expression::StaticMemberExpression(member) = &it.callee
            && member.property.name == "layer"
            && let Some(origin) = self.origin(&member.object)
        {
            return self.layer(it, origin);
        }
        walk::walk_call_expression(self, it);
    }
}
