// @vitest-environment node
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import {
  analyze,
  link,
  load,
  type Analysis,
  type Output,
  type Position,
  type Span,
} from '../src/compiler';
import { className } from '../src/core';

const position = (source: string, offset: number): Position => {
  const lines = source.slice(0, offset).split('\n');
  return { offset, line: lines.length, column: lines.at(-1)!.length + 1 };
};

/** Where `text` first appears in `source`. */
const span = (source: string, text: string): Span => {
  const start = source.indexOf(text);
  return {
    start: position(source, start),
    end: position(source, start + text.length),
  };
};

const themeSource = `import { theme } from 'flair';
export const t = theme({ colorScheme: 'light dark', c: '#fff' });
t.layer('dark', { colorScheme: 'dark', c: '#000' });
`;

const cardSource = `import { css } from 'flair';
import { t } from './theme';
export const card = css\`color: \${t.c}; background: #fff; margin: \${t.x}; /* contrast: 3 */\`;
`;

const text =
  'color: var(--c); background: #fff; margin: var(--x); /* contrast: 3 */';
const card = className(`card.ts\0${0}\0${text}`);
const fromTheme = { import: { from: './theme', name: 't' } };

// Typed literals: the type checker holds them to compiler.ts, and
// toStrictEqual holds the wasm output to them, so a field that differs
// between the Rust and the TypeScript types fails one or the other.
const themeAnalysis: Analysis = {
  path: 'theme.ts',
  imports: ['flair'],
  themes: [
    {
      colorScheme: 'light dark',
      tokens: [
        {
          path: 'c',
          variable: '--c',
          value: '#fff',
          span: span(themeSource, "c: '#fff'"),
        },
      ],
      span: span(
        themeSource,
        "theme({ colorScheme: 'light dark', c: '#fff' })",
      ),
    },
  ],
  layers: [
    {
      name: 'dark',
      theme: { theme: 0 },
      colorScheme: 'dark',
      overrides: [
        {
          path: 'c',
          variable: '--c',
          value: '#000',
          span: span(themeSource, "c: '#000'"),
        },
      ],
      span: span(
        themeSource,
        "t.layer('dark', { colorScheme: 'dark', c: '#000' })",
      ),
    },
  ],
  rules: [],
  references: [],
  bindings: [{ name: 't', origin: { theme: 0 }, module: 0 }],
  exports: [{ name: 't', origin: { theme: 0 }, module: 0 }],
  pairs: [],
  literals: [],
  diagnostics: [],
  code: themeSource.replace("'flair'", "'flair/static'"),
};

const cardAnalysis: Analysis = {
  path: 'card.ts',
  imports: ['flair', './theme'],
  themes: [],
  layers: [],
  rules: [
    {
      class: card,
      text,
      span: span(
        cardSource,
        'css`color: ${t.c}; background: #fff; margin: ${t.x}; /* contrast: 3 */`',
      ),
    },
  ],
  references: [
    { theme: fromTheme, path: 'c', span: span(cardSource, 't.c') },
    { theme: fromTheme, path: 'x', span: span(cardSource, 't.x') },
  ],
  bindings: [{ name: 't', origin: fromTheme, module: 0 }],
  exports: [{ name: 'card', origin: 'other', module: 0 }],
  pairs: [
    {
      color: 'var(--c)',
      background: '#fff',
      contrast: 3,
      span: span(cardSource, 'color: ${t.c}'),
    },
  ],
  literals: [{ text: '#fff', span: span(cardSource, '#fff'), module: 0 }],
  diagnostics: [],
  code: `import { css } from 'flair/static';
import { t } from './theme';
export const card = ("${card}");
`,
};

const output: Output = {
  css: `@layer components{
:root{color-scheme:light dark;--c:#fff;}
.dark{color-scheme:dark;--c--pin:#000;--c:var(--c--pin);}
.${card}{${text}}
}
`,
  diagnostics: [
    {
      code: 'F201',
      severity: 'error',
      path: 'card.ts',
      ...span(cardSource, 'color: ${t.c}'),
      message:
        'Contrast 1:1 is below 3:1: #ffffff on #ffffff in theme (light).',
      help: 'Also below in theme (dark). Use a text or background token with more contrast, or for large text write /* contrast: 3 */ in the rule.',
    },
    {
      code: 'F101',
      severity: 'error',
      path: 'card.ts',
      ...span(cardSource, '#fff'),
      message: '`#fff` is a color literal, not a token.',
      help: 'Write ${t.c}, the token with this color.',
      fix: {
        start: cardSource.indexOf('#fff'),
        end: cardSource.indexOf('#fff') + 4,
        text: '${t.c}',
      },
    },
    {
      code: 'F001',
      severity: 'error',
      path: 'card.ts',
      ...span(cardSource, 't.x'),
      message: '`x` is not a token of this theme.',
      help: 'Did you mean `c`? Or declare `x` in the theme.',
    },
  ],
  manifest: {
    tokens: [{ path: 'c', variable: '--c', value: '#fff', derived: false }],
    layers: [
      {
        name: 'dark',
        colorScheme: 'dark',
        overrides: [
          { path: 'c', variable: '--c', value: '#000', derived: false },
        ],
        affected: [],
      },
    ],
    files: 2,
    blocks: 1,
    pairs: 1,
    unverified: 0,
  },
};

test('a project round-trips through analyze and link (SPEC 6.1)', () => {
  const analyses = [
    analyze('card.ts', cardSource),
    analyze('theme.ts', themeSource),
  ];
  expect(analyses).toStrictEqual([cardAnalysis, themeAnalysis]);
  expect(link(analyses, { cascadeLayer: 'components' })).toStrictEqual(output);
});

test('the compiler loads from bytes', () => {
  load(readFileSync(new URL('../compiler.wasm', import.meta.url)));
  expect(analyze('theme.ts', themeSource)).toStrictEqual(themeAnalysis);
});

test('input the compiler cannot read or link throws', () => {
  expect(() => link([{} as Analysis])).toThrow(/^flair: missing field `path`/);
  const layers = [{ ...themeAnalysis.layers[0], theme: { theme: 3 } }];
  expect(() => link([{ ...themeAnalysis, layers }])).toThrow(
    'flair: the analysis of theme.ts names theme 3, but it has only 1. Analyze the file again.',
  );
  expect(() => link([], { contrast: 50 })).toThrow(
    'flair: the contrast option is 50. Write a ratio from 1 to 21, or "off".',
  );
  expect(() => link([], { contrast: 'high' as never })).toThrow(
    /^flair: the contrast option is a ratio from 1 to 21, or "off"/,
  );
});
