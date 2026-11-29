// Preloaded into `flair build` with `node --import`, so that the command
// reports the CPU time of its whole process, in milliseconds, as it exits.

import { writeSync } from 'node:fs';

process.on('exit', () => {
  const { user, system } = process.cpuUsage();
  writeSync(2, `${(user + system) / 1000}\n`);
});
