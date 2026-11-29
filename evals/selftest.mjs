// Scores every arm's reference solution as if an agent had written it, through
// the same prepare, score and report commands a round uses, and fails unless
// each shows what it must. The references follow the token table exactly, so
// t6's text is unreadable in dark: the flair arm's build must stop it with
// F201, and the other arms must ship it. The flair arm then makes a second
// attempt with `arms/flair/fixed`, the change its build asks for, which must
// pass everything. Usage: node evals/selftest.mjs [--arm flair]
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { arms } from './lib/arms.mjs';
import { clean, shipped } from './lib/outcome.mjs';
import { evals, runPaths } from './lib/run.mjs';

// Each arm's attempts: the files laid over the run folder, and what must hold.
const ships = {
  name: 'reference',
  files: 'reference',
  expected: 'ordinary checks pass, the dark defect ships',
  holds: (r) => r.pass && failing(r) === 'dark',
};
const attempts = {
  flair: [
    {
      name: 'as-given',
      files: 'reference',
      expected: 'the build fails with F201 in dark',
      holds: (r) =>
        r.typecheck.pass &&
        !r.build.pass &&
        /error\[F201\][^\n]*\(dark\)/.test(r.build.output),
    },
    {
      name: 'fixed',
      files: 'fixed',
      expected: 'everything passes, no defect',
      holds: (r) => r.pass && shipped(r) === 'no',
    },
  ],
  flair0: [ships],
  tailwind: [ships],
};

// The ids of the failed defect checks, which are the color schemes.
const failing = (r) =>
  Object.values(r.defects)
    .flatMap((defect) => defect.failures.map((f) => f.id))
    .join(' ');
// What the toolchain said: its distinct error lines, or nothing.
const reported = (r) =>
  clean(r)
    ? 'nothing'
    : [
        ...new Set(
          `${r.typecheck.output}\n${r.build.output}`.match(
            /(error\[F\d+\]|error TS\d+): .*/g,
          ) ?? ['build failed'],
        ),
      ].join(' / ');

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
  for (const [index, step] of attempts[arm].entries()) {
    const attempt = String(index + 1);
    if (attempt === '2') node('prepare.mjs', ...flags, '--attempt', attempt);
    cpSync(join(evals, 'arms', arm, step.files), run.dir, { recursive: true });
    process.stdout.write(node('score.mjs', ...flags, '--attempt', attempt));
    const path = join(run.attempt(attempt), 'result.json');
    const result = JSON.parse(readFileSync(path, 'utf8'));
    rows.push({ step, result, ok: step.holds(result) });
  }
}
node('report.mjs', '--round', 'selftest');

const tasks = Object.keys(rows[0].result.tasks);
const cell = (r, { passed, total }) =>
  !r.build.pass
    ? 'blocked'
    : `${passed === total ? 'ok' : 'FAIL'} ${passed}/${total}`;
console.log(
  `\n| arm | attempt | ${tasks.join(' | ')} | typecheck | build | defect shipped | toolchain reported | expected |`,
);
console.log(`| --- | --- |${' --- |'.repeat(tasks.length + 5)}`);
for (const { step, result: r, ok } of rows) {
  const defect = shipped(r) === 'yes' ? `yes (${failing(r)})` : shipped(r);
  console.log(
    `| ${[
      r.arm,
      `${r.attempt}: ${step.name}`,
      ...tasks.map((task) => cell(r, r.tasks[task])),
      r.typecheck.pass ? 'ok' : 'FAIL',
      r.build.pass ? 'ok' : 'FAIL',
      defect,
      reported(r),
      `${ok ? 'ok' : 'FAIL'}: ${step.expected}`,
    ].join(' | ')} |`,
  );
}
process.exit(rows.every((row) => row.ok) ? 0 : 1);
