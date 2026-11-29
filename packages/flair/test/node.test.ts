// @vitest-environment node
import { expect, test } from 'vitest';
import { css, theme } from 'flair';

test('without a document the runtime still returns every name (SPEC 8)', () => {
  expect(typeof document).toBe('undefined');
  const t = theme({ color: { brand: '#5b5bd6' } });
  expect(t.layer('sale', { color: { brand: '#e5484d' } })).toBe('sale');
  expect(css`color: ${t.color.brand};`).toMatch(/^f/);
  expect(css.global`body { margin: 0; }`).toBeUndefined();
});
