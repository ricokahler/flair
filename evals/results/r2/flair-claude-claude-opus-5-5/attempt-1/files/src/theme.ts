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
    // Text on brandHover. Same as onBrand unless a layer picks it per color.
    onBrandHover: '{color.onBrand}',
    saleBrand: '#d13438',
    track: 'light-dark(#e4e6eb, #2a2d35)',
    noticeSurface: 'light-dark(#fff4ce, #3a2f00)',
    // The spec gives #7a5600 for both schemes, which is 1.99:1 on the dark
    // notice surface. The dark value keeps the amber hue at 8.35:1.
    noticeText: 'light-dark(#7a5600, #f2c86b)',
  },
  space: { sm: '8px', md: '16px', lg: '24px' },
  radius: { md: '8px' },
});

export const sale = t.layer('sale', { color: { brand: '{color.saleBrand}' } });

export const dark = t.layer('dark', { colorScheme: 'dark' });
export const light = t.layer('light', { colorScheme: 'light' });

// A brand known only at run time: set --swatch-color in `style`. Text is
// black or white, picked against the color and again against its hover mix.
export const swatchTone = t.layer('swatch', {
  color: {
    brand: 'var(--swatch-color)',
    onBrand: 'contrast-color({color.brand})',
    onBrandHover: 'contrast-color({color.brandHover})',
  },
});
