// One whole run for anyone with the agent CLIs installed: prepare, give the
// agent PROMPT.md inside the run folder, then score its reply.
// Usage: node evals/run.mjs --round r0 --arm flair --agent claude|codex --model <name>
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { evals, runArgs, runPaths } from './lib/run.mjs';

const options = runArgs(['round', 'arm', 'agent', 'model']);
const run = runPaths(options);
const flags = [
  '--round',
  options.round,
  '--arm',
  options.arm,
  '--agent',
  options.agent,
];
const node = (script, ...args) =>
  execFileSync(process.execPath, [join(evals, script), ...flags, ...args], {
    stdio: 'inherit',
  });

const agents = {
  // Edits are allowed and nothing else, so it cannot install or build.
  claude: (prompt) => [
    'claude',
    [
      '-p',
      prompt,
      '--model',
      options.model,
      '--permission-mode',
      'acceptEdits',
    ],
  ],
  codex: (prompt) => [
    'codex',
    [
      'exec',
      '--model',
      options.model,
      '--sandbox',
      'workspace-write',
      '--cd',
      run.dir,
      '--output-last-message',
      run.reply,
      prompt,
    ],
  ],
};
if (!agents[options.agent]) {
  console.error(`--agent must be one of ${Object.keys(agents).join(', ')}`);
  process.exit(2);
}

node('prepare.mjs');
const [command, args] = agents[options.agent](
  readFileSync(join(run.dir, 'PROMPT.md'), 'utf8'),
);
const result = spawnSync(command, args, {
  cwd: run.dir,
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'inherit'],
});
if (options.agent === 'claude') writeFileSync(run.reply, result.stdout ?? '');
node('score.mjs', '--model', options.model, '--reply', run.reply);
