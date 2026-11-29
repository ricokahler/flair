// @vitest-environment node
// The `flair` command as installed: the built bin, run in a project folder.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { link } from '../src/compiler';
import { project } from '../src/project';
import { broken, fixture, theme } from './fixture';

const bin = join(import.meta.dirname, '../dist/cli.js');

const flair = (root: string, ...args: string[]) => {
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [bin, ...args],
    {
      cwd: root,
      encoding: 'utf8',
    },
  );
  return { status, stdout, stderr };
};

const card = `import { css } from 'flair';
import { t } from './theme';

export const card = css\`padding: \${t.space.md};\`;
`;

test('check prints each error the way rustc does, then a summary, and exits 1', () => {
  const root = fixture({ 'src/theme.ts': theme, 'src/card.ts': broken });
  expect(flair(root, 'check')).toEqual({
    status: 1,
    stdout: '',
    stderr: `error[F001]: \`space.lg\` is not a token of this theme.
 --> src/card.ts:4:36
  |
4 | export const card = css\`padding: \${t.space.lg};\`;
  |                                    ^^^^^^^^^^
  |
  = help: Did you mean \`space.md\`, \`color.text\` or \`color.surface\`? Or declare \`space.lg\` in the theme.

flair: 1 error in 2 files and 1 block, 0 color pairs checked, 0 unverified
`,
  });
});

test('check exits 0 with only the summary when there is no error', () => {
  const root = fixture({ 'src/theme.ts': theme, 'src/card.ts': card });
  expect(flair(root, 'check')).toEqual({
    status: 0,
    stdout:
      'flair: no errors in 2 files and 1 block, 0 color pairs checked, 0 unverified\n',
    stderr: '',
  });
});

test('check --json prints the diagnostics as the compiler returns them, and the counts', () => {
  const root = fixture({ 'src/theme.ts': theme, 'src/card.ts': broken });
  const { status, stdout } = flair(root, 'check', '--json');
  expect(status).toBe(1);
  const { diagnostics } = project({ root }).link();
  expect(JSON.parse(stdout)).toEqual({
    diagnostics,
    summary: { errors: 1, files: 2, blocks: 1, pairs: 0, unverified: 0 },
  });
  expect(diagnostics).toEqual([
    expect.objectContaining({ code: 'F001', path: 'src/card.ts' }),
  ]);
});

test('check finds raw colors and low contrast, and --json carries a fix where one is known (llms.txt 10)', () => {
  const root = fixture({
    'theme.ts': `import { theme } from 'flair';
export const t = theme({ color: { text: '#777777', surface: '#ffffff', brand: '#5b5bd6' } });
`,
    'card.ts': `import { css } from 'flair';
import { t } from './theme';
export const card = css\`
  color: \${t.color.text};
  background: \${t.color.surface};
  border-color: #5b5bd6;
\`;
`,
  });
  const { status, stdout } = flair(root, 'check', '--json');
  expect(status).toBe(1);
  const { diagnostics } = JSON.parse(stdout);
  expect(diagnostics).toEqual([
    expect.objectContaining({
      code: 'F201',
      message: expect.stringContaining('#777777 on #ffffff'),
    }),
    expect.objectContaining({
      code: 'F101',
      fix: expect.objectContaining({ text: '${t.color.brand}' }),
    }),
  ]);
});

test('build writes the stylesheet, and on errors prints them and writes nothing', () => {
  const root = fixture({ 'src/theme.ts': theme, 'src/card.ts': card });
  expect(flair(root, 'build').status).toBe(0);
  expect(readFileSync(join(root, 'flair.css'), 'utf8')).toBe(
    project({ root }).link().css,
  );

  const failing = fixture({ 'src/theme.ts': theme, 'src/card.ts': broken });
  const { status, stderr } = flair(failing, 'build', '-o', 'out.css');
  expect(status).toBe(1);
  expect(stderr).toContain('error[F001]');
  expect(existsSync(join(failing, 'out.css'))).toBe(false);
});

test('build --watch writes the stylesheet again when a source changes', async () => {
  const root = fixture({ 'src/theme.ts': theme, 'src/card.ts': card });
  const out = join(root, 'out.css');
  const child = spawn(
    process.execPath,
    [bin, 'build', '-o', 'out.css', '--watch'],
    { cwd: root },
  );
  try {
    await expect.poll(() => existsSync(out), { timeout: 10_000 }).toBe(true);
    expect(readFileSync(out, 'utf8')).toContain('padding: var(--space-md);');
    writeFileSync(join(root, 'src/card.ts'), card.replace('padding', 'margin'));
    await expect
      .poll(() => readFileSync(out, 'utf8'), { timeout: 10_000 })
      .toContain('margin: var(--space-md);');
  } finally {
    child.kill();
  }
}, 30_000);

test('manifest prints the manifest as JSON, and --md as a Markdown page', () => {
  const root = fixture({
    'theme.ts': `import { theme } from 'flair';

export const t = theme({
  color: { brand: '#5b5bd6', brandHover: 'color-mix(in oklch, {color.brand}, black 15%)' },
});
export const sale = t.layer('sale', { color: { brand: '#e5484d' } });
`,
  });
  const { manifest } = link([
    project({ root }).analyze(
      'theme.ts',
      readFileSync(join(root, 'theme.ts'), 'utf8'),
    ),
  ]);
  expect(JSON.parse(flair(root, 'manifest').stdout)).toEqual(manifest);
  expect(flair(root, 'manifest', '--md').stdout).toBe(`# Design tokens

Generated by \`flair manifest --md\`. In a block, write a token as \`\${t.color.brand}\`, where \`t\` is the theme. A layer's class on an element changes its tokens there.

## Tokens

| Token | Variable | Value | Derived |
| --- | --- | --- | --- |
| \`color.brand\` | \`--color-brand\` | \`#5b5bd6\` |  |
| \`color.brandHover\` | \`--color-brand-hover\` | \`color-mix(in oklch, var(--color-brand), black 15%)\` | yes |

## Layers

| Layer | Color scheme | Overrides | Follow |
| --- | --- | --- | --- |
| \`sale\` |  | \`color.brand: #e5484d\` | \`color.brandHover\` |
`);
});

test('an unknown command or flag prints the usage and exits 2', () => {
  const root = fixture({});
  for (const args of [[], ['lint'], ['check', '--fix']]) {
    const { status, stderr } = flair(root, ...args);
    expect(status).toBe(2);
    expect(stderr).toContain('Usage:\n  flair build [-o flair.css] [--watch]');
  }
});
