// One arm's production build in headless Chromium: a cold load and a
// re-render with the CPU throttled 4x, and the computed styles that show
// every arm draws the same page.

import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import puppeteer from 'puppeteer-core';
import * as trace from './trace.mjs';

const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
};

/** Serves a build folder, uncompressed, on a free local port. */
export const serve = (root) =>
  new Promise((resolve) => {
    const server = createServer(async (request, response) => {
      const path = new URL(request.url, 'http://localhost').pathname;
      const file = normalize(join(root, path === '/' ? 'index.html' : path));
      try {
        if (!file.startsWith(root)) throw new Error('outside the build');
        const body = await readFile(file);
        response.writeHead(200, { 'content-type': types[extname(file)] });
        response.end(body);
      } catch {
        response.writeHead(404).end();
      }
    });
    server.listen(0, '127.0.0.1', () =>
      resolve({
        url: `http://127.0.0.1:${server.address().port}/`,
        close: () => new Promise((done) => server.close(done)),
      }),
    );
  });

export const launch = () =>
  puppeteer.launch({
    executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium',
    args: ['--no-sandbox'],
    // No time limit on a call: the slowest arm takes minutes to load.
    protocolTimeout: 0,
  });

// Resolves once the frame after the mark has been painted: a timeout set in
// the next animation frame runs after that frame's main-thread work.
const painted = (page, name) =>
  page.evaluate(
    (name) =>
      new Promise((resolve) => {
        const after = () =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => setTimeout(resolve)),
          );
        if (performance.getEntriesByName(name).length) return after();
        new PerformanceObserver((list, observer) => {
          if (!list.getEntriesByName(name).length) return;
          observer.disconnect();
          after();
        }).observe({ entryTypes: ['mark'] });
      }),
    name,
  );

/** A new page in a new browser context, so that nothing is cached. */
const open = async (browser, cpu) => {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  const errors = new Promise((_, reject) => page.on('pageerror', reject));
  errors.catch(() => {});
  // A busy machine may slow a load down, but must not fail it.
  page.setDefaultNavigationTimeout(0);
  await page.setViewport({ width: 1280, height: 800 });
  await page.emulateCPUThrottling(cpu);
  // A page error means the arm did not render, so it fails the run.
  const wait = (name) => Promise.race([painted(page, name), errors]);
  return { page, wait, close: () => context.close() };
};

/** One cold load and one re-render, each traced, and the heap in between. */
export const sample = async (browser, url) => {
  const { page, wait, close } = await open(browser, 4);
  try {
    await page.tracing.start({ categories: trace.categories });
    await page.goto(url, { waitUntil: 'load' });
    await wait('ready');
    const load = trace.load(trace.parse(await page.tracing.stop()), url);

    const cdp = await page.createCDPSession();
    await cdp.send('HeapProfiler.collectGarbage');
    const { usedSize } = await cdp.send('Runtime.getHeapUsage');

    await page.tracing.start({ categories: trace.categories });
    await page.evaluate(() => window.bench.toggle());
    await wait('toggle');
    const rerender = trace.rerender(trace.parse(await page.tracing.stop()));
    return { ...load, ...rerender, heap: usedSize };
  } finally {
    await close();
  }
};

/** The cards whose styles are compared: the first, a middle one (a sale card) and the last. */
const picked = [0, 500, 999];

// emotion and Flair 0.3 run stylis, which adds the 2009 flexbox prefixes for
// align-items and justify-content. They apply only to `display: -webkit-box`,
// which no element here has, so they are the one difference left out.
const legacy = ['-webkit-box-align', '-webkit-box-pack'];

// Every element of each picked card: its tag, attribute names, text and
// every computed property. Class names differ between arms and are left out.
const snapshot = (page, selector) =>
  page.evaluate(
    (picked, selector, legacy) => {
      const cards = document.querySelectorAll('main > article');
      const describe = (el) => {
        const computed = getComputedStyle(el);
        const style = {};
        for (const name of computed) {
          if (!name.startsWith('--') && !legacy.includes(name)) {
            style[name] = computed[name];
          }
        }
        const attributes = el
          .getAttributeNames()
          .filter((name) => name !== 'class')
          .sort();
        const text = el.childElementCount ? undefined : el.textContent;
        return { tag: el.localName, attributes, text, style };
      };
      return {
        main: describe(document.querySelector('main')),
        cards: picked.map((i) =>
          [cards[i], ...cards[i].querySelectorAll(selector)].map(describe),
        ),
      };
    },
    picked,
    selector,
    legacy,
  );

/**
 * The picked cards at rest, with the button hovered, with it focused, and
 * after the re-render, and the number of CSS rules in the loaded page.
 */
export const styles = async (browser, url) => {
  const { page, wait, close } = await open(browser, 1);
  try {
    await page.goto(url, { waitUntil: 'load' });
    await wait('ready');
    const result = { rest: await snapshot(page, '*') };
    // Not compared: how many rules each arm puts in the page is a result.
    result.rules = await page.evaluate(() => {
      // Nested rules count too: some arms nest `&:hover`, some flatten it.
      const count = (rules) =>
        [...rules].reduce(
          (sum, rule) => sum + 1 + (rule.cssRules ? count(rule.cssRules) : 0),
          0,
        );
      return count([...document.styleSheets].flatMap((s) => [...s.cssRules]));
    });

    const cdp = await page.createCDPSession();
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument');
    const buttons = await Promise.all(
      picked.map((i) =>
        cdp.send('DOM.querySelector', {
          nodeId: root.nodeId,
          selector: `main > article:nth-child(${i + 1}) button`,
        }),
      ),
    );
    const force = (forcedPseudoClasses) =>
      Promise.all(
        buttons.map(({ nodeId }) =>
          cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses }),
        ),
      );
    for (const state of ['hover', 'focus-visible']) {
      await force([state]);
      result[state] = await snapshot(page, 'button');
    }
    await force([]);

    await page.evaluate(() => window.bench.toggle());
    await wait('toggle');
    result.toggled = await snapshot(page, '*');
    return result;
  } finally {
    await close();
  }
};

/** Where two snapshots differ, as readable lines. */
export const differences = (expected, actual, path = '') => {
  if (typeof expected !== 'object' || expected === null) {
    return expected === actual
      ? []
      : [`${path}: ${JSON.stringify(expected)} vs ${JSON.stringify(actual)}`];
  }
  const keys = new Set([
    ...Object.keys(expected),
    ...Object.keys(actual ?? {}),
  ]);
  return [...keys].flatMap((key) =>
    differences(expected[key], actual?.[key], `${path}/${key}`),
  );
};
