// Scores every arm's reference solution as if an agent had written it, through
// the same prepare, score and report commands a round uses. Every check must
// pass, so the toolchain reports nothing and no attempt 2 is needed.
// Usage: node evals/selftest.mjs [--arm flair]
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { arms } from './lib/arms.mjs';
import { evals, runPaths } from './lib/run.mjs';
import { tasks } from './lib/tasks.mjs';

const { values } = parseArgs({ options: { arm: { type: 'string' } } });
const node = (script, ...args) =>
  execFileSync(process.execPath, [join(evals, script), ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  });

const rows = [];
for (const arm of values.arm ? [values.arm] : Object.keys(arms)) {
  const id = { round: 'selftest', arm, agent: 'reference', model: 'reference' };
  const run = runPaths(id);
  rmSync(run.dir, { recursive: true, force: true });
  rmSync(run.manifest, { force: true });
  const flags = Object.entries(id).flatMap(([name, value]) => [
    `--${name}`,
    value,
  ]);
  node('prepare.mjs', ...flags);
  cpSync(join(evals, 'arms', arm, 'reference'), run.dir, { recursive: true });
  process.stdout.write(node('score.mjs', ...flags));
  const path = join(run.attempt(1), 'result.json');
  rows.push(JSON.parse(readFileSync(path, 'utf8')));
}
node('report.mjs', '--round', 'selftest');

const cell = ({ passed, total }) =>
  `${passed === total ? 'ok' : 'FAIL'} ${passed}/${total}`;
console.log(`\n| arm | ${tasks.join(' | ')} | typecheck | build |`);
console.log(`| --- |${' --- |'.repeat(tasks.length + 2)}`);
for (const row of rows) {
  const tasksCells = tasks.map((task) => cell(row.tasks[task]));
  console.log(
    `| ${row.arm} | ${tasksCells.join(' | ')} | ${row.typecheck.pass ? 'ok' : 'FAIL'} | ${row.build.pass ? 'ok' : 'FAIL'} |`,
  );
}
process.exit(rows.every((row) => row.pass) ? 0 : 1);
