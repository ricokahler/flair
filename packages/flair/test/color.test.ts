import * as color2k from 'color2k';
import { beforeEach, expect, test } from 'vitest';
import * as flair from 'flair';
import * as flairStatic from 'flair/static';
import { reset, stylesheet } from './page';

beforeEach(reset);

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

test.each(derive)(
  '%s of a known token in the theme rule is color2k of its value (SPEC 2.7)',
  async (name) => {
    const f = await import('flair');
    const ours = f[name] as Call;
    const tokens: Record<string, string> = {};
    const expected: string[] = [];
    calls(name).forEach(([a, b, ...rest], i) => {
      tokens[`a${i}`] = a as string;
      if (name === 'mix') {
        tokens[`b${i}`] = b as string;
        tokens[`x${i}`] = ours(`{a${i}}`, `{b${i}}`, ...rest);
      } else tokens[`x${i}`] = ours(`{a${i}}`, b, ...rest);
      expected.push(`--x${i}:${(color2k[name] as Call)(a, b, ...rest)};`);
    });
    f.theme(tokens);
    const declared = stylesheet().match(/--x\d+:[^;]*;/g);
    expect(declared).toEqual(expected);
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
      'hsl(from rgb(from var(--color-brand) r g b / alpha) h s clamp(0, l - 100 * 0.30000000000000004, 100) / alpha)',
    ],
    [
      flair.lighten(c, 1e-7),
      'hsl(from rgb(from var(--color-brand) r g b / alpha) h s clamp(0, l + 100 * 1e-7, 100) / alpha)',
    ],
    [
      flair.saturate(c, 0.2),
      'hsl(from rgb(from var(--color-brand) r g b / alpha) h clamp(0, s + 100 * 0.2, 100) l / alpha)',
    ],
    [
      flair.desaturate(c, -0.2),
      'hsl(from rgb(from var(--color-brand) r g b / alpha) h clamp(0, s - 100 * -0.2, 100) l / alpha)',
    ],
    [
      flair.adjustHue(c, 30),
      'hsl(from rgb(from var(--color-brand) r g b / alpha) calc(h + 30) s l / alpha)',
    ],
    [
      flair.complement(c),
      'hsl(from rgb(from var(--color-brand) r g b / alpha) calc(h + 180) s l / alpha)',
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
      'color(from var(--color-brand) srgb-linear clamp(0, (0.179 - (0.2126 * r + 0.7152 * g + 0.0722 * b)) * 1000000000, 1) clamp(0, (0.179 - (0.2126 * r + 0.7152 * g + 0.0722 * b)) * 1000000000, 1) clamp(0, (0.179 - (0.2126 * r + 0.7152 * g + 0.0722 * b)) * 1000000000, 1) / 1)',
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
    'color-mix(in srgb, hsl(from rgb(from var(--color-brand) r g b / alpha) h s clamp(0, l - 100 * 0.1, 100) / alpha), #fff calc(100% * 0.5))',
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

// The example of SPEC 2.7. Each test imports a new runtime (see `reset`), so
// the tokens are made with its own functions.
const tokens = ({ darken, readableColor, mix }: typeof flair) => ({
  colorScheme: 'light dark',
  color: {
    brand: '#5b5bd6',
    brandHover: darken('{color.brand}', 0.08),
    onBrand: readableColor('{color.brand}'),
    text: 'light-dark(#18181b, #ececf1)',
    surface: 'light-dark(#ffffff, #111318)',
    muted: mix('{color.text}', '{color.surface}', 0.35),
  },
});

test('the theme rule computes a color expression when it knows every color, light-dark() once per scheme (SPEC 2.7)', async () => {
  const f = await import('flair');
  f.theme(tokens(f));
  expect(stylesheet()).toBe(
    ':root{color-scheme:light dark;--color-brand:#5b5bd6;--color-brand-hover:hsla(240, 60%, 52%, 1);--color-on-brand:#fff;--color-text:light-dark(#18181b, #ececf1);--color-surface:light-dark(#ffffff, #111318);--color-muted:light-dark(rgba(105, 105, 107, 1), rgba(159, 160, 165, 1));}\n',
  );
});

test('a layer writes every color expression as its formula (SPEC 2.7)', async () => {
  const f = await import('flair');
  const t = f.theme(tokens(f));
  t.layer('sale', { color: { brand: '#d13438' } });
  const [, sale] = stylesheet().split('\n');
  expect(sale).toBe(
    '.sale{--color-brand--pin:#d13438;--color-brand:var(--color-brand--pin);--color-brand-hover:var(--color-brand-hover--pin, hsl(from rgb(from var(--color-brand) r g b / alpha) h s clamp(0, l - 100 * 0.08, 100) / alpha));--color-on-brand:var(--color-on-brand--pin, color(from var(--color-brand) srgb-linear clamp(0, (0.179 - (0.2126 * r + 0.7152 * g + 0.0722 * b)) * 1000000000, 1) clamp(0, (0.179 - (0.2126 * r + 0.7152 * g + 0.0722 * b)) * 1000000000, 1) clamp(0, (0.179 - (0.2126 * r + 0.7152 * g + 0.0722 * b)) * 1000000000, 1) / 1));}',
  );
  const half = f.css`background: ${f.transparentize(t.color.brand, 0.5)};`;
  expect(stylesheet().split('\n')[2]).toBe(
    `.${half}{background: rgb(from var(--color-brand) r g b / clamp(0, alpha - 0.5, 1));}`,
  );
});

test('a layer knows no token, not even one it sets: another layer class may change it (SPEC 2.7)', async () => {
  const f = await import('flair');
  const t = f.theme({ x: 'red', y: 'green', z: f.darken('{y}', 0.1) });
  // With both classes on an element, `y` is `b`'s blue, so `z` must come
  // from it in the browser, not from `a`'s red.
  t.layer('a', { x: 'red', y: '{x}' });
  t.layer('b', { x: 'blue' });
  t.layer('c', { x: 'red', z: f.darken('{x}', 0.1) });
  expect(stylesheet().split('\n').slice(1, 4)).toEqual([
    '.a{--x--pin:red;--x:var(--x--pin);--y--pin:var(--x);--y:var(--y--pin);--z:var(--z--pin, hsl(from rgb(from var(--y) r g b / alpha) h s clamp(0, l - 100 * 0.1, 100) / alpha));}',
    '.b{--x--pin:blue;--x:var(--x--pin);}',
    '.c{--x--pin:red;--x:var(--x--pin);--z--pin:hsl(from rgb(from var(--x) r g b / alpha) h s clamp(0, l - 100 * 0.1, 100) / alpha);--z:var(--z--pin);}',
  ]);
});

test('a long chain of references is worked out without running out of stack (SPEC 2.7)', async () => {
  const f = await import('flair');
  const tokens: Record<string, string> = { t0: f.darken('{t1}', 0.1) };
  for (let i = 1; i < 6000; i++) tokens[`t${i}`] = `{t${i + 1}}`;
  tokens.t6000 = '#ffffff';
  f.theme(tokens).layer('end', { t6000: '#000' });
  const [root, end] = stylesheet().split('\n');
  expect(root).toContain('--t0:hsla(0, 0%, 90%, 1);');
  expect(end).toContain('--t0:var(--t0--pin, hsl(');
});

test('a layer that sets the color scheme re-declares what derives from light-dark(), as its formula (SPEC 2.7, 3)', async () => {
  const f = await import('flair');
  f.theme(tokens(f)).layer('dark', { colorScheme: 'dark' });
  expect(stylesheet().split('\n')[1]).toBe(
    '.dark{color-scheme:dark;--color-text:var(--color-text--pin, light-dark(#18181b, #ececf1));--color-surface:var(--color-surface--pin, light-dark(#ffffff, #111318));--color-muted:var(--color-muted--pin, color-mix(in srgb, var(--color-text), var(--color-surface) calc(100% * 0.35)));}',
  );
});

test('light-dark() splits every color of a call and nested calls, and pairs side by side (SPEC 2.7)', async () => {
  const f = await import('flair');
  const pair = (light: string, dark: string) => `light-dark(${light}, ${dark})`;
  f.theme({
    colorScheme: 'light dark',
    a: 'light-dark(rgb(10, 20, 30), #eee)',
    b: '#5b5bd6',
    c: 'light-dark(#fff, #000)',
    d: 'light-dark( {b} , #000 )',
    e: 'light-dark({b}, {a})',
    one: f.mix('{a}', '{b}', 0.5),
    two: f.darken(f.mix('{a}', '#5b5bd6', 0.5), 0.1),
    both: f.mix('{a}', '{c}', 0.5),
    refs: f.toHex('{d}'),
    deep: f.toHex('{e}'),
  });
  const mixed = (a: string) => color2k.mix(a, '#5b5bd6', 0.5);
  expect(stylesheet().match(/--(one|two|both|refs|deep):[^;]*;/g)).toEqual([
    `--one:${pair(mixed('rgb(10, 20, 30)'), mixed('#eee'))};`,
    `--two:${pair(color2k.darken(mixed('rgb(10, 20, 30)'), 0.1), color2k.darken(mixed('#eee'), 0.1))};`,
    // Two light-dark() colors pair light with light and dark with dark.
    `--both:${pair(color2k.mix('rgb(10, 20, 30)', '#fff', 0.5), color2k.mix('#eee', '#000', 0.5))};`,
    '--refs:light-dark(#5b5bd6, #000000);',
    // One side of `e` is itself light-dark(), so `e` is not known.
    '--deep:var(--e);',
  ]);
});

test('a color the rule cannot know keeps the formula: a run-time variable, a non-color, a cycle (SPEC 2.7)', async () => {
  const f = await import('flair');
  f.theme({
    user: 'var(--user-brand)',
    size: '16px',
    loop: '{loop2}',
    loop2: f.darken('{loop}', 0.1),
    a: f.darken('{user}', 0.1),
    b: f.lighten('{size}', 0.1),
    c: f.complement('{loop}'),
  });
  expect(stylesheet().match(/--[abc]:[^;]*;/g)).toEqual([
    '--a:hsl(from rgb(from var(--user) r g b / alpha) h s clamp(0, l - 100 * 0.1, 100) / alpha);',
    '--b:hsl(from rgb(from var(--size) r g b / alpha) h s clamp(0, l + 100 * 0.1, 100) / alpha);',
    '--c:hsl(from rgb(from var(--loop) r g b / alpha) calc(h + 180) s l / alpha);',
  ]);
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
