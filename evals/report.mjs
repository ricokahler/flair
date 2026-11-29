// Writes evals/results/<round>.md from every scored run of the round.
// Usage: node evals/report.mjs --round r0
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { evals, runArgs } from './lib/run.mjs';

const { round } = runArgs(['round']);
const dir = join(evals, 'results', round);
const runs = readdirSync(dir)
  .filter((name) => existsSync(join(dir, name, 'result.json')))
  .map((name) =>
    JSON.parse(readFileSync(join(dir, name, 'result.json'), 'utf8')),
  );

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} kB`;
const one = (text) => String(text).replace(/\s*\n\s*/g, ' / ');
const counts = (misuse) =>
  Object.entries(misuse)
    .map(([name, n]) => `${name} ${n}`)
    .join(', ') || 'none counted';
const tasks = (run) => Object.values(run.tasks);

const lines = [
  `# Round ${round}`,
  '',
  '| Arm | Agent | Model | First try | Tasks passed | Checks passed | Typecheck | Build | CSS gzip | JS gzip | Misuse | flair check |',
  '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
  ...runs.map((run) =>
    [
      run.arm,
      run.agent,
      run.model,
      run.firstTry ? 'yes' : 'no',
      `${tasks(run).filter((task) => task.passed === task.total).length}/${tasks(run).length}`,
      `${run.checks.passed}/${run.checks.total}`,
      run.typecheck.pass ? 'pass' : `${run.typecheck.errors} errors`,
      run.build.pass ? 'pass' : 'fail',
      kb(run.size.css.gzip),
      kb(run.size.js.gzip),
      counts(run.misuse),
      run.check ? counts(run.check) : 'n/a',
    ]
      .join(' | ')
      .replace(/^/, '| ')
      .replace(/$/, ' |'),
  ),
  '',
  '## Failed checks',
];

for (const run of runs) {
  lines.push('', `### ${run.arm} / ${run.agent}`, '');
  const failures = Object.entries(run.tasks).flatMap(([task, { failures }]) =>
    failures.map(
      (f) =>
        `- ${task} \`${f.id}\`: ${f.description}. Expected \`${one(f.expected)}\`, actual \`${one(f.actual)}\`.`,
    ),
  );
  if (!run.typecheck.pass)
    failures.unshift(
      `- typecheck: ${run.typecheck.errors} errors (see typecheck.txt)`,
    );
  if (run.outside.length)
    failures.push(
      `- changed files it does not own: ${run.outside.map((path) => `\`${path}\``).join(', ')}`,
    );
  for (const [name, version] of Object.entries(run.addedDependencies))
    failures.push(`- added dependency \`${name}@${version}\``);
  lines.push(...(failures.length ? failures : ['None.']));
}

lines.push('', '## Feedback');
for (const run of runs) {
  lines.push(
    '',
    `### ${run.arm} / ${run.agent}`,
    '',
    ...(run.feedback.length ? run.feedback : ['No feedback given.']),
  );
}

writeFileSync(join(evals, 'results', `${round}.md`), `${lines.join('\n')}\n`);
console.log(join(evals, 'results', `${round}.md`));
