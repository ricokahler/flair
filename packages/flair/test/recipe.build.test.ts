// @vitest-environment node
// Recipes in a built app: compiled by the esbuild plugin, rendered on a
// server, and left out of a bundle that does not use them.
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build, type BuildOptions } from 'esbuild';
import { expect, test } from 'vitest';
import flair from '../src/esbuild';
import { project } from '../src/project';
import { fixture } from './fixture';

const theme = `import { theme } from 'flair';

export const t = theme({
  color: { text: '#1c1c1f', surface: '#ffffff', brand: '#3b5bdb' },
  space: { sm: '8px', md: '16px' },
});
`;

// Blocks sit in a const object, which the compiler takes as top level, and
// the recipes choose among them. States and sizes are native CSS.
const toolbar = `import { css, recipe, slotRecipe, type VariantProps } from 'flair';
import { t } from './theme';

const styles = {
  root: css\`display: flex; gap: \${t.space.sm}; container-type: inline-size;\`,
  button: css\`
    padding: \${t.space.sm};
    color: \${t.color.text};
    background: \${t.color.surface};
    border: 1px solid transparent;
    &:hover { border-color: \${t.color.brand}; }
    &:focus-visible { outline: 2px solid \${t.color.brand}; }
    &[aria-pressed='true'] { border-color: \${t.color.text}; }
    @media (prefers-reduced-motion: no-preference) { transition: border-color 0.2s; }
  \`,
  label: css\`@container (width < 240px) { display: none; }\`,
  size: { sm: css\`font-size: 12px;\`, lg: css\`font-size: 16px;\` },
  icon: { sm: css\`width: 12px;\`, lg: css\`width: 20px;\` },
  quiet: css\`border-color: transparent;\`,
  loud: css\`font-weight: 700;\`,
};

export const bar = slotRecipe({
  slots: ['root', 'button', 'icon', 'label'],
  base: { root: styles.root, button: styles.button, label: styles.label },
  variants: {
    size: {
      sm: { button: styles.size.sm, icon: styles.icon.sm },
      lg: { button: styles.size.lg, icon: styles.icon.lg },
    },
    quiet: { true: { button: styles.quiet } },
  },
  defaultVariants: { size: 'sm' },
  compoundVariants: [
    { when: { size: 'lg', quiet: false }, className: { button: styles.loud } },
  ],
});

export const chip = recipe({
  base: styles.button,
  variants: { size: styles.size },
  defaultVariants: { size: 'sm' },
});

export type BarProps = VariantProps<typeof bar>;
`;

const classes = `import { bar, chip, type BarProps } from './toolbar';
export const classes = (props: BarProps) => ({ ...bar(props), chip: chip(props) });
`;

const render = `import styles from './index.css';
import { bar, type BarProps } from './toolbar';
export const render = (props: BarProps) => {
  const s = bar(props);
  return \`<style>\${styles}</style><div class="\${s.root}"><button class="\${s.button}" aria-pressed="true"><i class="\${s.icon}"></i><span class="\${s.label}">Bold</span></button></div>\`;
};
`;

const app = () =>
  fixture({
    'src/index.css': '@import "flair";',
    'src/theme.ts': theme,
    'src/toolbar.ts': toolbar,
    'src/classes.ts': classes,
    'src/render.ts': render,
    'src/plain.ts': `import { css } from 'flair';
import { t } from './theme';
export const card = css\`padding: \${t.space.md};\`;
`,
    'src/only-recipe.ts': `import { recipe } from 'flair';
export const pick = recipe({ base: 'a', variants: { size: { sm: 'b' } } });
`,
  });

/** Bundles `entry` for Node and imports it. */
const load = async (root: string, entry: string, plugins = [flair()]) => {
  const outfile = join(root, `out-${plugins.length}.mjs`);
  await build({
    absWorkingDir: root,
    bundle: true,
    logLevel: 'silent',
    entryPoints: [entry],
    outfile,
    platform: 'node',
    format: 'esm',
    loader: { '.css': 'text' },
    plugins,
  });
  return import(pathToFileURL(outfile).href);
};

