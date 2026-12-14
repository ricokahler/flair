// @vitest-environment node
import { expect, test } from 'vitest';
import { analyze, link } from '../src/compiler';
import { theme, themeVars } from 'flair/static';
import { launch } from './examples/app';

// The host owns the saved input. One layer handles dependent colors, and
// CSS handles both the width of the surrounding pane and interactive state.
const source = `
import { theme, css, readableColor, themeVars } from 'flair';
export const t = theme({
  input: { brand: '#000000' },
  color: { accent: '#000000', onAccent: readableColor('{color.accent}') },
});
export const personal = t.layer('personal', { color: { accent: t.input.brand } });
export const control = css\`
  color: \${t.color.onAccent};
  background: \${t.color.accent};
  &[aria-pressed="true"] { border-radius: 9px; }
  @container (width < 300px) { padding-inline: 4px; }
\`;
export const style = (brand: string) => themeVars(t, {input: {brand}});
`;

test('a saved pick changes its own control before hydration, then follows updates', async () => {
  const file = analyze('button.ts', source);
  const output = link([file]);
  expect(output.diagnostics).toEqual([]);
  const name = file.rules[0]!.class;
  const t = theme({ input: { brand: '#000000' } });
  const props = (brand: string) => themeVars(t, { input: { brand } });
  const browser = await launch();
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${output.css}</style>
      <div style="container-type:inline-size;width:200px">
        <button class="${name} personal" aria-pressed="true"
          style="--input-brand:${props('#ffff00')['--input-brand']}">A</button>
        <button class="${name}">B</button>
      </div>`);
    const read = () =>
      page.$$eval('button', (buttons) =>
        buttons.map((button) => {
          const { color, paddingLeft, borderRadius } = getComputedStyle(button);
          // Normalize relative colors across browser serialization formats.
          const canvas = document.createElement('canvas').getContext('2d')!;
          canvas.fillStyle = color;
          canvas.fillRect(0, 0, 1, 1);
          return [
            canvas.getImageData(0, 0, 1, 1).data[0],
            paddingLeft,
            borderRadius,
          ];
        }),
      );
    const [picked, sibling] = await read();
    expect(picked).toEqual([0, '4px', '9px']);
    expect(sibling![0]).toBe(255);
    await page.$eval(
      'button',
      (button, style) => {
        for (const [k, v] of Object.entries(style))
          button.style.setProperty(k, v);
      },
      props('#000055'),
    );
    expect((await read())[0]![0]).toBe(255);
  } finally {
    await browser.close();
  }
}, 30_000);
