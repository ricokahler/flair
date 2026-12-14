// The files the theme studio hands over: a theme from the visitor's color,
// a component that uses it, and the wiring for a color each user picks.
// The formulas are the ones this site's own theme uses, so the preview is
// what the files make. The compiler in the page checks the same files.

export type Generated = { name: string; source: string; note: string }[];

export const theme = (
  base: string,
) => `// src/theme.ts: one color in, every shade derived, in light and in dark.
import { theme, mix, darken, readableColor, transparentize } from 'flair';

export const t = theme({
  colorScheme: 'light dark',

  // A color each user picks at run time, set with themeVars (App.tsx).
  input: { base: '${base}' },

  // The only colors anyone picks.
  palette: {
    base: '${base}',
    cream: '#f7f1e3',
    soot: '#13110e',
    red: '#dc2626',
  },

  // What components use. Every one is derived from the palette.
  color: {
    paper: mix('{palette.base}', '{palette.cream}', 0.93),
    ink: mix('{palette.base}', '{palette.soot}', 0.9),
    surface: 'light-dark({color.paper}, {color.ink})',
    text: 'light-dark({color.ink}, {color.paper})',
    muted: mix('{color.text}', '{color.surface}', 0.32),
    border: mix('{color.text}', '{color.surface}', 0.82),
    accent: '{palette.base}',
    accentHover: darken('{color.accent}', 0.08),
    accentSoft: mix('{color.accent}', '{color.surface}', 0.86),
    accentText: mix('{color.accent}', '{color.text}', 0.74),
    onAccent: readableColor('{color.accent}'),
    onAccentHover: readableColor('{color.accentHover}'),
    ring: transparentize('{color.accent}', 0.55),
    danger: '{palette.red}',
    dangerText: mix('{color.danger}', '{color.text}', 0.4),
  },

  space: { sm: '8px', md: '12px', lg: '16px', xl: '24px' },
  radius: { md: '6px' },
});

// Force a scheme on a subtree: put one on <html> for a toggle.
export const light = t.layer('light', { colorScheme: 'light' });
export const dark = t.layer('dark', { colorScheme: 'dark' });

// Points the palette at the run-time input: under this layer the browser
// derives every color above again, from the same formulas.
export const picked = t.layer('picked', { palette: { base: t.input.base } });
`;

export const card = `// src/Card.tsx: a card and a button recipe on the theme.
import { useState, type ReactNode } from 'react';
import { css, recipe, type VariantProps } from 'flair';
import { t } from './theme';

const card = css\`
  display: grid;
  gap: \${t.space.md};
  padding: \${t.space.xl};
  border: 1px solid \${t.color.border};
  border-radius: \${t.radius.md};
  background: \${t.color.surface};
  color: \${t.color.text};
\`;

const note = css\`
  background: \${t.color.surface};
  color: \${t.color.muted};
\`;

const badge = css\`
  justify-self: start;
  padding: 2px \${t.space.sm};
  border-radius: \${t.radius.md};
  background: \${t.color.accentSoft};
  color: \${t.color.accentText};
  font-size: 0.8125rem;
  font-weight: 700;
\`;

const base = css\`
  padding: \${t.space.sm} \${t.space.lg};
  border: 0;
  border-radius: \${t.radius.md};
  font-weight: 700;
  &:focus-visible { outline: 3px solid \${t.color.ring}; outline-offset: 2px; }
\`;

const tone = {
  solid: css\`
    background: \${t.color.accent};
    color: \${t.color.onAccent};
    &:hover {
      background: \${t.color.accentHover};
      color: \${t.color.onAccentHover};
    }
  \`,
  soft: css\`
    background: \${t.color.accentSoft};
    color: \${t.color.accentText};
  \`,
};

export const button = recipe({
  base,
  variants: { tone },
  defaultVariants: { tone: 'solid' },
});

export function Card({
  title,
  children,
  tone,
}: { title: string; children: ReactNode } & VariantProps<typeof button>) {
  const [saved, setSaved] = useState(false);
  return (
    <section className={card}>
      <span className={badge}>{saved ? 'Saved' : 'New'}</span>
      <h2>{title}</h2>
      <p className={note}>{children}</p>
      <button
        type="button"
        className={button({ tone })}
        aria-pressed={saved}
        onClick={() => setSaved(!saved)}
      >
        Save for later
      </button>
    </section>
  );
}
`;

export const wiring = (
  base: string,
) => `// src/App.tsx: let each user pick their own color.
import { themeVars } from 'flair';
import { Card } from './Card';
import { picked, t } from './theme';

// A saved color, validated as #rrggbb before it gets here. themeVars checks
// the token path against the theme; the layer derives every shade from it.
export function App({ color = '${base}' }: { color?: string }) {
  return (
    <main className={picked} style={themeVars(t, { input: { base: color } })}>
      <Card title="Your theme">Every shade follows one color.</Card>
      <Card title="Second step" tone="soft">
        Hover, soft and text-on colors are derived, never picked.
      </Card>
    </main>
  );
}
`;

export const files = (base: string): Generated => [
  {
    name: 'theme.ts',
    source: theme(base),
    note: 'Your color as the palette base, with every shade derived from it.',
  },
  {
    name: 'Card.tsx',
    source: card,
    note: 'A component on the theme, with a typed button recipe.',
  },
  {
    name: 'App.tsx',
    source: wiring(base),
    note: 'A color each user picks: themeVars sets the input, the layer derives the rest.',
  },
];
