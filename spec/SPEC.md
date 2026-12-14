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

The package `flair` exports `theme`, `css`, `themeVars`, `recipe`,
`slotRecipe` and the color functions of color2k (2.7).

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
- `mix`, `darken`, `readableColor` and the rest of color2k derive colors
  (2.7).

### 1.1 Selection and runtime inputs

These helpers are identical in `flair` and `flair/static`. They neither
read a document nor write rules. The compiler leaves these calls in place.

- `themeVars(t, overrides)` walks a partial tree of the references returned
  by `theme`. Each supplied leaf gives one entry in a fresh style object,
  keyed by its CSS variable name. Numbers become strings without units.
  Token references in braces expand as in 2.3. Undefined leaves are omitted.
  Unknown paths and invalid leaves throw a TypeError. The root `colorScheme`
  and `layer` have no variable. This sets individual values. A layer
  referencing an input variable re-declares dependent tokens as in section 3.
- `recipe(config)` returns a function of an optional object of choices.
  It joins nonempty class strings with spaces, in order from `base` through
  the matching entries of `variants` in key order, then matching
  `compoundVariants` in array order, then the caller's `className`.
  This order does not change CSS precedence. Each variant maps a choice
  to classes. Undefined uses `defaultVariants` and an otherwise unspecified
  boolean uses false. Null suppresses selection. A compound's `className`
  applies if every specified choice in `when` matches. Arrays permit any
  listed value. `VariantProps<typeof fn>` describes the variant choices.
- `slotRecipe(config)` adds an ordered `slots` list. Classes at each level
  are partial maps keyed by slot. The result of one selection has a string
  per slot, empty when nothing matched. A caller may add classes by slot
  or supply a single `className` string for the first slot.

Both recipe functions expose the declared keys in `variantKeys` as arrays
of strings in Object.keys order and the explicit `defaultVariants` as an
object. Both maps are empty when omitted. Slot recipes also expose `slots`
in declaration order. These properties are read-only in TypeScript.

### 1.2 Tools

`flair/compiler` exposes `analyze` and `link` (6.1), the `format` and
`summary` diagnostics helpers, and `load(bytes)`. Outside Node, load
the bytes of `flair/compiler.wasm` before analysis. Source offsets count
UTF-8 bytes. Neither application entry imports the compiler.

## 2. Tokens

### 2.1 Shape

`tokens` is a tree of plain objects whose leaves are strings or numbers. Keys
match `[A-Za-z0-9_]+` and are not `__proto__`, which in an object literal sets
the prototype instead of a key (compiler `F006`). A leaf may sit at any depth,
including the top level.

Two top-level keys are reserved. `layer` may not be used, whatever its value
(compiler `F007`).
`colorScheme` is the theme's color scheme, for example `'light dark'` to
follow the system: it becomes the CSS property `color-scheme`, not a token,
so it has no variable and `theme()` returns no reference for it. Its value is
a plain string, never a color function call (compiler `F006`).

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
`var(--path-to-token)`. The pattern is `\{([A-Za-z0-9_.]+)\}`. The path must
be a token of the theme (compiler `F001`).

A value **uses** a variable when it contains `var(--name)` or
`var(--name, fallback)`, with or without spaces inside the parentheses. The
pattern is `var\([ \t\n\r\f]*(--[A-Za-z0-9_-]+)[ \t\n\r\f]*[,)]`, and `var`
is matched in any letter case, as CSS reads it. A token whose value uses
another token's variable, written as a reference or as a raw `var(--name)`, is
a **derived token**.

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

### 2.7 Color functions

Flair's color system is color2k 2.2, Flair's one dependency. `flair` exports
every name color2k exports, and each is color2k's function: same arguments,
same results. `flair/static` (6.5) exports them too.

Fourteen of them make a color from a color, and these also accept a token as
a color:

| Function | Result |
| --- | --- |
| `mix(a, b, weight)` | `a` moved toward `b` by `weight` (0 to 1) |
| `darken(c, amount)`, `lighten(c, amount)` | HSL lightness minus or plus `amount` (0 to 1) |
| `saturate(c, amount)`, `desaturate(c, amount)` | HSL saturation plus or minus `amount` |
| `adjustHue(c, degrees)`, `complement(c)` | the hue turned by `degrees`, or by 180 |
| `invert(c, weight?)` | the inverse color, `weight` of the way (default 1) |
| `transparentize(c, amount)`, `opacify(c, amount)` | alpha minus or plus `amount` |
| `readableColor(c)` | `#000` or `#fff`, whichever text reads better on `c` |
| `toHex(c)`, `toRgba(c)`, `toHsla(c)` | the same color written another way |

