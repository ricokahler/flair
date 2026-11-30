// Runs both benchmarks and writes bench/results/<date>.json with every raw
// sample. `node bench/report.mjs` turns that file into the README's tables.
// Usage: node bench/run.mjs [--rounds 30] [--builds 20] [--resume <file>]

import { spawnSync } from 'node:child_process';
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { cpus, getPriority, loadavg, tmpdir, totalmem } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { gzipSync } from 'node:zlib';
import { differences, launch, sample, serve, styles } from './browser.mjs';
import { generate } from './generate.mjs';

const here = import.meta.dirname;
const { values } = parseArgs({
  options: {
    rounds: { type: 'string', default: '30' },
    builds: { type: 'string', default: '20' },
    // The file of a run that was stopped, to go on from where it stopped.
    resume: { type: 'string' },
  },
});
const rounds = Number(values.rounds);
const builds = Number(values.builds);

/** The arms, floor first. Every arm renders the same page. */
const arms = [
  'css',
  'flair',
  'flair-runtime',
  'emotion',
  'styled-components',
  'flair-0.3',
];
// One load of flair-0.3 takes minutes (the README says why), so that arm is
// loaded in every sixth round only.
const every = (arm) => (arm === 'flair-0.3' ? 6 : 1);
const app = (arm) => join(here, 'apps', arm);
const flair = join(here, 'node_modules/flair');
const log = (text) => console.error(`bench: ${text}`);

/** Runs a command to completion and returns its process, or throws its output. */
const run = (command, args, cwd = here) => {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8' });
  if (result.status === 0) return result;
  throw new Error(
    `${command} ${args.join(' ')}\n${result.stdout}${result.stderr}`,
  );
};

const version = (arm, name) =>
  JSON.parse(
    readFileSync(join(app(arm), 'node_modules', name, 'package.json'), 'utf8'),
  ).version;

/** Raw and gzip bytes of a build's scripts and stylesheets. */
const shipped = (arm) => {
  const dir = join(app(arm), 'dist/assets');
  const size = { js: { raw: 0, gzip: 0 }, css: { raw: 0, gzip: 0 } };
  for (const name of readdirSync(dir)) {
    const kind = name.match(/\.(js|css)$/)?.[1];
    if (!kind) continue;
    const bytes = readFileSync(join(dir, name));
    size[kind].raw += bytes.length;
    size[kind].gzip += gzipSync(bytes).length;
  }
  return size;
};

const commit = run(
  'git',
  ['log', '-1', '--format=%h', '--', 'crates', 'packages'],
  join(here, '..'),
).stdout.trim();

const begin = () => ({
  date: new Date().toISOString().slice(0, 10),
  machine: {
    cpu: cpus()[0].model,
    cores: cpus().length,
    memory: totalmem(),
    node: process.version,
    // How busy the machine was is part of the result: the niceness this run
    // had, and the one-minute load average, sampled through the run.
    niceness: getPriority(),
    loadAverage: [],
  },
  versions: {
    react: version('css', 'react'),
    'react-dom': version('css', 'react-dom'),
    vite: version('css', 'vite'),
    // Flair is this repository's: its version, and the last commit to its source.
    flair: `${version('flair', 'flair')} at ${commit}`,
    '@emotion/react': version('emotion', '@emotion/react'),
    '@emotion/styled': version('emotion', '@emotion/styled'),
    'styled-components': version('styled-components', 'styled-components'),
    'flair (the flair-0.3 arm)': version('flair-0.3', 'flair'),
  },
  build: { runs: [], compiler: [] },
  browser: {},
});
const results = values.resume
  ? JSON.parse(readFileSync(values.resume, 'utf8'))
  : begin();
const file = values.resume ?? join(here, 'results', `${results.date}.json`);
const busy = () => results.machine.loadAverage.push(loadavg()[0]);
const save = () => writeFileSync(file, `${JSON.stringify(results, null, 2)}\n`);

// Question 2, the cost at build time. It is the short one, so it runs first.

const project = mkdtempSync(join(tmpdir(), 'flair-bench-'));
try {
  const { build } = results;
  build.project = { ...build.project, ...generate(project) };
  // The first run only warms the file cache.
  for (let warm = false; build.runs.length < builds; warm = true) {
    log(`build run ${build.runs.length + Number(warm)} of ${builds}`);
    busy();
    const start = performance.now();
    const { stderr } = run(
      process.execPath,
      ['--import', join(here, 'cpu.mjs'), join(flair, 'dist/cli.js'), 'build'],
      project,
    );
    const end = { ms: performance.now() - start, cpu: Number(stderr) };
    // It fails unless it did the work that `flair build` just did.
    const alone = JSON.parse(
      run(process.execPath, [join(here, 'compile.mjs'), project]).stdout,
    );
    build.project.css = statSync(join(project, 'flair.css')).size;
    if (warm) {
      build.runs.push(end);
      build.compiler.push(alone);
    }
  }
} finally {
  rmSync(project, { recursive: true, force: true });
}

// Question 1, the cost in the browser.

for (const arm of arms) {
  log(`building ${arm}`);
  run(join(app(arm), 'node_modules/.bin/vite'), ['build'], app(arm));
  results.browser[arm] = {
    samples: [],
    ...results.browser[arm],
    shipped: shipped(arm),
  };
}

const samples = (arm) => results.browser[arm].samples;
const servers = {};
for (const arm of arms) servers[arm] = await serve(join(app(arm), 'dist'));
const browser = await launch();
try {
  results.machine.chromium = await browser.version();

  log('checking that every arm computes the same styles');
  let reference;
  for (const arm of arms) {
    const { rules, ...computed } = await styles(browser, servers[arm].url);
    results.browser[arm].rules = rules;
    reference ??= computed;
    const found = differences(reference, computed);
    if (found.length) {
      throw new Error(
        `bench: ${arm} computes different styles from ${arms[0]}:\n${found.slice(0, 20).join('\n')}`,
      );
    }
  }

  // One load warms the browser up. Then each round loads every arm once,
  // starting from a different arm, so that the slow moments of a shared
  // machine fall on every arm alike. The file is saved after every round:
  // a long run that is stopped keeps what it measured.
  await sample(browser, servers[arms[0]].url);
  for (let round = samples(arms[0]).length; round < rounds; round++) {
    log(`browser round ${round + 1} of ${rounds}`);
    for (let i = 0; i < arms.length; i++) {
      const arm = arms[(i + round) % arms.length];
      if (round % every(arm)) continue;
      busy();
      samples(arm).push(await sample(browser, servers[arm].url));
    }
    save();
  }
} finally {
  await browser.close();
  await Promise.all(Object.values(servers).map((server) => server.close()));
}
