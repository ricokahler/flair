import { useLayoutEffect, useState } from 'react';

type Scheme = 'light' | 'dark';

function systemScheme(): Scheme {
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export default function ThemeToggle() {
  // null follows the system; a value overrides it.
  const [forced, setForced] = useState<Scheme | null>(null);

  // The override goes on <html>, where the system scheme also applies, so
  // forcing light under a dark system needs no second copy of the light values.
  useLayoutEffect(() => {
    if (!forced) return;
    const root = document.documentElement;
    root.dataset.theme = forced;
    return () => {
      delete root.dataset.theme;
    };
  }, [forced]);

  const toggle = () =>
    setForced((current) =>
      (current ?? systemScheme()) === 'dark' ? 'light' : 'dark',
    );

  return (
    <div
      data-testid="page"
      className="flex min-h-screen flex-col items-start gap-md bg-surface p-lg text-text"
    >
      <button
        data-testid="toggle"
        type="button"
        onClick={toggle}
        className="cursor-pointer rounded-md border-none bg-brand px-md py-sm text-on-brand hover:bg-brand-hover"
      >
        Toggle theme
      </button>
      <p data-testid="muted" className="text-muted">
        Follows the system until you toggle it.
      </p>
    </div>
  );
}