A color argument is a color color2k reads (hex, comma-separated `rgb()`,
`rgba()`, `hsl()` or `hsla()`, a named color, `transparent`), a token, or the
result of another of these calls. A token is written `'{color.brand}'` in a
theme or a layer (2.3), or as a bare `var(--name)` string anywhere, such as
`t.color.brand`. A `var()` of a variable that is not a token, such as a
run-time `'var(--user-brand)'`, is a color too, and never known. Every other
argument is a finite number. `hsla()` and `rgba()` of numbers make a color
too.

With only literal colors, a call is color2k's call and returns its string:
`darken('#5b5bd6', 0.08)` is `'hsla(240, 60%, 52%, 1)'`. With a token, a call
returns a **color expression**: a string whose text is the CSS formula below,
which also carries the call, so that `theme()`, `.layer()` and the compiler
can work it out. A color expression in a block (4.3) is its formula.

**Computed when known.** A color expression whose colors are all **known**
where it is declared becomes color2k's result for those colors, exactly the
string color2k returns. In the theme rule, a value is known when it is a
color color2k reads, a reference to a token whose value is known,
`light-dark(x, y)` of two known values that are not themselves
`light-dark()`, or a color expression whose colors are known. A layer rule
and a block know only literal colors: under a layer, a token's value is
decided on the element, where a layer around it or another layer class on
the same element may change it (section 3), so a value worked out from the
layer's own overrides could be stale.

When a color is `light-dark(x, y)`, the call is worked out once for each
scheme and the result is `light-dark(f(x), f(y))`, with `x` and `y` taken
from each `light-dark()` argument and every other argument used as is.

**Otherwise, a formula.** A color expression that is not known is written as
CSS that computes the same color in the browser from the variables. `C` is
the CSS of a color argument (a token is its `var()`, an expression its
formula), `H` is `rgb(from C r g b / alpha)`, which reads `C` through RGB as
color2k does, so a gray has hue 0 however it was written, and a number is
written as JavaScript's `String()` writes it:

| Function | Formula |
| --- | --- |
| `mix(A, B, W)` | `color-mix(in srgb, A, B calc(100% * W))` |
| `darken(C, N)` | `hsl(from H h s clamp(0, l - 100 * N, 100) / alpha)` |
| `lighten(C, N)` | `hsl(from H h s clamp(0, l + 100 * N, 100) / alpha)` |
| `saturate(C, N)` | `hsl(from H h clamp(0, s + 100 * N, 100) l / alpha)` |
| `desaturate(C, N)` | `hsl(from H h clamp(0, s - 100 * N, 100) l / alpha)` |
| `adjustHue(C, N)` | `hsl(from H calc(h + N) s l / alpha)` |
| `complement(C)` | `hsl(from H calc(h + 180) s l / alpha)` |
| `invert(C, W)` | `rgb(from C calc(r + (255 - 2 * r) * W) calc(g + (255 - 2 * g) * W) calc(b + (255 - 2 * b) * W) / alpha)`, with `W` clamped to 0 to 1 first |
| `transparentize(C, N)` | `rgb(from C r g b / clamp(0, alpha - N, 1))` |
| `opacify(C, N)` | `rgb(from C r g b / clamp(0, alpha + N, 1))` |
| `readableColor(C)` | `color(from C srgb-linear X X X / 1)`, where `X` is `clamp(0, (0.179 - (0.2126 * r + 0.7152 * g + 0.0722 * b)) * 1000000000, 1)` |
| `toHex(C)`, `toRgba(C)`, `toHsla(C)` | `C` |

So no color math runs as JavaScript to style a compiled app: a known color
is a literal in the stylesheet, and any other is CSS the browser computes.
The formulas give color2k's colors for opaque colors in sRGB, within
color2k's rounding to whole percents and channels. Three cases differ: `mix`
of colors with different alphas (color2k weighs alpha as Sass does,
`color-mix()` premultiplies); the hue of a near-black color written as
`hsl()`, which color2k takes after rounding to whole channels and the browser
before; and `readableColor` of a color whose luminance is within about
0.00001 of 0.179, where the browser's arithmetic and color2k's rounding of
the colors before it decide, and either side may be picked.

For **uses** and **affected** tokens (2.3, section 3), a color expression is
its formula, so a token derived with `darken('{color.brand}', 0.08)` is
derived from `brand` and a layer that changes `brand` declares it again.

