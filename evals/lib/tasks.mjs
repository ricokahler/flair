// Tasks are the files `tasks/tN.md`, each scored by `checks/tN.mjs`.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { evals } from './run.mjs';

export const tasks = readdirSync(join(evals, 'tasks'))
  .filter((file) => /^t\d+\.md$/.test(file))
  .map((file) => file.slice(0, -3))
  .sort((a, b) => a.slice(1) - b.slice(1));

const md = (name) => readFileSync(join(evals, 'tasks', `${name}.md`), 'utf8');

/** TASKS.md: the shared rules and tokens, then every task. */
export const tasksMd = () => [md('tokens'), ...tasks.map(md)].join('\n');

export const check = (task) =>
  import(pathToFileURL(join(evals, 'checks', `${task}.mjs`)).href);

/** Files that checks write into the app before it is built, such as t4's colors. */
export const scoringFiles = async () => {
  const files = new Map();
  for (const task of tasks) {
    for (const [path, contents] of Object.entries(
      (await check(task)).files ?? {},
    )) {
      files.set(path, contents);
    }
  }
  return files;
};
