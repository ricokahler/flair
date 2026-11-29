// flair/vite: the rewrite of every source file (SPEC 6.5) and the stylesheet
// in place of `@import "flair";`. In dev, a changed source file updates the
// stylesheet without a reload.

import type { Plugin } from 'vite';
import { project, type Options, type Project } from './project.js';
import { directive, stylesheet } from './stylesheet.js';

const css = /\.css(\?|$)/;

export default function flair(options: Options = {}): Plugin {
  let p: Project;
  // The CSS files that hold `@import "flair";`, to update when a source changes.
  const sheets = new Set<string>();
  return {
    name: 'flair',
    config(config) {
      p = project({ root: config.root, ...options });
      // Vite would otherwise bundle a lib ahead of time in dev, and leave it
      // to Node in a server build, both times without the rewrite.
      return { optimizeDeps: { exclude: p.libs }, ssr: { noExternal: p.libs } };
    },
    transform: {
      // Before any other plugin, so that every block is still source text
      // and `@import "flair";` is still in the CSS.
      order: 'pre',
      handler(code, id) {
        if (css.test(id)) {
          if (!directive.test(code)) return;
          sheets.add(id.split('?')[0]!);
          return code.replace(directive, () => stylesheet(p));
        }
        const path = !id.includes('?') && p.path(id);
        // The rewrite keeps every line where it was, so no source map is needed.
        if (path) return { code: p.analyze(path, code).code, map: null };
      },
    },
    hotUpdate({ file, modules }) {
      if (!p.path(file)) return;
      const graph = this.environment.moduleGraph;
      const styles = [...sheets].flatMap((sheet) => [
        ...(graph.getModulesByFile(sheet) ?? []),
      ]);
      return [...modules, ...styles];
    },
  };
}
