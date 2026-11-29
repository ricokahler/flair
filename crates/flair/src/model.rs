//! The plain data `analyze` and `link` exchange. Front doors cache an
//! `Analysis` per file as JSON and call `link` again when one file changes.

use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

/// What one file declares (SPEC 6.1).
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Analysis {
    /// Project-relative, with `/` separators.
    pub path: String,
    /// Specifiers of value imports, re-exports and `import()`, in source order (SPEC 6.4).
    pub imports: Vec<String>,
    pub themes: Vec<Theme>,
    pub layers: Vec<Layer>,
    /// Blocks and global CSS in source order.
    pub rules: Vec<Rule>,
    /// Token references interpolated into rules, checked against their theme by `link`.
    pub references: Vec<Reference>,
    /// Names in this file that may hold a theme: `theme()` consts and imports.
    pub bindings: Vec<Binding>,
    /// Names this file exports that may hold a theme. `*` stands for `export * from`.
    pub exports: Vec<Binding>,
    /// Color pairs declared together (SPEC 7.2).
    pub pairs: Vec<Pair>,
    /// Color literals in color-bearing declarations (SPEC 7.1).
    pub literals: Vec<Literal>,
    pub diagnostics: Vec<Diagnostic>,
    /// The rewritten source (SPEC 6.5).
    pub code: String,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Theme {
    /// The `colorScheme` value, which becomes `color-scheme` (SPEC 2.1).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub color_scheme: Option<String>,
    pub tokens: Vec<Token>,
    pub span: Span,
}

/// One token of a theme, or one override of a layer.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Token {
    /// Keys joined with `.`, as written in code: `color.brandHover`.
    pub path: String,
    pub variable: String,
    /// The CSS value, references already replaced by `var()` (SPEC 2.3).
    pub value: String,
    pub span: Span,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Layer {
    pub name: String,
    pub theme: Origin,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub color_scheme: Option<String>,
    pub overrides: Vec<Token>,
    pub span: Span,
}

/// A block (with its class) or global CSS (without one).
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Rule {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub class: Option<String>,
    pub text: String,
    pub span: Span,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Reference {
    pub theme: Origin,
    pub path: String,
    pub span: Span,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Binding {
    pub name: String,
    pub origin: Origin,
}

/// Where a theme comes from: this file's `themes[i]`, or an export of another module.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Origin {
    Theme(usize),
    /// `name` is `default` for a default import and `*` for a namespace.
    Import {
        from: String,
        name: String,
    },
}

/// The text color and the background that apply to one rule.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Pair {
    pub color: String,
    pub background: String,
    /// The rule's own threshold, from a `/* contrast: N */` comment.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub contrast: Option<f64>,
    /// The declaration that makes the rule a pair.
    pub span: Span,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Literal {
    pub text: String,
    pub span: Span,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Span {
    pub start: Position,
    pub end: Position,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Position {
    /// Byte offset in the file.
    pub offset: u32,
    /// 1-based.
    pub line: u32,
    /// 1-based, in UTF-16 code units like JavaScript string indexes.
    pub column: u32,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Diagnostic {
    pub code: Code,
    pub severity: Severity,
    pub path: String,
    #[serde(flatten)]
    pub span: Span,
    pub message: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub help: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub fix: Option<Fix>,
}

impl Diagnostic {
    pub fn error(code: Code, path: &str, span: Span, message: String, help: String) -> Self {
        let path = path.to_owned();
        Diagnostic {
            code,
            severity: Severity::Error,
            path,
            span,
            message,
            help: Some(help),
            fix: None,
        }
    }
}

/// SPEC 7. `F000` is a file the parser cannot read.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub enum Code {
    F000,
    F001,
    F002,
    F003,
    F004,
    F005,
    F006,
    F007,
    F008,
    F101,
    F201,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Severity {
    Error,
}

/// Replace bytes `start..end` of the diagnostic's file with `text`.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Fix {
    pub start: u32,
    pub end: u32,
    pub text: String,
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Options {
    /// Wraps the stylesheet in `@layer NAME{...}`.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub cascade_layer: Option<String>,
    /// The minimum contrast ratio for F201, or `"off"`.
    pub contrast: Contrast,
    /// Path prefixes of library sources, emitted before the project's files.
    pub libs: Vec<String>,
    /// `compilerOptions.paths` from tsconfig.json, resolved against `base_url`.
    pub paths: BTreeMap<String, Vec<String>>,
    /// `compilerOptions.baseUrl`, relative to the project root.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub base_url: Option<String>,
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
#[serde(untagged)]
pub enum Contrast {
    Ratio(f64),
    Off(Off),
}

impl Default for Contrast {
    fn default() -> Self {
        Contrast::Ratio(4.5)
    }
}

/// The JSON string `"off"`.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Off {
    Off,
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct Output {
    pub css: String,
    pub diagnostics: Vec<Diagnostic>,
    pub manifest: Manifest,
}

/// The project's tokens and layers, for agents and docs.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct Manifest {
    pub tokens: Vec<TokenSummary>,
    pub layers: Vec<LayerSummary>,
    pub files: usize,
    pub blocks: usize,
    /// Color pairs whose contrast was computed in every context.
    pub pairs: usize,
    /// Color pairs skipped because a side cannot be known statically.
    pub unverified: usize,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LayerSummary {
    pub name: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub color_scheme: Option<String>,
    pub overrides: Vec<TokenSummary>,
    /// Paths of the derived tokens the layer re-declares.
    pub affected: Vec<String>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct TokenSummary {
    pub path: String,
    pub variable: String,
    pub value: String,
    /// The value uses another token of the theme (SPEC 2.3).
    pub derived: bool,
}
