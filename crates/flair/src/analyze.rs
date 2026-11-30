//! `analyze` (SPEC 6.1, 6.2, 6.5): one file's imports, themes, layers, blocks
//! and global CSS, and its rewritten source.

use std::collections::HashMap;

use oxc_allocator::Allocator;
use oxc_ast::AstKind;
use oxc_ast::ast::*;
use oxc_ast_visit::{Visit, walk};
use oxc_parser::{ParseOptions, Parser};
use oxc_semantic::{Scoping, SemanticBuilder, SymbolId};
use oxc_span::GetSpan;

use crate::model::{
    Analysis, Binding, Code, Diagnostic, Function, Group, Layer, Origin, Reference, Span, Theme,
    Token,
};
use crate::source::Source;
use crate::{calls, sfc, tokens, tree};
use call::Place;

mod call;
mod module;
mod rule;

pub fn analyze(path: &str, source: &str) -> Analysis {
    let mut file = File {
        source: Source::new(source),
        out: Analysis {
            path: path.to_owned(),
            ..Analysis::default()
        },
        seen: HashMap::new(),
        module: 0,
        names: Names::default(),
        nested: 0,
        statement: None,
    };
    for (i, module) in sfc::modules(path, source).iter().enumerate() {
        file.module = i;
        file.read(module);
    }
    file.out.diagnostics.sort_by_key(|d| d.span.start.offset);
    file.out.code = file.source.rewritten();
    file.out
}

pub const INTERPOLATION_HELP: &str = "Interpolate only a token, like ${t.color.brand}, or a block from this file, like .${title}. \
For a value known only at run time, use a custom property: css`width: var(--progress);` with style={{ '--progress': `${pct}%` }}.";

/// What a local name imported from `flair` is (SPEC 6.2).
#[derive(Clone, Copy, PartialEq)]
enum Flair {
    Css,
    Theme,
    Namespace,
    Color(Function),
}

struct File<'s> {
    source: Source<'s>,
    out: Analysis,
    /// How many blocks so far have each text, for `k` (SPEC 6.3).
    seen: HashMap<String, usize>,
    /// The module being read, and what its names hold.
    module: usize,
    names: Names,
    /// How many of the nodes around the one being visited keep a block from
    /// being at the top level of its module (SPEC 4.6).
    nested: usize,
    /// Where the block that is the whole of an expression statement starts.
    statement: Option<u32>,
}

/// What the names of one module hold, by symbol (SPEC 6.2), so a parameter
/// or a local that shadows a name is never taken for it.
#[derive(Default)]
struct Names {
    scoping: Scoping,
    flair: HashMap<SymbolId, Flair>,
    /// Names that may hold a theme: `theme()` consts and imports.
    themes: HashMap<SymbolId, Origin>,
    /// The class of each block, by where its template starts.
    classes: HashMap<u32, String>,
    /// The class of each block a `const` holds, by the const and the keys
    /// that lead to the block through object literals: `title`, `size.sm`.
    blocks: HashMap<(SymbolId, Vec<String>), String>,
}

