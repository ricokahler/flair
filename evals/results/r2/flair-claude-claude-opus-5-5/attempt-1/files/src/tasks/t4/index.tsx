import type { CSSProperties } from 'react';
import { css } from 'flair';
import { swatchTone, t } from '../../theme';
import { colors } from './data';

const track = css`
  width: 200px;
  height: 8px;
  margin-block: ${t.space.sm};
  border-radius: ${t.radius.md};
  overflow: hidden;
  background: ${t.color.track};
`;

const fill = css`
  width: var(--progress);
  height: 100%;
  background: ${t.color.brand};
`;

const swatch = css`
  padding: ${t.space.sm} ${t.space.md};
  margin-block: ${t.space.sm};
  border-radius: ${t.radius.md};
  background: ${t.color.brand};
  color: ${t.color.onBrand};

  &:hover {
    background: ${t.color.brandHover};
    color: ${t.color.onBrandHover};
  }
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

function Swatch({ color, testId }: { color: string; testId: string }) {
  return (
    <div
      data-testid={testId}
      className={`${swatchTone} ${swatch}`}
      style={{ '--swatch-color': color } as CSSProperties}
    >
      {color}
    </div>
  );
}

export default function RunTimeValues() {
  return (
    <>
      <Progress value={25} />
      <Progress value={50} />
      <Progress value={75} />
      {colors.map((color, i) => (
        <Swatch key={i} color={color} testId={`swatch-${i}`} />
      ))}
    </>
  );
}
