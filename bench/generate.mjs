// Writes the synthetic project of the build-time benchmark: 1,000 component
// files with 5 blocks each, a 200-token theme with 5 layers, and an import
// graph shaped like an app's: leaf components, composites that import a few
// components, and pages that import many. A fixed seed writes the same files
// every time. Usage: node bench/generate.mjs <dir>

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const components = 1000;
const blocksPerFile = 5;
const perFolder = 50;

// mulberry32: a small seeded generator, so the project never changes.
let seed = 1;
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const int = (min, max) => min + Math.floor(random() * (max - min + 1));
const pick = (list) => list[Math.floor(random() * list.length)];
const shuffle = (list) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = int(0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};
const chance = (p) => random() < p;

const hex = (h, s, l) => {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const channel = (n) => {
    const k = (n + h / 30) % 12;
    const value = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * value)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
};

// 6 hues of 10 steps, 20 semantic colors, and 120 other tokens: 200.
const hues = {
  gray: [220, 12],
  blue: [225, 75],
  red: [0, 70],
  green: [145, 60],
  amber: [38, 90],
  violet: [265, 60],
};
const steps = [97, 93, 86, 76, 64, 52, 42, 34, 26, 16];
const semantic = {
  page: '{color.gray.0}',
  surface: '#ffffff',
  subtle: '{color.gray.1}',
  raised: '#ffffff',
  text: '{color.gray.9}',
  muted: '{color.gray.6}',
  line: '{color.gray.2}',
  lineStrong: '{color.gray.4}',
  brand: '{color.blue.6}',
  brandHover: 'color-mix(in oklch, {color.brand}, black 15%)',
  brandSoft: 'color-mix(in oklch, {color.brand}, white 85%)',
  onBrand: '#ffffff',
  danger: '{color.red.7}',
  onDanger: '#ffffff',
  success: '{color.green.8}',
  onSuccess: '#ffffff',
  warning: '{color.amber.1}',
  onWarning: '{color.amber.9}',
  focus: '{color.violet.5}',
  overlay: 'color-mix(in oklch, {color.gray.9}, transparent 40%)',
};
const range = (n, value) =>
  Object.fromEntries(Array.from({ length: n }, (_, i) => [i, value(i)]));
const tokens = {
  color: {
    ...Object.fromEntries(
      Object.entries(hues).map(([name, [h, s]]) => [
        name,
        range(10, (i) => hex(h, s, steps[i])),
      ]),
    ),
    ...semantic,
  },
  space: range(40, (i) => `${i * 2}px`),
  size: range(16, (i) => `${10 + i * 2}px`),
  radius: range(10, (i) => `${i * 2}px`),
  shadow: range(
    10,
    (i) =>
      `0 ${i}px ${i * 3}px color-mix(in oklch, {color.gray.9}, transparent 85%)`,
  ),
  weight: range(8, (i) => `${100 * (i + 1)}`),
  leading: range(8, (i) => `${(1 + i * 0.1).toFixed(1)}`),
  duration: range(10, (i) => `${50 * (i + 1)}ms`),
  z: range(10, (i) => `${i * 10}`),
  opacity: range(5, (i) => `${(0.2 * (i + 1)).toFixed(1)}`),
  font: {
    sans: 'system-ui, sans-serif',
    mono: 'ui-monospace, monospace',
    serif: 'ui-serif, Georgia, serif',
  },
};
const leaves = (tree) =>
  Object.values(tree).reduce(
    (n, v) => n + (typeof v === 'object' ? leaves(v) : 1),
    0,
  );

const layers = {
  dark: {
    color: {
      page: '{color.gray.9}',
      surface: '{color.gray.8}',
      subtle: '{color.gray.8}',
      raised: '{color.gray.7}',
      text: '{color.gray.0}',
      muted: '{color.gray.2}',
      line: '{color.gray.7}',
      lineStrong: '{color.gray.5}',
    },
  },
  sale: { color: { brand: '{color.red.7}' } },
  forest: { color: { brand: '{color.green.8}' } },
  compact: { space: range(8, (i) => `${i}px`) },
  large: { size: range(8, (i) => `${12 + i * 3}px`) },
};

// A source text for an object literal, keys quoted only when they must be.
const literal = (value, indent = '  ') => {
  if (typeof value !== 'object') return `'${value}'`;
  const inner = Object.entries(value).map(
    ([key, child]) =>
      `${indent}  ${/^\d+$|^[A-Za-z_]\w*$/.test(key) ? key : `'${key}'`}: ${literal(child, `${indent}  `)},`,
  );
  return `{\n${inner.join('\n')}\n${indent}}`;
};

const themeFile = () =>
  [
    `import { css, theme } from 'flair';`,
    '',
    `export const t = theme(${literal(tokens, '')});`,
    '',
    ...Object.entries(layers).map(
      ([name, overrides]) =>
        `export const ${name} = t.layer('${name}', ${literal(overrides, '')});`,
    ),
    '',
    'css.global`',
    '  *, *::before, *::after { box-sizing: border-box; }',
    '  body { margin: 0; font-family: ${t.font.sans}; background: ${t.color.page}; color: ${t.color.text}; }',
    '`;',
    '',
  ].join('\n');

