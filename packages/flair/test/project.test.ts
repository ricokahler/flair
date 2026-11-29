// @vitest-environment node
import {
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { extensions, project } from '../src/project';
import { fixture, theme } from './fixture';

const block = (text: string) => `import { css } from 'flair';
export const block = css\`${text}\`;
`;

test('the root is walked for every extension the compiler reads, skipping dependencies, dot folders and build output', () => {
  const sources = extensions.map((extension) => `src/a.${extension}`);
  const root = fixture({
    ...Object.fromEntries(sources.map((path) => [path, ''])),
    'src/notes.md': '',
    'src/index.css': '',
    'vite.config.ts': '',
    'node_modules/dep/index.ts': '',
    '.git/hooks/x.ts': '',
    '.next/server/page.js': '',
    '.svelte-kit/generated/root.js': '',
    'dist/index.js': '',
    'build/index.js': '',
    'out/index.js': '',
    'coverage/index.js': '',
  });
  const p = project({ root });
  expect([...p.files().keys()].sort()).toEqual(
    [...sources, 'vite.config.ts'].sort(),
  );
  expect(p.path(join(root, 'src/a.ts'))).toBe('src/a.ts');
  expect(p.path(join(root, 'dist/index.js'))).toBeUndefined();
  expect(p.path('/elsewhere/a.ts')).toBeUndefined();
});

test('the extensions are the ones the compiler resolves', () => {
  const rust = readFileSync(
    join(import.meta.dirname, '../../../crates/flair/src/resolve.rs'),
    'utf8',
  );
  const list = /const EXTENSIONS: \[&str; \d+\] = \[([^\]]*)\]/.exec(rust)![1]!;
  expect([...list.matchAll(/"(\w+)"/g)].map(([, name]) => name)).toEqual(
    extensions,
  );
});

test('include and exclude are globs relative to the root', () => {
  const root = fixture({
    'package.json': JSON.stringify({
      flair: { include: ['src/**'], exclude: ['**/*.test.ts'] },
    }),
    'src/a.ts': '',
    'src/a.test.ts': '',
    'scripts/build.ts': '',
  });
  const p = project({ root });
  expect([...p.files().keys()]).toEqual(['src/a.ts']);
  expect(p.path(join(root, 'src/a.test.ts'))).toBeUndefined();
});

