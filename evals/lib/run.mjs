// A run is one agent, with one model, on one arm in one round, in one or two
// attempts. Every command names it the same way, and this is the one place
// that says where its files live.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

export const evals = fileURLToPath(new URL('..', import.meta.url));
export const repo = join(evals, '..');

export const runPaths = ({ round, arm, agent, model }) => {
  const name = `${arm}-${agent}-${model}`;
  const runs = join(evals, '.runs', round);
  const results = join(evals, 'results', round, name);
  return {
    name,
    dir: join(runs, name),
    manifest: join(runs, `${name}.files.json`),
    reply: join(runs, `${name}.reply.md`),
    results,
    attempt: (n) => join(results, `attempt-${n}`),
  };
};

/** The message an agent gets for an attempt, naming its folder. */
export const prompt = (attempt, dir) =>
  readFileSync(
    join(evals, attempt === 1 ? 'prompt.md' : 'prompt-2.md'),
    'utf8',
  ).replaceAll('{{dir}}', dir);

/**
 * Parses `--round --arm --agent --model` plus any extra options; every listed
 * one is required. `--attempt`, where accepted, is 1 (the default) or 2.
 */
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
  if (!['1', '2'].includes(values.attempt ?? '1')) {
    console.error('--attempt must be 1 or 2');
    process.exit(2);
  }
  return { ...values, attempt: Number(values.attempt ?? 1) };
};
