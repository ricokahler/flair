// A project as every front door sees it: the resolved options, the source
// files, and one analysis per file, so that linking again re-analyzes only
// the files whose content changed. Front doors never read sources or call
// the compiler themselves.

import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import {
  isAbsolute,
  join,
  matchesGlob,
  relative,
  resolve,
  sep,
} from 'node:path';
import {
  analyze,
  link,
  type Analysis,
  type Options as Linking,
  type Output,
} from './compiler.js';
import { tsconfig } from './tsconfig.js';

/** SPEC 8. Any of them can also live in package.json under `"flair"`. */
export type Options = Pick<Linking, 'cascadeLayer' | 'contrast'> & {
  /** The project directory. Paths, and so class names, are relative to it. Default: the current directory. */
  root?: string;
  /** Globs of the source files under `root`. Default: all of them. */
  include?: string[];
  /** Globs of files under `root` that are not sources. */
  exclude?: string[];
  /** Packages in node_modules whose sources are part of the project (SPEC 6.3). */
  libs?: string[];
};

export type Project = {
  readonly root: string;
  /** The package names of the libs. */
  readonly libs: string[];
  /** A file's project path (SPEC 6.3), or undefined when it is not a source. */
  path(file: string): string | undefined;
  /** Every source file: its project path and its absolute path. */
  files(): Map<string, string>;
  /** The folders that can hold sources: each lib, and the root's own folders. */
  folders(): string[];
  analyze(path: string, source: string): Analysis;
  /** The source a path was last analyzed with. */
  source(path: string): string | undefined;
  /** Analyzes every source file that changed and links the project. */
  link(): Output;
};

const names = [
  'root',
  'include',
  'exclude',
  'libs',
  'cascadeLayer',
  'contrast',
] as const satisfies (keyof Options)[];

/** The extensions the compiler reads, as in crates/flair/src/resolve.rs. */
export const extensions = [
  'ts',
  'tsx',
  'mts',
  'cts',
  'js',
  'jsx',
  'mjs',
  'cjs',
  'vue',
  'svelte',
  'astro',
];
const script = new RegExp(`\\.(${extensions.join('|')})$`);

// Dependencies and dot folders (.git, .next, .svelte-kit) hold no sources,
// and neither does a project's build output. A library ships its build
// output, so only the first rule applies inside one.
const hidden = (name: string) => name === 'node_modules' || name[0] === '.';
const output = new Set(['dist', 'build', 'out', 'coverage']);
const generated = (name: string) => hidden(name) || output.has(name);

/** `file` relative to `dir` with `/` separators, if it is inside `dir`. */
const inside = (dir: string, file: string) => {
  const path = relative(dir, file).split(sep).join('/');
  return path && !path.startsWith('../') && path !== '..' ? path : undefined;
};

const isSource = (path: string, skip: (name: string) => boolean) => {
  const segments = path.split('/');
  return script.test(segments.pop()!) && !segments.some(skip);
};

const walk = (dir: string, skip: (name: string) => boolean): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) return skip(entry.name) ? [] : walk(file, skip);
    return entry.isFile() ? [file] : [];
  });

const json = (file: string) =>
  existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : undefined;

/** Options from the front door, over those in `root`'s package.json. */
const configure = (given: Options) => {
  const dir = resolve(given.root ?? process.cwd());
  const saved: Options = json(join(dir, 'package.json'))?.flair ?? {};
  for (const name of Object.keys(saved)) {
    if (!(names as readonly string[]).includes(name)) {
      throw new Error(
        `flair: package.json has an unknown option "${name}" under "flair". The options are ${names.join(', ')}.`,
      );
    }
  }
  const options = { ...saved, ...given };
  return {
    ...options,
    root: resolve(dir, given.root ? '.' : (saved.root ?? '.')),
  };
};

export const project = (given: Options = {}): Project => {
  const options = configure(given);
  const { root } = options;
  const libs = (options.libs ?? []).map((name) => {
    const dir = join(root, 'node_modules', name);
    if (!existsSync(dir)) {
      throw new Error(
        `flair: the lib "${name}" is not in ${join(root, 'node_modules')}. Install it, or remove it from libs.`,
      );
    }
    // A lib that ships its sources and its build is read from its sources,
    // so that no theme or block is read twice.
    const src = ['src', 'dist'].every((sub) => existsSync(join(dir, sub)));
    return { name, dirs: [dir, realpathSync(dir)], src };
  });
  const included = (path: string) =>
    (options.include?.some((glob) => matchesGlob(path, glob)) ?? true) &&
    !options.exclude?.some((glob) => matchesGlob(path, glob));
  const cache = new Map<string, { source: string; analysis: Analysis }>();

  const path = (file: string) => {
    if (!isAbsolute(file)) return undefined;
    for (const { name, dirs, src } of libs) {
      const path = dirs.map((dir) => inside(dir, file)).find(Boolean);
      if (!path) continue;
      const read = isSource(path, hidden) && (!src || path.startsWith('src/'));
      return read ? `${name}/${path}` : undefined;
    }
    const path = inside(root, file);
    return path && isSource(path, generated) && included(path)
      ? path
      : undefined;
  };

  const files = () => {
    const found = new Map<string, string>();
    const all = [
      ...walk(root, generated),
      ...libs.flatMap(({ dirs, src }) =>
        walk(src ? join(dirs[1], 'src') : dirs[1], hidden),
      ),
    ];
    for (const file of all) {
      const at = path(file);
      if (at) found.set(at, file);
    }
    return found;
  };

  const folders = () => [
    ...libs.map(({ dirs, src }) => (src ? join(dirs[1], 'src') : dirs[1])),
    ...readdirSync(root, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !generated(entry.name))
      .map((entry) => join(root, entry.name)),
  ];

  const analyzeFile = (path: string, source: string) => {
    const cached = cache.get(path);
    if (cached?.source === source) return cached.analysis;
    const analysis = analyze(path, source);
    cache.set(path, { source, analysis });
    return analysis;
  };

  return {
    root,
    libs: libs.map(({ name }) => name),
    path,
    files,
    folders,
    analyze: analyzeFile,
    source: (path) => cache.get(path)?.source,
    link() {
      const sources = files();
      for (const path of cache.keys()) {
        if (!sources.has(path)) cache.delete(path);
      }
      const analyses = [...sources].map(([path, file]) =>
        analyzeFile(path, readFileSync(file, 'utf8')),
      );
      return link(analyses, {
        cascadeLayer: options.cascadeLayer,
        contrast: options.contrast,
        libs: libs.map(({ name }) => `${name}/`),
        // Read on every link, so that an edit to tsconfig.json applies at once.
        ...tsconfig(root),
      });
    },
  };
};