test('options come from package.json, and a front door overrides them', () => {
  const root = fixture({
    'package.json': JSON.stringify({ flair: { cascadeLayer: 'components' } }),
    'theme.ts': theme,
  });
  expect(project({ root }).link().css).toMatch(/^@layer components\{\n:root\{/);
  expect(project({ root, cascadeLayer: 'base' }).link().css).toMatch(
    /^@layer base\{/,
  );
});

test('root in package.json is relative to it', () => {
  const dir = fixture({
    'package.json': JSON.stringify({ flair: { root: 'app' } }),
    'app/a.ts': '',
    'other.ts': '',
  });
  const cwd = process.cwd();
  process.chdir(dir);
  try {
    const p = project();
    expect(p.root).toBe(join(dir, 'app'));
    expect([...p.files().keys()]).toEqual(['a.ts']);
  } finally {
    process.chdir(cwd);
  }
});

test('an unknown option in package.json is an error that names the options', () => {
  const root = fixture({
    'package.json': JSON.stringify({ flair: { layer: 'x' } }),
  });
  expect(() => project({ root })).toThrow(
    'flair: package.json has an unknown option "layer" under "flair". The options are root, include, exclude, libs, cascadeLayer, contrast.',
  );
});

test('a lib adds its package sources, named by package, and its rules come first (SPEC 6.3, 6.4)', () => {
  const root = fixture({
    'package.json': JSON.stringify({ flair: { libs: ['@acme/ui'] } }),
    'packages/ui/package.json': '{ "name": "@acme/ui" }',
    'packages/ui/src/button.ts': block('color: red;'),
    'packages/ui/dist/button.js': '',
    'packages/ui/node_modules/dep/index.ts': '',
    'node_modules/other/index.ts': '',
    'app.ts': block('color: blue;'),
  });
  // Installed the way pnpm installs a workspace package: as a symlink.
  mkdirSync(join(root, 'node_modules/@acme'));
  symlinkSync(join(root, 'packages/ui'), join(root, 'node_modules/@acme/ui'));
  const p = project({ root, include: ['*.ts'] });
  expect(p.libs).toEqual(['@acme/ui']);
  // It ships `src` and `dist`, so only `src` is read.
  expect([...p.files().keys()].sort()).toEqual([
    '@acme/ui/src/button.ts',
    'app.ts',
  ]);
  expect(p.path(join(root, 'packages/ui/dist/button.js'))).toBeUndefined();
  const button = '@acme/ui/src/button.ts';
  expect(p.path(join(root, 'packages/ui/src/button.ts'))).toBe(button);
  expect(p.path(join(root, 'node_modules/@acme/ui/src/button.ts'))).toBe(
    button,
  );
  const { css } = p.link();
  expect(css.indexOf('color: red;')).toBeLessThan(css.indexOf('color: blue;'));
});

test('a lib without both src and dist is read whole (SPEC 6.3)', () => {
  const root = fixture({
    'node_modules/kit/index.ts': block('color: red;'),
    'node_modules/kit/dist/index.js': block('color: red;'),
  });
  const p = project({ root, libs: ['kit'] });
  expect([...p.files().keys()].sort()).toEqual([
    'kit/dist/index.js',
    'kit/index.ts',
  ]);
});

test('a lib that is not installed is an error that says what to do', () => {
  const root = fixture({});
  expect(() => project({ root, libs: ['@acme/ui'] })).toThrow(
    `flair: the lib "@acme/ui" is not in ${join(root, 'node_modules')}. Install it, or remove it from libs.`,
  );
});

test('a file is analyzed again only when its content changed', () => {
  const root = fixture({
    'a.ts': block('color: red;'),
    'b.ts': block('margin: 0;'),
  });
  const p = project({ root });
  const source = block('color: red;');
  const first = p.analyze('a.ts', source);
  expect(p.analyze('a.ts', source)).toBe(first);
  expect(p.analyze('a.ts', block('color: blue;'))).not.toBe(first);
  expect(p.source('a.ts')).toBe(block('color: blue;'));

  writeFileSync(join(root, 'a.ts'), block('color: green;'));
  expect(p.link().css).toContain('color: green;');
  rmSync(join(root, 'b.ts'));
  expect(p.link().css).not.toContain('margin: 0;');
  expect(p.source('b.ts')).toBeUndefined();
});

// In each test the importer's path sorts first, so only a resolved import
// puts the imported file's block first (SPEC 6.4).
const importedFirst = (root: string) => {
  const { css } = project({ root }).link();
  return css.indexOf('color: red;') < css.indexOf('color: blue;');
};

test('imports resolve through tsconfig paths, relative to the config that declares them', () => {
  const root = fixture({
    // Comments and trailing commas, as tsconfig.json allows.
    'tsconfig.json':
      '{ "extends": "./.svelte-kit/tsconfig.json", /* paths */ }',
    '.svelte-kit/tsconfig.json': `{
      // Generated
      "compilerOptions": { "paths": { "$lib/*": ["../src/lib/*"], }, },
    }`,
    'src/lib/z.ts': block('color: red;'),
    'src/a.ts': `import '$lib/z';\n${block('color: blue;')}`,
  });
  expect(importedFirst(root)).toBe(true);
});

test('imports resolve through a jsconfig baseUrl', () => {
  const root = fixture({
    'jsconfig.json': '{ "compilerOptions": { "baseUrl": "src" } }',
    'src/z.js': block('color: red;'),
    'src/a.js': `import 'z';\n${block('color: blue;')}`,
  });
  expect(importedFirst(root)).toBe(true);
});
