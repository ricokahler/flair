import { useState, useSyncExternalStore } from 'react';
import { css } from 'flair';
import { t, dark, light } from '../../theme';

type Scheme = 'light' | 'dark';

const prefersDark = '(prefers-color-scheme: dark)';

function subscribe(onChange: () => void) {
  const media = window.matchMedia(prefersDark);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function systemIsDark() {
  return window.matchMedia(prefersDark).matches;
}

const page = css`
  box-sizing: border-box;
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

export default function DarkModeToggle() {
  const systemDark = useSyncExternalStore(subscribe, systemIsDark, () => false);
  const [forced, setForced] = useState<Scheme | null>(null);
  const scheme: Scheme = forced ?? (systemDark ? 'dark' : 'light');
  const next: Scheme = scheme === 'dark' ? 'light' : 'dark';
  const layer = forced === 'dark' ? dark : forced === 'light' ? light : '';

  return (
    <main data-testid="page" className={layer ? `${layer} ${page}` : page}>
      <button
        type="button"
        data-testid="toggle"
        className={toggle}
        onClick={() => setForced(next)}
      >
        Switch to {next}
      </button>
      <p data-testid="muted" className={muted}>
        Showing the {scheme} theme.
      </p>
    </main>
  );
}
