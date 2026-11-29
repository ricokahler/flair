import { useState } from 'react';
import { css } from 'flair';
import { dark, light, t } from '../../theme';

type Scheme = 'light' | 'dark';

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

  &:hover {
    background: ${t.color.brandHover};
  }
  &:focus-visible {
    outline: 2px solid ${t.color.brand};
    outline-offset: 2px;
  }
`;

const muted = css`
  color: ${t.color.muted};
`;

function systemScheme(): Scheme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export default function ThemeTogglePage() {
  // null follows the system; a value overrides it.
  const [forced, setForced] = useState<Scheme | null>(null);

  const flip = () => {
    const current = forced ?? systemScheme();
    setForced(current === 'dark' ? 'light' : 'dark');
  };

  const layer = forced === 'dark' ? dark : forced === 'light' ? light : '';

  return (
    <div data-testid="page" className={layer ? `${layer} ${page}` : page}>
      <button data-testid="toggle" type="button" className={toggle} onClick={flip}>
        Toggle theme
      </button>
      <p data-testid="muted" className={muted}>
        Muted text follows the theme too.
      </p>
    </div>
  );
}
