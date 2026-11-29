#!/usr/bin/env node
// The `flair` command. It works on the project in the current directory,
// with the options in its package.json.

import { watch, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { markdown } from './manifest.js';
import { project, type Project } from './project.js';
import { counts, errors, report, summary } from './report.js';

const usage = `Usage:
  flair build [-o flair.css] [--watch]   Write the stylesheet. --watch rebuilds on change.
  flair check [--json]                   Run every check. Exit code 1 on errors.
  flair manifest [--md]                  Print the tokens and layers.`;

/** Writes the stylesheet, or prints the errors instead. True when it wrote. */
const write = (p: Project, out: string) => {
  const output = p.link();
  if (errors(output).length) {
    console.error(report(output, p));
    return false;
  }
  writeFileSync(out, output.css);
  console.log(`${summary(output)}. Wrote ${out}.`);
  return true;
};

// Node's recursive watch on Linux would also watch every folder of
// node_modules, so the root is watched flat and each folder that can hold
// sources gets its own recursive watcher.
const onChange = (p: Project, rebuild: () => void) => {
  let timer: NodeJS.Timeout | undefined;
  const listen = (dir: string) => (_: unknown, name: string | null) => {
    if (name && !p.path(join(dir, name))) return;
    clearTimeout(timer);
    timer = setTimeout(rebuild, 20);
  };
  watch(p.root, listen(p.root));
  for (const dir of p.folders()) watch(dir, { recursive: true }, listen(dir));
};

const commands: Record<string, (args: string[]) => number | undefined> = {
  build(args) {
    const { values } = parseArgs({
      args,
      options: {
        out: { type: 'string', short: 'o', default: 'flair.css' },
        watch: { type: 'boolean' },
      },
    });
    const p = project();
    const out = resolve(values.out);
    // Watching starts first, so that no change is missed after the first write.
    if (values.watch) onChange(p, () => write(p, out));
    const wrote = write(p, out);
    if (!values.watch) return wrote ? 0 : 1;
  },
  check(args) {
    const { values } = parseArgs({
      args,
      options: { json: { type: 'boolean' } },
    });
    const p = project();
    const output = p.link();
    const summary = counts(output);
    if (values.json) {
      const { diagnostics } = output;
      console.log(JSON.stringify({ diagnostics, summary }, null, 2));
    } else {
      console[summary.errors ? 'error' : 'log'](report(output, p));
    }
    return summary.errors ? 1 : 0;
  },
  manifest(args) {
    const { values } = parseArgs({
      args,
      options: { md: { type: 'boolean' } },
    });
    const { manifest } = project().link();
    console.log(
      values.md ? markdown(manifest) : JSON.stringify(manifest, null, 2),
    );
    return 0;
  },
};

const [name, ...args] = process.argv.slice(2);
const command = name === undefined ? undefined : commands[name];
if (!command) {
  console.error(
    `${name ? `Unknown command "${name}".` : 'No command.'}\n\n${usage}`,
  );
  process.exit(2);
}
try {
  const code = command(args);
  if (code !== undefined) process.exitCode = code;
} catch (error) {
  const { message, code } = error as Error & { code?: string };
  // parseArgs reports an unknown flag this way.
  const misused = code?.startsWith('ERR_PARSE_ARGS');
  console.error(misused ? `${message}\n\n${usage}` : message);
  process.exitCode = 2;
}
