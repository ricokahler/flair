import { beforeEach, expect, test } from 'vitest';
import { reset, stylesheet } from './page';

beforeEach(reset);

test('a theme emits one :root rule with its tokens in property order (SPEC 2.4, 2.5)', async () => {
  const { theme } = await import('flair');
  theme({
    space: { lg: '24px', 10: '40px', 2: '8px', '01': '1px' },
    radius: '4px',
  });
  expect(stylesheet()).toBe(
    ':root{--space-2:8px;--space-10:40px;--space-lg:24px;--space-01:1px;--radius:4px;}\n',
  );
});

test('a variable is the path joined with dashes, camelCase split (SPEC 2.2)', async () => {
  const { theme } = await import('flair');
  const t = theme({
    color: { brand: 'a', brandHover: 'b', onBrand: 'c' },
    space: { 2: 'd' },
    font: { sizeXL: 'e' },
    radius: 'f',
  });
  expect([
    t.color.brand,
    t.color.brandHover,
    t.color.onBrand,
    t.space[2],
    t.font.sizeXL,
    t.radius,
  ]).toEqual([
    'var(--color-brand)',
    'var(--color-brand-hover)',
    'var(--color-on-brand)',
    'var(--space-2)',
    'var(--font-size-xl)',
    'var(--radius)',
  ]);
});

test('a value is trimmed text, and {path} in it becomes a var() reference (SPEC 2.3)', async () => {
  const { theme } = await import('flair');
  theme({
    space: { 2: '8px', pad: ' {space.2} calc({space.2} * 2) ' },
    weight: 600,
  });
  expect(stylesheet()).toBe(
    ':root{--space-2:8px;--space-pad:var(--space-2) calc(var(--space-2) * 2);--weight:600;}\n',
  );
});

test('theme() returns the tokens as var() references, plus layer (SPEC 2.6)', async () => {
  const { theme } = await import('flair');
  expect(theme({ color: { brand: '#5b5bd6' }, radius: 4 })).toEqual({
    color: { brand: 'var(--color-brand)' },
    radius: 'var(--radius)',
    layer: expect.any(Function),
  });
});
