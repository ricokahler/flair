import { css } from 'flair';
import { useEffect, useState } from 'react';
import { dark, light, t } from '../../theme';

const page = css`
  min-height: 100vh;
  padding: ${t.space.lg};
  box-sizing: border-box;
  background: ${t.color.surface};
  color: ${t.color.text};
`;

const toggle = css`
  padding: ${t.space.sm} ${t.space.md};
  border: none;
  border-radius: ${t.radius.md};
  background: ${t.color.brand};
  color: ${t.color.onBrand};
  font: inherit;
`;

const muted = css`color: ${t.color.muted};`;

type Scheme = 'light' | 'dark';

const system = (): Scheme =>
  matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

export default function DarkModeToggle() {
  const [scheme, setScheme] = useState<Scheme>();

  useEffect(() => {
    if (!scheme) return;
    const forced = scheme === 'dark' ? dark : light;
    document.documentElement.classList.add(forced);
    return () => document.documentElement.classList.remove(forced);
  }, [scheme]);

  const flip = () =>
    setScheme((current) =>
      (current ?? system()) === 'dark' ? 'light' : 'dark',
    );

  return (
    <main data-testid="page" className={page}>
      <button data-testid="toggle" className={toggle} onClick={flip}>
        Toggle theme
      </button>
      <p data-testid="muted" className={muted}>
        Follows the system until you toggle.
      </p>
    </main>
  );
}
