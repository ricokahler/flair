// Browser checks for the deployable site. Run after building the site.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import puppeteer from 'puppeteer-core';
import { preview } from 'vite';

test('a visitor can take a theme from the studio to a working example', async (t) => {
  const server = await preview({
    configFile: false,
    preview: { host: '127.0.0.1', port: 0 },
  });
  t.after(() => server.close());
  const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/';
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium',
    args: ['--no-sandbox'],
  });
  t.after(() => browser.close());

  for (const width of [390, 1440]) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewport({ width, height: 844 });
    // Fail the first compiler request on the phone. The visitor can retry
    // without losing the theme or reloading the page.
    if (width === 390) {
      await page.setRequestInterception(true);
      let fail = true;
      page.on('request', (r) => {
        if (fail && r.url().endsWith('.wasm')) {
          fail = false;
          return r.abort();
        }
        return r.continue();
      });
    }
    await page.goto(url + '#base=ffff00&scheme=dark');
    await page.waitForSelector('#studio');
    await page.evaluate(() => document.fonts.ready);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    if (width === 390) {
      await page.click('[aria-controls="menu"]');
      await page.click('#menu a[href="#studio"]');
      await page.waitForSelector('#studio [role=alert] button');
      await page.click('#studio [role=alert] button');
    }
    await page.waitForFunction(() =>
      document
        .querySelector('#studio [aria-busy="false"]')
        ?.innerText.includes('#ffff00'),
    );
    const input = await page.$('#studio input[type=text]');
    await input.focus();
    await input.evaluate((el) => el.select());
    await page.keyboard.type('0f5826');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() =>
      document
        .querySelector('#studio [aria-busy="false"]')
        ?.innerText.includes('#0f5826'),
    );
    if (width === 390) await page.click('[aria-controls="menu"]');
    await page.click('#menu a[href="#recipe-lab"]');
    await page.waitForFunction(() => location.hash === '#recipe-lab');
    assert.match(page.url(), /base=0f5826&scheme=dark#recipe-lab/);
    // Every section has a history entry. Its theme should travel with it.
    const accent = (value) =>
      page.waitForFunction(
        (color) =>
          document.documentElement.style.getPropertyValue('--base') === color,
        {},
        value,
      );
    await page.click('[aria-label="Theme"] [aria-label="Tangerine"]');
    await accent('#e8590c');
    await page.goBack();
    await accent('#0f5826');
    await page.goForward();
    await accent('#e8590c');
    await page.goBack();
    await accent('#0f5826');
    await page.reload();
    await page.waitForSelector('html.dark.picked #recipe-lab');
    assert.equal(
      await page.evaluate(() =>
        document.documentElement.style.getPropertyValue('--base'),
      ),
      '#0f5826',
    );
    await page.focus('#recipe-lab [role=radio]');
    await page.keyboard.press('ArrowRight');
    assert.equal(
      await page.evaluate(() => document.activeElement.ariaChecked),
      'true',
    );
    await page.click('#studio [aria-label="light store demo"] button');
    assert.deepEqual(
      await page.$$eval(
        '#studio [aria-live]',
        (els) => els.filter((el) => el.textContent.includes('1 in bag')).length,
      ),
      2,
    );
    await page.$eval('#check', (el) => el.scrollIntoView());
    await page.waitForFunction(() =>
      document.querySelector('#check').innerText.includes('F201'),
    );
    await page.click('#check button[aria-pressed=false]');
    await page.waitForFunction(
      () =>
        !document.querySelector('#check').innerText.includes('F201') &&
        document.querySelector('#check').innerText.includes('0 errors'),
    );
    await page.goto('about:blank');
    const guide = width === 390 ? 'get%2Dstarted' : 'get-started';
    await page.goto(url + '?base=0f5826&scheme=dark#' + guide);
    await page.waitForSelector('html.dark.picked #get-started-title');
    await page.waitForFunction(() => {
      const heading = document
        .getElementById('get-started-title')
        .getBoundingClientRect();
      return heading.top >= 64 && heading.bottom < innerHeight;
    });
    assert.deepEqual(errors, []);
    await page.close();
  }
});
