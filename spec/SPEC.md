# Flair 1.0 specification

Status: draft 1. This file is the single source of truth for behavior. The
JavaScript runtime in `packages/flair/src` is the reference implementation of
sections 1 to 5. The Rust compiler in `crates/flair` must produce the same
cascade result for the same program (section 6) and adds the checks in
section 7. When this file and the code disagree, fix one of them in the same
change.

Words used here: a **token** is a named design value. A **theme** is the set
of tokens. A **layer** (theme layer) is a class that overrides some tokens for
a subtree. A **block** is one `css` tagged template. A **site** is one place
in source code where a block is written.

## 1. Public API

The package `flair` exports exactly two names.

```ts
function theme<T extends TokenTree>(tokens: T): Theme<T>;
function css(strings: TemplateStringsArray, ...values: (string | number)[]): string;
namespace css {
  function global(strings: TemplateStringsArray, ...values: (string | number)[]): void;
}

type TokenTree = { readonly [key: string]: string | number | TokenTree };
type Theme<T> = Vars<T> & {
  layer(name: string, overrides: Overrides<T>): string;
};
// Vars<T>: same shape as T, every leaf is the string `var(--name)`.
// Overrides<T>: same shape as T, every key optional, leaves string | number.
```

- `theme(tokens)` declares tokens and returns typed references to them.
- `t.layer(name, overrides)` declares a theme layer and returns `name`, which
  is the class to put on an element.
- `` css`...` `` declares a block and returns its class name.
- `` css.global`...` `` declares global CSS (resets, `body`, `@keyframes`,
  `@font-face`). It returns nothing.

There is no other API. Variants are plain objects of blocks. Class names are
joined with ordinary string code. Runtime values enter through CSS custom
properties set in a `style` attribute.

## 2. Tokens

### 2.1 Shape

`tokens` is a tree of plain objects whose leaves are strings or numbers. Keys
match `[A-Za-z0-9_]+`. A leaf may sit at any depth, including the top level.

Two top-level keys are reserved. `layer` may not be used (compiler `F007`).
`colorScheme` is the theme's color scheme, for example `'light dark'` to
follow the system: it becomes the CSS property `color-scheme`, not a token,
so it has no variable and `theme()` returns no reference for it.

### 2.2 Variable names

The CSS variable for a token is `--` followed by its path segments joined with
`-`, where each segment is converted like this: insert `-` between a lowercase
letter or digit and an uppercase letter, then lowercase everything.

| Path | Variable |
| --- | --- |
| `color.brand` | `--color-brand` |
| `color.brandHover` | `--color-brand-hover` |
| `color.onBrand` | `--color-on-brand` |
| `space.2` | `--space-2` |
| `font.sizeXL` | `--font-size-xl` |
| `radius` | `--radius` |

Every variable is declared once: two paths that produce the same variable
name, or one path declared by two themes, are an error (compiler `F003`).

### 2.3 Values and references

A leaf value is converted with `String(value)` and trimmed. Inside a value,
`{path.to.token}` is a reference to another token and is replaced by
`var(--path-to-token)`. The pattern is `\{([A-Za-z0-9_.]+)\}`. A token whose
value uses another token's variable, written as a reference or as a raw
`var(--name)`, is a **derived token**.

### 2.4 Order

Tokens are listed depth first in JavaScript property order: keys that are
canonical array indexes (`"0"`, `"1"`, ... ) first in ascending numeric order,
then all other keys in insertion order. The compiler must reproduce this order
from source text.

### 2.5 Theme rule

A theme emits one rule:

```
:root{--color-surface:#fff;--color-brand:#5b5bd6;}
```

Exactly: `:root{`, then `color-scheme:VALUE;` if the theme has a color
scheme, then, for each token in order, `NAME:VALUE;`, then `}`.

In the stylesheet every rule, and every global CSS text, is followed by one
line feed.

### 2.6 What `theme()` returns

An object with the same shape as `tokens`, without `colorScheme`, where every
leaf is the string `var(NAME)`, plus the `layer` function.

## 3. Layers

`t.layer(name, overrides)`:

