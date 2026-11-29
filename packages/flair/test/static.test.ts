import { expect, test } from 'vitest';
import * as runtime from 'flair';
import { css, theme } from 'flair/static';

const tokens = {
  color: {
    brand: '#5b5bd6',
    brandHover: 'color-mix(in oklch, {color.brand}, black 15%)',
  },
  space: { 2: '8px' },
};

test('flair/static theme returns the same references as the runtime (SPEC 6.5)', () => {
  expect(theme(tokens)).toEqual({
    ...runtime.theme(tokens),
    layer: expect.any(Function),
  });
});

test('flair/static layer returns its name (SPEC 6.5)', () => {
  const t = theme(tokens);
  expect(t.layer('sale', { color: { brand: '#e5484d' } })).toBe('sale');
});

test('flair/static css throws an error that says what to check (SPEC 6.5)', () => {
  const fix = 'Check that this file is covered by the Flair plugin or loader.';
  expect(() => css`padding: 8px;`).toThrow(fix);
  expect(() => css.global`body { margin: 0; }`).toThrow(fix);
});