Examples, with `colorScheme: 'light dark'` and

```ts
brand: '#5b5bd6',
brandHover: darken('{color.brand}', 0.08),
onBrand: readableColor('{color.brand}'),
text: 'light-dark(#18181b, #ececf1)',
surface: 'light-dark(#ffffff, #111318)',
muted: mix('{color.text}', '{color.surface}', 0.35),
```

the theme rule declares `--color-brand-hover:hsla(240, 60%, 52%, 1);`,
`--color-on-brand:#fff;` and
`--color-muted:light-dark(rgba(105, 105, 107, 1), rgba(159, 160, 165, 1));`.
`t.layer('sale', { color: { brand: '#d13438' } })`, like any layer, declares
the formula:
`--color-brand-hover:var(--color-brand-hover--pin, hsl(from rgb(from var(--color-brand) r g b / alpha) h s clamp(0, l - 100 * 0.08, 100) / alpha));`.
In a block, `` ${transparentize(t.color.brand, 0.5)} `` is
`rgb(from var(--color-brand) r g b / clamp(0, alpha - 0.5, 1))`.

## 3. Layers

`t.layer(name, overrides)`:

- `name` matches `[A-Za-z_][A-Za-z0-9_-]*`. Names are global. Declaring two
  layers with one name is an error (compiler `F005`).
- `overrides` is a partial token tree. Every path must exist in the theme,
  a group written as an empty object (`color: {}`) included (compiler `F001`;
  TypeScript reports it first). It may set `colorScheme` when the theme has
  one.
- Override values follow 2.3, so they may contain references.

The layer rule is `.NAME{` + declarations + `}` with declarations in this
order:

1. `color-scheme:VALUE;` if the layer sets the color scheme.
2. For every overridden token, in the order of 2.4 applied to `overrides`:
   `NAME--pin:VALUE;NAME:var(NAME--pin);`
3. For every **affected** token, in theme order:
   `NAME:var(NAME--pin, THEME VALUE);`. A token is affected when it is not
   overridden itself and its value uses (2.3) the variable of an overridden
   or affected token (transitively), or contains `light-dark(`, in any letter
   case, in a layer that sets the color scheme.

Affected tokens are re-declared so they are computed again inside the layer:
the hover color follows the brand, and a color scheme change reaches its
tokens however a browser or a CSS minifier treats `light-dark()` inside a
variable.

A **pin** (`NAME--pin`) records that a layer set a token directly. It is
inherited like any variable, and a re-declared token yields to it. So a layer
never undoes what a layer around it, or beside it on the same element, set
directly, and layers compose in any nesting and any order: a dark panel
inside a tinted page keeps the tint.

Two limits. When a CSS minifier lowers `light-dark()`, a pinned value that
uses it keeps the color scheme of the element where it was pinned. And a pin
that points at a run-time variable needs that variable to be set: it does not
fall back to the theme's value.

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
- A color function call (2.7) whose colors are tokens, literals or such
  calls, and whose other arguments are number literals:
  `${mix(t.color.brand, t.color.surface, 0.2)}`. It contributes its value in
  the block: its formula, or color2k's result when every color is a literal
  (which `F101` then reports as a raw color).

Nothing else. The compiler reports anything else as `F002` and shows the
custom property pattern:

```tsx
const bar = css`width: var(--progress);`;
<div className={bar} style={{ '--progress': `${pct}%` }} />
```

### 4.4 Global at-rules

`@keyframes`, `@font-face`, `@property` and the statement form of `@layer`
(`@layer base, components;`) cannot nest inside a style rule, so they are not
allowed in a block (compiler `F004`). They go in `css.global`. A nested
`@layer name { ... }` block is ordinary CSS nesting and is allowed.

`@import`, `@namespace` and `@charset` work only before every other rule of a
stylesheet, and browsers drop them anywhere else. Flair's rules come after
the theme's, so these three are not allowed in a block or in `css.global`
(compiler `F004`). They go at the top of a CSS file.

### 4.5 Global CSS

`` css.global`TEXT` `` emits `TEXT` as is, with the same interpolation rules.
It holds any CSS but the three at-rules of 4.4 that must come first.

### 4.6 Top level

A block or global CSS is written at the top level of its module: as a
statement of its own, or as the value of a top-level declaration
(`` const card = css`...` ``, `` export default css`...` ``), directly or
inside object and array literals there (`` const size = { sm: css`...` } ``).
Parentheses and TypeScript's `as`, `satisfies` and `!` around it change
nothing. So it runs exactly once, when its module loads, and the runtime and
the compiler emit its rule at the same point (section 5).

