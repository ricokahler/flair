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
    // The ends the neutrals are mixed toward: warm paper and warm ink.
    cream: '#f7f1e3',
    soot: '#13110e',
    white: '#ffffff',
    black: '#000000',
    // Status hues: danger, success and the sale.
    red: '#dc2626',
    green: '#15803d',
  },

  // Semantic tokens: what components use. Every one is derived.
  color: {
    // Paper and ink, tinted with the base. The scheme decides which is the page.
    paper: mix('{palette.base}', '{palette.cream}', 0.93),
    ink: mix('{palette.base}', '{palette.soot}', 0.9),

    surface: 'light-dark({color.paper}, {color.ink})',
    raised: lighten('{color.surface}', 0.04),
    sunken: mix('{color.text}', '{color.surface}', 0.93),
    text: 'light-dark({color.ink}, {color.paper})',
    muted: mix('{color.text}', '{color.surface}', 0.32),
    border: mix('{color.text}', '{color.surface}', 0.82),
    // Hard edges: the outline of a control, a swatch or a card on hover.
    edge: '{color.text}',
    shadow: transparentize('{color.ink}', 0.9),

    accent: '{palette.base}',
    accentHover: darken('{color.accent}', 0.08),
    accentSoft: mix('{color.accent}', '{color.surface}', 0.86),
    // Accent-colored text, moved most of the way toward the text color so
    // it reads on the surface and on accentSoft whatever the pick, a pale
    // yellow included: darker in light, lighter in dark.
    accentText: mix('{color.accent}', '{color.text}', 0.74),
    onAccent: readableColor('{color.accent}'),
    onAccentHover: readableColor('{color.accentHover}'),
    ring: transparentize('{color.accent}', 0.55),
    // The flat, hard shadow a control drops on hover and focus: your color.
    lift: '{color.accent}',
    // The wordmark: the accent's hue, its lightness capped in light and
    // floored in dark, so a pale or a deep pick still shows.
    logo: 'light-dark(oklch(from {color.accent} min(l, 0.6) c h), oklch(from {color.accent} max(l, 0.7) c h))',

    // The hero's three printing plates: the accent and two turns of its hue.
    plate: '{color.accent}',
    plateTwo: adjustHue('{color.accent}', 52),
    plateThree: adjustHue('{color.accent}', 188),

    danger: '{palette.red}',
    dangerText: mix('{color.danger}', '{color.text}', 0.4),
    onDanger: readableColor('{color.danger}'),
    success: '{palette.green}',

    code: mix('{color.raised}', '{color.accent}', 0.05),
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
    section: 'clamp(72px, 9vw, 120px)',
    gutter: 'clamp(16px, 3.4vw, 48px)',
  },
  radius: { sm: '4px', md: '6px', lg: '10px', full: '999px' },
  font: {
    sans: 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    mono: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace',
    // The wordmark's script and the display face, self-hosted in index.css.
    script: 'Pacifico, cursive',
    display: 'Anton, Impact, "Arial Narrow", sans-serif',
  },
  fontSize: {
    xs: '0.75rem',
    sm: '0.875rem',
    md: '1rem',
    lg: '1.1875rem',
    xl: '1.625rem',
    xxl: 'clamp(2.5rem, 1.4rem + 4.6vw, 4.75rem)',
  },
  width: { read: '40rem', wide: '72rem', rail: '252px', bar: '64px' },
});

// Force a color scheme on an element and everything inside it.
export const light = t.layer('light', { colorScheme: 'light' });
export const dark = t.layer('dark', { colorScheme: 'dark' });

// The theme studio's preview wears this layer. It overrides nothing: the
// studio's files use the site's own formulas. An override here that
// depends on a light-dark token would be pinned at this element's scheme,
// and the preview's nested light and dark panes would both get it.
export const studio = t.layer('studio', {});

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

  html {
    scroll-padding-top: calc(${t.width.bar} + 16px);
    -webkit-text-size-adjust: 100%;
  }

  body {
    margin: 0;
    font-family: ${t.font.sans};
    font-size: 16px;
    line-height: 1.6;
    background: ${t.color.surface};
    color: ${t.color.text};
    -webkit-font-smoothing: antialiased;
    overflow-x: clip;
  }

  ::selection { background: ${t.color.accent}; color: ${t.color.onAccent}; }

  :focus-visible { outline: 3px solid ${t.color.edge}; outline-offset: 2px; }

  :where(h1, h2, h3, h4, p, pre, figure, ul, ol) { margin: 0; }
  button, input, select { font: inherit; color: inherit; }
  main:focus { outline: 0; }
  button { cursor: pointer; }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      transition-duration: 0.01ms !important;
      animation-duration: 0.01ms !important;
    }
  }
`;
