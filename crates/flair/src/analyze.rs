//! `analyze` (SPEC 6.1, 6.2, 6.5): one file's imports, themes, layers, blocks
//! and global CSS, and its rewritten source.

use std::collections::HashMap;

use oxc_allocator::Allocator;
use oxc_ast::ast::*;
use oxc_ast_visit::{Visit, walk};
use oxc_parser::{ParseOptions, Parser};
use oxc_span::GetSpan;

use crate::model::{
    Analysis, Binding, Code, Diagnostic, Layer, Origin, Position, Reference, Rule, Span, Theme,
    Token,
};
use crate::{css, hash, sfc, tokens, tree};

pub fn analyze(path: &str, source: &str) -> Analysis {
    let lines = std::iter::once(0)
        .chain(source.match_indices('\n').map(|(at, _)| at + 1))
        .collect();
    let mut file = File {
        source,
        lines,
        base: 0,
        out: Analysis {
            path: path.to_owned(),
            ..Analysis::default()
        },
        flair: HashMap::new(),
        blocks: HashMap::new(),
        seen: HashMap::new(),
        edits: Vec::new(),
        exported: Vec::new(),
    };
    for script in sfc::scripts(path, source) {
        file.script(script);
    }
    file.finish()
}

/// What a local name imported from `flair` is.
#[derive(Clone, Copy, PartialEq)]
enum Flair {
    Css,
    Theme,
    Namespace,
}

struct File<'s> {
    source: &'s str,
    /// The byte offset where each line starts.
    lines: Vec<usize>,
    /// Where the script being walked starts in the file.
    base: usize,
    out: Analysis,
    flair: HashMap<String, Flair>,
    /// Class names of blocks held in consts, by name: `title`, `size.sm`.
    blocks: HashMap<String, String>,
    /// How many blocks so far have each text, for `k` (SPEC 6.3).
    seen: HashMap<String, usize>,
    edits: Vec<(usize, usize, String)>,
    /// `(local, exported)` names, resolved once the whole file is read
    /// because `export { t }` may come before `t`.
    exported: Vec<(String, String)>,
}

