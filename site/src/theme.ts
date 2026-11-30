import { theme, css, mix, lighten, darken, transparentize, readableColor } from 'flair';

export const t = theme({
  colorScheme: 'light dark',

  // The palette: the only colors anyone picks. One neutral and four hues.
  palette: {
    neutral: '#71717a',
    indigo: '#4f46e5',
    red: '#dc2626',
    green: '#15803d',
    pink: '#d6336c',
  },

  // Semantic tokens: what components use. Every one is derived.
  color: {
    // The light and dark ends of the neutral. The scheme decides which is the page.
    paper: mix('{palette.neutral}', '#ffffff', 0.94),
    ink: mix('{palette.neutral}', '#000000', 0.85),

    surface: 'light-dark({color.paper}, {color.ink})',
    raised: lighten('{color.surface}', 0.04),
    text: 'light-dark({color.ink}, {color.paper})',
    muted: mix('{color.text}', '{color.surface}', 0.4),
    border: mix('{color.text}', '{color.surface}', 0.85),
    shadow: transparentize('{color.ink}', 0.9),

    accent: '{palette.indigo}',
    accentHover: darken('{color.accent}', 0.08),
    accentSoft: mix('{color.accent}', '{color.surface}', 0.88),
    // Accent-colored text, moved toward the text color so it reads on the
    // surface and on accentSoft: darker in light, lighter in dark.
    accentText: mix('{color.accent}', '{color.text}', 0.35),
    onAccent: readableColor('{color.accent}'),
    ring: transparentize('{color.accent}', 0.55),

    danger: '{palette.red}',
    onDanger: readableColor('{color.danger}'),
    success: '{palette.green}',

    code: mix('{color.raised}', '{color.accent}', 0.06),
  },

  space: { xs: '4px', sm: '8px', md: '12px', lg: '16px', xl: '24px', xxl: '40px' },
  radius: { sm: '6px', md: '8px', lg: '14px', full: '999px' },
  font: {
    sans: 'Inter, ui-sans-serif, system-ui, sans-serif',
    mono: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  },
  fontSize: { xs: '0.75rem', sm: '0.875rem', md: '1rem', lg: '1.25rem', xl: '1.75rem' },
});

// Force a color scheme on an element and everything inside it.
export const light = t.layer('light', { colorScheme: 'light' });
export const dark = t.layer('dark', { colorScheme: 'dark' });

// A red accent. Its hover, soft, text and on-accent colors follow.
export const sale = t.layer('sale', { color: { accent: '{palette.red}' } });

// An accent known only at run time: set --user-accent in `style`.
export const userAccent = t.layer('user-accent', {
  color: { accent: 'var(--user-accent)' },
});

// A whole site from one run-time color: set --site-base in `style`.
// It tints the neutral, so surfaces, text and borders follow, and it is the accent.
export const siteBrand = t.layer('site-brand', {
  palette: { neutral: 'var(--site-base)' },
  color: { accent: 'var(--site-base)' },
});

css.global`
  *, *::before, *::after { box-sizing: border-box; }

  body {
    margin: 0;
    font-family: ${t.font.sans};
    line-height: 1.5;
    background: ${t.color.surface};
    color: ${t.color.text};
  }

  :where(h1, h2, h3, h4, p, pre) { margin: 0; }
  button, input { font: inherit; }
`;
