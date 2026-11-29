// The installed app for one arm. It is installed once and reused: each score
// swaps in one submission's files and installs again only when package.json
// changed. Scores of the same arm therefore run one at a time. It lives outside
// the repository because Tailwind scans the enclosing git project for class
// names, which would inflate the Tailwind arm's CSS.
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { scaffold } from './arms.mjs';
import { walk, write } from './files.mjs';

const exec = (dir, command, args) => {
  const result = spawnSync(command, args, {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' },
  });
  return {
    pass: result.status === 0,
    output: `${result.stdout ?? ''}${result.stderr ?? ''}${result.error ?? ''}`,
  };
};

/** Resets the arm's app to its scaffold plus these files, and installs what it needs. */
export const assemble = (arm, ...layers) => {
  const dir = join(tmpdir(), 'flair-evals', arm);
  for (const entry of existsSync(dir) ? readdirSync(dir) : []) {
    if (entry !== 'node_modules' && entry !== 'pnpm-lock.yaml')
      rmSync(join(dir, entry), { recursive: true });
  }
  write(dir, scaffold(arm));
  for (const files of layers) write(dir, files);

  const marker = join(dir, 'node_modules', '.installed-package.json');
  const wanted = readFileSync(join(dir, 'package.json'), 'utf8');
  if (existsSync(marker) && readFileSync(marker, 'utf8') === wanted)
    return { dir, install: null };
  const install = exec(dir, 'pnpm', ['install', '--ignore-workspace']);
  if (install.pass) writeFileSync(marker, wanted);
  return { dir, install };
};

export const typecheck = (dir) => {
  const { pass, output } = exec(dir, join(dir, 'node_modules/.bin/tsc'), [
    '--noEmit',
    '-p',
    '.',
  ]);
  return {
    pass,
    errors: output.match(/error TS\d+/g)?.length ?? (pass ? 0 : 1),
    output,
  };
};

// What a failed build serves, so every check still runs, and fails.
const failed = `<!doctype html><link rel="icon" href="data:,"><script>console.error('the build failed')</script>`;

export const build = (dir) => {
  const result = exec(dir, join(dir, 'node_modules/.bin/vite'), ['build']);
  if (!result.pass) write(join(dir, 'dist'), new Map([['index.html', failed]]));
  return result;
};

export const sizes = (dist) => {
  const total = (extension) =>
    walk(dist)
      .filter((path) => path.endsWith(extension))
      .map((path) => readFileSync(join(dist, path)))
      .reduce(
        (sum, bytes) => ({
          raw: sum.raw + bytes.length,
          gzip: sum.gzip + gzipSync(bytes).length,
        }),
        {
          raw: 0,
          gzip: 0,
        },
      );
  return { css: total('.css'), js: total('.js') };
};
