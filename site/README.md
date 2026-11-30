# The Flair website

The showcase for Flair 1.0, built with Flair: Vite, React 19, `flair/vite`
and `@import "flair";`. The site is its own demo. A visitor picks a base
color and a scheme, and every color on the page is derived from them.

```sh
pnpm install
sh scripts/build-wasm.sh       # from the repository root: the compiler
pnpm --filter flair build
pnpm --filter flair-site dev   # or build, then preview
```

`netlify.toml` at the repository root builds the same way, so importing
the repository into Netlify needs no settings. Asset paths are relative,
so `site/dist` also works from any folder.

## How the theme works

`src/theme.ts` holds one palette token, `base` (pink, `#d6336c`), the two
neutrals it is mixed with, and two status hues. Every semantic token is
derived from those with color2k's functions, in light and in dark. The
build works the colors out for the stylesheet and checks every pair under
the theme and every layer whose colors are known at build time.

A pick puts the `picked` layer on `<html>` with `--base` set inline
(`src/page/page-theme.ts`). The layer points `palette.base` at
`var(--base)`, so the browser computes every derived token again from the
same formulas. No color is derived in JavaScript. The pick and the scheme
go into the URL, as `#base=1b5e20&scheme=dark`, so a link shares them.

## The contrast panel

The panel runs the real compiler in the page. On the first pick, or when
the panel opens, `src/page/flair-check.ts` fetches `compiler.wasm` and
analyzes the site's own sources with the picked color as a literal: as
the theme's base, and in place of each run-time variable a layer points at
(`var(--base)`, `var(--user-accent)`), so that every pair is checked.
Without a pick, that color is the theme's own pink. What stays unverified
is text on a transparent background. The report is `flair check`'s,
printed with the compiler's own formatter, and the ratios are color2k's
`getContrast` of the colors the compiler worked out, the function
`flair check` uses. The
flair package does not export the compiler's browser entry, so the site
imports it from `packages/flair/src`.

`check/notice.tsx` is the agent evals' planted defect. `package.json`
leaves the folder out of the site's own build, and the check section runs
the compiler on it in the page.

## The demos

Two coding agents, Claude Opus 5.5 and Codex Luna, each wrote eleven
demos from `packages/flair/llms.txt` alone, without building or running
anything. The site uses Opus's, which were closer to idiomatic Flair, in
`src/demos`, with `src/components/Button.tsx` and `Badge.tsx`. What
changed:

- `theme.ts`: the palette is `base`, `white`, `black`, `red` and `green`
  instead of a neutral and four hues, `paper` and `ink` are mixed from
  `base`, and `accent` is `base`, so that one token drives the site.
  `siteBrand`, which pointed both the neutral and the accent at
  `var(--site-base)`, became `picked`, which points `palette.base` at
  `var(--base)`. `muted` mixes 35% of the surface, not 40%, so it keeps
  4.5:1 on a pale base. Text is set in system-ui, not Inter. The site adds
  tokens of its own.
- `site-theme.tsx`: `picked` and `--base` in place of `siteBrand` and
  `--site-base`.
- `Button.tsx`: exports `button(variant, size)`, its classes, so that a
  link can look like a button.
- Prettier's formatting.

The other demos run as the agent wrote them.

## Screenshots

`site/shots` holds the page at 390 and 1440 pixels wide: pink in light and
dark, blue, a pale yellow (with the contrast panel catching it) and a dark
green. The same script writes the link preview, `public/og.png`. To take
them again, build, then run `pnpm shots` in `site/` (`CHROMIUM` sets the
browser, default `/usr/bin/chromium`), and build again to ship the
preview.

## The logo

The wordmark is set in [Pacifico](https://github.com/googlefonts/Pacifico)
by Vernon Adams, Jacques Le Bailly, Botjo Nikoltchev and Ani Petrova,
under the SIL Open Font License 1.1 (`src/fonts/OFL.txt`). The site ships
it cut down to the letters of "flair", as WOFF2, and the favicon is its f
as an SVG path.
