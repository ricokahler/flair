// Creates a run folder: the arm's scaffold, its docs, TASKS.md and PROMPT.md.
// Usage: node evals/prepare.mjs --round r2 --arm flair --agent claude --model <name>
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { arm, scaffold } from './lib/arms.mjs';
import { hash, write } from './lib/files.mjs';
import { evals, runArgs, runPaths } from './lib/run.mjs';
import { tasksMd } from './lib/tasks.mjs';

const options = runArgs();
const { docs } = arm(options.arm);
const run = runPaths(options);
if (existsSync(run.dir)) {
  console.error(`${run.dir} already exists; delete it to prepare again`);
  process.exit(1);
}

const files = scaffold(options.arm);
for (const [name, contents] of Object.entries(docs)) {
  files.set(`docs/${name}`, contents());
}
files.set('TASKS.md', tasksMd());
files.set(
  'PROMPT.md',
  readFileSync(join(evals, 'prompt.md'), 'utf8').replaceAll('{{dir}}', run.dir),
);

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