- `name` matches `[A-Za-z_][A-Za-z0-9_-]*`. Names are global. Declaring two
  layers with one name is an error (compiler `F005`).
- `overrides` is a partial token tree. Every path must exist in the theme
  (compiler `F001`; TypeScript reports it first). It may set `colorScheme`
  when the theme has one.
- Override values follow 2.3, so they may contain references.

The layer rule is `.NAME{` + declarations + `}` with declarations in this
order:

1. `color-scheme:VALUE;` if the layer sets the color scheme.
2. For every overridden token, in the order of 2.4 applied to `overrides`:
   `NAME--pin:VALUE;NAME:var(NAME--pin);`
3. For every **affected** token, in theme order:
   `NAME:var(NAME--pin, THEME VALUE);`. A token is affected when it is not
   overridden itself and its value, after applying the overrides, references
   an overridden or affected token (transitively), or uses `light-dark()` in
   a layer that sets the color scheme.

Affected tokens are re-declared so they are computed again inside the layer:
the hover color follows the brand, and a color scheme change reaches its
tokens however a browser or a CSS minifier treats `light-dark()` inside a
variable.

A **pin** (`NAME--pin`) records that a layer set a token directly. It is
inherited like any variable, and a re-declared token yields to it. So a layer
never undoes what a layer around it, or beside it on the same element, set
directly, and layers compose in any nesting and any order: a dark panel
inside a tinted page keeps the tint.

Example: with `brandHover: 'color-mix(in oklch, {color.brand}, black 15%)'`
in the theme, `t.layer('sale', { color: { brand: '#e5484d' } })` emits

```
.sale{--color-brand--pin:#e5484d;--color-brand:var(--color-brand--pin);--color-brand-hover:var(--color-brand-hover--pin, color-mix(in oklch, var(--color-brand), black 15%));}
```

A value that is only known at run time goes through a variable the app sets
inline: `t.layer('branded', { color: { brand: 'var(--user-brand)' } })` and
`<div class="branded" style="--user-brand: #0a7">`.

## 4. Blocks

### 4.1 Text

The text of a block is the template's raw strings (as in `String.raw`, so CSS
escapes such as `\201C` survive) joined with the interpolated values converted
by `String()`. Line endings are LF.

### 4.2 Rule

A block emits `.CLASS{TEXT}`. The text is not parsed, prefixed or rewritten.
Nesting (`&:hover { ... }`, `@media (...) { ... }`, `.child & { ... }`) is
native CSS nesting.

### 4.3 What may be interpolated

- A token reference: `${t.color.brand}`, `${t.space[2]}`. It contributes
  `var(--color-brand)`.
- The class name of a block declared in the same file: `.${title}:hover`.

Nothing else. The compiler reports anything else as `F002` and shows the
custom property pattern:

```tsx
const bar = css`width: var(--progress);`;
<div className={bar} style={{ '--progress': `${pct}%` }} />
```

### 4.4 Global at-rules

`@keyframes`, `@font-face`, `@property`, `@import`, `@namespace` and the
statement form of `@layer` (`@layer base, components;`) cannot nest inside a
style rule, so they are not allowed in a block (compiler `F004`). They go in
`css.global`. A nested `@layer name { ... }` block is ordinary CSS nesting and
is allowed.

### 4.5 Global CSS

`` css.global`TEXT` `` emits `TEXT` as is, with the same interpolation rules.

## 5. Precedence: later wins, and the importer is later

Flair never changes specificity. Between two rules of equal specificity the
one that comes later in the stylesheet wins, and the stylesheet order is:

1. Theme rules.
2. Layer rules, in declaration order.
3. Blocks and global CSS. Within a file, source order. Across files, a file
   comes after every file it imports.

So when a parent component passes one of its classes to a child component,
the parent's rule beats the child's own rule.

In the runtime the stylesheet has those three parts, and within the third
part rules appear in evaluation order: modules run after their imports. The
compiler reproduces that order from the import graph (6.4).

Each site is its own class. Two blocks with identical text in different
places get different class names, because one class has one position in the
stylesheet and the two sites may need different positions.

## 6. The compiler

### 6.1 Two operations

- `analyze(path, source)` is pure and per file. It returns the file's themes,
  layers, blocks, global CSS, imports, local diagnostics, and the rewritten
  source.
