// The `paths` and `baseUrl` of a project's tsconfig.json or jsconfig.json,
// as the compiler resolves imports with them (SPEC 6.4). TypeScript reads
// `paths` relative to `baseUrl`, or else to the file that declares them, so
// without a `baseUrl` the targets are rewritten relative to the root.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import type { Options } from './compiler.js';

type Config = {
  extends?: string | string[];
  compilerOptions?: { paths?: Record<string, string[]>; baseUrl?: string };
};

const strings = /("(?:\\.|[^"\\])*")/.source;
const comment = new RegExp(`${strings}|//[^\\n]*|/\\*[\\s\\S]*?\\*/`, 'g');
const trailingComma = new RegExp(`${strings}|,(?=\\s*[}\\]])`, 'g');

/** JSON with the comments and trailing commas that tsconfig files allow. */
const parse = (text: string): Config =>
  JSON.parse(
    text
      .replace(comment, (_, string = '') => string)
      .replace(trailingComma, (_, string = '') => string),
  );

/** The configs a file extends, then the file itself: later ones win. */
const chain = (file: string): { dir: string; config: Config }[] => {
  const config = parse(readFileSync(file, 'utf8'));
  // A package name in `extends` is skipped: shared configs declare no paths.
  const parents = [config.extends ?? []]
    .flat()
    .filter((parent) => parent.startsWith('.'))
    .map((parent) => resolve(dirname(file), parent))
    .map((parent) => (existsSync(parent) ? parent : `${parent}.json`))
    .filter((parent) => existsSync(parent));
  return [...parents.flatMap(chain), { dir: dirname(file), config }];
};

const posix = (path: string) => path.split(sep).join('/');

export const tsconfig = (root: string): Pick<Options, 'paths' | 'baseUrl'> => {
  const file = ['tsconfig.json', 'jsconfig.json']
    .map((name) => join(root, name))
    .find((file) => existsSync(file));
  if (!file) return {};
  let paths: Record<string, string[]> | undefined;
  let pathsDir = root;
  let baseUrl: string | undefined;
  for (const { dir, config } of chain(file)) {
    const options = config.compilerOptions ?? {};
    if (options.paths) [paths, pathsDir] = [options.paths, dir];
    if (options.baseUrl) baseUrl = resolve(dir, options.baseUrl);
  }
  if (baseUrl !== undefined) {
    return { paths, baseUrl: posix(relative(root, baseUrl)) };
  }
  if (!paths) return {};
  const fromRoot = (target: string) =>
    posix(relative(root, resolve(pathsDir, target)));
  return {
    paths: Object.fromEntries(
      Object.entries(paths).map(([key, targets]) => [
        key,
        targets.map(fromRoot),
      ]),
    ),
  };
};
