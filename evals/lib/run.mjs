// A run is one agent, with one model, on one arm in one round. Every command
// names it the same way, and this is the one place that says where its files
// live.
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

export const evals = fileURLToPath(new URL('..', import.meta.url));
export const repo = join(evals, '..');

export const runPaths = ({ round, arm, agent, model }) => {
  const name = `${arm}-${agent}-${model}`;
  return {
    name,
    dir: join(evals, '.runs', round, name),
    manifest: join(evals, '.runs', round, `${name}.files.json`),
    reply: join(evals, '.runs', round, `${name}.reply.md`),
    results: join(evals, 'results', round, name),
  };
};

/** Parses `--round --arm --agent --model` plus any extra options; every listed one is required. */
export const runArgs = (
  required = ['round', 'arm', 'agent', 'model'],
  optional = [],
) => {
  const names = [...required, ...optional];
  const { values } = parseArgs({
    options: Object.fromEntries(
      names.map((name) => [name, { type: 'string' }]),
    ),
  });
  const missing = required.filter((name) => !values[name]);
  if (missing.length) {
    console.error(`missing ${missing.map((name) => `--${name}`).join(', ')}`);
    process.exit(2);
  }
  return values;
};
