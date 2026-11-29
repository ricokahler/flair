// The flair arm's compile-time checks: `flair check --json` on the installed
// app, with its diagnostics counted by code, such as { F101: 2 }.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

export const flairCheck = (dir) => {
  const { stdout, stderr } = spawnSync(
    join(dir, 'node_modules/.bin/flair'),
    ['check', '--json'],
    { cwd: dir, encoding: 'utf8' },
  );
  let diagnostics;
  try {
    ({ diagnostics } = JSON.parse(stdout));
  } catch {
    return { unreadable: `${stdout}${stderr}` };
  }
  const counts = {};
  for (const { code } of diagnostics) counts[code] = (counts[code] ?? 0) + 1;
  return counts;
};
