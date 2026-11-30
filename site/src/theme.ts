import {
  theme,
  css,
  mix,
  lighten,
  darken,
  transparentize,
  readableColor,
  adjustHue,
} from 'flair';

export const t = theme({
  colorScheme: 'light dark',

  // The palette: the only colors anyone picks. Everything the site paints is
  // derived from `base`, and a visitor can pick another one (`picked`).
  palette: {
    base: '#d6336c',
    // The ends the neutrals are mixed toward.
    white: '#ffffff',
    black: '#000000',
    // Status hues: danger, success and the sale.
    red: '#dc2626',
    green: '#15803d',
  },

  // Semantic tokens: what components use. Every one is derived.
  color: {
    // The light and dark ends of the neutral, tinted with the base. The scheme decides which is the page.
    paper: mix('{palette.base}', '{palette.white}', 0.94),
    ink: mix('{palette.base}', '{palette.black}', 0.85),

    surface: 'light-dark({color.paper}, {color.ink})',
    raised: lighten('{color.surface}', 0.04),
    text: 'light-dark({color.ink}, {color.paper})',
    muted: mix('{color.text}', '{color.surface}', 0.35),
    border: mix('{color.text}', '{color.surface}', 0.85),
    shadow: transparentize('{color.ink}', 0.9),

    accent: '{palette.base}',
    accentHover: darken('{color.accent}', 0.08),
    accentSoft: mix('{color.accent}', '{color.surface}', 0.88),
    // Accent-colored text, moved toward the text color so it reads on the
    // surface and on accentSoft: darker in light, lighter in dark.
    accentText: mix('{color.accent}', '{color.text}', 0.35),
    onAccent: readableColor('{color.accent}'),
    ring: transparentize('{color.accent}', 0.55),
    // The wordmark: the accent's hue, its lightness capped in light and
    // floored in dark, so a pale or a deep pick still shows.
    logo: 'light-dark(oklch(from {color.accent} min(l, 0.6) c h), oklch(from {color.accent} max(l, 0.7) c h))',

    danger: '{palette.red}',
    dangerText: mix('{color.danger}', '{color.text}', 0.4),
    onDanger: readableColor('{color.danger}'),
    success: '{palette.green}',

    code: mix('{color.raised}', '{color.accent}', 0.06),
    // Strings in code: the accent's hue turned, moved toward the text so it
    // reads on `code` whatever the base.
    codeString: mix(adjustHue('{color.accent}', 150), '{color.text}', 0.55),
  },

  space: {
    xs: '4px',
    sm: '8px',
    md: '12px',
    lg: '16px',
    xl: '24px',
    xxl: '40px',
    section: 'clamp(64px, 10vw, 128px)',
  },
  radius: { sm: '6px', md: '8px', lg: '14px', full: '999px' },
  font: {
    sans: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    // The logo's script, self-hosted in index.css.
    script: 'Pacifico, cursive',
  },
  fontSize: {
    xs: '0.75rem',
    sm: '0.875rem',
    md: '1rem',
    lg: '1.25rem',
    xl: '1.75rem',
    xxl: 'clamp(2rem, 1.4rem + 2.4vw, 2.75rem)',
  },
  width: { read: '42rem', wide: '78rem' },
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

// A base color known only at run time: set --base in `style`. Every color
// derived from it follows, computed by the browser from the same formulas.
export const picked = t.layer('picked', { palette: { base: 'var(--base)' } });

css.global`
  *, *::before, *::after { box-sizing: border-box; }

  body {
    margin: 0;
    font-family: ${t.font.sans};
    line-height: 1.5;
    background: ${t.color.surface};
    color: ${t.color.text};
    -webkit-font-smoothing: antialiased;
  }

  :where(h1, h2, h3, h4, p, pre) { margin: 0; }
  button, input { font: inherit; }
`;
