import { theme, darken, mix, readableColor } from 'flair';

export const t = theme({
  colorScheme: 'light dark',
  palette: {
    ink: '#20212a',
    paper: '#ffffff',
    night: '#171820',
    snow: '#f1f1f5',
    blue: '#6750e8',
    red: '#c93845',
    green: '#26845b',
    amber: '#c18418',
  },
  color: {
    surface: 'light-dark({palette.paper}, {palette.night})',
    raised: 'light-dark(#f8f8fb, #22232c)',
    text: 'light-dark({palette.ink}, {palette.snow})',
    muted: mix('{color.text}', '{color.surface}', 0.4),
    border: mix('{color.text}', '{color.surface}', 0.83),
    accent: '{palette.blue}',
    accentHover: darken('{color.accent}', 0.08),
    accentSoft: mix('{color.accent}', '{color.surface}', 0.88),
    onAccent: readableColor('{color.accent}'),
    danger: '{palette.red}',
    onDanger: readableColor('{color.danger}'),
    success: '{palette.green}',
    warning: '{palette.amber}',
    onWarning: readableColor('{color.warning}'),
    codeSurface: 'light-dark(#f2f0fa, #292735)',
    codeText: 'light-dark(#38304d, #e7defe)',
    focus: '{color.accent}',
  },
  space: { xs: '4px', sm: '8px', md: '16px', lg: '24px', xl: '32px' },
  radius: { sm: '8px', md: '14px', lg: '22px', pill: '999px' },
  shadow: { card: '0 12px 32px rgb(20 20 40 / 9%)' },
});

export const dark = t.layer('dark', { colorScheme: 'dark' });
export const light = t.layer('light', { colorScheme: 'light' });
export const sale = t.layer('sale', { color: { accent: '{palette.red}' } });
export const userAccent = t.layer('user-accent', { color: { accent: 'var(--user-accent)' } });
export const siteColors = t.layer('site-colors', {
  color: {
    surface: 'var(--site-surface)',
    raised: 'var(--site-raised)',
    text: 'var(--site-text)',
    muted: 'var(--site-muted)',
    border: 'var(--site-border)',
    accent: 'var(--site-accent)',
    codeSurface: 'var(--site-code-surface)',
    codeText: 'var(--site-code-text)',
  },
});
