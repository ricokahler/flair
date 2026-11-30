import { theme, darken, mix, readableColor } from 'flair';

export const t = theme({
  colorScheme: 'light dark',
  palette: {
    paper: '#ffffff',
    night: '#111318',
    ink: '#1c1c1f',
    snow: '#ececf1',
    mutedLight: '#5f6672',
    mutedDark: '#a3a9b5',
    blue: '#5b5bd6',
    sale: '#d13438',
    green: '#37b24d',
    notice: '#fff4ce',
    noticeDark: '#3a2f00',
    noticeInk: '#7a5600',
    noticeInkDark: '#f2c86b',
  },
  color: {
    surface: 'light-dark({palette.paper}, {palette.night})',
    text: 'light-dark({palette.ink}, {palette.snow})',
    muted: 'light-dark({palette.mutedLight}, {palette.mutedDark})',
    brand: '{palette.blue}',
    brandHover: 'color-mix(in oklch, {color.brand}, black 15%)',
    onBrand: readableColor('{color.brand}'),
    saleBrand: '{palette.sale}',
    greenAccent: '{palette.green}',
    noticeSurface: 'light-dark({palette.notice}, {palette.noticeDark})',
    noticeText: 'light-dark({palette.noticeInk}, {palette.noticeInkDark})',
    accent: '{palette.blue}',
    accentSoft: mix('{color.accent}', '{color.surface}', 0.88),
    accentHover: darken('{color.accent}', 0.08),
    onAccent: readableColor('{color.accent}'),
  },
  space: { sm: '8px', md: '16px', lg: '24px' },
  radius: { md: '8px' },
});

export const sale = t.layer('sale', { color: { brand: '{color.saleBrand}' } });
export const darkPanel = t.layer('dark-panel', {
  colorScheme: 'dark',
  color: { surface: '{palette.night}', text: '{palette.snow}' },
});
export const forceDark = t.layer('force-dark', { colorScheme: 'dark' });
export const forceLight = t.layer('force-light', { colorScheme: 'light' });
export const greenAccent = t.layer('green-accent', { color: { accent: '{color.greenAccent}' } });
