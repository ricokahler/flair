# Flair

[Try a theme](https://hacker-ui.netlify.app/flair/) · [Agent guide](packages/flair/llms.txt) · [Progress](PROGRESS.md)

Flair is a build-time style system for people and coding agents. You write
real CSS in tagged templates next to your markup, and design tokens are CSS
variables. A compiler written in Rust turns every block into a class name and
one static stylesheet, and checks your colors before anything ships.

```ts
// src/theme.ts
import { theme, darken, readableColor } from 'flair';

export const t = theme({
  colorScheme: 'light dark',
  color: {
    surface: 'light-dark(#ffffff, #111318)',
    text: 'light-dark(#1c1c1f, #ececf1)',
    brand: '#5b5bd6',
    brandHover: darken('{color.brand}', 0.08),
    onBrand: readableColor('{color.brand}'),
  },
  space: { md: '16px', lg: '24px' },
  radius: { md: '8px' },
});

export const sale = t.layer('sale', { color: { brand: '#d13438' } });
export const dark = t.layer('dark', { colorScheme: 'dark' });
```

```tsx
// src/Card.tsx
import { css } from 'flair';
import { t } from './theme';

const card = css`
  padding: ${t.space.lg};
  border-radius: ${t.radius.md};
  background: ${t.color.surface};
  color: ${t.color.text};

  &:hover { border-color: ${t.color.brandHover}; }
  @media (width < 600px) { padding: ${t.space.md}; }
`;

export function Card({ children, className = '' }) {
  return <section className={`${card} ${className}`}>{children}</section>;
}
```

Inside `<div className={sale}>`, every card uses the sale brand, and
`brandHover` and `onBrand` follow it. Inside `<div className={dark}>`, the
same cards are dark.

## Choose a style

Use a recipe when several components need to make the same choice.
The compiler extracts the CSS once. Rendering only chooses class names.

```ts
import { css, recipe, slotRecipe, type VariantProps } from 'flair';

const compact = css`padding: 4px 8px;`;
const regular = css`padding: 8px 16px;`;
const inset = css`margin-inline-start: 4px;`;

export const button = recipe({
  variants: { size: { compact, regular } },
  defaultVariants: { size: 'regular' },
});
export type ButtonProps = VariantProps<typeof button>;

const row = slotRecipe({
  slots: ['root', 'label'],
  variants: {
    dense: { true: { root: compact, label: inset }, false: { root: regular } },
  },
});
const { root, label } = row({ dense: true });
```

For a hover state, a pressed button or a narrow panel, put
`&:hover`, `&[aria-pressed="true"]` or `@container` inside the block.
The browser already knows when those conditions change.

## Start with the visitor's color

Declare a separate input so a layer can rederive the colors that depend
on it. Render the layer and its variables together, including in the initial
HTML when the server knows the preference.

```tsx
import { theme, themeVars, readableColor, css } from 'flair';

const t = theme({
  input: { brand: '#183375' },
  color: { accent: '#183375', onAccent: readableColor('{color.accent}') },
});
const personal = t.layer('personal', { color: { accent: t.input.brand } });
const action = css`
  background: ${t.color.accent};
  color: ${t.color.onAccent};
`;

export function Save({ brand }: { brand: string }) {
  return (
    <button
      className={`${personal} ${action}`}
      style={themeVars(t, { input: { brand } })}
    >
      Save
    </button>
  );
}
```

Pass validated CSS values. `themeVars` returns an inline style object.
Changing a variable alone leaves precomputed dependent colors unchanged.
The layer reconnects the accent to the input and computes its foreground
inside this button. Check the actual runtime picks in a browser.

## What is new

1. **Contrast is checked in every layer and color scheme.** The compiler
   works out your colors the way the browser will, through `light-dark()`,
   color functions and relative colors, under the theme and under every layer,
   in light and in dark. Text and background declared together below 4.5:1
   fail the build, and the error names the case that fails and the tokens
   that would pass.
2. **The importer wins.** A file's styles come after the styles of every file
   it imports, so a class you pass to a component beats the component's own
   class. The order comes from the import graph, never from specificity.
3. **Shaped by agent evals.** The API and its one page of docs,
   [`llms.txt`](https://github.com/ricokahler/flair/blob/master/packages/flair/llms.txt),
   were chosen by giving coding agents styling tasks and scoring what they
   built. Every rule the compiler enforces is on that page, and every error
   says how to fix it.

The compiler reads your code without running it. A compiled app ships no
rule text in JavaScript and injects no styles at run time.
Only token references and the helpers you use remain.

## Color

Flair's color system is [color2k](https://github.com/ricokahler/color2k).
Pick a few colors and derive the rest with its functions, imported from
`flair`: `mix`, `darken`, `lighten`, `transparentize`, `readableColor` and the
others.

```ts
export const t = theme({
  colorScheme: 'light dark',
  color: {
    surface: 'light-dark(#ffffff, #111318)',
    text: 'light-dark(#18181b, #ececf1)',
    muted: mix('{color.text}', '{color.surface}', 0.35),
    accent: '#3b5bdb',
    accentHover: darken('{color.accent}', 0.08),
    accentSoft: mix('{color.accent}', '{color.surface}', 0.88),
    onAccent: readableColor('{color.accent}'),
  },
});
```

The compiler runs color2k's math at build time for the theme, in each color
scheme, so the stylesheet holds plain colors: `muted` above is
`light-dark(rgba(105, 105, 107, 1), rgba(159, 160, 165, 1))`. Under a layer,
which can change an input on any element it is on, the stylesheet holds the
same formula in CSS and the browser computes it. No color code runs to style
the page either way, and `flair check` measures contrast with color2k's
`getContrast`.

## Results

Agent evals, round r2: six styling tasks, the sixth with a planted defect, a
notice whose text is readable in light mode and 1.99:1 in dark. The task does
not mention contrast.

| System      | Agent    | First try                           | After its toolchain's feedback | Unreadable notice shipped |
| ----------- | -------- | ----------------------------------- | ------------------------------ | ------------------------- |
| Flair       | Opus 5.5 | 140 of 140 checks                   | not needed                     | no                        |
| Flair       | Sol      | build stopped by the contrast check | 140 of 140                     | no                        |
| Flair       | Luna     | build stopped by the contrast check | 140 of 140                     | no                        |
| Tailwind v4 | Opus 5.5 | 140 of 140                          | not needed                     | yes                       |
| Tailwind v4 | Luna     | 137 of 140                          | 137 of 140                     | yes                       |

Five runs on small tasks in one framework. See
[what we learned and what it does not show](https://github.com/ricokahler/flair/blob/master/evals/results/r2-notes.md),
and [the harness](https://github.com/ricokahler/flair/blob/master/evals/README.md) to run it yourself.

Benchmarks: one page of 1,000 product cards, written once per arm with the
same computed styles, in Chromium with the CPU throttled 4x. Main-thread CPU
time to the first styled paint, median of 30 loads:

| Arm                  | JS gzip, more than plain CSS | Main thread (CPU) | Scripting (CPU) |
| -------------------- | ---------------------------: | ----------------: | --------------: |
| Plain CSS classes    |                            0 |          1,865 ms |          533 ms |
| Flair, compiled      |                        814 B |          1,848 ms |          566 ms |
| Flair, no build step |                      1,918 B |          1,989 ms |          615 ms |
| Emotion              |                      9,819 B |          2,638 ms |        1,274 ms |
| styled-components    |                     11,546 B |          2,354 ms |          984 ms |

`flair build` compiles a synthetic project of 1,000 component files and
82,576 lines in 1.9 s. [The method, every number and what it does not
show](https://github.com/ricokahler/flair/blob/master/bench/README.md).

## Setup

Install the preview built with the docs in a Node 22.13+ project. Commit
your lockfile to pin the tarball's integrity. The npm latest tag is still 0.x.

```sh
npm install https://hacker-ui.netlify.app/flair/flair.tgz
```

A plugin for your build tool, and one line in the CSS file your app already
imports first:

```css
@import "flair";
```

```ts
// vite.config.ts: React, or Svelte with SvelteKit
import flair from 'flair/vite';
export default { plugins: [flair()] };
```

```js
// next.config.mjs: webpack or Turbopack
import { withFlair } from 'flair/next';
export default withFlair({});
```

With esbuild, add `flair()` from `flair/esbuild` to `plugins`. For server-side
rendering, [llms.txt](https://github.com/ricokahler/flair/blob/master/packages/flair/llms.txt)
section 10 has the recipe.

Then `npx flair check` runs every check, and `npx flair manifest --md` lists
your tokens and layers. With no build tool, importing `flair` writes the same
rules to a `<style>` element at run time.
[`examples/`](https://github.com/ricokahler/flair/tree/master/examples) has one page built with Vite and
React, Next.js, and SvelteKit.

### Inspect source in a browser

The [live check](https://hacker-ui.netlify.app/flair/) uses the same
WebAssembly module as the CLI. In Vite you can load it on demand.
Only the compiler entry needs the binary. Node loads it automatically.

```ts
import { analyze, link, load, summary } from 'flair/compiler';
import wasm from 'flair/compiler.wasm?url';

await load(await (await fetch(wasm)).arrayBuffer());
const source = "import { css } from 'flair'; const padded = css`padding: 8px;`;";
const result = link([analyze('card.ts', source)]);
console.log(result.css, summary(result));
```

## Limits

- The compiler does not run your code, so `theme` and `t.layer` take literal
  arguments, blocks sit at the top level of a module, and only tokens and
  same-file classes are interpolated. Values known at run time go through CSS
  variables.
- Contrast is proved for `color` and `background` declared in the same rule.
  A pair that depends on a value set at run time is counted as unverified,
  not passed.
- Flair writes `light-dark()` and, for colors known only at run time,
  relative colors such as `hsl(from ...)`: both Baseline 2024.

## Status

`master` is Flair 1.0, a rewrite that is not on npm yet. Flair 0.3 remains on
npm as `flair`.

- [The specification](https://github.com/ricokahler/flair/blob/master/spec/SPEC.md), the single source of
  truth for behavior.
- [`llms.txt`](https://github.com/ricokahler/flair/blob/master/packages/flair/llms.txt), the guide to writing
  Flair, for people and agents.

## Credits

Big thanks to [`@lepture`](https://twitter.com/lepture) for the name `flair`.
