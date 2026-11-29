import { useState, useSyncExternalStore } from 'react';
import { css } from 'flair';
import { t, dark, light } from '../../theme';

const darkQuery = '(prefers-color-scheme: dark)';

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(darkQuery);
  mql.addEventListener('change', onChange);
  return () => mql.removeEventListener('change', onChange);
}

const systemIsDark = () => window.matchMedia(darkQuery).matches;

const page = css`
  min-height: 100vh;
  padding: ${t.space.lg};
  background: ${t.color.surface};
  color: ${t.color.text};
`;

const toggle = css`
  padding: ${t.space.sm} ${t.space.md};
  border: none;
  border-radius: ${t.radius.md};
  background: ${t.color.brand};
  color: ${t.color.onBrand};
  cursor: pointer;

  &:hover { background: ${t.color.brandHover}; }
  &:focus-visible { outline: 2px solid ${t.color.brand}; outline-offset: 2px; }
`;

const muted = css`
  color: ${t.color.muted};
`;

type Scheme = 'light' | 'dark';

export default function DarkModeToggle() {
  // null follows the system; a scheme overrides it.
  const [forced, setForced] = useState<Scheme | null>(null);
  const system: Scheme = useSyncExternalStore(subscribe, systemIsDark) ? 'dark' : 'light';
  const scheme = forced ?? system;
  const layer = forced === 'dark' ? dark : forced === 'light' ? light : '';

  return (
    <div data-testid="page" className={layer ? `${layer} ${page}` : page}>
      <button
        data-testid="toggle"
        type="button"
        className={toggle}
        onClick={() => setForced(scheme === 'dark' ? 'light' : 'dark')}
      >
        {scheme === 'dark' ? 'Switch to light' : 'Switch to dark'}
      </button>
      <p data-testid="muted" className={muted}>
        The page follows your system until you flip it.
      </p>
    </div>
  );
}
