// Runs every task's checks against a built app in headless Chromium, adds the
// checks every task shares, and takes each task's screenshots. A task's planted
// defects (its `defects` export) run apart and are returned apart, by name.
import { join } from 'node:path';
import puppeteer from 'puppeteer-core';
import { serve } from './serve.mjs';
import { check, tasks } from './tasks.mjs';
import { tester } from './tester.mjs';

const chromium = process.env.CHROMIUM ?? '/usr/bin/chromium';

// Headless Chromium has no pointer, so `(hover: hover)` is false and hover
// styles behind it never apply. These settings make it a desktop with a mouse.
const mouse =
  '--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4';

export const shots = [
  { name: 'light', width: 1280, height: 800, scheme: 'light' },
  { name: 'dark', width: 1280, height: 800, scheme: 'dark' },
  { name: 'narrow', width: 390, height: 844, scheme: 'light' },
];

export const runChecks = async (dist, screens) => {
  const server = await serve(dist);
  const browser = await puppeteer.launch({
    executablePath: chromium,
    headless: true,
    args: ['--no-sandbox', mouse],
  });
  const results = {};
  const defects = {};
  // Runs `checks` with a fresh tester, recording an error as a failed check.
  const run = async (task, checks, records) => {
    const t = tester(browser, `${server.url}/?task=${task}`, (result) =>
      records.push(result),
    );
    try {
      await checks(t);
    } catch (error) {
      t.equal(
        'checks-ran',
        'the checks ran to the end',
        'no error',
        String(error),
      );
    }
    return t;
  };
  try {
    for (const task of tasks) {
      const module = await check(task);
      const checks = (results[task] = []);
      const t = await run(task, module.default, checks);
      for (const shot of shots) {
        await t.open(shot);
        if (shot.name === 'light') {
          const family = await t.css('task', 'font-family');
          const first = family
            ?.split(',')[0]
            .trim()
            .replace(/^["']|["']$/g, '');
          t.equal(
            'base-font',
            'the page font is system-ui',
            'system-ui',
            first,
          );
          await t.style('base-size', 'task', 'font-size', '16px');
        }
        await t.screenshot(join(screens, `${task}-${shot.name}.png`));
      }
      await t.close();
      t.equal(
        'no-errors',
        'no console errors or uncaught exceptions',
        'none',
        t.errors.join('\n') || 'none',
      );
      for (const [name, defect] of Object.entries(module.defects ?? {})) {
        defects[name] = { task, checks: [] };
        await (await run(task, defect, defects[name].checks)).close();
      }
    }
  } finally {
    await browser.close();
    await server.close();
  }
  return { tasks: results, defects };
};
