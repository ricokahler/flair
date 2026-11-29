// What flair/vite and flair/loader put in place of `@import "flair";`
// (SPEC 8), and the error they stop the build with instead.

import type { Project } from './project.js';
import { errors, report } from './report.js';

/** The line in an app's CSS entry file that the stylesheet replaces. */
export const directive = /@import\s+(["'])flair\1\s*;/;

/** The project's stylesheet. Any error diagnostic throws, printed as `flair check` prints it. */
export const stylesheet = (project: Project) => {
  const output = project.link();
  if (!errors(output).length) return output.css;
  const text = report(output, project);
  // The stack would point into Flair, not at the code to fix.
  throw Object.assign(new Error(text), { stack: text });
};
