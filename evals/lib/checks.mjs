// Runs every task's checks against a built app in headless Chromium, adds the
// checks every task shares, and takes each task's screenshots.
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
  try {
    for (const task of tasks) {
      const checks = (results[task] = []);
      const t = tester(browser, `${server.url}/?task=${task}`, (result) =>
        checks.push(result),
      );
      try {
        await (await check(task)).default(t);
      } catch (error) {
        t.equal(
          'checks-ran',
          'the checks ran to the end',
          'no error',
          String(error),
        );
      }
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
    }
  } finally {
    await browser.close();
    await server.close();
  }
  return results;
};
