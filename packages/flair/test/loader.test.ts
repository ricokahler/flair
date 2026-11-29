// @vitest-environment node
import { join } from 'node:path';
import { beforeEach, expect, test, vi } from 'vitest';
import { project } from '../src/project';
import { broken, fixture, theme } from './fixture';

const card = `import { css } from 'flair';
import { t } from './theme';

export const card = css\`padding: \${t.space.md};\`;
`;

// The loader keeps one project per process, so each test loads it anew.
let loader: typeof import('../src/loader').default;
beforeEach(async () => {
  vi.resetModules();
  loader = (await import('../src/loader')).default;
});

/** Runs the loader on one file the way webpack does, recording its dependencies. */
const load = (root: string, path: string, source: string) => {
  const dependencies: string[] = [];
  const context = {
    rootContext: root,
    resourcePath: join(root, path),
    addDependency: (file: string) => dependencies.push(file),
    addContextDependency: (dir: string) => dependencies.push(`${dir}/`),
  };
  return { run: () => loader.call(context, source), dependencies };
};

test('a source file is rewritten with its project path (SPEC 6.5)', () => {
  const root = fixture({ 'src/theme.ts': theme, 'src/card.ts': card });
  expect(load(root, 'src/card.ts', card).run()).toBe(
    project({ root }).analyze('src/card.ts', card).code,
  );
});

test('the CSS entry gets the stylesheet, and depends on every source', () => {
  const root = fixture({ 'src/theme.ts': theme, 'src/card.ts': card });
  const { run, dependencies } = load(
    root,
    'src/index.css',
    '@import "flair";\nh1 { margin: 0; }\n',
  );
  expect(run()).toBe(`${project({ root }).link().css}\nh1 { margin: 0; }\n`);
  expect(dependencies.sort()).toEqual([
    join(root, 'src/'),
    join(root, 'src/card.ts'),
    join(root, 'src/theme.ts'),
  ]);
});

test('an error stops the CSS entry with the report, after its dependencies are added', () => {
  const root = fixture({ 'src/theme.ts': theme, 'src/card.ts': broken });
  const { run, dependencies } = load(root, 'src/index.css', '@import "flair";');
  expect(run).toThrow(
    /^error\[F001\]: `space.lg` is not a token of this theme.\n --> src\/card.ts:4:36\n/,
  );
  expect(dependencies).toContain(join(root, 'src/card.ts'));
});

test('other CSS files and files that are not sources pass through', () => {
  const root = fixture({ 'src/card.ts': card });
  expect(load(root, 'src/other.css', 'h1 { margin: 0; }').run()).toBe(
    'h1 { margin: 0; }',
  );
  expect(load(root, 'node_modules/x/index.js', card).run()).toBe(card);
});
