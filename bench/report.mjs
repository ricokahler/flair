// Writes the results of one run into bench/README.md, between its two
// `results` markers, so that no number there is typed by hand.
// Usage: node bench/report.mjs [results/<date>.json]   (default: the latest)

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const here = import.meta.dirname;
const latest = () =>
  join(here, 'results', readdirSync(join(here, 'results')).sort().at(-1));
const results = JSON.parse(
  readFileSync(process.argv[2] ? resolve(process.argv[2]) : latest(), 'utf8'),
);

/** The value at fraction `p` of the sorted samples, between neighbors. */
const quantile = (values, p) => {
  const sorted = [...values].sort((a, b) => a - b);
  const at = (sorted.length - 1) * p;
  const low = Math.floor(at);
  const high = Math.ceil(at);
  return sorted[low] + (sorted[high] - sorted[low]) * (at - low);
};
const median = (values) => quantile(values, 0.5);

const number = (value, digits = 0) =>
  value.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
/** `median (first quartile to third quartile)`. */
const spread = (values, digits = 0, scale = 1) =>
  `${number(median(values) / scale, digits)} (${number(quantile(values, 0.25) / scale, digits)} to ${number(quantile(values, 0.75) / scale, digits)})`;

// A table as Prettier formats one: the first column left-aligned, the rest
// right-aligned, every cell padded to its column's width.
const table = (head, rows) => {
  const widths = head.map((_, i) =>
    Math.max(3, ...[head, ...rows].map((row) => row[i].length)),
  );
  const pad = (cell, i) =>
    i ? cell.padStart(widths[i]) : cell.padEnd(widths[i]);
  const line = (cells) => `| ${cells.map(pad).join(' | ')} |`;
  const rule = widths.map((width, i) =>
    i ? `${'-'.repeat(width - 1)}:` : '-'.repeat(width),
  );
  return [line(head), line(rule), ...rows.map(line)].join('\n');
};

const { machine, versions, browser, build } = results;
const arms = Object.entries(browser);
const floor = browser.css.shipped.js.gzip;
const busy = machine.loadAverage;
/** One table row per arm: its name, then a cell from each function. */
const perArm = (...cells) =>
  arms.map(([name, arm]) => [`\`${name}\``, ...cells.map((cell) => cell(arm))]);
/** A cell with the spread of one measure of an arm's samples. */
const measure =
  (name, digits, scale) =>
  ({ samples }) =>
    spread(
      samples.map((sample) => sample[name]),
      digits,
      scale,
    );
const times = (runs, name) => runs.map((run) => run[name]);
/** Wall time over CPU time: how much of a load the main thread was not running. */
const clocks =
  median(times(browser.css.samples, 'paint')) /
  median(times(browser.css.samples, 'paintCpu'));

const text = `Run on ${results.date}.

- Machine: ${machine.cpu}, ${machine.cores} cores, ${number(machine.memory / 2 ** 30)} GB, shared with
  other work. The run had niceness ${machine.niceness}, and the one-minute load average
  through it was ${number(median(busy), 1)} at the median (${number(Math.min(...busy), 1)} to ${number(Math.max(...busy), 1)}).
- Node ${machine.node}, ${machine.chromium}.
- Wall clock over CPU clock, at the median first styled paint of \`css\`: ${number(clocks, 1)}.
- ${Object.entries(versions)
  .map(([name, version]) => `${name} ${version}`)
  .join(', ')}.

Every range below is median (first quartile to third quartile).

### What ships

Bytes of the production build, and the CSS rules in the page once it has
loaded.

${table(
  [
    'Arm',
    'JS gzip',
    'JS gzip, more than `css`',
    'CSS gzip',
    'Rules in the page',
  ],
  perArm(
    ({ shipped }) => number(shipped.js.gzip),
    ({ shipped }) => number(shipped.js.gzip - floor),
    ({ shipped }) => number(shipped.css.gzip),
    ({ rules }) => number(rules),
  ),
)}

### Cold load

Milliseconds from navigation start to the first styled paint, with the CPU
throttled 4x: on the wall clock, on the main thread's CPU clock, and the
parts of that CPU time that were scripting and style and layout.

${table(
  [
    'Arm',
    'Loads',
    'First styled paint (wall)',
    'Main thread (CPU)',
    'Scripting (CPU)',
    'Style and layout (CPU)',
  ],
  perArm(
    ({ samples }) => number(samples.length),
    measure('paint'),
    measure('paintCpu'),
    measure('scripting'),
    measure('styleLayout'),
  ),
)}

### Re-render and heap

Milliseconds from the change of one prop on all 1,000 cards to the next
paint, with the CPU throttled 4x, on both clocks, and the JavaScript heap
after the load in MB. Same loads.

${table(
  ['Arm', 'Re-render to paint (wall)', 'Main thread (CPU)', 'Heap after load'],
  perArm(
    measure('rerender'),
    measure('rerenderCpu'),
    measure('heap', 1, 2 ** 20),
  ),
)}

### Build

The synthetic project is ${number(build.project.files)} files, ${number(build.project.blocks)} blocks, ${number(build.project.tokens)} tokens, ${number(build.project.layers)} layers
and ${number(build.project.lines)} lines of source, and its stylesheet is ${number(build.project.css / 1024)} kB. Milliseconds
over ${build.runs.length} runs, and the project's lines over the median of each clock.

${table(
  [
    'Measured',
    'Wall time',
    'CPU time',
    'Lines per second (wall)',
    'Lines per second (CPU)',
  ],
  [
    ['`flair build`, from process start to exit', build.runs],
    ['The compiler alone: analyze every file, then link', build.compiler],
  ].map(([name, runs]) => [
    name,
    spread(times(runs, 'ms')),
    spread(times(runs, 'cpu')),
    ...['ms', 'cpu'].map((clock) =>
      number((build.project.lines * 1000) / median(times(runs, clock))),
    ),
  ]),
)}`;

const readme = join(here, 'README.md');
const [start, end] = ['<!-- results -->', '<!-- /results -->'];
const [before, rest] = readFileSync(readme, 'utf8').split(start);
const after = rest?.split(end)[1];
if (after === undefined) {
  throw new Error(`bench: README.md needs ${start} and ${end}.`);
}
writeFileSync(readme, `${before}${start}\n\n${text}\n\n${end}${after}`);