impl File<'_> {
    fn read(&mut self, module: &sfc::Module) {
        let allocator = Allocator::default();
        let options = ParseOptions {
            allow_return_outside_function: module.frontmatter,
            ..ParseOptions::default()
        };
        let parsed = Parser::new(&allocator, &module.text, module.source_type)
            .with_options(options)
            .parse();
        if let Some(error) = parsed.diagnostics.errors().next() {
            let span = error
                .labels
                .first()
                .map_or(oxc_span::Span::empty(0), |label| label.span());
            let message = format!("Cannot parse this file: {}", error.message);
            let help = "Fix the syntax error. Flair reads a file only when it parses.";
            return self.report(Code::F000, self.span(span), message, help);
        }
        let program = &parsed.program;
        self.names = Names {
            scoping: SemanticBuilder::new()
                .build(program)
                .semantic
                .into_scoping(),
            ..Names::default()
        };
        // Imports first: they are hoisted, so a name may be used above the
        // line that imports it.
        for statement in &program.body {
            match statement {
                Statement::ImportDeclaration(it) => self.import(it),
                Statement::ExportFromDeclaration(it) => self.reexport(it),
                Statement::ExportAllDeclaration(it) => self.reexport_all(it),
                _ => {}
            }
        }
        self.visit_program(program);
        for statement in &program.body {
            match statement {
                Statement::ExportNamedDeclaration(it) => self.export(it),
                Statement::ExportDeclaration(it) => self.export_declaration(it),
                Statement::ExportDefaultDeclaration(it) => self.export_default(it),
                _ => {}
            }
        }
    }

    fn span(&self, span: oxc_span::Span) -> Span {
        self.source.span(span.start as usize, span.end as usize)
    }

    fn text(&self, span: oxc_span::Span) -> &str {
        &self.source.text[span.start as usize..span.end as usize]
    }

    fn report(&mut self, code: Code, span: Span, message: String, help: &str) {
        let diagnostic = Diagnostic::error(code, &self.out.path, span, message, help.into());
        self.out.diagnostics.push(diagnostic);
    }

    /// The symbol an identifier refers to, if this module declares it.
    fn symbol(&self, identifier: &IdentifierReference) -> Option<SymbolId> {
        let reference = identifier.reference_id.get()?;
        self.names.scoping.get_reference(reference).symbol_id()
    }

    /// What a name holds. One at the top level may be named in a fix.
    fn bind(&mut self, identifier: &BindingIdentifier, origin: Origin) {
        let Some(symbol) = identifier.symbol_id.get() else {
            return;
        };
        let scoping = &self.names.scoping;
        if scoping.symbol_scope_id(symbol) == scoping.root_scope_id() {
            self.out.bindings.push(Binding {
                name: identifier.name.to_string(),
                origin: origin.clone(),
                module: self.module,
            });
        }
        self.names.themes.insert(symbol, origin);
    }

    /// What an exported name holds: where its theme comes from, or no theme.
    fn holds(&self, symbol: Option<SymbolId>) -> Origin {
        symbol
            .and_then(|symbol| self.names.themes.get(&symbol).cloned())
            .unwrap_or(Origin::Other)
    }

    /// The index of the theme a `theme()` call at `span` declared.
    fn theme_at(&self, span: oxc_span::Span) -> Option<usize> {
        self.out
            .themes
            .iter()
            .rposition(|theme| theme.span.start.offset == span.start)
    }

    fn is_flair(&self, expression: &Expression, export: Flair) -> bool {
        match expression {
            Expression::Identifier(identifier) => {
                let symbol = self.symbol(identifier);
                symbol.and_then(|symbol| self.names.flair.get(&symbol)) == Some(&export)
            }
            Expression::StaticMemberExpression(member) if export != Flair::Namespace => {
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

    /// What a member chain's root holds.
    fn root(&self, root: &IdentifierReference) -> Option<&Origin> {
        self.names.themes.get(&self.symbol(root)?)
    }

    /// Where the theme an expression names comes from: `t`, or `ns.t` for a namespace import.
    fn origin(&self, expression: &Expression) -> Option<Origin> {
        let (root, path) = members(expression)?;
        match (self.root(root)?, path.as_slice()) {
            (Origin::Import { from, name }, [member]) if name == "*" => Some(import(from, member)),
            (Origin::Import { name, .. }, []) if name == "*" => None,
            (origin, []) => Some(origin.clone()),
            _ => None,
        }
    }

    fn theme(&mut self, call: &CallExpression) {
        let mut problems = Vec::new();
        let mut read = |value: &Expression| self.value(value, Place::Theme, &mut Vec::new());
        if let Some(tree) = tree::theme(call, &mut problems, &mut read) {
            let color_scheme = tree
                .color_scheme
                .map(|leaf| tokens::value(&leaf.value.text));
            let (tokens, spans) = self.tokens(tree.tokens);
            let values = calls::theme_values(&tokens);
            self.rewrite(spans.into_iter().zip(values), tree.dropped);
            for token in tokens
                .iter()
                .filter(|t| color_scheme.is_none() && tokens::uses_light_dark(&t.value))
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
        for problem in problems {
            let diagnostic = self.problem(problem);
            self.out.diagnostics.push(diagnostic);
        }
    }

    fn layer(&mut self, call: &CallExpression, theme: Origin) {
        let mut problems = Vec::new();
        let mut references = Vec::new();
        let mut read = |value: &Expression| self.value(value, Place::Layer, &mut references);
        let (name, tree) = tree::layer(call, &mut problems, &mut read);
        let (overrides, spans) = self.tokens(tree.tokens);
        // Only on a theme of this file: on an import, `x.layer()` may be
        // another library's API (SPEC 6.5). A layer knows no token, so a
        // call's value in its rule is its formula.
        if matches!(theme, Origin::Theme(_)) {
            let values = overrides.iter().map(|o| o.value.clone());
            self.rewrite(spans.into_iter().zip(values), tree.dropped);
        }
        let layer = Layer {
            name: name.unwrap_or_default(),
            theme,
            color_scheme: tree
                .color_scheme
                .map(|leaf| tokens::value(&leaf.value.text)),
            overrides,
            groups: tree
                .groups
                .into_iter()
                .map(|(path, span)| Group {
                    path: path.join("."),
                    span: self.span(span),
                })
                .collect(),
            references,
            diagnostics: problems.into_iter().map(|p| self.problem(p)).collect(),
            span: self.span(call.span),
        };
        self.out.layers.push(layer);
    }

    fn problem(&self, problem: tree::Problem) -> Diagnostic {
        let span = self.span(problem.span);
        Diagnostic::error(
            problem.code,
            &self.out.path,
            span,
            problem.message,
            problem.help,
        )
    }

    /// The tokens a theme or a layer sets, and where each color function
    /// call among their values is written.
    fn tokens(&self, leaves: Vec<tree::Leaf>) -> (Vec<Token>, Vec<Option<oxc_span::Span>>) {
        let spans = leaves.iter().map(|leaf| leaf.value.call_span).collect();
        let tokens = leaves
            .into_iter()
            .map(|leaf| {
                let text = &leaf.value.text;
                Token {
                    path: leaf.path.join("."),
                    variable: tokens::variable(leaf.path.iter().map(String::as_str)),
                    value: tokens::value(text),
                    references: tokens::references(text)
                        .into_iter()
                        .chain(leaf.value.references)
                        .collect(),
                    call: leaf.value.call,
                    span: self.span(leaf.span),
                }
            })
            .collect();
        (tokens, spans)
    }

    /// Writes each color function call as its value in its rule, a
    /// parenthesized string literal (SPEC 6.5), and a call a repeated key
    /// overwrote as its own text, so that no call is left to run.
    fn rewrite(
        &mut self,
        calls: impl Iterator<Item = (Option<oxc_span::Span>, String)>,
        dropped: Vec<tree::Value>,
    ) {
        let dropped = dropped
            .into_iter()
            .map(|value| (value.call_span, value.text));
        for (span, value) in calls.chain(dropped) {
            if let Some(span) = span {
                let value = serde_json::to_string(&value).unwrap_or_default();
                let (start, end) = (span.start as usize, span.end as usize);
                self.source.replace_expression(start, end, &value, false);
            }
        }
    }

    /// A token reference (SPEC 6.2): `t.color.brand` as `var(--color-brand)`,
    /// with where it was written so `link` can check it.
    fn reference(&self, expression: &Expression) -> Option<(String, Reference)> {
        let (root, mut path) = members(expression)?;
        // A computed member is one key, so `t['a.b']` names no token.
        if !path.iter().all(|key| tree::is_key(key)) {
            return None;
        }
        let theme = match self.root(root)? {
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
}

fn import(from: &str, name: &str) -> Origin {
    Origin::Import {
        from: from.to_owned(),
        name: name.to_owned(),
    }
}

/// `root.a['b'][2]` as the root identifier and `["a", "b", "2"]`.
fn members<'e, 'a>(
    expression: &'e Expression<'a>,
) -> Option<(&'e IdentifierReference<'a>, Vec<String>)> {
    let mut path = Vec::new();
    let mut at = expression;
    loop {
        match at {
            Expression::Identifier(identifier) => {
                path.reverse();
                return Some((identifier, path));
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

/// The nodes a block may sit in and still be at the top level of its
/// module, where it runs exactly once, when the module loads (SPEC 4.6).
fn top_level(kind: AstKind) -> bool {
    matches!(
        kind,
        AstKind::Program(_)
            | AstKind::ExpressionStatement(_)
            | AstKind::VariableDeclaration(_)
            | AstKind::VariableDeclarator(_)
            | AstKind::ExportDeclaration(_)
            | AstKind::ExportDefaultDeclaration(_)
            | AstKind::ObjectExpression(_)
            | AstKind::ObjectProperty(_)
            | AstKind::ArrayExpression(_)
            | AstKind::ParenthesizedExpression(_)
            | AstKind::TSAsExpression(_)
            | AstKind::TSSatisfiesExpression(_)
            | AstKind::TSNonNullExpression(_)
            | AstKind::TSTypeAssertion(_)
    )
}

impl<'a> Visit<'a> for File<'_> {
    fn enter_node(&mut self, kind: AstKind<'a>) {
        self.nested += usize::from(!top_level(kind));
    }

    fn leave_node(&mut self, kind: AstKind<'a>) {
        self.nested -= usize::from(!top_level(kind));
    }

    // Module declarations are read before the walk.
    fn visit_import_declaration(&mut self, _: &ImportDeclaration<'a>) {}

    fn visit_export_all_declaration(&mut self, _: &ExportAllDeclaration<'a>) {}

    fn visit_export_from_declaration(&mut self, _: &ExportFromDeclaration<'a>) {}

    // `import('flair')` is no static import: it stays as written and loads
    // the runtime.
    fn visit_import_expression(&mut self, it: &ImportExpression<'a>) {
        if let Expression::StringLiteral(source) = &it.source {
            let specifier = source.value.as_str().unwrap_or_default().to_owned();
            self.out.imports.push(specifier);
        }
        walk::walk_import_expression(self, it);
    }

    fn visit_expression_statement(&mut self, it: &ExpressionStatement<'a>) {
        if let Expression::TaggedTemplateExpression(template) = &it.expression {
            self.statement = Some(template.span.start);
        }
        walk::walk_expression_statement(self, it);
    }

    // Each const is bound once its own declarator is read, so a later one
    // in the same declaration may use it.
    fn visit_variable_declaration(&mut self, it: &VariableDeclaration<'a>) {
        for declarator in &it.declarations {
            self.visit_variable_declarator(declarator);
            let (
                VariableDeclarationKind::Const,
                BindingPattern::BindingIdentifier(identifier),
                Some(init),
            ) = (it.kind, &declarator.id, &declarator.init)
            else {
                continue;
            };
            match init.get_inner_expression() {
                Expression::CallExpression(call) => {
                    if let Some(i) = self.theme_at(call.span) {
                        self.bind(identifier, Origin::Theme(i));
                    }
                }
                init => {
                    if let Some(symbol) = identifier.symbol_id.get() {
                        self.name_blocks(symbol, &mut Vec::new(), init);
                    }
                }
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
