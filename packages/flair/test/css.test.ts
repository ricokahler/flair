import { beforeEach, expect, test } from 'vitest';
import { reset, stylesheet } from './page';

beforeEach(reset);

test('a block emits .CLASS{TEXT} with its raw text, escapes included (SPEC 4.1, 4.2)', async () => {
  const { css } = await import('flair');
  const quote = css`z-index: ${2}; &::before { content: "\201C"; }`;
  expect(stylesheet()).toBe(
    String.raw`.${quote}{z-index: 2; &::before { content: "\201C"; }}` + '\n',
  );
});

test('a site returns the same class every time and emits its rule once (SPEC 5)', async () => {
  const { css } = await import('flair');
  const card = () => css`padding: 8px;`;
  expect(card()).toBe(card());
  expect(stylesheet()).toBe(`.${card()}{padding: 8px;}\n`);
});

test('two sites with identical text get two classes and two rules (SPEC 5)', async () => {
  const { css } = await import('flair');
  const a = css`padding: 8px;`;
  const b = css`padding: 8px;`;
  expect(a).not.toBe(b);
  expect(stylesheet()).toBe(`.${a}{padding: 8px;}\n.${b}{padding: 8px;}\n`);
});

test('css.global emits its text as is, once per site, and returns nothing (SPEC 4.5)', async () => {
  const { css } = await import('flair');
  const base = () => css.global`body { margin: 0; }`;
  expect(base()).toBeUndefined();
  base();
  expect(stylesheet()).toBe('body { margin: 0; }\n');
});

test('blocks and global CSS appear in call order (SPEC 5)', async () => {
  const { css } = await import('flair');
  css.global`@keyframes spin { to { rotate: 1turn; } }`;
  const spinner = css`animation: spin 1s linear infinite;`;
  css.global`body { margin: 0; }`;
  const card = css`padding: 8px;`;
  expect(stylesheet()).toBe(
    '@keyframes spin { to { rotate: 1turn; } }\n' +
      `.${spinner}{animation: spin 1s linear infinite;}\n` +
      'body { margin: 0; }\n' +
      `.${card}{padding: 8px;}\n`,
  );
});

test('theme and layer rules come before every block, wherever they are declared (SPEC 5)', async () => {
  const { css, theme } = await import('flair');
  const card = css`padding: 8px;`;
  const t = theme({ space: { md: '16px' } });
  t.layer('roomy', { space: { md: '24px' } });
  const list = css`gap: ${t.space.md};`;
  expect(stylesheet()).toBe(
    ':root{--space-md:16px;}\n' +
      '.roomy{--space-md--pin:24px;--space-md:var(--space-md--pin);}\n' +
      `.${card}{padding: 8px;}\n` +
      `.${list}{gap: var(--space-md);}\n`,
  );
});