impl File<'_> {
    fn script(&mut self, script: sfc::Script) {
        let allocator = Allocator::default();
        let text = &self.source[script.range.clone()];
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
            self.report(Code::F000, self.span(span), message, help);
            return;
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
        self.edits.sort_by_key(|edit| edit.0);
        let mut code = String::with_capacity(self.source.len());
        let mut at = 0;
        for (start, end, text) in &self.edits {
            code.push_str(&self.source[at..*start]);
            code.push_str(text);
            at = *end;
        }
        code.push_str(&self.source[at..]);
        self.out.code = code;
        self.out
    }

    fn span(&self, span: oxc_span::Span) -> Span {
        self.file_span(
            self.base + span.start as usize,
            self.base + span.end as usize,
        )
    }

    fn file_span(&self, start: usize, end: usize) -> Span {
        Span {
            start: self.position(start),
            end: self.position(end),
        }
    }

    fn position(&self, offset: usize) -> Position {
        let line = self.lines.partition_point(|&start| start <= offset);
        let start = self.lines[line - 1];
        let units = self
            .source
            .get(start..offset)
            .map_or(offset - start, |s| s.encode_utf16().count());
        Position {
            offset: offset as u32,
            line: line as u32,
            column: units as u32 + 1,
        }
    }

    fn text(&self, span: oxc_span::Span) -> &str {
        &self.source[self.base + span.start as usize..self.base + span.end as usize]
    }

    fn report(&mut self, code: Code, span: Span, message: String, help: &str) {
        let diagnostic = Diagnostic::error(code, &self.out.path, span, message, help.into());
        self.out.diagnostics.push(diagnostic);
    }

    /// Replaces source text, keeping its line breaks so that every later line
    /// keeps its number (SPEC 6.5).
    fn replace(&mut self, span: oxc_span::Span, text: &str) {
        let newlines = self.text(span).matches('\n').count();
        let (start, end) = (
            self.base + span.start as usize,
            self.base + span.end as usize,
        );
        self.edits
            .push((start, end, format!("{text}{}", "\n".repeat(newlines))));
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

    fn offset(&self, span: oxc_span::Span) -> u32 {
        (self.base + span.start as usize) as u32
    }

    /// The index of the theme a `theme()` call at `span` declared.
    fn theme_at(&self, span: oxc_span::Span) -> Option<usize> {
        let offset = self.offset(span);
        self.out
            .themes
            .iter()
            .rposition(|theme| theme.span.start.offset == offset)
    }

    fn binding(&self, name: &str) -> Option<&Origin> {
        self.out
            .bindings
            .iter()
            .rev()
            .find(|b| b.name == name)
            .map(|b| &b.origin)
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
            (Origin::Import { from, name }, [member]) if name == "*" => Some(Origin::Import {
                from: from.clone(),
                name: member.clone(),
            }),
            (Origin::Import { name, .. }, []) if name == "*" => None,
            (origin, []) => Some(origin.clone()),
            _ => None,
        }
    }

    fn theme(&mut self, call: &CallExpression) {
        let Some(Argument::ObjectExpression(object)) = call.arguments.first() else {
            let message = "theme() takes an object literal of tokens.".into();
            self.report(
                Code::F006,
                self.span(call.span),
                message,
                "Write the tokens inline: theme({ color: { brand: '#5b5bd6' } }).",
            );
            return;
        };
        let mut problems = Vec::new();
        let leaves = tree::leaves(object, &mut problems);
        let mut tokens = Vec::new();
        for leaf in leaves {
            if leaf.path[0] == "layer" {
                let message = "The top-level token key `layer` is reserved for t.layer().".into();
                self.report(
                    Code::F007,
                    self.span(leaf.span),
                    message,
                    "Rename the key, for example `layers` or `level`.",
                );
            } else {
                tokens.push(self.token(leaf));
            }
        }
        for problem in problems {
            self.report(
                Code::F006,
                self.span(problem.span),
                problem.message.into(),
                problem.help,
            );
        }
        let span = self.span(call.span);
        self.out.themes.push(Theme { tokens, span });
    }

    fn layer(&mut self, call: &CallExpression, theme: Origin) {
        let name = call
            .arguments
            .first()
            .and_then(Argument::as_expression)
            .and_then(tree::leaf);
        let name = name.filter(|name| {
            name.starts_with(|c: char| c.is_ascii_alphabetic() || c == '_')
                && name
                    .bytes()
                    .all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
        });
        let mut problems = Vec::new();
        let overrides = match call.arguments.get(1) {
            Some(Argument::ObjectExpression(object)) => tree::leaves(object, &mut problems),
            _ => {
                problems.push(tree::Problem {
                    span: call.span,
                    message: "t.layer() takes a name and an object literal of overrides.",
                    help: "Write the overrides inline: t.layer('sale', { color: { brand: '#e5484d' } }).",
                });
                Vec::new()
            }
        };
        // `x.layer()` on an import may be another library's API, so only a
        // local theme's layers are held to the rules.
        let local = matches!(theme, Origin::Theme(_));
        if name.is_none() && local {
            let message =
                "A layer name is a string literal that matches [A-Za-z_][A-Za-z0-9_-]*.".into();
            self.report(
                Code::F006,
                self.span(call.span),
                message,
                "Name the layer with a literal, for example t.layer('sale', { ... }).",
            );
        }
        let Some(name) = name.filter(|_| local || problems.is_empty()) else {
            return;
        };
        for problem in problems {
            self.report(
                Code::F006,
                self.span(problem.span),
                problem.message.into(),
                problem.help,
            );
        }
        let overrides = overrides.into_iter().map(|leaf| self.token(leaf)).collect();
        let span = self.span(call.span);
        self.out.layers.push(Layer {
            name,
            theme,
            overrides,
            span,
        });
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
        let mut text = String::new();
        let mut map = TextMap(Vec::new());
        for (i, quasi) in template.quasi.quasis.iter().enumerate() {
            // The raw text, as String.raw gives it: line endings become LF.
            let (raw, start) = (self.text(quasi.span), self.base + quasi.span.start as usize);
            let mut piece = 0;
            map.0.push((text.len(), start));
            for (cr, _) in raw.match_indices('\r') {
                text.push_str(&raw[piece..cr]);
                text.push('\n');
                piece = cr
                    + if raw[cr + 1..].starts_with('\n') {
                        2
                    } else {
                        1
                    };
                map.0.push((text.len(), start + piece));
            }
            text.push_str(&raw[piece..]);
            let Some(expression) = template.quasi.expressions.get(i) else {
                continue;
            };
            map.0
                .push((text.len(), self.base + quasi.span.end as usize));
            match self.interpolation(expression) {
                Some(value) => text.push_str(&value),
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
        if !global {
            self.at_rules(&css::scan(&text), &text, &map);
        }
        let class = (!global).then(|| {
            let k = self.seen.entry(text.clone()).or_default();
            *k += 1;
            hash::class_name(&self.out.path, *k - 1, &text)
        });
        match &class {
            Some(class) => self.replace(template.span, &format!("\"{class}\"")),
            None => self.replace(template.span, "void 0"),
        }
        let span = self.span(template.span);
        self.out.rules.push(Rule { class, text, span });
    }

    /// F004: at-rules that cannot nest inside a style rule (SPEC 4.4).
    fn at_rules(&mut self, rule: &css::Rule, text: &str, map: &TextMap) {
        for item in &rule.items {
            let range = match item {
                css::Item::Rule(rule) => {
                    self.at_rules(rule, text, map);
                    &rule.prelude
                }
                css::Item::Statement(range) => range,
                _ => continue,
            };
            let Some(name) = css::at_rule_name(text, range)
                .filter(|name| GLOBAL_AT_RULES.contains(&name.as_str()))
            else {
                continue;
            };
            let span = self.file_span(map.file(range.start), map.file(range.end));
            let message = format!("`@{name}` cannot be nested inside a style rule.");
            let help = "Move it to css.global`...` and refer to it from the block by name.";
            self.report(Code::F004, span, message, help);
        }
    }

    /// What an interpolation contributes: `var(--name)` for a token reference,
    /// or a same-file block's class name.
    fn interpolation(&mut self, expression: &Expression) -> Option<String> {
        let (root, mut path) = members(expression)?;
        let dotted = std::iter::once(root)
            .chain(path.iter().map(String::as_str))
            .collect::<Vec<_>>()
            .join(".");
        if let Some(class) = self.blocks.get(&dotted) {
            return Some(class.clone());
        }
        let theme = match self.binding(root)? {
            Origin::Import { from, name } if name == "*" && !path.is_empty() => Origin::Import {
                from: from.clone(),
                name: path.remove(0),
            },
            origin => origin.clone(),
        };
        if path.is_empty() {
            return None;
        }
        let variable = tokens::variable(path.iter().map(String::as_str));
        let span = self.span(expression.span());
        self.out.references.push(Reference {
            theme,
            path: path.join("."),
            span,
        });
        Some(format!("var({variable})"))
    }

    /// Remembers the class of each block a `const` holds, directly or in an object literal.
    fn name_blocks(&mut self, name: &str, init: &Expression) {
        match init {
            Expression::TaggedTemplateExpression(template) => {
                let offset = self.offset(template.span);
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

const GLOBAL_AT_RULES: [&str; 6] = [
    "keyframes",
    "font-face",
    "property",
    "import",
    "layer",
    "namespace",
];

/// Where each piece of a rule's text starts, in the text and in the file.
struct TextMap(Vec<(usize, usize)>);

impl TextMap {
    /// The file offset of a text offset. An offset inside an interpolation
    /// maps into its `${...}`.
    fn file(&self, at: usize) -> usize {
        let i = self
            .0
            .partition_point(|&(text, _)| text <= at)
            .saturating_sub(1);
        let (text, file) = self.0[i];
        let next = self.0.get(i + 1).map_or(usize::MAX, |&(_, file)| file);
        (file + at - text).min(next)
    }
}

pub const INTERPOLATION_HELP: &str = "Interpolate only a token, like ${t.color.brand}, or a block from this file, like .${title}. \
For a value known only at run time, use a custom property: css`width: var(--progress);` with style={{ '--progress': `${pct}%` }}.";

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
                    (s.local.name.as_str(), s.imported.name().as_str())
                }
                ImportDeclarationSpecifier::ImportDefaultSpecifier(s) => {
                    (s.local.name.as_str(), "default")
                }
                ImportDeclarationSpecifier::ImportNamespaceSpecifier(s) => {
                    (s.local.name.as_str(), "*")
                }
            };
            if from == "flair" {
                let export = match name {
                    "css" => Flair::Css,
                    "theme" => Flair::Theme,
                    "*" => Flair::Namespace,
                    _ => continue,
                };
                self.flair.insert(local.to_owned(), export);
            } else {
                let origin = Origin::Import {
                    from: from.clone(),
                    name: name.to_owned(),
                };
                self.out.bindings.push(Binding {
                    name: local.to_owned(),
                    origin,
                });
            }
        }
    }

    fn visit_export_named_declaration(&mut self, it: &ExportNamedDeclaration<'a>) {
        if it.export_kind.is_type() {
            return;
        }
        for specifier in it.specifiers.iter().filter(|s| !s.export_kind.is_type()) {
            self.exported.push((
                specifier.local.name().to_string(),
                specifier.exported.name().to_string(),
            ));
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
            let origin = Origin::Import {
                from: from.clone(),
                name: specifier.local.name().to_string(),
            };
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
        self.out.imports.push(from.clone());
        if it.exported.is_none() {
            let origin = Origin::Import {
                from,
                name: "*".into(),
            };
            self.out.exports.push(Binding {
                name: "*".into(),
                origin,
            });
        }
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
                    let origin = Origin::Theme(i);
                    self.out.exports.push(Binding {
                        name: "default".into(),
                        origin,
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
            let name = identifier.name.as_str();
            match init {
                Expression::CallExpression(call) => {
                    if let Some(i) = self.theme_at(call.span) {
                        let origin = Origin::Theme(i);
                        self.out.bindings.push(Binding {
                            name: name.to_owned(),
                            origin,
                        });
                    }
                }
                init => self.name_blocks(name, init),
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
