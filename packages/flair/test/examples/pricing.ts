// The pricing page every example renders, and the checks it passes in each,
// so that the three can be compared. Colors are the examples' theme values,
// painted through a canvas so that every color compares as 8-bit sRGB.

import { darken } from 'color2k';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Browser, Page } from 'puppeteer-core';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { launch, type App, type Server } from './app';

const color = {
  page: { light: '#f5f5f7', dark: '#0d0f14' },
  surface: { light: '#ffffff', dark: '#171a21' },
  text: { dark: '#eceef3' },
  brand: { light: '#4f46e5', dark: '#6058ee' },
  sale: '#d13438',
};
// The examples derive the hover color with Flair's darken, which is color2k's.
const hover = (brand: string) => darken(brand, 0.08);

/** How far apart two #rrggbb colors are, in 8-bit steps of one channel. */
const apart = (a: string, b: string) =>
  Math.max(
    ...[1, 3, 5].map((i) =>
      Math.abs(
        parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16),
      ),
    ),
  );

type Scheme = 'light' | 'dark';

const id = (name: string) => `[data-testid="${name}"]`;

// Runs in the page: any CSS color as #rrggbb, or #rrggbbaa when translucent.
function paint(colors: string[]) {
  const canvas = document
    .createElement('canvas')
    .getContext('2d', { willReadFrequently: true })!;
  return colors.map((color) => {
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = color;
    canvas.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data;
    const channels = a === 255 ? [r, g, b] : [r, g, b, a];
    return `#${channels.map((n) => n!.toString(16).padStart(2, '0')).join('')}`;
  });
}

