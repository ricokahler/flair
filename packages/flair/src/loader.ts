// flair/loader, for webpack, Rspack and Turbopack: the rewrite of every source
// file (SPEC 6.5), and the stylesheet in place of `@import "flair";` in the
// app's CSS entry file.

import { project, type Project } from './project.js';
import { directive, stylesheet } from './stylesheet.js';

type Context = {
  /** The project directory: webpack's `context`, Turbopack's working directory. */
  rootContext: string;
  resourcePath: string;
  addDependency(file: string): void;
  addContextDependency(dir: string): void;
};

let p: Project | undefined;

export default function loader(this: Context, source: string) {
  p ??= project({ root: this.rootContext });
  if (this.resourcePath.endsWith('.css')) {
    if (!directive.test(source)) return source;
    // Added before linking: Turbopack keeps a loader's dependencies when it
    // throws (unlike a PostCSS plugin's), so fixing an error rebuilds.
    for (const file of p.files().values()) this.addDependency(file);
    for (const dir of p.folders()) this.addContextDependency(dir);
    return source.replace(directive, () => stylesheet(p!));
  }
  const path = p.path(this.resourcePath);
  return path ? p.analyze(path, source).code : source;
}