- `link(analyses, options)` takes every file's analysis and returns the
  stylesheet, the remaining diagnostics, and the manifest.

No JavaScript is executed. `theme()` and `.layer()` arguments must be object
literals whose values are string literals, number literals, template literals
without interpolation, or nested object literals (anything else is `F006`).
In a layer's overrides a value may also be a token reference (6.2), such as
`t.color.saleBrand`, or a template literal whose only interpolations are token
references; each contributes `var(--name)` and is checked like any other
reference. A theme cannot refer to itself this way: inside `theme()`, write
`{color.name}` (2.3).

### 6.2 What counts as Flair code

Only bindings imported from the module `flair` count: `import { css, theme }
from 'flair'`, including renamed imports (`css as c`). A `css` from any other
module is left alone.

A token reference is a member expression whose root identifier is either a
local `const` initialized with `theme(...)` or an imported binding. The path is
the member chain after the root (for a namespace import, after the first
member). Computed members must be string or number literals.

A layer declaration is a call `X.layer('name', { ... })` where `X` is a theme
binding as defined above.

### 6.3 Class names

`path` is the file's path relative to the project root with `/` separators
(for a library source, the package name followed by the path inside the
package). `k` is the zero-based index of this block among blocks with
identical text in the same file. Then

```
CLASS = 'f' + base36(hash53(path + '\0' + k + '\0' + text) mod 36^8), left-padded with '0' to 8 digits
```

`hash53` is cyrb53 with seed 0 over UTF-16 code units (see
`packages/flair/src/core.ts`). Because the name depends only on the file, the
stylesheet writer and the per-file rewrite need no shared state.

The runtime names classes differently (a content hash plus a counter per
site). Programs must not depend on the spelling of a class name.

### 6.4 Stylesheet order

Files are ordered the way JavaScript evaluates modules: by a depth-first
walk that starts at the **roots**, the files that no analyzed file imports,
taken in ascending path order. To visit a file, first visit each file it
imports (in source order of the import statements, skipping files already
visited or in progress), then emit the file. Files left unvisited after every
root (they sit in an import cycle with no entry) are then visited in ascending
path order. Type-only imports are ignored. `import()` with a string literal
counts. Relative specifiers and `tsconfig.json` / `jsconfig.json`
`compilerOptions.paths` and `baseUrl` are resolved against the set of analyzed
files; other specifiers add no edge. In an import cycle the order is stable
but carries no guarantee. Library sources (option `libs`) are emitted before
all project files.

The guarantee is therefore: a rule beats the rules of every file its own file
imports, directly or transitively. To override a component, declare the
override in a file that imports it.

The output is section 5's order: `:root` rules, layer rules, then each file's
blocks and global CSS. With option `cascadeLayer: 'NAME'` everything is
wrapped in a cascade layer (use `components` with Tailwind v4 so utilities
win): the stylesheet is `@layer NAME{`, a line feed, the rules as above, each
followed by its line feed, then `}` and a line feed.

### 6.5 Rewrite

In the rewritten source every `` css`...` `` becomes the string literal of its
class name, every `` css.global`...` `` becomes `void 0`, and the import
specifier `'flair'` becomes `'flair/static'`, whose `theme` only builds the
variable references and whose `css` throws. Everything else is left byte for
byte.

Each replacement is followed by as many newlines as the text it replaced
contained. The rewritten file therefore has the same number of lines as the
source and every line keeps its number, so no source map is needed.

### 6.6 Conformance

`spec/fixtures` holds programs with their expected result. For every fixture
the runtime's emitted CSS and the compiler's stylesheet must be equal after
renaming classes by order of first appearance. CI runs both.

## 7. Checks

Diagnostics have a code, a severity, a file, a span, a message and a `help`
line. `flair check --json` prints them as JSON, with a `fix` (replacement text
for a span) when one exists.

