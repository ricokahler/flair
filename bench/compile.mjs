// The compiler alone, in a fresh process: every file of a project analyzed
// and then linked, through the wasm, with the sources already in memory.
// Prints {"ms": ..., "cpu": ...}, its wall and CPU milliseconds, and fails
// unless the result is the project's flair.css, which `flair build` wrote.
// Usage: node bench/compile.mjs <project>

import { readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.argv[2];
const flair = join(import.meta.dirname, 'node_modules/flair');
const { analyze, link, load } = await import(
  pathToFileURL(join(flair, 'dist/compiler.js')).href
);
// Instantiated first, so the time is the compiler's work, not its loading.
load(readFileSync(join(flair, 'compiler.wasm')));

const sources = readdirSync(root, { recursive: true, encoding: 'utf8' })
  .filter((path) => /\.tsx?$/.test(path))
  .map((path) => [
    path.split(sep).join('/'),
    readFileSync(join(root, path), 'utf8'),
  ]);

const [start, cpu] = [performance.now(), process.cpuUsage()];
const { css } = link(sources.map(([path, source]) => analyze(path, source)));
const { user, system } = process.cpuUsage(cpu);
const ms = performance.now() - start;

if (css !== readFileSync(join(root, 'flair.css'), 'utf8')) {
  throw new Error('bench: the compiler alone and flair build disagree.');
}
console.log(JSON.stringify({ ms, cpu: (user + system) / 1000 }));
