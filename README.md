# Flair

Flair is a build-time style system for people and coding agents. You write
real CSS in tagged templates next to your markup, and design tokens are CSS
variables. A compiler written in Rust turns every block into a class name and
one static stylesheet, and checks your colors before anything ships.

```ts
// src/theme.ts
import { theme } from 'flair';

export const t = theme({
  colorScheme: 'light dark',
  color: {
    surface: 'light-dark(#ffffff, #111318)',
    text: 'light-dark(#1c1c1f, #ececf1)',
    brand: '#5b5bd6',
    brandHover: 'color-mix(in oklch, {color.brand}, black 15%)',
    onBrand: 'contrast-color({color.brand})',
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
same cards are dark. That is the whole API: `theme`, `t.layer`, `css` and
`css.global`.

## What is new

1. **Contrast is checked in every layer and color scheme.** The compiler
   works out your colors the way the browser will, through `light-dark()`,
   `color-mix()` and relative colors, under the theme and under every layer,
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
rule text in JavaScript and computes and injects no styles at run time: what
is left is under 1 kB (gzip), the theme's token references.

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

Then `npx flair check` runs every check, and `npx flair manifest --md` lists
your tokens and layers. With no build tool, importing `flair` writes the same
rules to a `<style>` element at run time.
[`examples/`](https://github.com/ricokahler/flair/tree/master/examples) has one page built with Vite and
React, Next.js, and SvelteKit.

## Limits

- The compiler does not run your code, so `theme` and `t.layer` take literal
  arguments, blocks sit at the top level of a module, and only tokens and
  same-file classes are interpolated. Values known at run time go through CSS
  variables.
- Contrast is proved for `color` and `background` declared in the same rule.
  A pair that depends on a value set at run time is counted as unverified,
  not passed.
- Some token functions need recent browsers: `light-dark()` is Baseline 2024,
  and `contrast-color()` needs Chrome 147, Firefox 146 or Safari 26.

## Status

`master` is Flair 1.0, a rewrite that is not on npm yet. Flair 0.3 remains on
npm as `flair`.

- [The specification](https://github.com/ricokahler/flair/blob/master/spec/SPEC.md), the single source of
  truth for behavior.
- [`llms.txt`](https://github.com/ricokahler/flair/blob/master/packages/flair/llms.txt), the guide to writing
  Flair, for people and agents.

## Credits

Big thanks to [`@lepture`](https://twitter.com/lepture) for the name `flair`.
