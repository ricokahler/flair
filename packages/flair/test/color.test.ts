import * as color2k from 'color2k';
import { expect, test } from 'vitest';
import * as flair from 'flair';
import * as flairStatic from 'flair/static';

// The fourteen functions that also take a token as a color (SPEC 2.7).
const derive = [
  'mix',
  'darken',
  'lighten',
  'saturate',
  'desaturate',
  'adjustHue',
  'complement',
  'invert',
  'transparentize',
  'opacify',
  'readableColor',
  'toHex',
  'toRgba',
  'toHsla',
] as const;

const colors = [
  '#5b5bd6',
  '#d13438',
  '#fff',
  '#000',
  '#0a7',
  '#abcd',
  '#18181b80',
  'rgb(12, 200, 99)',
  'rgba(255, 0, 128, 0.25)',
  'hsl(200, 50%, 40%)',
  'hsla(10, 90%, 60%, 0.7)',
  'rebeccapurple',
  'white',
  'transparent',
];
const numbers = [0, 0.05, 0.08, 0.35, 0.5, 1, -0.2, 1.5, 0.1 + 0.2];

/** Every call of a function on the literal colors and numbers above. */
const calls = (name: (typeof derive)[number]): unknown[][] => {
  switch (name) {
    case 'mix':
      return colors.flatMap((a) =>
        colors.flatMap((b) => numbers.map((n) => [a, b, n])),
      );
    case 'complement':
    case 'readableColor':
    case 'toHex':
    case 'toRgba':
    case 'toHsla':
      return colors.map((c) => [c]);
    case 'invert':
      return colors.flatMap((c) => [[c], ...numbers.map((n) => [c, n])]);
    default:
      return colors.flatMap((c) => [...numbers, 30, -400].map((n) => [c, n]));
  }
};

type Call = (...args: unknown[]) => string;

test('flair and flair/static export every name color2k exports, and the rest are color2k itself (SPEC 2.7)', () => {
  for (const entry of [flair, flairStatic] as Record<string, unknown>[]) {
    for (const name of Object.keys(color2k)) {
      const ours = entry[name as keyof typeof entry];
      if (derive.includes(name as (typeof derive)[number]))
        expect(ours).toBeTypeOf('function');
      else expect(ours).toBe(color2k[name as keyof typeof color2k]);
    }
  }
});

test.each(derive)(
  '%s with literal colors is color2k, in flair and flair/static (SPEC 2.7)',
  (name) => {
    for (const args of calls(name)) {
      const expected = (color2k[name] as Call)(...args);
      expect((flair[name] as Call)(...args)).toBe(expected);
      expect((flairStatic[name] as Call)(...args)).toBe(expected);
    }
  },
);

