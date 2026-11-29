// A dev server keeps the stylesheet current: editing a block on disk updates
// the page without a reload, an error shows in the terminal and the overlay,
// and fixing it brings the page back.

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Browser, Page } from 'puppeteer-core';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { launch, type App, type Server } from './app';

const card = 'padding: ${t.space[6]};';

/** The page's error overlay text, from Vite's or Next.js's shadow root. */
const overlay = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('vite-error-overlay, nextjs-portal')]
      .map((element) => element.shadowRoot?.textContent ?? '')
      .join(''),
  );

export const checkDev = (
  app: App,
  source: string,
  start: () => Promise<Server>,
) => {
  const file = join(app.dir, source);
  const original = readFileSync(file, 'utf8');
  let browser: Browser;
  let server: Server;

  beforeAll(async () => {
    [browser, server] = await Promise.all([launch(), start()]);
  }, 120_000);
  afterAll(async () => {
    writeFileSync(file, original);
    await browser?.close();
    server?.stop();
  });

  // Vite's file watcher drops a change to a file that comes within 50 ms of
  // the one before, and a page can show an edit sooner than that.
  const save = async (text: string) => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    writeFileSync(file, text);
  };

  test('an edited block updates the page without a reload, and an error shows until it is fixed', async () => {
    const page = await browser.newPage();
    await page.goto(server.url, { waitUntil: 'networkidle0' });
    const padding = (value: string) =>
      page.waitForFunction(
        (value) =>
          getComputedStyle(
            document.querySelector('[data-testid="plan-hobby"]')!,
          ).paddingTop === value,
        { timeout: 30_000 },
        value,
      );
    await padding('24px');
    await page.evaluate(() => Object.assign(window, { loaded: true }));

    await save(original.replace(card, 'padding: ${t.space[4]};'));
    await padding('16px');

    await save(original.replace(card, 'padding: ${t.space.huge};'));
    await page.waitForFunction(
      () =>
        [
          ...document.querySelectorAll('vite-error-overlay, nextjs-portal'),
        ].some((element) =>
          element.shadowRoot?.textContent?.includes('error[F001]'),
        ),
      { timeout: 30_000 },
    );
    expect(await overlay(page)).toContain(
      '`space.huge` is not a token of this theme.',
    );
    await expect
      .poll(server.output, { timeout: 30_000 })
      .toMatch(
        /error\[F001\]: `space\.huge` is not a token of this theme\.\n --> \S+:9:14/,
      );

    await save(original);
    await padding('24px');
    expect(await page.evaluate(() => 'loaded' in window)).toBe(true);
  });
};
