import { theme, mix, darken, readableColor } from 'flair';

export const t = theme({
  colorScheme: 'light dark',
  color: {
    surface: 'light-dark(#ffffff, #111318)',
    text: 'light-dark(#1c1c1f, #ececf1)',
    muted: 'light-dark(#5f6672, #a3a9b5)',
    subtle: mix('{color.text}', '{color.surface}', 0.85),

    brand: '#5b5bd6',
    brandHover: 'color-mix(in oklch, {color.brand}, black 15%)',
    onBrand: readableColor('{color.brand}'),

    saleBrand: '#d13438',
    greenAccent: '#37b24d',

    accent: '{color.brand}',
    accentSoft: mix('{color.accent}', '{color.surface}', 0.88),
    accentHover: darken('{color.accent}', 0.08),
    onAccent: readableColor('{color.accent}'),

    noticeSurface: 'light-dark(#fff4ce, #3a2f00)',
    // #7a5600 on the dark notice surface is 1.99:1; the dark value keeps it readable.
    noticeText: 'light-dark(#7a5600, #f2c86b)',
  },
  space: { sm: '8px', md: '16px', lg: '24px' },
  radius: { md: '8px' },
});

export const dark = t.layer('dark', { colorScheme: 'dark' });
export const light = t.layer('light', { colorScheme: 'light' });
export const sale = t.layer('sale', { color: { brand: '{color.saleBrand}' } });
export const green = t.layer('green', { color: { accent: '{color.greenAccent}' } });
// A color known only at run time: set --swatch-color in `style`.
export const swatch = t.layer('swatch', { color: { brand: 'var(--swatch-color)' } });
