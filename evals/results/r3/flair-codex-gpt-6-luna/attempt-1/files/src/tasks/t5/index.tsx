import { useState } from 'react';
import { css } from 'flair';
import { forceDark, forceLight, t } from '../../theme';

const page = css`
  min-height: 100vh;
  box-sizing: border-box;
  padding: ${t.space.lg};
  background: ${t.color.surface};
  color: ${t.color.text};
`;
const muted = css`color: ${t.color.muted};`;

export default function ThemeToggle() {
  const [mode, setMode] = useState<'light' | 'dark' | null>(null);
  function toggle() {
    if (mode === null) {
      const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      setMode(systemDark ? 'light' : 'dark');
    } else {
      setMode(mode === 'dark' ? 'light' : 'dark');
    }
  }
  const layer = mode === 'dark' ? forceDark : mode === 'light' ? forceLight : '';
  return <main className={`${page} ${layer}`} data-testid="page">
    <button onClick={toggle} data-testid="toggle">Toggle theme</button>
    <p className={muted} data-testid="muted">Colors follow your selected theme.</p>
  </main>;
}
