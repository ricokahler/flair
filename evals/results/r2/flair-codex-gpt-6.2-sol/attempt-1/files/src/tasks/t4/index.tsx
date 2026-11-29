import { css } from 'flair';
import type { CSSProperties } from 'react';
import { branded, t } from '../../theme';
import { colors } from './data';

const examples = css`
  display: grid;
  justify-items: start;
  gap: ${t.space.sm};
`;

const track = css`
  width: 200px;
  height: ${t.space.sm};
  background: ${t.color.muted};
`;

const fill = css`
  width: var(--progress);
  height: 100%;
  background: ${t.color.brand};
`;

const swatch = css`
  padding: ${t.space.sm} ${t.space.md};
  border-radius: ${t.radius.md};
  background: ${t.color.brand};
  color: ${t.color.contrastOnBrand};

  &:hover { background: ${t.color.brandHover}; }
`;

function Progress({ value }: { value: number }) {
  return (
    <div
      className={track}
      data-testid={`track-${value}`}
      role="progressbar"
      aria-label="Progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
    >
      <div
        className={fill}
        data-testid={`fill-${value}`}
        style={{ '--progress': `${value}%` } as CSSProperties}
      />
    </div>
  );
}

function Swatch({ color, index }: { color: string; index: number }) {
  return (
    <div
      className={`${branded} ${swatch}`}
      data-testid={`swatch-${index}`}
      style={{ '--user-brand': color } as CSSProperties}
    >
      {color}
    </div>
  );
}

export default function RuntimeStyles() {
  return (
    <div className={examples}>
      <Progress value={25} />
      <Progress value={50} />
      <Progress value={75} />
      {colors.map((color, index) => (
        <Swatch key={index} color={color} index={index} />
      ))}
    </div>
  );
}
