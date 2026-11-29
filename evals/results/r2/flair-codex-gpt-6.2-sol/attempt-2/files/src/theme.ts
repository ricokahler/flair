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
    noticeSurface: 'light-dark(#fff4ce, #3a2f00)',
    noticeText: 'light-dark(#7a5600, #ffdf85)',
    contrastOnBrand: 'contrast-color({color.brand})',
  },
  space: { sm: '8px', md: '16px', lg: '24px' },
  radius: { md: '8px' },
});

export const sale = t.layer('sale', { color: { brand: '{color.saleBrand}' } });
export const dark = t.layer('dark', { colorScheme: 'dark' });
export const light = t.layer('light', { colorScheme: 'light' });
export const branded = t.layer('branded', {
  color: { brand: 'var(--user-brand)' },
});
