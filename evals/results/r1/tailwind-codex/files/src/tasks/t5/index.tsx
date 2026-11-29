import { useState } from 'react';

type Theme = 'light' | 'dark';

export default function ThemePage() {
  const [theme, setTheme] = useState<Theme>();

  function toggleTheme() {
    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    setTheme((current) => (current ?? systemTheme) === 'dark' ? 'light' : 'dark');
  }

  return (
    <main data-testid="page" data-theme={theme} className="min-h-screen bg-surface p-lg text-text">
      <button
        type="button"
        data-testid="toggle"
        onClick={toggleTheme}
        className="rounded-md bg-brand px-md py-sm text-on-brand hover:bg-brand-hover"
      >
        Toggle theme
      </button>
      <p data-testid="muted" className="mt-sm text-muted">
        Choose the appearance of this page.
      </p>
    </main>
  );
}
