// Scores one attempt of a prepared run: installs the agent's files into the
// arm's app, then typechecks, builds and checks it, and writes everything to
// evals/results/<round>/<run>/attempt-<n>. Attempt 1 also writes FEEDBACK.md
// into the run folder, for a second attempt by the same agent.
// Usage: node evals/score.mjs --round r2 --arm flair --agent claude --model <name> [--attempt 2] [--reply <file>]
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { assemble, build, sizes, typecheck } from './lib/app.mjs';
import { arm, owns, scaffold } from './lib/arms.mjs';
import { runChecks } from './lib/checks.mjs';
import { feedbackMd, trim } from './lib/feedback.mjs';
import { hash, read, walk, write } from './lib/files.mjs';
import { clean, shipped } from './lib/outcome.mjs';
import { handPicked } from './lib/misuse.mjs';
import { pixelDiff } from './lib/pixels.mjs';
import { prompt, runArgs, runPaths } from './lib/run.mjs';
import { scoringFiles } from './lib/tasks.mjs';

const options = runArgs(
  ['round', 'arm', 'agent', 'model'],
  ['attempt', 'reply'],
);
const { attempt } = options;
const { misuse, check } = arm(options.arm);
const run = runPaths(options);
if (!existsSync(run.manifest)) {
  console.error(`${run.dir} was not prepared; run prepare.mjs first`);
  process.exit(1);
}
if (attempt === 2 && !existsSync(join(run.attempt(1), 'result.json'))) {
  console.error(`${run.name} has no scored attempt 1; score it first`);
  process.exit(1);
}

// What the agent changed, against what the harness wrote.
const before = JSON.parse(readFileSync(run.manifest, 'utf8'));
const now = read(run.dir);
const changed = [...now.keys()].filter(
  (path) => before[path] !== hash(now.get(path)),
);
const deleted = Object.keys(before).filter((path) => !now.has(path));
const scoring = await scoringFiles();
const outside = [
  ...[...changed, ...deleted].filter(
    (path) => !owns(options.arm, path, scoring),
  ),
  ...['node_modules', 'dist']
    .filter((dir) => existsSync(join(run.dir, dir)))
    .map((dir) => `${dir}/`),
];
const submission = new Map(
  changed
    .filter((path) => owns(options.arm, path, scoring))
    .map((path) => [path, now.get(path)]),
);

// Attempt 1 starts the run's results over; attempt 2 replaces only its own.
rmSync(attempt === 1 ? run.results : run.attempt(2), {
  recursive: true,
  force: true,
});
const results = run.attempt(attempt);
mkdirSync(join(results, 'screens'), { recursive: true });

const { dir, install } = assemble(options.arm, submission, scoring);
const types = typecheck(dir);
const built = build(dir);
const { tasks, defects } = await runChecks(
  join(dir, 'dist'),
  join(results, 'screens'),
);

const dependencies = (contents) => {
  try {
    const json = JSON.parse(contents);
    return { ...json.dependencies, ...json.devDependencies };
  } catch {
    return {};
  }
};
const given = dependencies(scaffold(options.arm).get('package.json'));
const wanted = dependencies(submission.get('package.json') ?? '{}');
const added = Object.fromEntries(
  Object.entries(wanted).filter(([name, version]) => given[name] !== version),
);

// The bullets under the reply's `Feedback` heading, verbatim.
const feedback = (reply) => {
  const lines = reply.split('\n');
  const start = lines.findIndex((line) =>
    /^\W*feedback\W*$/i.test(line.trim()),
  );
  const bullets = [];
  for (const line of start === -1 ? [] : lines.slice(start + 1)) {
    if (/^\s*([-*+]|\d+[.)])\s/.test(line)) bullets.push(line.trim());
    else if (/^\s+\S/.test(line) && bullets.length)
      bullets[bullets.length - 1] += ` ${line.trim()}`;
    else if (line.trim() && bullets.length) break;
  }
  return bullets;
};
const reply = options.reply ? readFileSync(options.reply, 'utf8') : '';

// The pixel baseline is the reference's last attempt: for the flair arm, the
// one that fixes t6.
const reference = runPaths({
  ...options,
  round: 'selftest',
  agent: 'reference',
  model: 'reference',
});
const baseline = join(
  existsSync(reference.attempt(2))
    ? reference.attempt(2)
    : reference.attempt(1),
  'screens',
);
const pixels = Object.fromEntries(
  walk(join(results, 'screens')).map((shot) => [
    shot.replace('.png', ''),
    pixelDiff(join(results, 'screens', shot), join(baseline, shot)),
  ]),
);

const summary = (checks) => ({
  passed: checks.filter((check) => check.pass).length,
  total: checks.length,
  failures: checks
    .filter((check) => !check.pass)
    .map(({ pass, ...failure }) => failure),
});
// Ordinary checks only: a planted defect is reported apart, in `defects`.
const all = Object.values(tasks).flat();
const result = {
  round: options.round,
  arm: options.arm,
  agent: options.agent,
  model: options.model,
  attempt,
  pass: types.pass && built.pass && all.every((check) => check.pass),
  tasks: Object.fromEntries(
    Object.entries(tasks).map(([task, checks]) => [task, summary(checks)]),
  ),
  checks: {
    passed: all.filter((check) => check.pass).length,
    total: all.length,
  },
  defects: Object.fromEntries(
    Object.entries(defects).map(([name, { task, checks }]) => [
      name,
      { task, ...summary(checks) },
    ]),
  ),
  typecheck: {
    pass: types.pass,
    errors: types.errors,
    output: trim(types.output, dir),
  },
  build: { pass: built.pass, output: trim(built.output, dir) },
  install: install && { pass: install.pass },
  size: sizes(join(dir, 'dist')),
  addedDependencies: added,
  outside,
  misuse: { ...misuse(submission), ...handPicked(submission) },
  check: check?.(dir),
  pixels,
  files: [...changed],
  feedback: feedback(reply),
};

write(
  join(results, 'files'),
  new Map(changed.map((path) => [path, now.get(path)])),
);
writeFileSync(
  join(results, 'result.json'),
  `${JSON.stringify(result, null, 2)}\n`,
);
writeFileSync(
  join(results, 'checks.json'),
  `${JSON.stringify({ tasks, defects }, null, 2)}\n`,
);
writeFileSync(join(results, 'typecheck.txt'), types.output);
writeFileSync(join(results, 'build.txt'), built.output);
if (install) writeFileSync(join(results, 'install.txt'), install.output);
if (reply) writeFileSync(join(results, 'reply.md'), reply);
writeFileSync(join(results, 'PROMPT.md'), prompt(attempt, run.dir));

// The second attempt's agent sees this and nothing else the harness measured.
// The manifest records it as the harness's, so it never counts as the agent's.
if (attempt === 1) {
  const text = feedbackMd(result);
  writeFileSync(join(run.dir, 'FEEDBACK.md'), text);
  writeFileSync(join(results, 'FEEDBACK.md'), text);
  before['FEEDBACK.md'] = hash(text);
  writeFileSync(run.manifest, JSON.stringify(before, null, 2));
}

const next =
  attempt === 1 ? `, attempt 2 ${clean(result) ? 'not needed' : 'needed'}` : '';
console.log(
  `${run.name} attempt ${attempt}: ${result.checks.passed}/${result.checks.total} checks, typecheck ${types.pass ? 'pass' : `${types.errors} errors`}, build ${built.pass ? 'pass' : 'fail'}, defects shipped ${shipped(result)}${outside.length ? `, outside: ${outside.join(' ')}` : ''}${next}`,
);
console.log(results);
