// Diagnostics as text, laid out the way rustc prints them. `flair check`,
// `flair build` and the plugins all print this, so an error reads the same
// in every tool.

import type { Diagnostic, Output } from './compiler.js';
import type { Project } from './project.js';

/** A diagnostic's first line: `error[F001]: message`. */
export const title = ({ code, message }: Diagnostic) =>
  `error[${code}]: ${message}`;

/** The line of `source` the diagnostic starts on. */
export const line = ({ start }: Diagnostic, source?: string) =>
  source?.split('\n')[start.line - 1];

/** One diagnostic: code, message, location, the line with the span underlined, help. */
export const format = (diagnostic: Diagnostic, source?: string) => {
  const { path, start, end, help } = diagnostic;
  const gutter = ' '.repeat(String(start.line).length);
  const lines = [
    title(diagnostic),
    `${gutter}--> ${path}:${start.line}:${start.column}`,
  ];
  const text = line(diagnostic, source);
  if (text !== undefined) {
    // A span that runs past its first line is underlined to the line's end.
    const stop = end.line === start.line ? end.column : text.length + 1;
    const before = text.slice(0, start.column - 1).replace(/[^\t]/g, ' ');
    const marks = '^'.repeat(Math.max(1, stop - start.column));
    lines.push(
      `${gutter} |`,
      `${start.line} | ${text}`,
      `${gutter} | ${before}${marks}`,
    );
  }
  if (help) lines.push(`${gutter} |`, `${gutter} = help: ${help}`);
  return lines.join('\n');
};

export const errors = (output: Output) =>
  output.diagnostics.filter((diagnostic) => diagnostic.severity === 'error');

/** What `flair check --json` reports next to the diagnostics. */
export const counts = (output: Output) => {
  const { files, blocks, pairs, unverified } = output.manifest;
  return { errors: errors(output).length, files, blocks, pairs, unverified };
};

export const summary = (output: Output) => {
  const { errors, files, blocks, pairs, unverified } = counts(output);
  const plural = (n: number, word: string) =>
    `${n} ${word}${n === 1 ? '' : 's'}`;
  const found = errors ? plural(errors, 'error') : 'no errors';
  return `flair: ${found} in ${plural(files, 'file')} and ${plural(blocks, 'block')}, ${plural(pairs, 'color pair')} checked, ${unverified} unverified`;
};

/** Every diagnostic, then the summary line. */
export const report = (output: Output, project: Project) =>
  [
    ...output.diagnostics.map((diagnostic) =>
      format(diagnostic, project.source(diagnostic.path)),
    ),
    summary(output),
  ].join('\n\n');
