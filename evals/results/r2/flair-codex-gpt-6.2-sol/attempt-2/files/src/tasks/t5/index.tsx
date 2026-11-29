import { css } from 'flair';
import { useState } from 'react';
import { dark, light, t } from '../../theme';

const page = css`
  box-sizing: border-box;
  min-height: 100vh;
  padding: ${t.space.md};
  background: ${t.color.surface};
  color: ${t.color.text};
`;

const muted = css`
  color: ${t.color.muted};
`;

export default function ThemeToggle() {
  const [scheme, setScheme] = useState<'light' | 'dark'>();
  const schemeClass = scheme === 'dark' ? dark : light;

  function toggleScheme() {
    const systemScheme = window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
    setScheme(current => (current ?? systemScheme) === 'dark' ? 'light' : 'dark');
  }

  return (
    <main className={scheme ? `${page} ${schemeClass}` : page} data-testid="page">
      <button data-testid="toggle" onClick={toggleScheme} type="button">
        Toggle color scheme
      </button>
      <p className={muted} data-testid="muted">Choose a color scheme for this page.</p>
    </main>
  );
}
