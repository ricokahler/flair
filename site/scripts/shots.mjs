// Screenshots of the built site in site/shots: the hero, the studio, the
// recipe lab and the check, on a phone and a desktop, in light and dark and
// with picks from the link. Also the link preview, public/og.png, which the
// next build ships. Run `pnpm build`
// first, then `pnpm shots` in site/. CHROMIUM is the browser's path.
// Usage: node scripts/shots.mjs [out dir]

import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const site = resolve(import.meta.dirname, '..');
const dist = join(site, 'dist');
const out = resolve(process.argv[2] ?? join(site, 'shots'));

const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
};
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://x').pathname;
  try {
    const body = await readFile(join(dist, path === '/' ? 'index.html' : path));
    response.writeHead(200, {
      'content-type': types[extname(path) || '.html'],
    });
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((done) => server.listen(0, done));
const url = `http://localhost:${server.address().port}/`;

const phone = {
  width: 390,
  height: 844,
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
};
const desktop = { width: 1440, height: 900, deviceScaleFactor: 1 };
// 1200 by 630 pixels, of a page laid out at 1600 by 840.
const preview = { width: 1600, height: 840, deviceScaleFactor: 0.75 };

// Each shot: a viewport, the system scheme, a base swatch to press (none
// for the theme's own pink), whether the contrast panel stays open, a
// section to scroll to, and a path other than the out dir.
const shots = [
  {
    name: 'og',
    viewport: preview,
    scheme: 'light',
    path: join(site, 'public', 'og.png'),
  },
  { name: 'desktop-pink-light', viewport: desktop, scheme: 'light' },
  {
    name: 'desktop-pink-dark-studio',
    viewport: desktop,
    scheme: 'dark',
    at: '#studio',
  },
  {
    name: 'desktop-blue-light-recipes',
    viewport: desktop,
    scheme: 'light',
    base: '3b5bdb',
    at: '#recipe-lab',
  },
  {
    name: 'desktop-green-dark-check',
    viewport: desktop,
    scheme: 'dark',
    base: '1b5e20',
    at: '#check',
  },
  { name: 'phone-pink-light', viewport: phone, scheme: 'light' },
  {
    name: 'phone-tangerine-dark',
    viewport: phone,
    scheme: 'dark',
    base: 'e8590c',
  },
  {
    name: 'phone-yellow-light-studio',
    viewport: phone,
    scheme: 'light',
    base: 'f5e663',
    at: '#studio-title',
  },
];

const browser = await puppeteer.launch({
  executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
const only = process.env.SHOTS;
for (const shot of shots) {
  if (only && !shot.name.includes(only)) continue;
  const page = await browser.newPage();
  await page.setViewport(shot.viewport);
  await page.emulateMediaFeatures([
    { name: 'prefers-color-scheme', value: shot.scheme },
    { name: 'prefers-reduced-motion', value: 'reduce' },
  ]);
  // A pick travels in the link, the way a visitor shares one.
  await page.goto(`${url}${shot.base ? `#base=${shot.base}` : ''}`, {
    waitUntil: 'networkidle0',
  });
  await page.evaluate(() => document.fonts.ready);
  if (shot.at) {
    await page.evaluate(
      (at) => document.querySelector(at).scrollIntoView(),
      shot.at,
    );
    // The studio and the check wait for the compiler.
    await page.waitForFunction(
      (at) =>
        !/Loading the compiler|Checking #|loads when you get here/.test(
          document.querySelector(at).closest('section').textContent,
        ),
      { timeout: 20000 },
      shot.at,
    );
  }
  await new Promise((done) => setTimeout(done, 300));
  await page.screenshot({ path: shot.path ?? join(out, `${shot.name}.png`) });
  await page.close();
  console.log(`${shot.name}.png`);
}
await browser.close();
server.close();
