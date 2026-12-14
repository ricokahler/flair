import { useState, type CSSProperties } from 'react';
import { css } from 'flair';
import { t, userAccent } from '../theme';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';

// Any CSS colors, known only at run time (from a user's settings, say).
const accents = [
  '#4f46e5',
  'rgb(13 148 136)',
  'hsl(28 92% 52%)',
  'oklch(0.58 0.21 350)',
  'rebeccapurple',
] as const;

const accentStyle = (color: string) =>
  ({ '--user-accent': color }) as CSSProperties;

const root = css`
  display: grid;
  gap: ${t.space.lg};
  max-width: 420px;
`;

const picker = css`
  display: flex;
  flex-wrap: wrap;
  gap: ${t.space.md};
`;

const swatch = css`
  width: 36px;
  height: 36px;
  padding: 0;
  border: 0;
  border-radius: ${t.radius.full};
  background: ${t.color.accent};
  cursor: pointer;

  &[aria-pressed='true'] {
    box-shadow: 0 0 0 3px ${t.color.surface}, 0 0 0 5px ${t.color.accent};
  }
  &:focus-visible { outline: 2px solid ${t.color.text}; outline-offset: 6px; }
`;

const preview = css`
  display: grid;
  justify-items: start;
  gap: ${t.space.md};
  padding: ${t.space.xl};
  background: ${t.color.raised};
  color: ${t.color.text};
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.lg};
`;

const title = css`font-size: ${t.fontSize.lg}; font-weight: 600;`;

const actions = css`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${t.space.lg};
`;

const link = css`
  color: ${t.color.accentText};
  font-weight: 600;
  text-underline-offset: 3px;
  &:hover { text-decoration-thickness: 2px; }
`;

const value = css`
  font-family: ${t.font.mono};
  font-size: ${t.fontSize.xs};
  color: ${t.color.muted};
`;

export default function AccentPicker() {
  const [accent, setAccent] = useState<string>(accents[0]);

  return (
    <div className={root}>
      <div className={picker} role="group" aria-label="Accent color">
        {accents.map((color) => (
          <button
            key={color}
            type="button"
            className={`${userAccent} ${swatch}`}
            style={accentStyle(color)}
            aria-label={color}
            aria-pressed={color === accent}
            onClick={() => setAccent(color)}
          />
        ))}
      </div>

      <div className={`${userAccent} ${preview}`} style={accentStyle(accent)}>
        <Badge>New</Badge>
        <h3 className={title}>Your accent, everywhere</h3>
        <div className={actions}>
          <Button
            onClick={() =>
              setAccent(
                accents[
                  (accents.indexOf(accent as (typeof accents)[number]) + 1) %
                    accents.length
                ]!,
              )
            }
          >
            Next accent
          </Button>
          <a className={link} href="#dynamic-colors">
            Read the docs
          </a>
        </div>
        <code className={value}>--user-accent: {accent}</code>
      </div>
    </div>
  );
}
