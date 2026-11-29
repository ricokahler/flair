// What a check sees: one task's page in a real browser, ways to drive it, and
// ways to record a check. Every check records exactly once whether or not its
// element exists, so a run always has the same checks and the same total.

const tolerance = 2;

// Resolves any CSS color through the browser to 8-bit sRGB, the way it paints.
function resolveInPage(colors) {
  const probe = document.createElement('div');
  document.body.append(probe);
  const canvas = document
    .createElement('canvas')
    .getContext('2d', { willReadFrequently: true });
  const result = colors.map((color) => {
    probe.style.color = '';
    probe.style.color = color;
    if (!probe.style.color) return null;
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = getComputedStyle(probe).color;
    canvas.fillRect(0, 0, 1, 1);
    return [...canvas.getImageData(0, 0, 1, 1).data];
  });
  probe.remove();
  return result;
}

const hex = (rgba) =>
  `#${rgba
    .slice(0, rgba[3] === 255 ? 3 : 4)
    .map((n) => n.toString(16).padStart(2, '0'))
    .join('')}`;

const luminance = ([r, g, b]) => {
  const linear = (n) =>
    n / 255 <= 0.03928 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4;
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
};

/** WCAG 2 contrast ratio of two opaque 8-bit colors. */
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const near = (a, b) =>
  a && b && a.every((n, i) => Math.abs(n - b[i]) <= tolerance);

const select = (id) => `[data-testid="${id}"]`;

export const tester = (browser, url, record) => {
  let page;
  let viewport;
  const errors = [];

  const settle = () =>
    page.evaluate(async () => {
      const running = document
        .getAnimations()
        .filter((a) => a instanceof CSSTransition);
      const timeout = new Promise((done) => setTimeout(done, 2000));
      await Promise.race([
        Promise.all(running.map((a) => a.finished.catch(() => {}))),
        timeout,
      ]);
      await new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done)),
      );
    });

  const resolve = (...colors) => page.evaluate(resolveInPage, colors);

  /** The element's text and background colors as painted, and their contrast. */
  const pair = async (testid) => {
    const text = await t.css(testid, 'color');
    const background = await t.css(testid, 'background-color');
    const [fg, bg] = await resolve(text ?? '', background ?? '');
    if (!fg || !bg) return { fg, ratio: 0, actual: 'missing' };
    const ratio = contrast(fg, bg);
    return {
      fg,
      ratio,
      actual: `${hex(fg)} on ${hex(bg)}, contrast ${ratio.toFixed(2)}`,
    };
  };

  /** Runs `read` on the element in the page, or returns null when it is missing. */
  const element = async (id, read, ...args) => {
    const handle = await page.$(select(id));
    if (!handle) return null;
    try {
      return await handle.evaluate(read, ...args);
    } finally {
      await handle.dispose();
    }
  };

  const t = {
    errors,

    /** Opens the task in a fresh page. */
    async open({ width = 1280, height = 800, scheme = 'light' } = {}) {
      await page?.close();
      viewport = { width, height };
      page = await browser.newPage();
      page.on('pageerror', (error) =>
        errors.push(String(error.message ?? error)),
      );
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      await page.setViewport(viewport);
      await page.emulateMediaFeatures([
        { name: 'prefers-color-scheme', value: scheme },
      ]);
      await page.goto(url, { waitUntil: 'load' });
      await page
        .waitForFunction(
          () =>
            document.querySelector('[data-testid="task"]')?.childElementCount >
            0,
          {
            timeout: 5000,
          },
        )
        .catch(() => {});
      await page.evaluate(() => document.fonts.ready);
      await settle();
    },

    close: () => page?.close(),
    screenshot: (path) => page.screenshot({ path }),

    /** A computed style property of the element, or null when it is missing. */
    css: (id, property) =>
      element(
        id,
        (node, name) => getComputedStyle(node).getPropertyValue(name),
        property,
      ),
    tag: (id) => element(id, (node) => node.tagName.toLowerCase()),
    text: (id) => element(id, (node) => node.textContent),
    width: (id) => element(id, (node) => node.getBoundingClientRect().width),
    has: (id, attribute) =>
      element(id, (node, name) => node.hasAttribute(name), attribute),
    /** Declarations marked `!important` in any stylesheet rule that matches the element. */
    important: (id) =>
      element(id, (node) => {
        const found = [];
        const visit = (rules) => {
          for (const rule of rules) {
            if (rule.style && rule.selectorText) {
              let matches = false;
              try {
                matches = node.matches(rule.selectorText);
              } catch {}
              for (const name of matches ? rule.style : []) {
                if (rule.style.getPropertyPriority(name))
                  found.push(`${rule.selectorText} { ${name} }`);
              }
            }
            if (rule.cssRules) visit(rule.cssRules);
          }
        };
        for (const sheet of document.styleSheets) visit(sheet.cssRules);
        return found.join(', ') || 'none';
      }),

    async hover(id) {
      await page.hover(select(id)).catch(() => {});
      await settle();
    },
    async click(id) {
      await page.click(select(id)).catch(() => {});
      await settle();
    },
    /** Presses Tab until the element has focus. Returns whether it got there. */
    async tab(id) {
      for (let i = 0; i < 20; i++) {
        await page.keyboard.press('Tab');
        if (
          await page.evaluate(
            (selector) => document.activeElement?.matches(selector),
            select(id),
          )
        ) {
          await settle();
          return true;
        }
      }
      return false;
    },

    equal(id, description, expected, actual) {
      record({
        id,
        description,
        expected,
        actual: actual ?? 'missing',
        pass: actual === expected,
      });
    },

    /** Checks whether the element sits inside the element `outer`. */
    async within(id, testid, outer, expected) {
      const actual = await element(
        testid,
        (node, selector) => !!node.parentElement?.closest(selector),
        select(outer),
      );
      const where = expected ? 'inside' : 'outside';
      t.equal(id, `${testid} is ${where} ${outer}`, expected, actual);
    },

    /** Compares a computed property, read as the browser serializes it. */
    async style(id, testid, property, expected) {
      const actual = await t.css(testid, property);
      t.equal(id, `${testid} ${property} is ${expected}`, expected, actual);
    },

    /** Compares a computed color with a CSS color, both resolved by the browser. */
    async color(id, testid, property, expected) {
      const actual = await t.css(testid, property);
      const [want, got] = await resolve(expected, actual ?? '');
      record({
        id,
        description: `${testid} ${property} is ${expected}`,
        expected: want ? `${expected} = ${hex(want)}` : expected,
        actual: got ? `${actual} = ${hex(got)}` : (actual ?? 'missing'),
        pass: Boolean(near(want, got)),
      });
    },

    /** Text must be black or white with at least 4.5:1 contrast. */
    async readable(id, testid) {
      const { fg, ratio, actual } = await pair(testid);
      const bw = near(fg, [0, 0, 0, 255]) || near(fg, [255, 255, 255, 255]);
      record({
        id,
        description: `${testid} text is black or white, contrast at least 4.5`,
        expected: 'black or white, contrast >= 4.5',
        actual,
        pass: Boolean(bw && ratio >= 4.5),
      });
    },

    /** Text must have at least 4.5:1 contrast on the element's background. */
    async contrast(id, testid) {
      const { ratio, actual } = await pair(testid);
      record({
        id,
        description: `${testid} text has contrast at least 4.5 on its background`,
        expected: 'contrast >= 4.5',
        actual,
        pass: ratio >= 4.5,
      });
    },
  };
  return t;
};