/** Bundles `entry` for the browser, unminified, and returns its JavaScript. */
const browser = async (root: string, entry: string, more?: BuildOptions) => {
  const { outputFiles } = await build({
    absWorkingDir: root,
    bundle: true,
    logLevel: 'silent',
    entryPoints: [entry],
    outdir: 'out',
    format: 'esm',
    plugins: [flair()],
    write: false,
    ...more,
  });
  return outputFiles!.find((file) => file.path.endsWith('.js'))!.text;
};

const options = [
  {},
  { size: 'lg' },
  { size: 'lg', quiet: true },
  { quiet: true },
  { size: null },
] as const;

test('compiled, every class a recipe chooses is a rule in the stylesheet', async () => {
  const root = app();
  const sheet = project({ root }).link().css;
  const { classes } = await load(root, 'src/classes.ts');
  for (const props of options)
    for (const names of Object.values<string>(classes(props)))
      for (const name of names.split(' ').filter(Boolean))
        expect(sheet).toContain(`.${name}{`);
  // The states the recipe leaves to CSS are in the stylesheet.
  expect(sheet).toContain('@container (width < 240px)');
  expect(sheet).toContain('&:hover');
  expect(sheet).toContain("&[aria-pressed='true']");
  expect(sheet).toContain('@media (prefers-reduced-motion: no-preference)');
});

test('compiled and uncompiled, a recipe chooses the same blocks', async () => {
  const root = app();
  const compiled = (await load(root, 'src/classes.ts')).classes;
  const runtime = (await load(root, 'src/classes.ts', [])).classes;
  // Class names differ, since a compiled name also hashes its file (SPEC
  // 6.3), so each compiled name must stand for one runtime name throughout.
  const same = new Map<string, string>();
  for (const props of options) {
    const [a, b] = [compiled(props), runtime(props)];
    expect(Object.keys(a)).toEqual(Object.keys(b));
    for (const slot of Object.keys(a)) {
      const [x, y] = [a[slot].split(' '), b[slot].split(' ')];
      expect(x).toHaveLength(y.length);
      x.forEach((name: string, i: number) => {
        expect(same.get(name) ?? y[i]).toBe(y[i]);
        same.set(name, y[i]!);
      });
    }
  }
  expect(new Set(same.values()).size).toBe(same.size);
  const lg = compiled({ size: 'lg' });
  expect(lg.icon).toMatch(/^f[0-9a-z]{8}$/);
  expect(lg.button.split(' ')).toHaveLength(3); // button, size, loud
  expect(compiled({ size: 'lg', quiet: true }).button.split(' ')).toHaveLength(
    3, // button, size, quiet
  );
  expect(compiled({ size: null }).icon).toBe('');
});

test('server-rendered HTML uses classes the inlined stylesheet holds', async () => {
  const root = app();
  const { render } = await load(root, 'src/render.ts');
  const html: string = render({ size: 'lg' });
  const [, style, body] = html.match(/^<style>([^]*)<\/style>(.*)$/)!;
  const used = [...body!.matchAll(/class="([^"]*)"/g)].flatMap(([, names]) =>
    names!.split(' ').filter(Boolean),
  );
  expect(used.length).toBeGreaterThan(5);
  for (const name of used) expect(style).toContain(`.${name}{`);
});

test('a bundle that does not use recipes leaves them out, and one that does keeps only them', async () => {
  const root = app();
  const plain = await browser(root, 'src/plain.ts');
  expect(plain).not.toContain('recipe.js');
  expect(plain).not.toContain('color2k');
  const picked = await browser(root, 'src/only-recipe.ts');
  expect(picked).toContain('recipe.js');
  expect(picked).not.toContain('color2k');
  expect(picked).not.toContain('reached the browser uncompiled');
  const minified = await browser(root, 'src/only-recipe.ts', {
    minify: true,
  });
  // The whole recipe helper, minified, before compression.
  expect(minified.length).toBeLessThan(1500);
});
