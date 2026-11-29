# Flair

Flair is a style system where you write real CSS in tagged templates next
to your markup, and design tokens are CSS variables. A compiler turns every
block into a class name and one static stylesheet.

## The API

- `theme(tokens)` declares design tokens and returns typed references to
  them.
- `t.layer(name, overrides)` overrides some tokens for everything inside one
  element and returns the class to put on it.
- `` css`...` `` declares a block of CSS and returns its class name.
  `` css.global`...` `` holds resets, `body` and `@keyframes`.

```ts
// src/theme.ts
import { theme } from 'flair';

export const t = theme({
  color: {
    surface: 'light-dark(#ffffff, #111318)',
    brand: '#5b5bd6',
    brandHover: 'color-mix(in oklch, {color.brand}, black 15%)',
  },
  space: { md: '16px', lg: '24px' },
  radius: { md: '8px' },
});

export const sale = t.layer('sale', { color: { brand: '#e5484d' } });
```

```tsx
// src/Card.tsx
import { css } from 'flair';
import { t } from './theme';

const card = css`
  padding: ${t.space.lg};
  border-radius: ${t.radius.md};
  background: ${t.color.surface};

  &:hover { border-color: ${t.color.brandHover}; }
  @media (width < 600px) { padding: ${t.space.md}; }
`;

export function Card({ children }) {
  return <section className={card}>{children}</section>;
}
```

Inside `<div className={sale}>`, every card uses the sale brand, and
`brandHover` follows it. With no build step, importing `flair` writes the
same rules to a `<style>` element at run time.

## Setup

A plugin for your build tool and one line of CSS: section 9 of
[llms.txt](https://github.com/ricokahler/flair/blob/master/packages/flair/llms.txt)
shows both, for Vite and for Next.js. Then `npx flair check` checks your
styles. [`examples/`](https://github.com/ricokahler/flair/tree/master/examples)
has the same page built with Vite and React, Next.js, and SvelteKit.

## Status

`master` is Flair 1.0, a rewrite in development. Flair 0.3 remains on npm.

## Learn more

- [The specification](https://github.com/ricokahler/flair/blob/master/spec/SPEC.md),
  the single source of truth for behavior.
- [llms.txt](https://github.com/ricokahler/flair/blob/master/packages/flair/llms.txt),
  the guide to writing Flair, for people and agents.

## Credits

Big thanks to [`@lepture`](https://twitter.com/lepture) for the name `flair`.
