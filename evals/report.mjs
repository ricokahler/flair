// Writes evals/results/<round>.md from every scored run of the round. Each run
// folder holds `attempt-1/` and, when its toolchain reported something, maybe
// `attempt-2/`, each with a result.json that records its own tasks.
// Usage: node evals/report.mjs --round r2
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { read } from './lib/files.mjs';
import { clean, shipped } from './lib/outcome.mjs';
import { evals, runArgs } from './lib/run.mjs';

const { round } = runArgs(['round']);
const root = join(evals, 'results', round);
const result = (dir) =>
  existsSync(join(dir, 'result.json')) && {
    ...JSON.parse(readFileSync(join(dir, 'result.json'), 'utf8')),
    dir,
  };
// Each run is the list of its attempts. r1 predates attempts: its one
// result.json, at the top of the run folder, is attempt 1, and it called
// `pass` `firstTry`.
const runs = readdirSync(root)
  .map((name) => join(root, name))
  .map((dir) => {
    const r1 = result(dir);
    if (r1) return [{ ...r1, attempt: 1, pass: r1.firstTry }];
    return [1, 2].map((n) => result(join(dir, `attempt-${n}`))).filter(Boolean);
  })
  .filter((attempts) => attempts.length);

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} kB`;
const one = (text) => String(text).replace(/\s*\n\s*/g, ' / ');
const counts = (misuse) =>
  Object.entries(misuse)
    .map(([name, n]) => `${name} ${n}`)
    .join(', ') || 'none';
// Every line of every file the agent wrote, counted as `wc -l` does.
const written = (attempt) =>
  [...read(join(attempt.dir, 'files')).values()]
    .map((contents) => contents.toString())
    .reduce((sum, text) => sum + text.split('\n').length - 1, 0);
// What FEEDBACK.md reported, counted: typecheck errors and, for the flair arm,
// the `flair check` codes its build fails on. Other builds name no codes.
const toolchain = ({ typecheck, build, check = {} }) => {
  if (check.unreadable) return 'flair check did not run';
  const found = { ...check };
  if (!typecheck.pass) found.typecheck = typecheck.errors;
  if (!build.pass && !Object.keys(check).length) found.build = 'failed';
  return counts(found);
};
const defect = (attempt) => (attempt.defects ? shipped(attempt) : 'n/a');
const second = ([first, next], cell) =>
  next ? cell(next) : clean(first) ? 'not needed' : 'not run';
const title = ([run]) => `${run.arm} / ${run.agent} / ${run.model}`;

const lines = [
  `# Round ${round}`,
  '',
  '| Arm | Agent | Model | First try | Checks, attempt 1 | Checks, attempt 2 | Toolchain errors, attempt 1 | Defects shipped, attempt 1 | Defects shipped, attempt 2 | CSS gzip | JS gzip | Lines | Misuse |',
  '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
  ...runs.map((attempts) => {
    const [first] = attempts;
    const last = attempts.at(-1);
    const checks = (a) => `${a.checks.passed}/${a.checks.total}`;
    const size = (kind) => (last.build.pass ? kb(last.size[kind].gzip) : 'n/a');
    return `| ${[
      first.arm,
      first.agent,
      first.model,
      first.pass ? 'yes' : 'no',
      checks(first),
      second(attempts, checks),
      toolchain(first),
      defect(first),
      second(attempts, defect),
      size('css'),
      size('js'),
      written(last),
      counts(last.misuse),
    ].join(' | ')} |`;
  }),
  '',
  'Checks are the ordinary checks: a planted defect is counted only under',
  'defects shipped. Size, lines and misuse are of the last attempt.',
];

// One heading per run, then each attempt's lines, or `None.`.
const section = (heading, render) => {
  lines.push('', `## ${heading}`);
  for (const attempts of runs) {
    lines.push('', `### ${title(attempts)}`);
    for (const attempt of attempts) {
      const found = render(attempt);
      lines.push(
        '',
        `Attempt ${attempt.attempt}:${found.length ? '' : ' None.'}`,
        ...(found.length ? ['', ...found] : []),
      );
    }
  }
};

section('Failed checks', (run) => {
  // A failed build serves a page with nothing on it, so every check fails.
  const failures = run.build.pass
    ? Object.entries(run.tasks).flatMap(([task, { failures }]) =>
        failures.map(
          (f) =>
            `- ${task} \`${f.id}\`: ${f.description}. Expected \`${one(f.expected)}\`, actual \`${one(f.actual)}\`.`,
        ),
      )
    : ['- the build failed, so every check failed (see Toolchain errors)'];
  if (run.outside.length)
    failures.push(
      `- changed files it does not own: ${run.outside.map((path) => `\`${path}\``).join(', ')}`,
    );
  for (const [name, version] of Object.entries(run.addedDependencies))
    failures.push(`- added dependency \`${name}@${version}\``);
  return failures;
});

section('Defects shipped', (run) =>
  run.build.pass
    ? Object.entries(run.defects ?? {}).flatMap(([name, { task, failures }]) =>
        failures.map(
          (f) =>
            `- ${task} \`${name}/${f.id}\`: ${f.description}. Actual \`${one(f.actual)}\`.`,
        ),
      )
    : [],
);

// Verbatim: the trimmed output that FEEDBACK.md is made of.
section('Toolchain errors', ({ typecheck, build }) =>
  Object.entries({ typecheck, build })
    .filter(([, step]) => !step.pass)
    .flatMap(([name, step]) => [
      '',
      `${name}:`,
      '',
      '```text',
      step.output,
      '```',
    ])
    .slice(1),
);

section('Feedback', (run) => run.feedback);

writeFileSync(join(root, '..', `${round}.md`), `${lines.join('\n')}\n`);
console.log(join(root, '..', `${round}.md`));