test('with a token, each call is the formula of SPEC 2.7, numbers as String() writes them', () => {
  const c = 'var(--color-brand)';
  const n = 0.1 + 0.2;
  const formulas: [string, string][] = [
    [
      flair.mix(c, '{color.surface}', n),
      'color-mix(in srgb, var(--color-brand), var(--color-surface) calc(100% * 0.30000000000000004))',
    ],
    [
      flair.darken(c, n),
      'hsl(from var(--color-brand) h s clamp(0, l - 100 * 0.30000000000000004, 100) / alpha)',
    ],
    [
      flair.lighten(c, 1e-7),
      'hsl(from var(--color-brand) h s clamp(0, l + 100 * 1e-7, 100) / alpha)',
    ],
    [
      flair.saturate(c, 0.2),
      'hsl(from var(--color-brand) h clamp(0, s + 100 * 0.2, 100) l / alpha)',
    ],
    [
      flair.desaturate(c, -0.2),
      'hsl(from var(--color-brand) h clamp(0, s - 100 * -0.2, 100) l / alpha)',
    ],
    [
      flair.adjustHue(c, 30),
      'hsl(from var(--color-brand) calc(h + 30) s l / alpha)',
    ],
    [
      flair.complement(c),
      'hsl(from var(--color-brand) calc(h + 180) s l / alpha)',
    ],
    [
      flair.invert(c),
      'rgb(from var(--color-brand) calc(r + (255 - 2 * r) * 1) calc(g + (255 - 2 * g) * 1) calc(b + (255 - 2 * b) * 1) / alpha)',
    ],
    [
      flair.invert(c, 0.25),
      'rgb(from var(--color-brand) calc(r + (255 - 2 * r) * 0.25) calc(g + (255 - 2 * g) * 0.25) calc(b + (255 - 2 * b) * 0.25) / alpha)',
    ],
    [
      flair.invert(c, 3),
      'rgb(from var(--color-brand) calc(r + (255 - 2 * r) * 1) calc(g + (255 - 2 * g) * 1) calc(b + (255 - 2 * b) * 1) / alpha)',
    ],
    [
      flair.transparentize(c, 0.5),
      'rgb(from var(--color-brand) r g b / clamp(0, alpha - 0.5, 1))',
    ],
    [
      flair.opacify(c, 0.5),
      'rgb(from var(--color-brand) r g b / clamp(0, alpha + 0.5, 1))',
    ],
    [
      flair.readableColor(c),
      'color(from var(--color-brand) srgb-linear clamp(0, (0.179 - (0.2126 * r + 0.7152 * g + 0.0722 * b)) * 100000, 1) clamp(0, (0.179 - (0.2126 * r + 0.7152 * g + 0.0722 * b)) * 100000, 1) clamp(0, (0.179 - (0.2126 * r + 0.7152 * g + 0.0722 * b)) * 100000, 1) / 1)',
    ],
    [flair.toHex(c), 'var(--color-brand)'],
    [flair.toRgba('{color.brand}'), 'var(--color-brand)'],
    [flair.toHsla(c), 'var(--color-brand)'],
  ];
  for (const [expression, formula] of formulas) {
    expect(String(expression)).toBe(formula);
    expect(`${expression}`).toBe(formula);
  }
});

test("with only literal colors a call returns color2k's string (SPEC 2.7)", () => {
  expect(flair.darken('#5b5bd6', 0.08)).toBe('hsla(240, 60%, 52%, 1)');
});

test('a call nests in another, and a literal color stays as written (SPEC 2.7)', () => {
  const brand = 'var(--color-brand)';
  expect(String(flair.mix(flair.darken(brand, 0.1), '#fff', 0.5))).toBe(
    'color-mix(in srgb, hsl(from var(--color-brand) h s clamp(0, l - 100 * 0.1, 100) / alpha), #fff calc(100% * 0.5))',
  );
  // A call whose only colors are literals is color2k's string, in a call too.
  expect(String(flair.mix(brand, flair.darken('#fff', 0.1), 1))).toBe(
    'color-mix(in srgb, var(--color-brand), hsla(0, 0%, 90%, 1) calc(100% * 1))',
  );
});

test('a literal color color2k cannot read throws, with a token or not (SPEC 2.7)', () => {
  expect(() => flair.darken('nope!', 0.1)).toThrow(color2k.ColorError);
  expect(() => flair.mix('{color.brand}', 'nope!', 0.1)).toThrow(
    color2k.ColorError,
  );
  // A token is only `{path}` or `var(--name)` exactly, so this is a literal.
  expect(() => flair.darken('var(--brand, #fff)', 0.1)).toThrow(
    color2k.ColorError,
  );
});

test('flair/static theme treats a color expression as a leaf (SPEC 6.5)', () => {
  expect(
    flairStatic.theme({
      color: { brand: '#5b5bd6', hover: flair.darken('{color.brand}', 0.1) },
    }),
  ).toEqual({
    color: { brand: 'var(--color-brand)', hover: 'var(--color-hover)' },
    layer: expect.any(Function),
  });
});
