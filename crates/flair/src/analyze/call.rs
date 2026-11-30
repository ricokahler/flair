//! Values in `theme()` and `.layer()` arguments that are no literal, and
//! color function calls wherever they are written (SPEC 2.7, 4.3, 6.1):
//! what each argument is, read without running any code, and F012 for a
//! call Flair cannot read.

use flair_color::color2k;
use oxc_ast::ast::{Argument, CallExpression, Expression, UnaryOperator};
use oxc_span::{GetSpan, Span};

use super::{File, Flair};
use crate::calls::{self, bare_var};
use crate::model::{Call, Code, Function, Input, Reference};
use crate::tokens;
use crate::tree::{self, Problem, Value};

/// Where a call is written, which sets how a token is written in it: as
/// `'{color.brand}'` in a theme or a layer, as `t.color.brand` in a layer or
/// a block, and as a bare `var(--name)` string anywhere.
#[derive(Clone, Copy, PartialEq)]
pub enum Place {
    Theme,
    Layer,
    Block,
}

impl File<'_> {
    /// A value of `theme()` or `.layer()` arguments that is no literal: a
    /// color function call, and in a layer a token reference or a template
    /// literal of them (SPEC 6.1). Token references go to `references`.
    pub(super) fn value(
        &self,
        value: &Expression,
        place: Place,
        references: &mut Vec<Reference>,
    ) -> Option<Result<Value, Problem>> {
        if let Some(read) = self.color_call(value, place, references) {
            return Some(read);
        }
        if place != Place::Layer {
            return None;
        }
        let mut reference = |expression: &Expression| {
            let (value, reference) = self.reference(expression)?;
            references.push(reference);
            Some(value)
        };
        let text = match value {
            Expression::TemplateLiteral(template) => {
                let mut out = String::new();
                for (i, quasi) in template.quasis.iter().enumerate() {
                    out.push_str(quasi.value.cooked?.as_str()?);
                    if let Some(expression) = template.expressions.get(i) {
                        out.push_str(&reference(expression)?);
                    }
                }
                out
            }
            value => reference(value)?,
        };
        Some(Ok(Value {
            text,
            ..Value::default()
        }))
    }

    /// A color function call (SPEC 2.7), or None when `expression` is none:
    /// its formula and the call, or color2k's result when it takes only
    /// literal colors.
    pub(super) fn color_call(
        &self,
        expression: &Expression,
        place: Place,
        references: &mut Vec<Reference>,
    ) -> Option<Result<Value, Problem>> {
        let Expression::CallExpression(call) = expression.get_inner_expression() else {
            return None;
        };
        let function = self.color_function(&call.callee)?;
        let mut paths = Vec::new();
        let read = self.call(function, call, place, references, &mut paths);
        Some(read.map(|input| {
            let (text, call) = match input {
                Input::Call(call) => (calls::formula(&call), Some(call)),
                Input::Literal(color) => (color, None),
                Input::Variable(name) => (format!("var({name})"), None),
            };
            Value {
                text,
                call,
                references: paths,
                call_span: Some(expression.span()),
            }
        }))
    }

    /// The color function a callee names: one imported from `flair` or
    /// `color2k` (SPEC 6.2), directly or through a namespace.
    fn color_function(&self, callee: &Expression) -> Option<Function> {
        let imported = |identifier| {
            let symbol = self.symbol(identifier)?;
            self.names.flair.get(&symbol).copied()
        };
        match callee {
            Expression::Identifier(identifier) => match imported(identifier)? {
                Flair::Color(function) => Some(function),
                _ => None,
            },
            Expression::StaticMemberExpression(member) => match &member.object {
                Expression::Identifier(namespace)
                    if matches!(imported(namespace)?, Flair::Namespace | Flair::Colors) =>
                {
                    Function::named(&member.property.name)
                }
                _ => None,
            },
            _ => None,
        }
    }

    /// What a call makes: color2k's result, as a literal, when every color
    /// it takes is a literal, and the call otherwise.
    fn call(
        &self,
        function: Function,
        call: &CallExpression,
        place: Place,
        references: &mut Vec<Reference>,
        paths: &mut Vec<String>,
    ) -> Result<Input, Problem> {
        let problem = |span: Span, message: String| Problem {
            code: Code::F012,
            span,
            message,
            help: help(function, place),
        };
        let (colors, least, most) = function.arity();
        let arguments: Option<Vec<&Expression>> =
            call.arguments.iter().map(Argument::as_expression).collect();
        let Some(arguments) =
            arguments.filter(|a| (colors + least..=colors + most).contains(&a.len()))
        else {
            let message = format!("`{}()` takes {}.", function.name(), takes(function));
            return Err(problem(call.span, message));
        };
        let mut inputs = Vec::new();
        for &argument in &arguments[..colors] {
            inputs.push(self.color(argument, place, references, paths, &problem)?);
        }
        let mut numbers = Vec::new();
        for &argument in &arguments[colors..] {
            let Some(number) = number(argument) else {
                let message = format!(
                    "`{}` is not a finite number literal.",
                    self.text(argument.span())
                );
                return Err(problem(argument.span(), message));
            };
            numbers.push(number);
        }
        // color2k's default weight.
        if function == Function::Invert && numbers.is_empty() {
            numbers.push(1.0);
        }
        let literals: Option<Vec<&str>> = inputs
            .iter()
            .map(|input| match input {
                Input::Literal(color) => Some(color.as_str()),
                _ => None,
            })
            .collect();
        let Some(literals) = literals else {
            return Ok(Input::Call(Call {
                function,
                colors: inputs,
                numbers,
            }));
        };
        match calls::apply(function, &literals, &numbers) {
            Some(color) => Ok(Input::Literal(color)),
            None => {
                let message = format!("color2k throws on `{}`.", self.text(call.span));
                Err(problem(call.span, message))
            }
        }
    }

    /// One color a call takes: a literal color2k reads, a token, or the
    /// result of another call.
    fn color(
        &self,
        expression: &Expression,
        place: Place,
        references: &mut Vec<Reference>,
        paths: &mut Vec<String>,
        problem: &dyn Fn(Span, String) -> Problem,
    ) -> Result<Input, Problem> {
        let expression = expression.get_inner_expression();
        let span = expression.span();
        if let Expression::CallExpression(call) = expression
            && let Some(function) = self.color_function(&call.callee)
        {
            return self.call(function, call, place, references, paths);
        }
        if let Some(text) = tree::leaf(expression) {
            let css = tokens::value(&text);
            let braces = tokens::references(&text);
            // `{path}` is a token only where tokens are declared.
            if let Some(name) = bare_var(&css)
                && (place != Place::Block || braces.is_empty())
            {
                paths.extend(braces);
                return Ok(Input::Variable(name.to_owned()));
            }
            if color2k::parse_to_rgba(&css).is_none() {
                let message = format!("`{}` is not a color color2k reads.", self.text(span));
                return Err(problem(span, message));
            }
            return Ok(Input::Literal(css));
        }
        // A theme cannot refer to itself by name: it writes `{path}`.
        if place != Place::Theme
            && let Some((value, reference)) = self.reference(expression)
            && let Some(name) = bare_var(&value)
        {
            let name = name.to_owned();
            references.push(reference);
            return Ok(Input::Variable(name));
        }
        let message = format!(
            "`{}` is not a literal color, a token or a color function call.",
            self.text(span)
        );
        Err(problem(span, message))
    }
}

