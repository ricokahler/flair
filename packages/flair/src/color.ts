// Flair's color functions are color2k's (SPEC 2.7). Fourteen of them also
// take a token as a color. With only literal colors they are color2k's call.
// With a token they return a color expression: the CSS formula that computes
// the color in the browser, which the theme rule writes as color2k's result
// instead when it knows every color.

import * as color2k from 'color2k';
import { bareVar, Expression, toCss } from './core.js';

export * from 'color2k';

// `{path}` in a theme or a layer, `var(--name)` (as `t.color.brand`) anywhere,
// or another call's expression.
const isToken = (color: string | Expression) =>
  color instanceof Expression || bareVar.test(toCss(color));

/**
 * color2k's `compute` when every color is a literal, and otherwise an
 * expression whose text is `formula` of the colors' CSS. TypeScript sees a
 * string either way, and an expression works as one.
 */
const call = (
  colors: readonly string[],
  compute: (...colors: string[]) => string,
  formula: (...colors: string[]) => string,
): string => {
  if (!colors.some(isToken)) return compute(...colors);
  // A literal color color2k cannot read throws here, as color2k would.
  for (const color of colors) if (!isToken(color)) color2k.parseToRgba(color);
  return new Expression(
    formula(...colors.map(toCss)),
    colors,
    compute,
  ) as unknown as string;
};

export const mix: typeof color2k.mix = (color1, color2, weight) =>
  call(
    [color1, color2],
    (a, b) => color2k.mix(a, b, weight),
    (a, b) => `color-mix(in srgb, ${a}, ${b} calc(100% * ${weight}))`,
  );

// The color read through RGB, as color2k reads it, so that a gray has hue 0
// however it was written.
const rgb = (c: string) => `rgb(from ${c} r g b / alpha)`;

export const darken: typeof color2k.darken = (color, amount) =>
  call(
    [color],
    (c) => color2k.darken(c, amount),
    (c) => `hsl(from ${rgb(c)} h s clamp(0, l - 100 * ${amount}, 100) / alpha)`,
  );

export const lighten: typeof color2k.lighten = (color, amount) =>
  call(
    [color],
    (c) => color2k.lighten(c, amount),
    (c) => `hsl(from ${rgb(c)} h s clamp(0, l + 100 * ${amount}, 100) / alpha)`,
  );

export const saturate: typeof color2k.saturate = (color, amount) =>
  call(
    [color],
    (c) => color2k.saturate(c, amount),
    (c) => `hsl(from ${rgb(c)} h clamp(0, s + 100 * ${amount}, 100) l / alpha)`,
  );

export const desaturate: typeof color2k.desaturate = (color, amount) =>
  call(
    [color],
    (c) => color2k.desaturate(c, amount),
    (c) => `hsl(from ${rgb(c)} h clamp(0, s - 100 * ${amount}, 100) l / alpha)`,
  );

export const adjustHue: typeof color2k.adjustHue = (color, degrees) =>
  call(
    [color],
    (c) => color2k.adjustHue(c, degrees),
    (c) => `hsl(from ${rgb(c)} calc(h + ${degrees}) s l / alpha)`,
  );

export const complement: typeof color2k.complement = (color) =>
  call(
    [color],
    (c) => color2k.complement(c),
    (c) => `hsl(from ${rgb(c)} calc(h + 180) s l / alpha)`,
  );

export const invert: typeof color2k.invert = (color, weight) => {
  // color2k clamps the weight to 0 to 1, and it is 1 when left out.
  const w = color2k.guard(0, 1, weight ?? 1);
  const channel = (x: string) => `calc(${x} + (255 - 2 * ${x}) * ${w})`;
  return call(
    [color],
    (c) => color2k.invert(c, weight),
    (c) =>
      `rgb(from ${c} ${channel('r')} ${channel('g')} ${channel('b')} / alpha)`,
  );
};

export const transparentize: typeof color2k.transparentize = (color, amount) =>
  call(
    [color],
    (c) => color2k.transparentize(c, amount),
    (c) => `rgb(from ${c} r g b / clamp(0, alpha - ${amount}, 1))`,
  );

export const opacify: typeof color2k.opacify = (color, amount) =>
  call(
    [color],
    (c) => color2k.opacify(c, amount),
    (c) => `rgb(from ${c} r g b / clamp(0, alpha + ${amount}, 1))`,
  );

// Each channel is 1 below luminance 0.179 and 0 above it, so the color is
// #fff or #000, as color2k picks. The factor is large enough that no 8-bit
// color lands in between: the closest one is 1.27e-8 from 0.179.
const dark =
  'clamp(0, (0.179 - (0.2126 * r + 0.7152 * g + 0.0722 * b)) * 1000000000, 1)';

export const readableColor: typeof color2k.readableColor = (color) =>
  call(
    [color],
    (c) => color2k.readableColor(c),
    (c) => `color(from ${c} srgb-linear ${dark} ${dark} ${dark} / 1)`,
  );

export const toHex: typeof color2k.toHex = (color) =>
  call(
    [color],
    (c) => color2k.toHex(c),
    (c) => c,
  );

export const toRgba: typeof color2k.toRgba = (color) =>
  call(
    [color],
    (c) => color2k.toRgba(c),
    (c) => c,
  );

export const toHsla: typeof color2k.toHsla = (color) =>
  call(
    [color],
    (c) => color2k.toHsla(c),
    (c) => c,
  );
