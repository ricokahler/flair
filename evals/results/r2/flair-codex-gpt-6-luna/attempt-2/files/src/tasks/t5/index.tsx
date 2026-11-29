import { useState } from 'react';
import { css } from 'flair';
import { dark, light, t } from '../../theme';

const page = css`
  min-height: 100vh;
  padding: ${t.space.lg};
  background: ${t.color.surface};
  color: ${t.color.text};
`;
const toggle = css`
  padding: ${t.space.sm} ${t.space.md};
  border: 0;
  border-radius: ${t.radius.md};
  background: ${t.color.brand};
  color: ${t.color.onBrand};
`;
const muted = css`color: ${t.color.muted};`;

export default function ThemeToggle() {
  const [scheme, setScheme] = useState<'light' | 'dark' | null>(null);
  const activeScheme = scheme ?? (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const layer = scheme === null ? '' : scheme === 'dark' ? dark : light;

  return <main className={`${page}${layer ? ` ${layer}` : ''}`} data-testid="page">
    <button className={toggle} data-testid="toggle" onClick={() => setScheme(activeScheme === 'dark' ? 'light' : 'dark')}>
      Switch to {activeScheme === 'dark' ? 'light' : 'dark'} mode
    </button>
    <p className={muted} data-testid="muted">The page follows your display preference.</p>
  </main>;
}
