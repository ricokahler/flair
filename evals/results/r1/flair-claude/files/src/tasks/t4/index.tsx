import type { CSSProperties } from 'react';
import { css } from 'flair';
import { t, swatch as swatchLayer } from '../../theme';
import { colors } from './data';

const list = css`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: ${t.space.md};
  padding: ${t.space.md};
`;

const track = css`
  width: 200px;
  height: 8px;
  overflow: hidden;
  border-radius: ${t.radius.md};
  background: ${t.color.muted};
`;

const fill = css`
  width: var(--progress);
  height: 100%;
  background: ${t.color.brand};
`;

function Progress({ value }: { value: number }) {
  const percent = Math.min(100, Math.max(0, value));
  return (
    <div data-testid={`track-${value}`} className={track}>
      <div
        data-testid={`fill-${value}`}
        className={fill}
        style={{ '--progress': `${percent}%` } as CSSProperties}
      />
    </div>
  );
}

// The swatch layer makes the color the brand here, so the background, the
// black-or-white text and the hover mix all come from the brand tokens.
const swatch = css`
  padding: ${t.space.sm} ${t.space.md};
  border-radius: ${t.radius.md};
  background: ${t.color.brand};
  color: ${t.color.onBrand};

  &:hover { background: ${t.color.brandHover}; }
`;

function Swatch({ color, testId }: { color: string; testId: string }) {
  return (
    <div
      data-testid={testId}
      className={`${swatchLayer} ${swatch}`}
      style={{ '--swatch-color': color } as CSSProperties}
    >
      {color}
    </div>
  );
}

export default function RuntimeValues() {
  return (
    <div className={list}>
      <Progress value={25} />
      <Progress value={50} />
      <Progress value={75} />
      {colors.map((color, i) => (
        <Swatch key={i} color={color} testId={`swatch-${i}`} />
      ))}
    </div>
  );
}