Anywhere else is an error (compiler `F009`): inside a function, a class body,
a conditional or a loop, or as part of a larger expression such as a call's
argument or an assignment. Declare the block at the top level and choose it
where it is used, with a variable or a class name:

```tsx
const open = css`...`;
const closed = css`...`;
<div className={isOpen ? open : closed} />
```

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
part rules appear in evaluation order: modules run after their imports, and
a block runs when its module loads (4.6). The compiler reproduces that order
from the import graph (6.4). One difference remains. With no build, the rules
of a module loaded with `import()` arrive when it loads, after every rule
already on the page. The compiler places them before the rules of the file
that loads it, so the importer still wins.

Each site is its own class. Two blocks with identical text in different
places get different class names, because one class has one position in the
stylesheet and the two sites may need different positions.

## 6. The compiler

### 6.1 Two operations

- `analyze(path, source)` is pure and per file. It returns the file's themes,
  layers, blocks, global CSS, imports, local diagnostics, and the rewritten
  source.
- `link(analyses, options)` takes every file's analysis and returns the
  stylesheet, the remaining diagnostics, and the manifest. For input it
  cannot link, it returns an error instead: an analysis that names a theme it
  does not have, or a `contrast` option that is not a ratio from 1 to 21.

No JavaScript is executed. `theme()` and `.layer()` arguments must be object
literals whose values are string literals, number literals, template literals
without interpolation, or nested object literals (anything else is `F006`).
In a layer's overrides a value may also be a token reference (6.2), such as
`t.color.saleBrand`, or a template literal whose only interpolations are token
references; each contributes `var(--name)` and is checked like any other
reference. Anywhere in the arguments, a value may also be a color function
call (2.7) whose colors are string literals, references or such calls and
whose other arguments are number literals. Anything else in such a call, or a
literal color color2k cannot read (it would throw at run time), is `F012`. A
theme cannot refer to itself this way: inside `theme()`, write
`{color.name}` (2.3).

Whether an imported name is a theme is known only to `link`. So what is wrong
with the arguments of a `.layer()` call is reported by `link`, and only when
the call's name leads to a theme.

### 6.2 What counts as Flair code

Only bindings that a static import brings in from the module `flair` count:
`import { css, theme } from 'flair'`, including renamed imports (`css as c`)
and a namespace (`import * as f`). So do the color functions of 2.7, imported from
`flair`. The same names imported from `color2k` are plain JavaScript to the
compiler, because color2k's own functions do not take tokens. A `css` from any other module is left
alone, and so is `import('flair')` with what it returns: it loads the runtime.

Names are resolved by scope, as JavaScript resolves them. A parameter or a
local that shadows an import is not that import. An import counts in its
whole module, above its own line too, and a `const` counts from the end of
its own declarator, so for the declarators after it in one declaration.

A **module** is a JavaScript or TypeScript file. A `.vue` file's `<script>`
and `<script setup>` are one module, and so are a `.svelte` file's module
and instance scripts. An `.astro` file's frontmatter and each of its
`<script>` elements are modules of their own. A `<script>` in a comment, an
attribute value or a `<style>` is none. A top-level `return` is allowed only
in a frontmatter.

A token reference is a member expression whose root identifier is either a
`const` initialized with `theme(...)` or an imported binding. The path is the
member chain after the root (for a namespace import, after the first member).
Computed members must be string or number literals, and each is one path
segment: `t['a.b']` is not `t.a.b`. A reference whose root comes from a module
that was not analyzed is `F002`, because the compiler cannot know its
variable: add the package to `libs`, or import the theme from a file of the
project. A namespace is followed where it is imported, not through a module
that re-exports it.

A layer declaration is a call `X.layer('name', { ... })` where `X` is a theme
binding as defined above. When `X` comes from a module that was not analyzed,
the call counts if its arguments are a valid name and overrides, and is left
alone if not.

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

Eight base-36 digits are 41 bits, so two blocks can get one class. `link`
reports the second of two blocks with one class, and a layer named like a
block's class, as `F010`, naming the other place. Changing either block by
any character, or renaming the layer, resolves it.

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
counts, after the file's static imports. Relative specifiers and
`tsconfig.json` / `jsconfig.json` `compilerOptions.paths` and `baseUrl` are
resolved against the set of analyzed files; other specifiers add no edge. Of
the `paths` patterns that match, the one with the longest prefix wins, and of
equals the first in the file. In an import cycle the order is stable but
carries no guarantee.

