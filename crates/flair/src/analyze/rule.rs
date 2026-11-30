//! Blocks and global CSS (SPEC 4, 6.3, 6.5): a template's text, its class
//! name and its rewrite, and what the checks need from its CSS: global
//! at-rules (F004), color pairs and color literals.

use std::ops::Range;

use oxc_ast::ast::{Expression, ObjectPropertyKind, TaggedTemplateExpression};
use oxc_semantic::SymbolId;
use oxc_span::GetSpan;

use super::{File, INTERPOLATION_HELP, Place, members};
use crate::model::{Code, Literal, Pair, Rule, Span};
use crate::source::Text;
use crate::{colors, css, hash, tree};

impl File<'_> {
    pub(super) fn block(&mut self, template: &TaggedTemplateExpression, global: bool) {
        let span = template.span;
        if self.nested > 0 {
            let message = "A block or global CSS must be a top-level statement or the value of a top-level declaration, so that it is declared once, when its module loads.".into();
            let help = "Move it to the top level of the module and choose it where it is used, with a variable or a class name: const open = css`...`; then className={isOpen ? open : closed}.";
            self.report(Code::F009, self.span(span), message, help);
        }
        let mut text = Text::default();
        for (i, quasi) in template.quasi.quasis.iter().enumerate() {
            text.raw(self.text(quasi.span), quasi.span.start as usize);
            let Some(expression) = template.quasi.expressions.get(i) else {
                continue;
            };
            let mut references = Vec::new();
            let value = match self.color_call(expression, Place::Block, &mut references) {
                Some(Ok(value)) => {
                    self.out.references.extend(references);
                    Some(value.text)
                }
                Some(Err(problem)) => {
                    let diagnostic = self.problem(problem);
                    self.out.diagnostics.push(diagnostic);
                    continue;
                }
                None => self.interpolation(expression),
            };
            match value {
                Some(value) => text.interpolation(&value, quasi.span.end as usize),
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
        self.check(&text, global);
        let text = text.text;
        let class = (!global).then(|| {
            let k = self.seen.entry(text.clone()).or_default();
            *k += 1;
            hash::class_name(&self.out.path, *k - 1, &text)
        });
        let value = class
            .as_ref()
            .map_or("void 0".into(), |class| format!("\"{class}\""));
        let (start, end) = (span.start as usize, span.end as usize);
        let statement = self.statement == Some(span.start);
        self.source
            .replace_expression(start, end, &value, statement);
        if let Some(class) = &class {
            self.names.classes.insert(span.start, class.clone());
        }
        let span = self.span(span);
        self.out.rules.push(Rule { class, text, span });
    }

    /// What the checks need from a rule's CSS: its misplaced at-rules (F004),
    /// its color pairs and literals, and its invalid check comments (F011).
    fn check(&mut self, text: &Text, global: bool) {
        let rule = css::scan(&text.text);
        for (range, name) in css::global_at_rules(&rule, &text.text) {
            let first = matches!(name.as_str(), "import" | "namespace" | "charset");
            if global && !first {
                continue;
            }
            let message = if first {
                format!("`@{name}` works only before every other rule of a stylesheet.")
            } else {
                format!("`@{name}` cannot be nested inside a style rule.")
            };
            let span = self.located(text, range);
            self.report(Code::F004, span, message, at_rule_help(&name));
        }
        let colors = colors::colors(&rule, &text.text);
        for pair in colors.pairs {
            self.out.pairs.push(Pair {
                color: text.text[pair.color].to_owned(),
                background: text.text[pair.background].to_owned(),
                contrast: pair.contrast,
                span: self.located(text, pair.declaration),
            });
        }
        for literal in colors.literals {
            self.out.literals.push(Literal {
                text: text.text[literal.clone()].to_owned(),
                span: self.located(text, literal),
                module: self.module,
            });
        }
        for comment in colors.invalid {
            let message = format!("`{}` is not a contrast ratio.", &text.text[comment.clone()]);
            let help = "Write a ratio from 1 to 21, like /* contrast: 3 */ for large text, or /* contrast: off */.";
            self.report(Code::F011, self.located(text, comment), message, help);
        }
    }

    /// What an interpolation other than a color function call contributes:
    /// `var(--name)` for a token reference, or a same-file block's class name.
    fn interpolation(&mut self, expression: &Expression) -> Option<String> {
        let (root, path) = members(expression)?;
        let block = self.symbol(root).map(|symbol| (symbol, path));
        if let Some(class) = block.and_then(|block| self.names.blocks.get(&block)) {
            return Some(class.clone());
        }
        let (value, reference) = self.reference(expression)?;
        self.out.references.push(reference);
        Some(value)
    }

    /// The span in the file of a range of a rule's text.
    fn located(&self, text: &Text, range: Range<usize>) -> Span {
        let range = text.range(range);
        self.source.span(range.start, range.end)
    }

    /// Remembers the class of each block a `const` holds, directly or in an
    /// object literal, under `path`, the keys that lead to it.
    pub(super) fn name_blocks(
        &mut self,
        symbol: SymbolId,
        path: &mut Vec<String>,
        init: &Expression,
    ) {
        match init.get_inner_expression() {
            Expression::TaggedTemplateExpression(template) => {
                if let Some(class) = self.names.classes.get(&template.span.start) {
                    let class = class.clone();
                    self.names.blocks.insert((symbol, path.clone()), class);
                }
            }
            Expression::ObjectExpression(object) => {
                for property in &object.properties {
                    if let ObjectPropertyKind::ObjectProperty(property) = property
                        && let Some(key) = tree::key(&property.key)
                    {
                        path.push(key);
                        self.name_blocks(symbol, path, &property.value);
                        path.pop();
                    }
                }
            }
            _ => {}
        }
    }
}

/// What to do with an at-rule a block or global CSS cannot hold (F004).
fn at_rule_help(name: &str) -> &'static str {
    match name {
        "import" | "namespace" | "charset" => {
            "Put it at the top of a CSS file, such as the app's CSS entry: browsers ignore it after other rules."
        }
        "keyframes" => {
            "Move it to css.global`...` and use it from the block by name, like animation: spin 1s linear infinite;"
        }
        "font-face" => {
            "Move it to css.global`...` and use it from the block by name, like font-family: Inter, sans-serif;"
        }
        "property" => {
            "Move it to css.global`...`: the custom property it registers works in every block."
        }
        _ => "Move it to css.global`...`: it orders the cascade layers of the whole page.",
    }
}
