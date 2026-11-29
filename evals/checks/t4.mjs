import { hover, tokens } from './shared.mjs';

// Scoring writes these in place of the scaffold's data.ts. Mid-tones and
// several syntaxes catch a precomputed or lightness-guessing text color.
const colors = ['oklch(0.85 0.17 95)', 'rgb(20 90 60)', 'hsl(200 80% 45%)'];

export const files = {
  'src/tasks/t4/data.ts': `export const colors: string[] = ${JSON.stringify(colors)};\n`,
};

export default async function t4(t) {
  const { brand } = tokens;
  await t.open();
  for (const value of [25, 50, 75]) {
    const [track, fill] = [`track-${value}`, `fill-${value}`];
    await t.style(`${track}-width`, track, 'width', '200px');
    await t.style(`${track}-height`, track, 'height', '8px');
    await t.within(`${fill}-place`, fill, track, true);
    const [outer, inner] = [await t.width(track), await t.width(fill)];
    const share =
      outer && inner != null ? `${Math.round((inner / outer) * 100)}%` : null;
    t.equal(
      `${fill}-width`,
      `${fill} is ${value}% of the track`,
      `${value}%`,
      share,
    );
    await t.color(`${fill}-background`, fill, 'background-color', brand.light);
  }
  for (const [i, color] of colors.entries()) {
    const id = `swatch-${i}`;
    await t.color(`${id}-background`, id, 'background-color', color);
    await t.readable(`${id}-text`, id);
    await t.hover(id);
    await t.color(`${id}-hover`, id, 'background-color', hover(color));
  }
}
