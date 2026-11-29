//! Blocks and global CSS (SPEC 4, 6.3, 6.5): a template's text, its class
//! name and its rewrite, and what the checks need from its CSS: global
//! at-rules (F004), color pairs and color literals.

use std::ops::Range;

use oxc_ast::ast::{Expression, ObjectPropertyKind, TaggedTemplateExpression};
use oxc_span::GetSpan;

use super::{File, INTERPOLATION_HELP, members};
use crate::model::{Code, Literal, Pair, Rule, Span};
use crate::source::Text;
use crate::{colors, css, hash, tree};

impl File<'_> {
    pub(super) fn block(&mut self, template: &TaggedTemplateExpression, global: bool) {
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

    /// The span in the file of a range of a rule's text.
    fn located(&self, text: &Text, range: Range<usize>) -> Span {
        self.source
            .span(text.file(range.start), text.file(range.end))
    }

    /// Remembers the class of each block a `const` holds, directly or in an object literal.
    pub(super) fn name_blocks(&mut self, name: &str, init: &Expression) {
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
