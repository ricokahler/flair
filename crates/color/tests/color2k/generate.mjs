// Writes the cases that tests/color2k.rs checks the port in src/color2k
// against: what color2k 2.2.0 returns, or that it throws, for a few thousand
// inputs, and what JavaScript's String() writes for numbers. The inputs are
// random from a fixed seed plus edge cases, so a run gives the same file.
//
// Run it from a folder where color2k 2.2.0 is installed:
//   node crates/color/tests/color2k/generate.mjs > crates/color/tests/color2k/cases.tsv

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(pathToFileURL(`${process.cwd()}/`));
const { version } = require('color2k/package.json');
if (version !== '2.2.0') throw new Error(`color2k is ${version}, not 2.2.0`);
const c = require('color2k');

// mulberry32, so the cases do not change from run to run.
let seed = 2_2_0;
function random() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const int = (n) => Math.floor(random() * n);
const pick = (list) => list[int(list.length)];
const times = (n, make) => Array.from({ length: n }, make);

// The CSS named colors, from the table the evaluator uses.
const names = [
  ...readFileSync(
    new URL('../../src/named.rs', import.meta.url),
    'utf8',
  ).matchAll(/\("([a-z]+)", 0x/g),
].map((match) => match[1]);

const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const word = () => times(3 + int(9), () => pick(letters)).join('');
const reads = (color) => {
  try {
    c.parseToRgba(color);
    return true;
  } catch {
    return false;
  }
};
// Names are matched by hash, so some made-up words read as colors.
const collisions = [];
while (collisions.length < 40) {
  const made = word();
  if (!names.includes(made.toLowerCase()) && reads(made)) collisions.push(made);
}

const spaces = ['', '', '', ' ', '  ', '\t', '\n '];
const space = () => pick(spaces);
const digits = '0123456789abcdefABCDEF';
const hex = (n) => `#${times(n, () => pick(digits)).join('')}`;
const decimal = (max) => {
  const value = random() * max;
  return pick([
    String(Math.round(value)),
    value.toFixed(1),
    value.toFixed(2 + int(4)),
    `${Math.floor(value)}.`,
    `.${int(10)}`,
    `00${Math.round(value)}`,
  ]);
};
const alpha = () =>
  pick(['', '', ',1', ',0', ',.5', ',0.0625', ',1.', ',2', `,${decimal(1)}`]);
const rgb = () => {
  const channel = () => `${space()}${int(300)}${space()}`;
  const name = pick(['rgb', 'rgba', 'RGB', 'Rgba']);
  const a = alpha().replace(',', `,${space()}`);
  return `${name}(${channel()},${channel()},${channel()}${a}${space()})`;
};
const hsl = () => {
  const name = pick(['hsl', 'hsla', 'HSL', 'Hsla']);
  const a = alpha().replace(',', `${space()},${space()}`);
  const s = `${space()}${decimal(110)}%${space()}`;
  const l = `${space()}${decimal(110)}%`;
  return `${name}(${space()}${decimal(720)}${space()},${s},${l}${a}${space()})`;
};
const invalid = [
  '',
  ' ',
  '#',
  '##fff',
  '#ff',
  '#fffff',
  '#fffffff',
  '#fffffffff',
  '#ggg',
  'rgb()',
  'rgb(1 2 3)',
  'rgb(1, 2)',
  'rgb(1%, 2%, 3%)',
  'rgb(-1, 2, 3)',
  'rgb(1, 2, 3, 50%)',
  'rgb(1, 2, 3',
  'rgb(1.5, 2, 3)',
  'rgba(1, 2, 3, 0.5, 1)',
  'hsl(1, 2, 3)',
  'hsl(1deg, 2%, 3%)',
  'hsl(-1, 2%, 3%)',
  'hsl(1, 101%, 3%)',
  'hsl(1, 2%, 100.5%)',
  'hsl(1, 2%, 3%, 50%)',
  'hsl(1 2% 3%)',
  'transparentt',
  'red blue',
  'r3d',
  '\u0085#fff',
  '#fff​',
  '1e3',
  'light-dark(#fff, #000)',
  'var(--color-brand)',
  'oklch(0.6 0.2 270)',
];
const trimmed = [' #fff', '#fff﻿', ' red ', '　 #123 '];
const edges = [
  'transparent',
  'TRANSPARENT',
  ' Transparent ',
  'rgb(999, 0, 0)',
  'rgb(99999999999999999999999, 0, 0)',
  `rgb(${'9'.repeat(400)}, 0, 0)`,
  `rgba(0, 0, 0, ${'9'.repeat(400)})`,
  `hsl(${'9'.repeat(400)}, 50%, 50%)`,
  'hsl(360, 100%, 50%)',
  'hsl(359.9, 100%, 50%)',
  'hsla(0, 0%, 100%, 0)',
  'rgba(255, 255, 255, 0.0005)',
];

const colors = [
  ...names,
  ...names.slice(0, 20).map((name) => name.toUpperCase()),
  ...collisions,
  ...times(60, word),
  ...times(40, () => hex(pick([3, 4, 6, 8]))),
  ...times(80, rgb),
  ...times(80, hsl),
  ...invalid,
  ...trimmed,
  ...edges,
];
// Colors that CSS reads the same way as color2k: opaque, channels in range.
const plain = [
  ...names,
  ...times(60, () => hex(pick([3, 6]))),
  ...times(60, () => `rgb(${int(256)}, ${int(256)}, ${int(256)})`),
  ...times(
    60,
    () => `hsl(${decimal(360)}, ${decimal(100)}%, ${decimal(100)}%)`,
  ),
].filter(
  (color) => reads(color) && c.parseToRgba(color).every((v) => v <= 255),
);

// Amounts, weights and degrees: random, round, out of range, and ties for
// toFixed.
const amount = () =>
  pick([
    random(),
    random(),
    Math.round(random() * 100) / 100,
    random() * 2 - 0.5,
    0,
    1,
    -0.25,
    0.0625,
    0.5,
    pick([1, 3, 5, 7, 9, 11, 13, 15]) / 16,
  ]);
const degrees = () =>
  pick([int(721) - 360, random() * 1440 - 720, 180, -0.3, 359.7, -359.7]);
const channel = () =>
  pick([int(256), random() * 300 - 20, int(256) + 0.5, -0.5, 255.5]);

const lines = [];
function add(name, ...args) {
  let result;
  try {
    const value = c[name](...args);
    result = Array.isArray(value) ? value.map(String).join(' ') : String(value);
  } catch {
    result = 'throws';
  }
  const text = (arg) => (Object.is(arg, -0) ? '-0' : String(arg));
  lines.push([name, ...args.map(text), result]);
}

for (const name of [
  'parseToRgba',
  'parseToHsla',
  'toHex',
  'toRgba',
  'toHsla',
  'getLuminance',
  'readableColor',
]) {
  for (const color of colors) add(name, color);
}
// Every channel value in every position, so the luminance of every 8-bit
// color is the sum of terms checked here.
for (let v = 0; v < 256; v++) {
  for (const color of [`rgb(${v},0,0)`, `rgb(0,${v},0)`, `rgb(0,0,${v})`]) {
    add('getLuminance', color);
  }
}
for (let i = 0; i < 300; i++) add('getContrast', pick(plain), pick(plain));
for (let i = 0; i < 400; i++) {
  const weight = pick([amount(), 0, 1, 0.5, random()]);
  add('mix', pick([...plain, ...colors]), pick([...plain, ...colors]), weight);
}
for (const name of [
  'darken',
  'lighten',
  'saturate',
  'desaturate',
  'transparentize',
  'opacify',
]) {
  for (let i = 0; i < 200; i++)
    add(name, pick([...plain, ...colors]), amount());
}
for (let i = 0; i < 200; i++)
  add('adjustHue', pick([...plain, ...colors]), degrees());
for (let i = 0; i < 100; i++) add('complement', pick([...plain, ...colors]));
for (let i = 0; i < 200; i++) {
  const color = pick([...plain, ...colors]);
  if (i % 4) add('invert', color, pick([amount(), 0, 0.5, 1, -1, 2]));
  else add('invert', color);
}
for (let i = 0; i < 300; i++)
  add('hsla', degrees(), amount(), amount(), amount());
for (let i = 0; i < 300; i++) {
  add('rgba', channel(), channel(), channel(), amount());
}
const numbers = [
  0,
  -0,
  1,
  -1,
  0.1,
  0.08,
  1e21,
  1e20,
  123456789012345680000,
  1e-6,
  1e-7,
  1.5e-7,
  -2.5e-9,
  5e-324,
  1.7976931348623157e308,
  0.000001234,
  100,
  1 / 3,
  2 / 3,
  ...times(200, () => (random() - 0.5) * 10 ** (int(40) - 20)),
  ...times(50, () => Math.round(random() * 10000) / 1000),
];
for (const number of numbers) lines.push(['String', number, String(number)]);
// Values halfway between two shortest decimals, where String() takes the
// even one: eighths above 2^49, where one more digit ends in 5.
const ties = [
  1000000000000000.25,
  ...times(100, () => {
    const eighth = pick([1, 2, 3, 5, 6, 7]) / 8;
    const sign = pick([1, -1]);
    return sign * (2 ** 49 + Math.floor(random() * 2 ** 50) + eighth);
  }),
];
for (const number of ties) lines.push(['String', number, String(number)]);

const escape = (field) =>
  String(field).replace(
    /[\\\t\n\r]/g,
    (ch) => ({ '\\': '\\\\', '\t': '\\t', '\n': '\\n', '\r': '\\r' })[ch],
  );
process.stdout.write(
  `# Generated by generate.mjs from color2k ${version} and Node ${process.version}. Each line is a function, its arguments and its result, separated by tabs, with \\\\, \\t, \\n and \\r escaped. Numbers are written as String() writes them. "throws" means color2k throws.\n`,
);
for (const line of lines)
  process.stdout.write(`${line.map(escape).join('\t')}\n`);