// Runs in the page: every element with its own text whose contrast against
// what is painted behind it is below 4.5:1.
function lowContrast() {
  const canvas = document
    .createElement('canvas')
    .getContext('2d', { willReadFrequently: true })!;
  const rgba = (color: string) => {
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = color;
    canvas.fillRect(0, 0, 1, 1);
    return [...canvas.getImageData(0, 0, 1, 1).data];
  };
  const over = (top: number[], below: number[]) =>
    [0, 1, 2].map(
      (i) => top[i]! * (top[3]! / 255) + below[i]! * (1 - top[3]! / 255),
    );
  const behind = (element: Element) => {
    const layers = [];
    for (let e: Element | null = element; e; e = e.parentElement) {
      const layer = rgba(getComputedStyle(e).backgroundColor);
      layers.push(layer);
      if (layer[3] === 255) break;
    }
    return layers.reduceRight(
      (below, layer) => [...over(layer, below), 255],
      [255, 255, 255, 255],
    );
  };
  const luminance = (rgb: number[]) => {
    const [r, g, b] = rgb.map((n) => {
      const c = n / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  return [...document.body.querySelectorAll('*')]
    .filter(
      (element) =>
        element.getClientRects().length > 0 &&
        [...element.childNodes].some(
          (node) =>
            node.nodeType === Node.TEXT_NODE && node.textContent!.trim(),
        ),
    )
    .map((element) => {
      const background = behind(element);
      const text = over(rgba(getComputedStyle(element).color), background);
      const [hi, lo] = [luminance(text), luminance(background)].sort(
        (a, b) => b - a,
      );
      const ratio = (hi! + 0.05) / (lo! + 0.05);
      return {
        text: element.textContent!.trim().slice(0, 40),
        ratio: Math.round(ratio * 100) / 100,
      };
    })
    .filter(({ ratio }) => ratio < 4.5);
}

/** Registers the page's checks for one built or running example. */
export const checkPricing = (app: App, start: () => Promise<Server>) => {
  let browser: Browser;
  let server: Server;
  const errors: string[] = [];

  beforeAll(async () => {
    [browser, server] = await Promise.all([launch(), start()]);
  }, 300_000);
  afterAll(async () => {
    await browser?.close();
    server?.stop();
  });

  const open = async (scheme: Scheme, width = 1280, height = 800) => {
    const page = await browser.newPage();
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.setViewport({ width, height });
    await page.emulateMediaFeatures([
      { name: 'prefers-color-scheme', value: scheme },
    ]);
    await page.goto(server.url, { waitUntil: 'networkidle0' });
    return page;
  };

  const computed = (page: Page, selector: string, property: string) =>
    page.$eval(
      selector,
      (element, property) =>
        getComputedStyle(element).getPropertyValue(property),
      property,
    );

  const colorOf = async (page: Page, selector: string, property: string) => {
    const value = await computed(page, selector, property);
    return (await page.evaluate(paint, [value]))[0];
  };

  const background = (page: Page, selector: string) =>
    colorOf(page, selector, 'background-color');

  const expected = async (page: Page, value: string) => {
    const resolved = await page.evaluate((value) => {
      const probe = document.createElement('div');
      probe.style.color = value;
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    }, value);
    return (await page.evaluate(paint, [resolved]))[0];
  };

  /** Clicks the theme toggle and waits for the class it puts on <html>. */
  const flip = async (page: Page, to: Scheme) => {
    await page.click(id('toggle'));
    await page.waitForFunction(
      (to) => document.documentElement.classList.contains(to),
      { timeout: 5000 },
      to,
    );
  };

  test('the sale layer changes the brand of one card', async () => {
    const page = await open('light');
    expect(await background(page, id('buy-hobby'))).toBe(color.brand.light);
    expect(await background(page, id('buy-pro'))).toBe(color.sale);
    expect(await background(page, id('plan-pro'))).toBe(color.surface.light);
  });

  test('a dark panel inside the sale layer is dark and keeps the sale brand', async () => {
    for (const scheme of ['light', 'dark'] as const) {
      const page = await open(scheme);
      expect(await background(page, id('seats'))).toBe(color.page.dark);
      expect(await background(page, id('progress'))).toBe(color.sale);
    }
  });

  test('the hover color follows the sale brand', async () => {
    const page = await open('light');
    await page.hover(id('buy-pro'));
    // Under the sale layer the hover is the formula the browser computes,
    // within color2k's rounding of the theme's own hover (SPEC 2.7).
    const sale = await background(page, id('buy-pro'));
    expect(
      apart(sale!, (await expected(page, hover(color.sale)))!),
    ).toBeLessThanOrEqual(2);
    await page.hover(id('buy-hobby'));
    expect(await background(page, id('buy-hobby'))).toBe(
      await expected(page, hover(color.brand.light)),
    );
  });

  test('a forced dark panel is dark inside a light page', async () => {
    const page = await open('light');
    expect(await background(page, 'body')).toBe(color.page.light);
    expect(await background(page, id('enterprise'))).toBe(color.surface.dark);
    expect(await colorOf(page, id('enterprise'), 'color')).toBe(
      color.text.dark,
    );
  });

  test('the parent overrides the padding of the card it passes a class to', async () => {
    const page = await open('light');
    expect(await computed(page, id('plan-hobby'), 'padding-top')).toBe('24px');
    expect(await computed(page, id('plan-pro'), 'padding-top')).toBe('32px');
  });

  test('the progress bar is as wide as its run-time value, in the sale brand', async () => {
    const page = await open('light');
    const [bar, track] = await Promise.all(
      [id('progress'), id('progress-track')].map((selector) =>
        page.$eval(selector, (element) => {
          const { width, height } = element.getBoundingClientRect();
          return { width, height };
        }),
      ),
    );
    expect(bar!.width / track!.width).toBeCloseTo(0.72, 2);
    expect(bar!.height).toBe(track!.height);
    expect(await background(page, id('progress'))).toBe(color.sale);
  });

  test('the page follows the system color scheme', async () => {
    const page = await open('dark');
    expect(await background(page, 'body')).toBe(color.page.dark);
    expect(await background(page, id('plan-hobby'))).toBe(color.surface.dark);
    expect(await background(page, id('buy-hobby'))).toBe(color.brand.dark);
    expect(await background(page, id('buy-pro'))).toBe(color.sale);
  });

  test('the toggle switches the scheme, and the dark panel stays dark', async () => {
    const page = await open('light');
    await flip(page, 'dark');
    expect(await background(page, 'body')).toBe(color.page.dark);
    expect(await background(page, id('plan-team'))).toBe(color.surface.dark);
    expect(await background(page, id('enterprise'))).toBe(color.surface.dark);
    await flip(page, 'light');
    expect(await background(page, 'body')).toBe(color.page.light);
    expect(await background(page, id('enterprise'))).toBe(color.surface.dark);
  });

  test('every text passes 4.5:1 in light, dark, toggled and hovered', async () => {
    for (const scheme of ['light', 'dark'] as const) {
      const page = await open(scheme);
      expect(await page.evaluate(lowContrast)).toEqual([]);
      for (const button of ['buy-hobby', 'buy-pro', 'buy-team']) {
        await page.hover(id(button));
        expect(await page.evaluate(lowContrast)).toEqual([]);
      }
      await flip(page, scheme === 'light' ? 'dark' : 'light');
      expect(await page.evaluate(lowContrast)).toEqual([]);
    }
  });

  test('screenshots at 1280x800 and 390x844, light and dark', async () => {
    const shots = join(app.dir, 'shots');
    mkdirSync(shots, { recursive: true });
    for (const [size, width, height] of [
      ['desktop', 1280, 800],
      ['mobile', 390, 844],
    ] as const) {
      for (const scheme of ['light', 'dark'] as const) {
        const page = await open(scheme, width, height);
        await page.screenshot({
          path: join(shots, `${size}-${scheme}.png`),
          fullPage: true,
        });
      }
    }
  });

  test('no console errors', () => {
    expect(errors).toEqual([]);
  });
};