Library sources (option `libs`) are emitted before all project files. A
library is a path: `@acme/ui` holds `@acme/ui/src/button.ts` and not
`@acme/ui-extras/index.ts`. An import of a project file by a library file
adds no edge.

A name is followed through re-exports to the theme it holds. `export * from`
re-exports every name but `default`, except a name the module exports itself
(`export { t }`, `export * as t from`), which hides it.

The guarantee is therefore: a rule beats the rules of every file its own file
imports, directly or transitively. To override a component, declare the
override in a file that imports it.

The output is section 5's order: `:root` rules, layer rules, then each file's
blocks and global CSS. With option `cascadeLayer: 'NAME'` everything is
wrapped in a cascade layer (use `components` with Tailwind v4 so utilities
win): the stylesheet is `@layer NAME{`, a line feed, the rules as above, each
followed by its line feed, then `}` and a line feed.

### 6.5 Rewrite

In the rewritten source every `` css`...` `` becomes its class name as a
parenthesized string literal, `("CLASS")`, every `` css.global`...` `` becomes
`(void 0)`, every color function call in the arguments of `theme()`, and of
`.layer()` on a theme declared in the same file, becomes its value in that
rule (2.7) as a parenthesized string literal, and the specifier of every
static import of `flair` becomes
`'flair/static'`, whose `theme` only builds the variable references and whose
`css` throws. Everything else is left byte for byte.

Before its `)`, a replacement holds as many line feeds as the text it replaces
has line terminators, counted as JavaScript counts them: CRLF as one, CR, LF,
U+2028 and U+2029. The rewritten file therefore has the same number of lines
as the source and every line keeps its number, so no source map is needed.
Inside the parentheses the line feeds change nothing around them: `as string`
after a block that spans lines still belongs to it, a string after a block
statement does not become a directive, and `in` after global CSS still
parses. The rewrite of a file that parses always parses.

A replacement that is a whole statement is written `void (...)`. A line that
starts with `(` would continue the line before it when that line has no
semicolon.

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
| `F002` | An interpolation that is not a token or a same-file class, or a token whose theme comes from a module that was not analyzed. |
| `F003` | A variable declared twice: two token paths map to one name, or two themes declare one path. Help names the other place. |
| `F004` | A global at-rule inside a block, or `@import`, `@namespace` or `@charset` in a block or global CSS. Help gives the move that fits the at-rule. |
| `F005` | Duplicate layer name. Help names the other place. |
| `F006` | A `theme` or `layer` argument that is not a static literal, or a token key that is not allowed. Help shows a whole valid call. |
| `F007` | A top-level token named `layer`, which is reserved. |
| `F008` | A token uses `light-dark()` but the theme has no `colorScheme`. |
| `F009` | A block or global CSS that is not at the top level of its module (4.6). |
| `F010` | Two blocks with one class name, or a layer named like a block's class (6.3). |
| `F011` | A `/* contrast: ... */` comment whose value is not `off` or a ratio from 1 to 21. |
| `F012` | A color function call Flair cannot read: an argument that is not a literal, a token or such a call, or a literal color color2k cannot read. Help shows a valid call. |
| `F101` | A color literal in a block or global rule. Help names the nearest token. |
| `F201` | Contrast below the threshold for a declared pair. Help names theme colors that pass. |

### 7.1 `F101`: colors come from tokens

Checked in declarations of color-bearing properties: `color`, `background`,
`background-color`, `border` and `outline` and their longhands, `box-shadow`,
`text-shadow`, `text-decoration` and `text-decoration-color`, `column-rule`
and `column-rule-color`, `caret-color`, `accent-color`, `fill` and `stroke`.

A color literal written anywhere in such a value, including inside a
gradient or a `var()` fallback, is off-system: a hex color, a named color (not
`transparent`, not a CSS-wide keyword) or a color function (`rgb`, `hsl`,
`oklch`, ...) whose arguments contain no `var()`. Literals inside
`color-mix()`, `light-dark()`, `contrast-color()` or a relative color are
allowed, because those are how a value is derived from a token.

The help names the nearest theme color by OKLab distance. The diagnostic
carries a `fix` that replaces the literal with the token reference when two
things hold: the literal is exactly the token's color in every color scheme,
compared before any rounding, and a top-level name of the literal's module
refers to the token's theme, directly or as a namespace import (`ns.t`).

