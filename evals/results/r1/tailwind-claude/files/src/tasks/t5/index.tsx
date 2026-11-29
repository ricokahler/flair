import { useState, useSyncExternalStore } from 'react';

type Scheme = 'light' | 'dark';

const darkQuery = '(prefers-color-scheme: dark)';

function subscribe(onChange: () => void) {
  const media = window.matchMedia(darkQuery);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function useSystemScheme(): Scheme {
  const dark = useSyncExternalStore(subscribe, () => window.matchMedia(darkQuery).matches);
  return dark ? 'dark' : 'light';
}

// Full class names, so Tailwind finds them in the source.
const schemeClass: Record<Scheme, string> = {
  light: 'theme-light',
  dark: 'theme-dark',
};

export default function DarkModeToggle() {
  const system = useSystemScheme();
  const [override, setOverride] = useState<Scheme | null>(null);
  const scheme = override ?? system;
  const next: Scheme = scheme === 'dark' ? 'light' : 'dark';

  return (
    <div
      data-testid="page"
      className={`flex min-h-screen flex-col items-start gap-md bg-surface p-lg text-text ${
        override ? schemeClass[override] : ''
      }`}
    >
      <button
        data-testid="toggle"
        type="button"
        onClick={() => setOverride(next)}
        className="cursor-pointer rounded-md border-none bg-brand px-md py-sm text-on-brand hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand focus-visible:outline-solid"
      >
        Switch to {next}
      </button>
      <p data-testid="muted" className="text-muted">
        Showing the {scheme} scheme{override ? '' : ', from the system'}.
      </p>
    </div>
  );
}
