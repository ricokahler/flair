// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build, context, type BuildOptions } from 'esbuild';
import { expect, test } from 'vitest';
import flair from '../src/esbuild';
import { project } from '../src/project';
import { broken, fixture, theme, write } from './fixture';

const card = `import { css } from 'flair';
import { t } from './theme';
export const card = css\`padding: \${t.space.md};\`;
`;

const options = (root: string): BuildOptions => ({
  // Not the current directory, so the project root comes from here.
  absWorkingDir: root,
  bundle: true,
  logLevel: 'silent',
  plugins: [flair()],
});

/** Bundles `entry` and returns the JavaScript and CSS it outputs. */
const bundle = async (root: string, entry: string, more?: BuildOptions) => {
  const { outputFiles } = await build({
    ...options(root),
    entryPoints: [entry],
    outdir: 'out',
    ...more,
    write: false,
  });
  const text = (extension: string) =>
    outputFiles
      .filter((file) => file.path.endsWith(extension))
      .map((file) => file.text)
      .join('');
  return { js: text('.js'), css: text('.css') };
};

/** Bundles `entry` for Node with the stylesheet as a string, and imports it. */
const load = async (root: string, entry: string) => {
  const outfile = join(root, 'out.mjs');
  await build({
    ...options(root),
    entryPoints: [entry],
    outfile,
    platform: 'node',
    format: 'esm',
    loader: { '.css': 'text' },
  });
  return import(pathToFileURL(outfile).href);
};

const cli = join(import.meta.dirname, '../dist/cli.js');
const flairCli = (root: string, ...args: string[]) =>
  spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: 'utf8' });

test('a build has the stylesheet in place of @import "flair", and class names in place of blocks', async () => {
  const root = fixture({
    'src/index.css': '@import "flair";\nh1 { margin: 0; }\n',
    'src/theme.ts': theme,
    'src/card.ts': card,
    'src/main.ts': `import './index.css';
import { card } from './card';
document.body.className = card;
`,
  });
  const { js, css } = await bundle(root, 'src/main.ts');
  const [, block] = js.match(/"(f[0-9a-z]{8})"/)!;
  expect(project({ root }).link().css).toContain(
    `.${block}{padding: var(--space-md);}`,
  );
  expect(js).not.toContain('padding');
  expect(js).not.toContain('css`');
  expect(css).toMatch(
    new RegExp(`\\.${block} \\{\\s+padding: var\\(--space-md\\);`),
  );
  expect(css).toMatch(/h1 \{\s+margin: 0;/);
  expect(css).not.toContain('@import');
});

test("with loader { '.css': 'text' }, importing the CSS entry gives flair build's stylesheet as a string", async () => {
  const root = fixture({
    'src/index.css': '@import "flair";',
    'src/theme.ts': theme,
    'src/card.ts': card,
    'src/styles.ts': "export { default } from './index.css';\n",
  });
  const { default: styles } = await load(root, 'src/styles.ts');
  expect(flairCli(root, 'build').status).toBe(0);
  expect(styles).toBe(readFileSync(join(root, 'flair.css'), 'utf8'));
});

test('HTML rendered in Node from the bundle uses a class the inlined stylesheet holds', async () => {
  const root = fixture({
    'src/index.css': '@import "flair";',
    'src/theme.ts': theme,
    'src/card.ts': card,
    'src/render.ts': `import styles from './index.css';
import { card } from './card';
export const render = () =>
  \`<style>\${styles}</style><div class="\${card}">Hello</div>\`;
`,
  });
  const { render } = await load(root, 'src/render.ts');
  const [, style, block] = render().match(
    /^<style>([^]*)<\/style><div class="(f[0-9a-z]{8})">Hello<\/div>$/,
  );
  expect(style).toContain(`.${block}{padding: var(--space-md);}`);
});

test('an error fails the build, printed once with what flair check prints', () => {
  const root = fixture({
    'src/index.css': '@import "flair";',
    'src/theme.ts': `import { theme } from 'flair';
export const t = theme({ color: { text: '#777777', surface: '#ffffff' } });
`,
    'src/card.ts': `import { css } from 'flair';
import { t } from './theme';
export const card = css\`
  color: \${t.color.text};
  background: \${t.color.surface};
\`;
`,
    // The way esbuild's docs run a build: esbuild prints the errors.
    'build.mjs': `import { build } from ${JSON.stringify(createRequire(import.meta.url).resolve('esbuild'))};
import flair from 'flair/esbuild';
await build({ entryPoints: ['src/index.css'], bundle: true, outdir: 'out', plugins: [flair()] }).catch(() => process.exit(1));
`,
  });
  const check = flairCli(root, 'check').stderr;
  const [title] = check.split('\n');
  const [, file, line, column] = check.match(/--> (.+):(\d+):(\d+)/)!;
  const [, help] = check.match(/= (help: .+)/)!;
  expect(title).toMatch(/^error\[F201\]: Contrast /);
  const { status, stderr } = spawnSync(process.execPath, ['build.mjs'], {
    cwd: root,
    encoding: 'utf8',
  });
  expect(status).toBe(1);
  expect(stderr.split(`[ERROR] ${title} [plugin flair]`)).toHaveLength(2);
  // esbuild counts columns from 0.
  expect(stderr).toContain(`${file}:${line}:${Number(column) - 1}:`);
  expect(stderr).toContain(help);
});

test('in watch mode, a change to a source builds the CSS entry again, after an error too', async () => {
  const root = fixture({
    'src/index.css': '@import "flair";',
    'src/theme.ts': theme,
    'src/card.ts': broken,
  });
  let ended: (css: string) => void;
  const ctx = await context({
    ...options(root),
    entryPoints: ['src/index.css'],
    outdir: 'out',
    write: false,
    plugins: [
      flair(),
      {
        name: 'end',
        setup: (build) =>
          build.onEnd(({ outputFiles }) => ended(outputFiles![0]?.text ?? '')),
      },
    ],
  });
  try {
    const next = () => new Promise<string>((resolve) => (ended = resolve));
    const failed = next();
    await ctx.watch();
    expect(await failed).toBe('');
    const fixed = next();
    write(root, { 'src/card.ts': card });
    expect(await fixed).toContain('padding: var(--space-md)');
  } finally {
    await ctx.dispose();
  }
});

test('a lib in node_modules is rewritten, and a build that leaves it external fails', async () => {
  const ui = `import { css } from 'flair';
export const button = css\`width: 100%;\`;
`;
  const root = fixture({
    'package.json': JSON.stringify({ flair: { libs: ['@acme/ui'] } }),
    'node_modules/@acme/ui/package.json': JSON.stringify({
      name: '@acme/ui',
      type: 'module',
      exports: './src/index.ts',
    }),
    'node_modules/@acme/ui/src/index.ts': ui,
    'src/main.ts': `import { button } from '@acme/ui';
document.body.className = button;
`,
  });
  const { js } = await bundle(root, 'src/main.ts');
  const [rule] = project({ root }).analyze('@acme/ui/src/index.ts', ui).rules;
  expect(js).toContain(`"${rule!.class}"`);
  expect(js).not.toContain('width');
  await expect(
    bundle(root, 'src/main.ts', { packages: 'external' }),
  ).rejects.toThrow('The lib "@acme/ui" is external to this build');
});