| Code | Meaning |
| --- | --- |
| `F000` | A file that does not parse. |
| `F001` | Unknown token. Help lists the closest token paths. |
| `F002` | An interpolation that is not a token or a same-file class. |
| `F003` | A variable declared twice: two token paths map to one name, or two themes declare one path. |
| `F004` | A global at-rule inside a block. |
| `F005` | Duplicate layer name. |
| `F006` | A `theme` or `layer` argument that is not a static literal. |
| `F007` | A top-level token named `layer`, which is reserved. |
| `F008` | A token uses `light-dark()` but the theme has no `colorScheme`. |
| `F101` | A color literal in a block or global rule. Help names the nearest token. |
| `F201` | Contrast below the threshold for a declared pair. |

### 7.1 `F101`: colors come from tokens

Checked in declarations of color-bearing properties: `color`, `background`,
`background-color`, `border` and `outline` and their longhands, `box-shadow`,
`text-shadow`, `text-decoration` and `text-decoration-color`, `column-rule`
and `column-rule-color`, `caret-color`, `accent-color`, `fill` and `stroke`.

A color literal written anywhere in such a value, including inside a
gradient, is off-system: a hex color, a named color (not `transparent`, not a
CSS-wide keyword) or a color function (`rgb`, `hsl`, `oklch`, ...) whose
arguments contain no `var()`. Literals inside `color-mix()`, `light-dark()`,
`contrast-color()` or a relative color are allowed, because those are how a
value is derived from a token.

The help names the nearest theme color by OKLab distance. When the literal
equals a token's value, the diagnostic carries a `fix` that replaces it with
the token reference. A comment `/* tokens: off */` inside a rule skips the
check for that rule. The check is off when the project declares no theme.

### 7.2 `F201`: declared together, checked together

Every rule that declares `color`, `background` or `background-color` forms a
**pair**: the nearest `color` and the nearest background, each taken from
that rule or from its enclosing rules in the same block (or the same global
rule). A rule with only one side and nothing to inherit forms no pair. A rule
whose selector has a pseudo-element (`::before`) forms a pair only when it
declares both sides itself, because it may draw no text.

For each pair the compiler evaluates both colors in every **context**: the
theme alone and the theme under each layer, each in the color schemes its
`color-scheme` allows (`light dark` is both, and no color scheme is light).
`light-dark()` picks its side. It evaluates hex, named colors,
`rgb`, `hsl`, `hwb`, `lab`, `lch`, `oklab`, `oklch`, `color()`,
`color-mix()`, `light-dark()`, `contrast-color()` and relative colors. A
translucent text color is composited over the background. Each context
stands alone. If either side cannot be evaluated in a context (`currentcolor`,
a gradient or image, a translucent background, or a variable that is not a
token, since it may be set inline at run time and its `var()` fallback would
be a guess), that context is skipped for the pair, the other contexts are
still checked, and the pair is counted as unverified in the summary.

The WCAG 2 contrast ratio must be at least the threshold: 4.5 by default,
set by option `contrast`, or per rule by a comment `/* contrast: 3 */` inside
that rule. `/* contrast: off */` skips the rule. One diagnostic is reported
per pair. It names the worst context and its two resolved colors, and lists
the other failing contexts.

## 8. Tools

One compiler, several front doors. All take the same options: `root`,
`include`, `exclude`, `libs`, `cascadeLayer` and `contrast`. Options can live
in `package.json` under `"flair"`. The compiler itself is pure: reading
files, watching and printing belong to these front doors.

| Entry | Does |
| --- | --- |
| `flair build -o flair.css` | Writes the stylesheet. `--watch` rebuilds. |
| `flair check [--json]` | Runs every check. Exit code 1 on errors. |
| `flair manifest [--md]` | Prints tokens, layers and counts for agents and docs. |
| `flair/vite` | Stylesheet, rewrite and hot updates for Vite. |
| `flair/postcss` | Stylesheet for anything that runs PostCSS (Next.js). |
| `flair/loader` | Rewrite for webpack, Rspack and Turbopack. |
| `flair/next` | `withFlair(config)`: registers the loader for Next.js. |

The stylesheet is loaded the same way everywhere: the app's CSS entry contains
`@import "flair";` and the Vite or PostCSS plugin replaces that at-rule with
the stylesheet.

With no build tool at all, importing `flair` runs the reference runtime, which
appends the same rules to a `<style data-flair>` element in the browser.
