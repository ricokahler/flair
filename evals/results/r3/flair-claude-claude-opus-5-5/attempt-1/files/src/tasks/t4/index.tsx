import type { ComponentPropsWithoutRef, CSSProperties } from 'react';
import { css } from 'flair';
import { t, swatch } from '../../theme';
import { colors } from './data';

const list = css`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: ${t.space.md};
`;

const track = css`
  width: 200px;
  height: 8px;
  overflow: hidden;
  border-radius: ${t.radius.md};
  background: ${t.color.subtle};
`;

const fill = css`
  width: var(--progress);
  height: 100%;
  background: ${t.color.brand};
`;

const row = css`
  display: flex;
  gap: ${t.space.sm};
`;

const box = css`
  padding: ${t.space.md};
  border-radius: ${t.radius.md};
  background: ${t.color.brand};
  color: ${t.color.onBrand};

  &:hover { background: ${t.color.brandHover}; }
`;

function Progress({ value }: { value: number }) {
  const percent = Math.min(100, Math.max(0, value));
  return (
    <div
      data-testid={`track-${value}`}
      className={track}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <div
        data-testid={`fill-${value}`}
        className={fill}
        style={{ '--progress': `${percent}%` } as CSSProperties}
      />
    </div>
  );
}

type SwatchProps = Omit<ComponentPropsWithoutRef<'div'>, 'color'> & { color: string };

function Swatch({ color, ...props }: SwatchProps) {
  return (
    <div
      {...props}
      className={`${swatch} ${box}`}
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
      <div className={row}>
        {colors.map((color, i) => (
          <Swatch key={i} data-testid={`swatch-${i}`} color={color} />
        ))}
      </div>
    </div>
  );
}
