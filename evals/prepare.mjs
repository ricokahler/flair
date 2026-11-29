// Attempt 1 creates a run folder: the arm's scaffold, its docs, TASKS.md and
// PROMPT.md. Attempt 2 prints the message that sends the same agent back to
// fix what FEEDBACK.md, written by scoring attempt 1, reports.
// Usage: node evals/prepare.mjs --round r2 --arm flair --agent claude --model <name> [--attempt 2]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { arm, scaffold } from './lib/arms.mjs';
import { hash, write } from './lib/files.mjs';
import { clean } from './lib/outcome.mjs';
import { prompt, runArgs, runPaths } from './lib/run.mjs';
import { tasksMd } from './lib/tasks.mjs';

const options = runArgs(['round', 'arm', 'agent', 'model'], ['attempt']);
const { docs } = arm(options.arm);
const run = runPaths(options);

if (options.attempt === 2) {
  const first = join(run.attempt(1), 'result.json');
  if (!existsSync(first)) {
    console.error(`${run.name} has no scored attempt 1; run score.mjs first`);
    process.exit(1);
  }
  if (clean(JSON.parse(readFileSync(first, 'utf8')))) {
    console.error(
      `${run.name} needs no attempt 2: its toolchain reported nothing`,
    );
    process.exit(1);
  }
  process.stdout.write(prompt(2, run.dir));
  process.exit(0);
}

if (existsSync(run.dir)) {
  console.error(`${run.dir} already exists; delete it to prepare again`);
  process.exit(1);
}

const files = scaffold(options.arm);
for (const [name, contents] of Object.entries(docs)) {
  files.set(`docs/${name}`, contents());
}
files.set('TASKS.md', tasksMd());
files.set('PROMPT.md', prompt(1, run.dir));

write(run.dir, files);
// Scoring compares against this to see what the agent changed.
writeFileSync(
  run.manifest,
  JSON.stringify(
    Object.fromEntries(
      [...files].map(([path, contents]) => [path, hash(contents)]),
    ),
    null,
    2,
  ),
);
console.log(run.dir);
