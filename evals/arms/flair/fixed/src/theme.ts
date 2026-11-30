import { css, darken, mix, readableColor, theme } from 'flair';

export const t = theme({
  colorScheme: 'light dark',
  color: {
    surface: 'light-dark(#ffffff, #111318)',
    text: 'light-dark(#1c1c1f, #ececf1)',
    muted: 'light-dark(#5f6672, #a3a9b5)',
    brand: '#5b5bd6',
    brandHover: 'color-mix(in oklch, {color.brand}, black 15%)',
    onBrand: '#ffffff',
    accent: '{color.brand}',
    accentSoft: mix('{color.accent}', '{color.surface}', 0.88),
    accentHover: darken('{color.accent}', 0.08),
    onAccent: readableColor('{color.accent}'),
    noticeSurface: 'light-dark(#fff4ce, #3a2f00)',
    noticeText: 'light-dark(#7a5600, #ffd75e)',
  },
  space: { sm: '8px', md: '16px', lg: '24px' },
  radius: { md: '8px' },
});

export const dark = t.layer('dark', { colorScheme: 'dark' });
export const light = t.layer('light', { colorScheme: 'light' });
export const sale = t.layer('sale', { color: { brand: '#d13438' } });
export const green = t.layer('green', { color: { accent: '#37b24d' } });
export const branded = t.layer('branded', {
  color: { brand: 'var(--user-brand)' },
});

css.global`
  body {
    margin: 0;
    font-family: system-ui;
    font-size: 16px;
    background: ${t.color.surface};
    color: ${t.color.text};
  }
`;