// Text and background pairs that pass the contrast check in every layer.
const pairs = [
  ['surface', 'text'],
  ['subtle', 'text'],
  ['raised', 'text'],
  ['page', 'text'],
  ['surface', 'muted'],
  ['brand', 'onBrand'],
  ['danger', 'onDanger'],
  ['success', 'onSuccess'],
  ['warning', 'onWarning'],
];
const token = (group, max) => `\${t.${group}[${int(0, max - 1)}]}`;
const color = (name) => `\${t.color.${name}}`;
const declarations = [
  () => `display: ${pick(['flex', 'grid', 'block', 'inline-flex'])};`,
  () => `flex-direction: ${pick(['row', 'column'])};`,
  () => `align-items: ${pick(['center', 'start', 'stretch'])};`,
  () => `justify-content: ${pick(['space-between', 'center', 'start'])};`,
  () => `gap: ${token('space', 16)};`,
  () => `padding: ${token('space', 16)} ${token('space', 24)};`,
  () => `margin-block: ${token('space', 12)};`,
  () => `border: 1px solid ${color(pick(['line', 'lineStrong']))};`,
  () => `border-radius: ${token('radius', 10)};`,
  () => `font-size: ${token('size', 16)};`,
  () => `font-weight: ${token('weight', 8)};`,
  () => `line-height: ${token('leading', 8)};`,
  () => `box-shadow: ${token('shadow', 10)};`,
  () => `transition: opacity ${token('duration', 10)} ease-out;`,
  () => `z-index: ${token('z', 10)};`,
  () => `opacity: ${token('opacity', 5)};`,
  () => `max-width: ${pick(['40rem', '64rem', '100%'])};`,
  () => `overflow: ${pick(['hidden', 'auto', 'clip'])};`,
  () => `text-overflow: ellipsis;`,
  () => `white-space: nowrap;`,
];
const names = ['root', 'header', 'title', 'body', 'footer'];

const block = (index) => {
  const lines = shuffle(declarations)
    .slice(0, int(4, 9))
    .map((declaration) => declaration());
  if (chance(0.5)) {
    const [background, text] = pick(pairs);
    lines.push(`background: ${color(background)};`, `color: ${color(text)};`);
  }
  if (chance(0.3))
    lines.push('', `&:hover { border-color: ${color('lineStrong')}; }`);
  if (chance(0.2))
    lines.push(`&:focus-visible { outline: 2px solid ${color('focus')}; }`);
  if (chance(0.25)) {
    lines.push(
      `@media (width >= 768px) { padding: ${token('space', 32)}; gap: ${token('space', 16)}; }`,
    );
  }
  // A rule about another block of the same file, declared before this one.
  if (index > 0 && chance(0.2)) {
    lines.push(`& .\${${names[int(0, index - 1)]}} { margin: 0; }`);
  }
  return `const ${names[index]} = css\`\n${lines.map((line) => (line ? `  ${line}` : '')).join('\n')}\n\`;`;
};

const name = (i) => `C${String(i).padStart(4, '0')}`;
const folder = (i) =>
  `area${String(Math.floor(i / perFolder)).padStart(2, '0')}`;
const file = (i) => `src/${folder(i)}/${name(i)}.tsx`;

// The first 400 components are leaves, the last 50 are pages.
const importsOf = (i) => {
  if (i < 400) return [];
  const count = i >= components - 50 ? int(10, 20) : int(1, 4);
  const chosen = new Set();
  while (chosen.size < count) {
    chosen.add(chance(0.7) ? int(Math.max(0, i - 100), i - 1) : int(0, i - 1));
  }
  return [...chosen].sort((a, b) => a - b);
};

const component = (i) => {
  const imports = importsOf(i);
  const layer = chance(0.1) ? pick(Object.keys(layers)) : undefined;
  const fromTheme = layer ? `t, ${layer}` : 't';
  const root = layer ? `{\`\${${layer}} \${root}\`}` : '{root}';
  return [
    `import { css } from 'flair';`,
    `import type { ReactNode } from 'react';`,
    `import { ${fromTheme} } from '../theme';`,
    ...imports.map(
      (j) => `import { ${name(j)} } from '../${folder(j)}/${name(j)}';`,
    ),
    '',
    ...Array.from({ length: blocksPerFile }, (_, index) => `${block(index)}\n`),
    `type Props = { label?: string; children?: ReactNode };`,
    '',
    `export function ${name(i)}({ label = '${name(i)}', children }: Props) {`,
    '  return (',
    `    <section className=${root} aria-label={label}>`,
    '      <header className={header}>',
    '        <h2 className={title}>{label}</h2>',
    '      </header>',
    '      <div className={body}>',
    ...imports.map((j) => `        <${name(j)} />`),
    '        {children}',
    '      </div>',
    `      <footer className={footer}>{label.length} items</footer>`,
    '    </section>',
    '  );',
    '}',
    '',
  ].join('\n');
};

/** Writes the project into `dir` and returns what it holds. */
export const generate = (dir) => {
  seed = 1;
  const files = { 'src/theme.ts': themeFile() };
  for (let i = 0; i < components; i++) files[file(i)] = component(i);
  let lines = 0;
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
    lines += text.split('\n').length - 1;
  }
  return {
    files: Object.keys(files).length,
    blocks: components * blocksPerFile,
    tokens: leaves(tokens),
    layers: Object.keys(layers).length,
    lines,
  };
};

if (import.meta.main) console.log(generate(process.argv[2]));
