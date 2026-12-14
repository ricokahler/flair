import { useState } from 'react';
import { css } from 'flair';
import { t, light, dark } from '../theme';
import { Button } from '../components/Button';

// The layer for each choice. No layer: the frame follows the system.
const schemes = { light, dark, system: '' };
type Scheme = keyof typeof schemes;

const root = css`
  display: grid;
  gap: ${t.space.lg};
  max-width: 480px;
`;

const controls = css`display: flex; gap: ${t.space.sm};`;
const capitalize = css`text-transform: capitalize;`;

const frame = css`
  padding: ${t.space.xl};
  background: ${t.color.surface};
  color: ${t.color.text};
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.lg};
  transition: background-color 200ms ease, color 200ms ease;
`;

const card = css`
  display: grid;
  justify-items: start;
  gap: ${t.space.sm};
  padding: ${t.space.lg};
  background: ${t.color.raised};
  color: ${t.color.text};
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.md};
  box-shadow: 0 4px 16px ${t.color.shadow};
`;

const title = css`font-size: ${t.fontSize.lg}; font-weight: 600;`;
const muted = css`color: ${t.color.muted};`;

export default function ThemeToggle() {
  const [show, setShow] = useState(false);
  const [scheme, setScheme] = useState<Scheme>('system');

  return (
    <div className={root}>
      <div className={controls} role="group" aria-label="Color scheme">
        {(Object.keys(schemes) as Scheme[]).map((name) => (
          <Button
            key={name}
            size="sm"
            variant={name === scheme ? 'solid' : 'outline'}
            aria-pressed={name === scheme}
            className={capitalize}
            onClick={() => setScheme(name)}
          >
            {name}
          </Button>
        ))}
      </div>

      <div className={`${schemes[scheme]} ${frame}`}>
        <div className={card}>
          <h3 className={title}>Weekly report</h3>
          <p className={muted}>128 new sign-ups, up 12% on last week.</p>
          <Button size="sm" aria-expanded={show} onClick={() => setShow(!show)}>
            {show ? 'Hide report' : 'View report'}
          </Button>
          {show && <p>84 from referrals · 44 from search</p>}
        </div>
      </div>
    </div>
  );
}
