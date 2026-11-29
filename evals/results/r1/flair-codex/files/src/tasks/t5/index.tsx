import { css } from 'flair';
import { useState } from 'react';
import { dark, light, t } from '../../theme';

const page = css`
  box-sizing: border-box;
  min-height: 100vh;
  padding: ${t.space.lg};
  background: ${t.color.surface};
  color: ${t.color.text};
`;

const muted = css`
  color: ${t.color.muted};
`;

const schemeClasses = { light, dark };

export default function ThemeToggle() {
  const [scheme, setScheme] = useState<keyof typeof schemeClasses | null>(null);

  function toggleScheme() {
    const systemIsDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    setScheme((current) => {
      const active = current ?? (systemIsDark ? 'dark' : 'light');
      return active === 'dark' ? 'light' : 'dark';
    });
  }

  return (
    <main className={scheme ? `${page} ${schemeClasses[scheme]}` : page} data-testid="page">
      <button data-testid="toggle" onClick={toggleScheme} type="button">
        Toggle theme
      </button>
      <p className={muted} data-testid="muted">
        {scheme ? `Using the ${scheme} theme.` : 'Following your system theme.'}
      </p>
    </main>
  );
}
