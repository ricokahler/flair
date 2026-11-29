// A theme object, as the library's ThemeProvider takes it. The colors made
// from the brand are computed with it, so the sale theme recomputes them.
const brand = (color: string) => ({
  brand: color,
  brandHover: `color-mix(in oklch, ${color}, black 20%)`,
  brandSoft: `color-mix(in oklch, ${color}, white 85%)`,
});

export const theme = {
  color: {
    page: '#f5f5f7',
    surface: '#ffffff',
    text: '#16181d',
    muted: '#5a606c',
    line: '#e2e4e9',
    ...brand('#4f46e5'),
    onBrand: '#ffffff',
    new: '#dbeafe',
    newText: '#1e40af',
    hot: '#fee2e2',
    hotText: '#991b1b',
    low: '#fef3c7',
    lowText: '#92400e',
  },
  space: { 1: '4px', 2: '8px', 3: '12px', 4: '16px', 6: '24px' },
  radius: { sm: '6px', md: '10px', full: '999px' },
  size: { sm: '13px', md: '15px', lg: '18px' },
  font: { sans: 'system-ui, sans-serif' },
};

export const saleTheme = {
  ...theme,
  color: { ...theme.color, ...brand('#d13438') },
};

export type AppTheme = typeof theme;

declare module 'styled-components' {
  export interface DefaultTheme extends AppTheme {}
}
