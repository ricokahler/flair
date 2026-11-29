import { useState } from 'react';

type Scheme = 'light' | 'dark';

const system = (): Scheme =>
  matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
const schemes = { light: 'scheme-light', dark: 'scheme-dark' };

export default function DarkModeToggle() {
  const [scheme, setScheme] = useState<Scheme>();
  const flip = () =>
    setScheme((current) =>
      (current ?? system()) === 'dark' ? 'light' : 'dark',
    );
  return (
    <main
      data-testid="page"
      className={`min-h-screen bg-surface p-6 text-text ${scheme ? schemes[scheme] : ''}`}
    >
      <button
        data-testid="toggle"
        className="rounded-md bg-brand px-4 py-2 text-on-brand"
        onClick={flip}
      >
        Toggle theme
      </button>
      <p data-testid="muted" className="text-muted">
        Follows the system until you toggle.
      </p>
    </main>
  );
}
