import { useState } from 'react';

export default function ThemeToggle() {
  const [theme, setTheme] = useState<'light' | 'dark' | null>(null);
  function toggle() {
    setTheme((current) => {
      if (current) return current === 'dark' ? 'light' : 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'light' : 'dark';
    });
  }
  return <main className="theme-page" data-testid="page" data-theme={theme ?? undefined}>
    <button data-testid="toggle" onClick={toggle}>Switch theme</button>
    <p className="muted" data-testid="muted">Your theme follows your system until you change it.</p>
  </main>;
}
