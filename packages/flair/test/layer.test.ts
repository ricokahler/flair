import { beforeEach, expect, test } from 'vitest';
import { reset, stylesheet } from './page';

beforeEach(reset);

const tokens = {
  color: {
    ring: 'color-mix(in oklch, {color.brandHover}, transparent 50%)',
    brand: '#5b5bd6',
    brandHover: 'color-mix(in oklch, {color.brand}, black 15%)',
    text: '#1c1c1f',
    muted: 'color-mix(in oklch, {color.text}, white 40%)',
  },
  space: { sm: '8px', md: '16px' },
};

const ring =
  '--color-ring:var(--color-ring--pin, color-mix(in oklch, var(--color-brand-hover), transparent 50%));';
const brandHover =
  '--color-brand-hover:var(--color-brand-hover--pin, color-mix(in oklch, var(--color-brand), black 15%));';
/** What a layer writes for a token it overrides: the pin, then the token. */
const set = (name: string, value: string) =>
  `${name}--pin:${value};${name}:var(${name}--pin);`;

/** The rule of the one layer declared, which follows the theme's rule. */
const layerRule = () => stylesheet().split('\n')[1];

test('a layer pins its overrides, then re-declares each token they affect, in theme order (SPEC 3)', async () => {
  const { theme } = await import('flair');
  const t = theme(tokens);
  expect(t.layer('sale', { color: { brand: '#e5484d' } })).toBe('sale');
  expect(layerRule()).toBe(
    `.sale{${set('--color-brand', '#e5484d')}${ring}${brandHover}}`,
  );
});

test('a layer keeps the order of its overrides and does not re-declare an overridden token (SPEC 3)', async () => {
  const { theme } = await import('flair');
  theme(tokens).layer('compact', {
    space: { md: '12px', sm: '4px' },
    color: { brandHover: '{color.text}' },
  });
  expect(layerRule()).toBe(
    `.compact{${set('--space-md', '12px')}${set('--space-sm', '4px')}${set('--color-brand-hover', 'var(--color-text)')}${ring}}`,
  );
});

test('a layer can point a token at a run-time variable (SPEC 3)', async () => {
  const { theme } = await import('flair');
  theme(tokens).layer('branded', { color: { brand: 'var(--user-brand)' } });
  expect(layerRule()).toBe(
    `.branded{${set('--color-brand', 'var(--user-brand)')}${ring}${brandHover}}`,
  );
});

test('a layer that sets the color scheme re-declares every token that uses light-dark() and what derives from it (SPEC 3)', async () => {
  const { theme } = await import('flair');
  const t = theme({
    color: {
      surface: 'light-dark(#fff, #111318)',
      brand: '#5b5bd6',
      edge: 'color-mix(in oklch, {color.surface}, {color.brand})',
    },
    colorScheme: 'light dark',
  });
  expect(stylesheet().split('\n')[0]).toBe(
    ':root{color-scheme:light dark;--color-surface:light-dark(#fff, #111318);--color-brand:#5b5bd6;--color-edge:color-mix(in oklch, var(--color-surface), var(--color-brand));}',
  );
  expect(t.layer('dark', { colorScheme: 'dark' })).toBe('dark');
  expect(layerRule()).toBe(
    '.dark{color-scheme:dark;--color-surface:var(--color-surface--pin, light-dark(#fff, #111318));--color-edge:var(--color-edge--pin, color-mix(in oklch, var(--color-surface), var(--color-brand)));}',
  );
  expect(t).not.toHaveProperty('colorScheme');
});

test('a re-declared token yields to a pin, so a layer never undoes what another layer set directly (SPEC 3)', async () => {
  const { theme } = await import('flair');
  const t = theme({
    colorScheme: 'light dark',
    color: { accent: 'light-dark(#111, #eee)' },
  });
  t.layer('dark', { colorScheme: 'dark' });
  t.layer('tint', { color: { accent: 'var(--tint)' } });
  const [, dark, tint] = stylesheet().split('\n');
  // Inside a tinted page, a dark panel computes the accent from the pin.
  expect(dark).toBe(
    '.dark{color-scheme:dark;--color-accent:var(--color-accent--pin, light-dark(#111, #eee));}',
  );
  expect(tint).toBe(`.tint{${set('--color-accent', 'var(--tint)')}}`);
});
