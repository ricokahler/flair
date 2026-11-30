import { css, darken, readableColor, theme, transparentize } from 'flair';

export const t = theme({
  colorScheme: 'light dark',
  color: {
    page: 'light-dark(#f5f5f7, #0d0f14)',
    surface: 'light-dark(#ffffff, #171a21)',
    text: 'light-dark(#16181d, #eceef3)',
    muted: 'light-dark(#5a606c, #a1a7b3)',
    line: 'light-dark(#e2e4e9, #2a2f3a)',
    brand: 'light-dark(#4f46e5, #6058ee)',
    brandHover: darken('{color.brand}', 0.08),
    onBrand: readableColor('{color.brand}'),
    track: transparentize('{color.brand}', 0.82),
  },
  space: {
    1: '4px',
    2: '8px',
    3: '12px',
    4: '16px',
    6: '24px',
    8: '32px',
    16: '64px',
  },
  radius: { md: '10px', lg: '16px', full: '999px' },
  font: { sans: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
  size: {
    sm: '14px',
    md: '16px',
    lg: '18px',
    price: '40px',
    title: 'clamp(34px, 22px + 2.6vw, 48px)',
  },
});

export const dark = t.layer('dark', { colorScheme: 'dark' });
export const light = t.layer('light', { colorScheme: 'light' });
export const sale = t.layer('sale', { color: { brand: '#d13438' } });

css.global`
  *, *::before, *::after { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: ${t.font.sans};
    font-size: ${t.size.md};
    line-height: 1.5;
    background: ${t.color.page};
    color: ${t.color.text};
    -webkit-font-smoothing: antialiased;
  }
  h1, h2, p, ul { margin: 0; }
`;
