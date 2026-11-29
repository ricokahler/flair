import { theme } from 'flair';

export const t = theme({
  colorScheme: 'light dark',
  color: {
    surface: 'light-dark(#ffffff, #111318)',
    text: 'light-dark(#1c1c1f, #ececf1)',
    muted: 'light-dark(#5f6672, #a3a9b5)',
    brand: '#5b5bd6',
    brandHover: 'color-mix(in oklch, {color.brand}, black 15%)',
    onBrand: '#ffffff',
    saleBrand: '#d13438',
  },
  space: { sm: '8px', md: '16px', lg: '24px' },
  radius: { md: '8px' },
});

// Forced color schemes. With neither, the page follows the system.
export const dark = t.layer('dark', { colorScheme: 'dark' });
export const light = t.layer('light', { colorScheme: 'light' });

// Everything inside uses the sale brand; brandHover follows it.
export const sale = t.layer('sale', { color: { brand: t.color.saleBrand } });

// A brand known only at run time: set `--swatch-color` in `style`.
// onBrand is white when the brand's WCAG relative luminance (the Y of linear
// sRGB) is below 0.1791, where white and black contrast equally (about
// 4.58:1), and black otherwise. So the pick always reaches 4.5:1.
const white = 'clamp(0, (0.1791 - (0.2126 * r + 0.7152 * g + 0.0722 * b)) * 100000, 1)';
export const swatch = t.layer('swatch', {
  color: {
    brand: 'var(--swatch-color)',
    onBrand: `color(from ${t.color.brand} srgb-linear ${white} ${white} ${white} / 1)`,
  },
});
