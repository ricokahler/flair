// The three arms: what an agent is given and which files it owns.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { flairCheck } from './check.mjs';
import { read } from './files.mjs';
import { flairMisuse, tailwindMisuse } from './misuse.mjs';
import { evals, repo } from './run.mjs';

const text = (path) => readFileSync(path, 'utf8');
const shared = ['src/tasks/**', 'src/root.tsx', 'package.json'];

export const arms = {
  flair: {
    docs: { 'flair.md': () => text(join(repo, 'packages/flair/llms.txt')) },
    owned: [...shared, 'src/theme.ts'],
    misuse: flairMisuse,
    check: flairCheck,
  },
  flair0: {
    docs: {
      'flair-0.3.md': () =>
        execFileSync('git', ['show', '54701d2:README.md'], {
          cwd: repo,
          encoding: 'utf8',
        }),
    },
    owned: [...shared, 'src/theme.ts', 'arguments.d.ts'],
    misuse: () => ({}),
  },
  tailwind: {
    docs: {
      'tailwind.md': () => text(join(evals, 'arms/tailwind/tailwind.md')),
    },
    owned: [...shared, 'src/index.css'],
    misuse: tailwindMisuse,
  },
};

export const arm = (name) => {
  if (!arms[name]) {
    console.error(
      `unknown arm ${name}; expected one of ${Object.keys(arms).join(', ')}`,
    );
    process.exit(2);
  }
  return arms[name];
};

// Files that scoring writes itself (see `files` in checks/) stay the scaffold's.
export const owns = (name, path, scoring) =>
  !scoring.has(path) &&
  arms[name].owned.some((pattern) =>
    pattern.endsWith('/**')
      ? path.startsWith(pattern.slice(0, -2))
      : path === pattern,
  );

/**
 * The app as handed to an agent: the shared scaffold, then the arm's own files
 * on top. `{{flair}}` points the flair arm at the package in this repository.
 */
export const scaffold = (name) => {
  const files = new Map([
    ...read(join(evals, 'scaffold')),
    ...read(join(evals, 'arms', name, 'scaffold')),
  ]);
  const flair = join(repo, 'packages/flair');
  for (const [path, contents] of files) {
    files.set(
      path,
      Buffer.from(contents.toString().replaceAll('{{flair}}', flair)),
    );
  }
  return files;
};
