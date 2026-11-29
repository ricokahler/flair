import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';

const skipped = new Set(['node_modules', 'dist']);

/** Every file under `dir` as a `/`-separated relative path, sorted. */
export const walk = (dir) =>
  existsSync(dir)
    ? readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) =>
          relative(dir, join(entry.parentPath, entry.name))
            .split(sep)
            .join('/'),
        )
        .filter((path) => !skipped.has(path.split('/')[0]))
        .sort()
    : [];

/** Reads files under `dir` into a map of relative path to contents. */
export const read = (dir, paths = walk(dir)) =>
  new Map(paths.map((path) => [path, readFileSync(join(dir, path))]));

export const write = (dir, files) => {
  for (const [path, contents] of files) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), contents);
  }
};

export const hash = (contents) =>
  createHash('sha1').update(contents).digest('hex');
