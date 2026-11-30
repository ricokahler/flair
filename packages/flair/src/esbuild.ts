// flair/esbuild: the rewrite of every source file (SPEC 6.5) and the
// stylesheet in place of `@import "flair";`, through esbuild's plugin API.

import { readFile } from 'node:fs/promises';
import type { PartialMessage, Plugin } from 'esbuild';
import type { Diagnostic } from './compiler.js';
import { project, type Options } from './project.js';
import { errors, line, title } from './report.js';
import { directive } from './stylesheet.js';

// The loader esbuild would use without this plugin, including the build's
// own: with `loader: { '.css': 'text' }` the stylesheet is a string.
const loader = 'default';

/** A diagnostic as an esbuild message, so esbuild prints it as it prints its own. */
const message = (diagnostic: Diagnostic, source?: string): PartialMessage => {
  const { path, start, end, help } = diagnostic;
  const lineText = line(diagnostic, source) ?? '';
  return {
    text: title(diagnostic),
    // esbuild counts columns from 0 in bytes, Flair from 1 in UTF-16 code
    // units. esbuild ends the underline at the end of the line, as Flair does.
    location: {
      file: path,
      line: start.line,
      column: Buffer.byteLength(lineText.slice(0, start.column - 1)),
      length: end.offset - start.offset,
      lineText,
    },
    notes: help ? [{ text: `help: ${help}` }] : [],
  };
};

export default function flair(options: Options = {}): Plugin {
  return {
    name: 'flair',
    setup(build) {
      const p = project({
        root: build.initialOptions.absWorkingDir,
        ...options,
      });

      // Scripts only: a .vue, .svelte or .astro file is its own plugin's to
      // load, and esbuild runs one onLoad per file.
      build.onLoad(
        { filter: /\.[cm]?[jt]sx?$/, namespace: 'file' },
        async (args) => {
          const path = p.path(args.path);
          if (!path) return;
          const source = await readFile(args.path, 'utf8');
          // The rewrite keeps every line where it was, so no source map is needed.
          return { contents: p.analyze(path, source).code, loader };
        },
      );

      build.onLoad({ filter: /\.css$/, namespace: 'file' }, async (args) => {
        const source = await readFile(args.path, 'utf8');
        if (!directive.test(source)) return;
        // Every source, so that changing any of them rebuilds this file,
        // after an error too.
        const watchFiles = [...p.files().values()];
        const output = p.link();
        const found = errors(output);
        if (found.length) {
          return {
            errors: found.map((d) => message(d, p.source(d.path))),
            watchFiles,
          };
        }
        const contents = source.replace(directive, () => output.css);
        return { contents, loader, watchFiles };
      });

      // A lib is rewritten here, in the bundle. Left external, it would run
      // as published, without the rewrite.
      if (!p.libs.length) return;
      const names = p.libs.map((name) =>
        name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      );
      const lib = new RegExp(`^(${names.join('|')})(/|$)`);
      build.onResolve(
        { filter: lib },
        async ({ path, pluginData, ...args }) => {
          if (pluginData === lib) return;
          const resolved = await build.resolve(path, {
            ...args,
            pluginData: lib,
          });
          if (!resolved.external) return;
          const [, name] = path.match(lib)!;
          const text = `The lib "${name}" is external to this build, so it would run without the rewrite. Bundle it: leave it out of external, and do not set packages: 'external'.`;
          return { errors: [{ text }] };
        },
      );
    },
  };
}
