// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'vite';
import { expect, test } from 'vitest';
import { project } from '../src/project';
import flair from '../src/vite';
import { broken, fixture, theme } from './fixture';

const app = (main: string) => ({
  'index.html': '<script type="module" src="/src/main.ts"></script>',
  'src/index.css': '@import "flair";\n',
  'src/theme.ts': theme,
  'src/main.ts': `import './index.css';\n${main}`,
});

/** Builds the app and returns its CSS and JavaScript. */
const bundle = async (root: string) => {
  await build({
    root,
    configFile: false,
    logLevel: 'silent',
    plugins: [flair()],
  });
  const assets = join(root, 'dist/assets');
  const text = (extension: string) =>
    readdirSync(assets)
      .filter((file) => file.endsWith(extension))
      .map((file) => readFileSync(join(assets, file), 'utf8'))
      .join('');
  return { css: text('.css'), js: text('.js') };
};

test('a build has the stylesheet in place of @import "flair", and class names in place of blocks', async () => {
  const root = fixture(
    app(`import { css } from 'flair';
import { t } from './theme';
const page = css\`padding: \${t.space.md};\`;
document.body.className = page;
`),
  );
  const { css, js } = await bundle(root);
  const [block] = project({ root })
    .link()
    .css.match(/\.f[0-9a-z]{8}/)!;
  expect(css).toContain(`${block}{padding:var(--space-md)}`);
  expect(js).toContain(block.slice(1));
  expect(js).not.toContain('padding:');
});

test('an error fails the build, printed once as flair check prints it', () => {
  const root = fixture({
    ...app("import './card';\n"),
    'src/card.ts': broken,
    'vite.config.js':
      "import flair from 'flair/vite';\nexport default { plugins: [flair()] };\n",
  });
  const run = (bin: string, args: string[]) =>
    spawnSync(bin, args, { cwd: root, encoding: 'utf8' });
  const check = run(process.execPath, [
    join(import.meta.dirname, '../dist/cli.js'),
    'check',
  ]).stderr.trimEnd();
  expect(check).toMatch(/^error\[F001\]/);
  // The vite command, since it is what prints a failed build.
  const vite = run(join(import.meta.dirname, '../node_modules/.bin/vite'), [
    'build',
  ]);
  expect(vite.status).toBe(1);
  expect((vite.stdout + vite.stderr).split(check)).toHaveLength(2);
});

test("a lib in node_modules is rewritten, and its styles come before the app's", async () => {
  const ui = `import { css, theme } from 'flair';
export const ui = theme({ color: { ink: '#1c1c1f', paper: '#ffffff' } });
export const button = css\`color: \${ui.color.ink}; background: \${ui.color.paper};\`;
`;
  const root = fixture({
    ...app(`import { css } from 'flair';
import { button } from '@acme/ui';
const wide = css\`width: 100%;\`;
document.body.className = \`\${button} \${wide}\`;
`),
    'package.json': JSON.stringify({ flair: { libs: ['@acme/ui'] } }),
    'node_modules/@acme/ui/package.json': JSON.stringify({
      name: '@acme/ui',
      type: 'module',
      exports: './src/index.ts',
    }),
    'node_modules/@acme/ui/src/index.ts': ui,
  });
  const { css, js } = await bundle(root);
  const [rule] = project({ root }).analyze('@acme/ui/src/index.ts', ui).rules;
  expect(js).toContain(rule!.class);
  expect(css.indexOf(`.${rule!.class}{`)).toBeGreaterThan(-1);
  expect(css.indexOf(`.${rule!.class}{`)).toBeLessThan(
    css.indexOf('{width:100%}'),
  );
});
