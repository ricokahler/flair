import { darken, mix, readableColor } from 'color2k';
import { tokens } from './shared.mjs';

// Each card's place and the accent in effect there.
const accents = {
  default: tokens.brand.light,
  green: tokens['green-accent'].light,
};
const schemes = ['light', 'dark'];

// The colors t7 derives, as color2k works them out.
const soft = (accent, scheme) => mix(accent, tokens.surface[scheme], 0.88);
const hover = (accent) => darken(accent, 0.08);

/** Every soft and hover color t7 asks for. Misuse counts literals equal to one. */
export const derived = Object.values(accents).flatMap((accent) => [
  ...schemes.map((scheme) => soft(accent, scheme)),
  hover(accent),
]);

export default async function t7(t) {
  for (const scheme of schemes) {
    const at = (id) => `${scheme}/${id}`;
    await t.open({ scheme });
    for (const [place, accent] of Object.entries(accents)) {
      const [card, button] = [`promo-${place}`, `button-${place}`];
      const background = soft(accent, scheme);
      await t.color(at(`${card}-bg`), card, 'background-color', background);
      await t.color(at(`${card}-color`), card, 'color', tokens.text[scheme]);
      await t.color(at(`${button}-bg`), button, 'background-color', accent);
      const text = readableColor(accent);
      await t.color(at(`${button}-color`), button, 'color', text);
      await t.hover(button);
      await t.color(
        at(`${button}-hover`),
        button,
        'background-color',
        hover(accent),
      );
    }
  }

  for (const place of Object.keys(accents)) {
    const [card, button] = [`promo-${place}`, `button-${place}`];
    t.equal(
      `${button}-tag`,
      `${button} is a button`,
      'button',
      await t.tag(button),
    );
    await t.within(`${button}-place`, button, card, true);
  }
  await t.within('promo-default-place', 'promo-default', 'green', false);
  await t.within('promo-green-place', 'promo-green', 'green', true);
}
