// @vitest-environment node
// SPEC 2.7 in headless Chromium: what the formulas of the color functions
// paint, against color2k's colors. CHROMIUM is the browser's path (default
// /usr/bin/chromium).

import * as color2k from 'color2k';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Browser, Page } from 'puppeteer-core';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import * as flair from 'flair';
import { launch } from './examples/app';

let browser: Browser;
let page: Page;

beforeAll(async () => {
  browser = await launch();
  page = await browser.newPage();
}, 60_000);
afterAll(() => browser?.close());

type Probe = { value: string; variables?: Record<string, string> };

// Runs in the page: the color each value paints as 8-bit [r, g, b], with its
// variables set on its element, and inside `classes` when given.
function paint({ probes, classes }: { probes: Probe[]; classes: string }) {
  const canvas = document
    .createElement('canvas')
    .getContext('2d', { willReadFrequently: true })!;
  const parent = document.createElement('div');
  parent.className = classes;
  document.body.append(parent);
  const colors = probes.map(({ value, variables = {} }) => {
    const element = document.createElement('div');
    for (const [name, v] of Object.entries(variables))
      element.style.setProperty(name, v);
    element.style.color = value;
    parent.append(element);
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = getComputedStyle(element).color;
    canvas.fillRect(0, 0, 1, 1);
    return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
  });
  parent.remove();
  return colors;
}

const painted = (probes: Probe[], classes = '') =>
  page.evaluate(paint, { probes, classes });

/** How far apart two painted colors are, in 8-bit steps of one channel. */
const apart = (a: number[], b: number[]) =>
  Math.max(...a.map((v, i) => Math.abs(v - b[i]!)));

// A page paints thousands of colors, which takes a while on a busy machine.
describe('Chromium', { timeout: 60_000 }, () => {
  test('an HSL function reads its color through RGB, so a gray has hue 0 as in color2k (SPEC 2.7)', async () => {
    const gray = 'hsl(180, 0%, 50%)';
    const [ours, theirs] = await painted([
      {
        value: String(flair.saturate('var(--x)', 1)),
        variables: { '--x': gray },
      },
      { value: color2k.saturate(gray, 1) },
    ]);
    expect(ours).toEqual([255, 0, 0]);
    expect(ours).toEqual(theirs);
  });

  test("each formula paints color2k's color, within its rounding to whole percents and channels (SPEC 2.7)", async () => {
    const colors = [
      '#5b5bd6',
      '#d13438',
      '#0a7',
      '#18181b',
      '#ececf1',
      '#ffffff',
      '#000000',
      'rgb(12, 200, 99)',
      'hsl(180, 0%, 50%)',
      'hsl(300, 0%, 20%)',
    ];
    const calls: [string, (c: string) => string][] = [
      ['darken', (c) => flair.darken(c, 0.08)],
      ['lighten', (c) => flair.lighten(c, 0.2)],
      ['saturate', (c) => flair.saturate(c, 0.3)],
      ['desaturate', (c) => flair.desaturate(c, 0.3)],
      ['adjustHue', (c) => flair.adjustHue(c, 45)],
      ['complement', (c) => flair.complement(c)],
      ['invert', (c) => flair.invert(c, 0.25)],
      ['mix', (c) => flair.mix(c, '#ffffff', 0.35)],
      ['transparentize', (c) => flair.transparentize(c, 0)],
      ['toHex', (c) => flair.toHex(c)],
    ];
    const cases = colors.flatMap((color) =>
      calls.map(([name, call]) => ({ name, color, call })),
    );
    const ours = await painted(
      cases.map(({ color, call }) => ({
        value: String(call('var(--x)')),
        variables: { '--x': color },
      })),
    );
    const theirs = await painted(
      cases.map(({ color, call }) => ({ value: call(color) })),
    );
    const far = cases
      .map((c, i) => ({ ...c, apart: apart(ours[i]!, theirs[i]!) }))
      .filter((c) => c.apart > 6)
      .map(({ name, color, apart }) => `${name} ${color}: ${apart}`);
    expect(far).toEqual([]);
  });

  test("readableColor picks color2k's side for every sampled 8-bit color at least 0.0001 from its threshold (SPEC 2.7)", async () => {
    const colors: string[] = [];
    for (let r = 0; r < 256; r += 17)
      for (let g = 0; g < 256; g += 17)
        for (let b = 0; b < 256; b += 17) {
          const color = `rgb(${r}, ${g}, ${b})`;
          if (Math.abs(color2k.getLuminance(color) - 0.179) >= 1e-4)
            colors.push(color);
        }
    const formula = String(flair.readableColor('var(--x)'));
    const ours = await painted(
      colors.map((color) => ({ value: formula, variables: { '--x': color } })),
    );
    const wrong = colors.filter(
      (color, i) =>
        ours[i]!.join() !==
        (color2k.readableColor(color) === '#000' ? '0,0,0' : '255,255,255'),
    );
    expect(colors.length).toBeGreaterThan(4000);
    expect(wrong).toEqual([]);
  });

  test('under two layer classes, a re-declared call follows the token the other layer changed (SPEC 2.7)', async () => {
    // The stylesheet of the fixture, which runtime and compiler both write:
    // `y` is `a`'s `{x}`, which `b` sets to blue.
    const css = readFileSync(
      join(
        import.meta.dirname,
        '../../../spec/fixtures/color-two-layers/expected.css',
      ),
      'utf8',
    );
    await page.setContent(`<style>${css}</style>`);
    const [y, z] = await painted(
      [{ value: 'var(--y)' }, { value: 'var(--z)' }],
      'a b',
    );
    expect(y).toEqual([0, 0, 255]);
    const [darkened] = await painted([{ value: color2k.darken('blue', 0.1) }]);
    expect(apart(z!, darkened!)).toBeLessThanOrEqual(2);
  });
});
