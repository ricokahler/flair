//! The plain data `analyze` and `link` exchange. Front doors cache an
//! `Analysis` per file as JSON and call `link` again when one file changes.

use std::fmt;

use serde::de::{Deserializer, MapAccess, Visitor};
use serde::{Deserialize, Serialize};

/// What one file declares (SPEC 6.1).
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Analysis {
    /// Project-relative, with `/` separators.
    pub path: String,
    /// Specifiers of value imports and re-exports in source order, then of
    /// `import()` calls, which run later (SPEC 6.4).
    pub imports: Vec<String>,
    pub themes: Vec<Theme>,
    pub layers: Vec<Layer>,
    /// Blocks and global CSS in source order.
    pub rules: Vec<Rule>,
    /// Token references interpolated into rules, checked against their theme by `link`.
    /// A layer holds its own.
    pub references: Vec<Reference>,
    /// Names at the top level of the file's modules that may hold a theme:
    /// `theme()` consts and imports.
    pub bindings: Vec<Binding>,
    /// Every name this file exports, with what it holds. `*` stands for
    /// `export * from`.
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
    /// The CSS value, references already replaced by `var()` (SPEC 2.3). For
    /// a color function call, its formula (SPEC 2.7).
    pub value: String,
    /// The color function call the value comes from, which the theme rule
    /// works out when it knows every color the call takes (SPEC 2.7).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub call: Option<Call>,
    /// The paths its `{path}` references name, which must be tokens of its
    /// theme (F001).
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub references: Vec<String>,
    pub span: Span,
}

/// A color function call with a variable among its colors (SPEC 2.7). A
/// call of literal colors is no call: it is color2k's result.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Call {
    pub function: Function,
    pub colors: Vec<Input>,
    /// The other arguments, in order. `invert`'s weight is always given.
    pub numbers: Vec<f64>,
}

/// A color a call takes.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Input {
    /// A color as CSS, as the runtime keeps it: a literal color2k reads,
    /// trimmed, or a bare `var(--name)` of a token or a run-time variable.
    Css(String),
    Call(Call),
}

/// The color functions of SPEC 2.7, written as color2k's names for them.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(try_from = "String", into = "&'static str")]
pub enum Function {
    Mix,
    Darken,
    Lighten,
    Saturate,
    Desaturate,
    AdjustHue,
    Complement,
    Invert,
    Transparentize,
    Opacify,
    ReadableColor,
    ToHex,
    ToRgba,
    ToHsla,
    /// `hsla()` and `rgba()` of numbers make a color too.
    Hsla,
    Rgba,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Layer {
    /// Empty when the call names it with anything but a valid literal.
    pub name: String,
    pub theme: Origin,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub color_scheme: Option<String>,
    pub overrides: Vec<Token>,
    /// Empty objects in the overrides, like `color: {}`. Each must name a
    /// group of the theme (F001).
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub groups: Vec<Group>,
    /// Token references written as override values, like `t.color.brand`.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub references: Vec<Reference>,
    /// What is wrong with the call's arguments (F006). `link` reports it,
    /// and checks `references`, once `theme` turns out to be a theme: on an
    /// import, `x.layer()` may be another library's API.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub diagnostics: Vec<Diagnostic>,
    pub span: Span,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Group {
    /// Keys joined with `.`.
    pub path: String,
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
    /// Which of the file's modules declares it (SPEC 6.2): an `.astro`
    /// file's frontmatter and each of its scripts are modules of their own.
    pub module: usize,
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
    /// Something that is not a theme. Exported, it still hides an
    /// `export *` of the same name.
    Other,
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
    /// Which of the file's modules it is in, as for a `Binding`.
    pub module: usize,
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
    F009,
    F010,
    F011,
    F012,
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

#[derive(Clone, Debug, Default, PartialEq, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Options {
    /// Wraps the stylesheet in `@layer NAME{...}`.
    pub cascade_layer: Option<String>,
    /// The minimum contrast ratio for F201, from 1 to 21, or `"off"`.
    pub contrast: Contrast,
    /// Paths of library sources (a package name, or a folder), emitted
    /// before the project's files.
    pub libs: Vec<String>,
    /// `compilerOptions.paths` from tsconfig.json, resolved against
    /// `base_url`, in the order the file lists them, which breaks ties.
    #[serde(deserialize_with = "in_order")]
    pub paths: Vec<(String, Vec<String>)>,
    /// `compilerOptions.baseUrl`, relative to the project root.
    pub base_url: Option<String>,
}

/// A JSON object as its entries in the order it lists them.
fn in_order<'de, D: Deserializer<'de>>(json: D) -> Result<Vec<(String, Vec<String>)>, D::Error> {
    struct Entries;
    impl<'de> Visitor<'de> for Entries {
        type Value = Vec<(String, Vec<String>)>;
        fn expecting(&self, f: &mut fmt::Formatter) -> fmt::Result {
            f.write_str("an object of path patterns")
        }
        fn visit_map<M: MapAccess<'de>>(self, mut map: M) -> Result<Self::Value, M::Error> {
            let mut entries = Vec::new();
            while let Some(entry) = map.next_entry()? {
                entries.push(entry);
            }
            Ok(entries)
        }
    }
    json.deserialize_map(Entries)
}

#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(
    untagged,
    expecting = "the contrast option is a ratio from 1 to 21, or \"off\""
)]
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
#[derive(Clone, Copy, Debug, PartialEq, Eq, Deserialize)]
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
