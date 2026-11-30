import { useState } from 'react';

type Scheme = 'light' | 'dark';

// Setting color-scheme on the page makes every light-dark() token inside it
// resolve to that scheme instead of the system's.
const schemeClass: Record<Scheme, string> = {
  light: 'scheme-light',
  dark: 'scheme-dark',
};

function systemScheme(): Scheme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export default function ThemeToggle() {
  // null: follow the system.
  const [forced, setForced] = useState<Scheme | null>(null);

  const flip = () =>
    setForced((current) =>
      (current ?? systemScheme()) === 'dark' ? 'light' : 'dark',
    );

  return (
    <div
      data-testid="page"
      className={`min-h-screen bg-surface p-lg text-text ${forced ? schemeClass[forced] : ''}`}
    >
      <button
        type="button"
        data-testid="toggle"
        onClick={flip}
        className="rounded-md border-0 bg-brand px-md py-sm text-on-brand hover:bg-brand-hover"
      >
        Toggle theme
      </button>
      <p data-testid="muted" className="mt-md text-muted">
        Follows your system until you toggle it.
      </p>
    </div>
  );
}