/// A number literal, negative too, that is finite.
fn number(expression: &Expression) -> Option<f64> {
    let value = match expression.get_inner_expression() {
        Expression::NumericLiteral(literal) => literal.value,
        Expression::UnaryExpression(unary) if unary.operator == UnaryOperator::UnaryNegation => {
            match unary.argument.get_inner_expression() {
                Expression::NumericLiteral(literal) => -literal.value,
                _ => return None,
            }
        }
        _ => return None,
    };
    value.is_finite().then_some(value)
}

/// What a function takes, for F012.
fn takes(function: Function) -> &'static str {
    match function.arity() {
        (2, ..) => "two colors and a number",
        (1, 1, _) => "a color and a number",
        (1, 0, 1) => "a color and, if you like, a number",
        (1, ..) => "a color",
        _ => "four numbers",
    }
}

/// F012's help: a valid call of `function` where it is written.
fn help(function: Function, place: Place) -> String {
    let token = |name: &str| match place {
        Place::Theme => format!("'{{color.{name}}}'"),
        _ => format!("t.color.{name}"),
    };
    let name = function.name();
    let example = match (function, function.arity()) {
        (Function::Hsla, _) => "hsla(240, 0.6, 0.52, 1)".to_owned(),
        (Function::Rgba, _) => "rgba(91, 91, 214, 1)".to_owned(),
        (_, (2, ..)) => format!("{name}({}, {}, 0.35)", token("text"), token("surface")),
        (Function::AdjustHue, _) => format!("{name}({}, 30)", token("brand")),
        (_, (1, 1, _)) => format!("{name}({}, 0.08)", token("brand")),
        _ => format!("{name}({})", token("brand")),
    };
    let example = match place {
        Place::Block => format!("${{{example}}}"),
        _ => example,
    };
    if function.arity().0 == 0 {
        return format!("Write each argument as a number literal: {example}.");
    }
    format!(
        "Write each color as a literal color or a token, like {}, and each amount as a number literal: {example}.",
        token("brand")
    )
}
