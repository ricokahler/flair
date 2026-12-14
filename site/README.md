# The Flair website

The showcase for Flair 1.0, built with Flair: Vite, React 19, `flair/vite`
and `@import "flair";`. The site is its own demo. A visitor picks one
color and a scheme, and every color on the page is derived from them. It
is served at <https://hacker-ui.netlify.app/flair/>, so every asset path
is relative.

```sh
pnpm install
sh scripts/build-wasm.sh       # from the repository root: the compiler
pnpm --filter flair build
pnpm --filter flair-site dev   # or build, then preview
```

## One reading path

The page reads top to bottom, and the rail at the left (the Menu sheet on
a phone) lists the same sections in groups, with the one being read
marked:

- **Start.** The hero, the theme studio and the install steps.
- **Try it live.** The recipe lab and the contrast check.
- **Guides.** Each guide in `src/guides.ts` in full, with its code beside
  its prose. Each guide links its Markdown twin, `./<id>.md`.
- **Examples.** The eleven demos and the component kit.
- **Evidence.** Benchmarks and agent evals.

The sticky toolbar holds the color: a swatch that opens the browser's
picker, a hex field, the presets and the scheme. The hex field keeps a
draft while the visitor types. A six-digit color, with or without `#`,
applies at once. Three digits expand on Enter or blur, and anything else
is dropped with a note while the last color stays.

The look shares a family with [color2k.com](https://color2k.com): Anton
for display type, system sans and mono for text, warm paper and ink,
cut-corner swatches and flat hard shadows in the visitor's color on hover
and focus. The wordmark is Flair's own Pacifico signature.

## How the theme works

`src/theme.ts` holds one palette token, `base` (pink, `#d6336c`), the warm
paper and ink it is mixed with, and two status hues. Every semantic token
is derived from those with color2k's functions, in light and in dark. So
are the hero's three printing plates: the accent and two turns of its hue.
The build works the colors out for the stylesheet and checks every pair
under the theme and every layer whose colors are known at build time.

A pick puts the `picked` layer on `<html>` with `--base` set inline
(`src/page/page-theme.ts`). The layer points `palette.base` at
`var(--base)`, so the browser computes every derived token again from the
same formulas. No color is derived in JavaScript. The pick and the scheme
go into the URL as `?base=1b5e20&scheme=dark#studio`, so a link shares them. A
script in `index.html` applies a shared link before the first paint, and
ignores a value that is not a hex color.

## The theme studio

`src/page/Studio.tsx` shows the pick, the tokens derived from it, a
product screen in light and dark side by side (`Preview.tsx`) and the
files that make it (`generate.ts`): `theme.ts`, a `Card.tsx` with a typed
button recipe and an `App.tsx` that sets a user's color with `themeVars`.
Every file has a Copy button. Download starter zips them into a runnable
Vite project with the exact Flair package used by this site (`starter.ts`, loaded on first use). Share copies the link,
and Reset returns to pink and the system scheme.

The compiler checks the studio's files in the page, with the picked color,
and the table shows each pair's ratio in light and in dark. A new pick
never shows the last pick's results. If the compiler fails to download,
the pick is kept and a Retry button appears.

## The contrast check

`src/page/flair-check.ts` runs the real compiler in the page, from
`flair/compiler` and `flair/compiler.wasm`, once a section that needs it
comes near the screen. The check section runs it on the agent evals'
planted defect, `check/notice.tsx`, before and after the fix that
`llms.txt` teaches. This is the one place the site shows a failing pair on
purpose. `package.json` leaves `check/` out of the site's own build.

Below that, the same compiler checks every source file of the site with
the visitor's color as a literal: as the theme's base, and in place of
each run-time variable a layer points at, so that every pair is measured.
What stays unverified is text on a transparent background.

## The recipe lab

`src/components/Action.tsx` is a `recipe`. Its tone is a layer (`sale`,
or `mono`, whose accent is the text color), so every fill is checked in
every tone. Large and solid adds a compound class.
`src/components/Tool.tsx` is a `slotRecipe` for a toolbar button with a
root, an icon, a label and a shortcut. A container query hides the label
when the toolbar is narrow. The lab shows the call, its result and the
source, and hover, focus and pressed states stay in CSS.

## The demos

Two coding agents, Claude Opus 5.5 and Codex Luna, each wrote eleven
demos from `packages/flair/llms.txt` alone, without building or running
anything. The site uses Opus's, which were closer to idiomatic Flair, in
`src/demos`, with `src/components/Button.tsx` and `Badge.tsx`. Since then,
the theme behind them has changed (warm paper, `accentText` mixed 74%
toward the text so it reads on any pick, `onAccentHover` for a button's
hover), and `Button.tsx` lifts onto a hard shadow. The demos' own code runs
as the agent wrote it.

## Screenshots

`site/shots` holds the page at 390 and 1440 pixels wide: the hero in pink
light, the studio in dark, the recipe lab in blue, the check in dark
green, and on a phone, tangerine dark and the studio with pale yellow.
Picks travel in the link, as a visitor shares them. The same script writes
the link preview, `public/og.png`. To take them again, build, then run
`pnpm shots` in `site/` (`CHROMIUM` sets the browser, default
`/usr/bin/chromium`), and build again to ship the preview.

## Fonts

The wordmark is set in [Pacifico](https://github.com/googlefonts/Pacifico)
by Vernon Adams, Jacques Le Bailly, Botjo Nikoltchev and Ani Petrova, cut
down to the letters of "flair" (`src/fonts/OFL.txt`). Display type is
[Anton](https://github.com/googlefonts/AntonFont), cut down to basic Latin,
the same file color2k.com serves (`src/fonts/OFL-Anton.txt`). Both are
under the SIL Open Font License 1.1. The favicon is the wordmark's f as
an SVG path.
