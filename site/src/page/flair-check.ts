// `flair check`, run in this page by the real compiler. The flair package
// does not export the compiler's browser entry, so it comes from the
// workspace. This module and the compiler load on first use.

import { getContrast } from 'flair';
import wasm from '../../../packages/flair/compiler.wasm?url';
import {
  analyze,
  link,
  load,
  type Analysis,
  type Output,
} from '../../../packages/flair/src/compiler';
import { format, summary } from '../../../packages/flair/src/report';
import self from './flair-check.ts?raw';

export type Scheme = 'light' | 'dark';
export type Files = Record<string, string>;

/** The site's own sources: what `flair check` reads here, less check/. */
const site: Files = Object.fromEntries(
  Object.entries({
    ...import.meta.glob<string>(['/**/*.{ts,tsx,mjs}', '!/check/**'], {
      query: '?raw',
      import: 'default',
      eager: true,
    }),
    // Vite leaves the file that globs out of its own results.
    '/src/page/flair-check.ts': self,
  }).map(([path, source]) => [path.slice(1), source]),
);

let ready: Promise<void> | undefined;

/** Fetches and instantiates the compiler, once. */
export const start = () =>
  (ready ??= fetch(wasm)
    .then((response) => response.arrayBuffer())
    .then(load));

// A file is analyzed again only when its source changes, as `flair check`
// does in watch mode, so a new pick re-analyzes the theme alone.
const cache = new Map<string, { source: string; analysis: Analysis }>();
const analyzed = (path: string, source: string) => {
  const hit = cache.get(path);
  if (hit?.source === source) return hit.analysis;
  const analysis = analyze(path, source);
  cache.set(path, { source, analysis });
  return analysis;
};

/** Links the files and prints the result as `flair check` prints it. */
export const check = (files: Files) => {
  const output = link(
    Object.entries(files).map(([path, source]) => analyzed(path, source)),
  );
  const text = [
    ...output.diagnostics.map((d) => format(d, files[d.path])),
    summary(output),
  ].join('\n\n');
  return { output, text };
};

/**
 * This site's sources with the theme's base set to `base`, a literal the
 * compiler can work out. With no base, the sources as they are.
 */
export const siteWith = (base: string | undefined): Files => {
  if (!base) return site;
  const path = 'src/theme.ts';
  const source = site[path]!;
  const token = analyzed(path, source).themes[0]!.tokens.find(
    (token) => token.path === 'palette.base',
  )!;
  // Spans count UTF-8 bytes.
  const bytes = new TextEncoder().encode(source);
  const text = (start: number, end?: number) =>
    new TextDecoder().decode(bytes.subarray(start, end));
  const { start, end } = token.span;
  const edited = `${text(0, start.offset)}base: '${base}'${text(end.offset)}`;
  return { ...site, [path]: edited };
};

/** The two sides of `light-dark(a, b)`, split at its top-level comma. */
const sides = (args: string) => {
  let depth = 0;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '(') depth++;
    else if (args[i] === ')') depth--;
    else if (args[i] === ',' && depth === 0) {
      return [args.slice(0, i), args.slice(i + 1)] as const;
    }
  }
  throw new Error(`Not two colors: ${args}`);
};

/** A token's color in one scheme, from the values the compiler worked out for the theme. */
export const color = (output: Output, path: string, scheme: Scheme) => {
  const { tokens } = output.manifest;
  const byVariable = new Map(tokens.map((token) => [token.variable, token]));
  let value = tokens.find((token) => token.path === path)!.value;
  for (;;) {
    value = value.trim();
    const variable = /^var\((--[\w-]+)\)$/.exec(value)?.[1];
    const both = /^light-dark\((.*)\)$/s.exec(value)?.[1];
    if (variable) value = byVariable.get(variable)!.value;
    else if (both) value = sides(both)[scheme === 'light' ? 0 : 1];
    else return value;
  }
};

/** color2k's `getContrast` of two tokens in one scheme, the ratio `flair check` measures. */
export const contrast = (
  output: Output,
  text: string,
  background: string,
  scheme: Scheme,
) =>
  getContrast(color(output, text, scheme), color(output, background, scheme));