A comment `/* tokens: off */` anywhere inside a rule, inside a declaration
too, skips the check for that rule, not for the rules nested in it. The check
is off when the project declares no theme.

### 7.2 `F201`: declared together, checked together

Every rule that declares `color`, `background` or `background-color` forms a
**pair**: the nearest `color` and the nearest background, each taken from
that rule or from its enclosing rules in the same block (or the same global
rule). When a rule declares a side more than once, the declaration that
applies is taken: the last one, or the last with `!important`. A rule with
only one side and nothing to inherit forms no pair. A rule whose selector has
a pseudo-element (`::before`, or the legacy `:before`, `:after`,
`:first-line` and `:first-letter`, outside attribute selectors and strings)
forms a pair only when it declares both sides itself, because it may draw no
text.

For each pair the compiler evaluates both colors in every **context**: the
theme alone and the theme under each layer, each in the color schemes its
`color-scheme` allows (`light dark` is both, in any letter case, and no color
scheme is light). A context has the variables the stylesheet gives an element
there: under a layer, what the layer's rule declares (its overrides and the
tokens it re-declares, section 3), and every other token with the value it
inherits from `:root`. So a layer changes only tokens of its own theme.

`light-dark()` picks its side, and only that side is evaluated. The compiler
evaluates hex, named colors, `rgb`, `hsl`, `hwb`, `lab`, `lch`, `oklab`,
`oklch`, `color()`, `color-mix()`, `light-dark()`, `contrast-color()` and
relative colors. A `background` shorthand with one layer and no image is its
color. A translucent text color is composited over the background. Each
context stands alone. If either side cannot be evaluated in a context
(`currentcolor`, a gradient or image, a translucent background, or a variable
that is not a token, since it may be set inline at run time and its `var()`
fallback would be a guess), that context is skipped for the pair, the other
contexts are still checked, and the pair is counted as unverified in the
summary.

Three limits keep every input cheap, and what is past one is not evaluable: a
value nested deeper than 64 functions, variables that nest deeper than 64, and
a value longer than 65,536 bytes once its variables are replaced. A rule
nested deeper than 64 rules is not read and counts as one unverified pair.

The contrast ratio is color2k's `getContrast` of the two colors, with
color2k's `getLuminance` (WCAG 2's formula and weights 0.2126, 0.7152 and
0.0722), so for opaque colors in sRGB it is the number color2k gives. It must be at
least the threshold: 4.5 by default, set by option
`contrast`, or per rule by a comment `/* contrast: 3 */` anywhere inside that
rule, inside a declaration too. `/* contrast: off */` skips the rule. Either
comment applies to its own rule, not to the rules nested in it. A threshold is
a ratio from 1 to 21: any other value is `F011` in a comment, and an error
from `link` in the option.

One diagnostic is reported per pair. It names the worst context and its two
resolved colors, and lists the other failing contexts, each with its ratio and
colors, except one whose colors are those of a context already named. Its help
names up to three theme colors that pass in every context where the pair is
known, each with its worst ratio: text colors for the pair's background, or
else backgrounds for the pair's text color.

## 8. Tools

One compiler, several front doors. All take the same options: `root`,
`include`, `exclude`, `libs`, `cascadeLayer` and `contrast`. Options can live
in `package.json` under `"flair"`. The compiler itself is pure: reading
files, watching and printing belong to these front doors. A package named in
`libs` that has both a `src` and a `dist` folder is read from `src` only.

| Entry | Does |
| --- | --- |
| `flair build -o flair.css` | Writes the stylesheet. `--watch` rebuilds. |
| `flair check [--json]` | Runs every check. Exit code 1 on errors. |
| `flair manifest [--md]` | Prints tokens, layers and counts for agents and docs. |
| `flair/vite` | Stylesheet, rewrite and hot updates for Vite. |
| `flair/loader` | Stylesheet and rewrite for webpack, Rspack and Turbopack. |
| `flair/next` | `withFlair(config)`: the whole Next.js setup, through the loader. |
| `flair/esbuild` | Stylesheet and rewrite for esbuild, as a plugin. |

The stylesheet is loaded the same way everywhere: the app's CSS entry contains
`@import "flair";` and `flair/vite`, `flair/loader` or `flair/esbuild`
replaces that at-rule with the stylesheet.

With no build tool at all, importing `flair` runs the reference runtime, which
appends the same rules to a `<style data-flair>` element in the browser.
