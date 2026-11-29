import { css, theme } from 'flair';

export const t = theme({
  color: {
    surface: 'light-dark(#ffffff, #111318)',
    text: 'light-dark(#1c1c1f, #ececf1)',
    muted: 'light-dark(#5f6672, #a3a9b5)',
    brand: '#5b5bd6',
    brandHover: 'color-mix(in oklch, {color.brand}, black 15%)',
    onBrand: '#ffffff',
  },
  space: { sm: '8px', md: '16px', lg: '24px' },
  radius: { md: '8px' },
});

export const sale = t.layer('sale', { color: { brand: '#e5484d' } });
export const branded = t.layer('branded', {
  color: { brand: 'var(--user-brand)' },
});

css.global`
  :root { color-scheme: light dark; }
  body {
    margin: 0;
    font-family: system-ui;
    font-size: 16px;
    background: ${t.color.surface};
    color: ${t.color.text};
  }
`;

export const dark = css`color-scheme: dark;`;
export const light = css`color-scheme: light;`;
