import { css } from 'flair';
import type { CSSProperties } from 'react';
import { branded, t } from '../../theme';
import { colors } from './data';

const layout = css`
  display: grid;
  justify-items: start;
  gap: ${t.space.lg};
  padding: ${t.space.md};
`;

const group = css`
  display: grid;
  gap: ${t.space.sm};
`;

const track = css`
  width: 200px;
  height: ${t.space.sm};
  overflow: hidden;
  border-radius: ${t.radius.md};
  background: ${t.color.mutedSurface};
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
  color: ${t.color.swatchText};

  &:hover {
    background: ${t.color.brandHover};
  }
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
      className={`${swatch} ${branded}`}
      data-testid={`swatch-${index}`}
      style={{ '--user-brand': color } as CSSProperties}
    >
      {color}
    </div>
  );
}

export default function RuntimeValues() {
  return (
    <div className={layout}>
      <div className={group}>
        {[25, 50, 75].map((value) => <Progress key={value} value={value} />)}
      </div>
      <div className={group}>
        {colors.map((color, index) => <Swatch key={index} color={color} index={index} />)}
      </div>
    </div>
  );
}
