import { css } from 'flair';
import type { CSSProperties } from 'react';
import { branded, t } from '../../theme';
import { colors } from './data';

const track = css`
  width: 200px;
  height: 8px;
  margin-bottom: ${t.space.sm};
  border-radius: ${t.radius.md};
  background: ${t.color.muted};
  overflow: hidden;
`;

const fill = css`
  width: var(--value);
  height: 100%;
  background: ${t.color.brand};
`;

const swatch = css`
  padding: ${t.space.md};
  background: ${t.color.brand};
  color: contrast-color(${t.color.brand});

  &:hover { background: ${t.color.brandHover}; }
`;

function Progress({ value }: { value: number }) {
  return (
    <div data-testid={`track-${value}`} className={track}>
      <div
        data-testid={`fill-${value}`}
        className={fill}
        style={{ '--value': `${value}%` } as CSSProperties}
      />
    </div>
  );
}

function Swatch({ color, index }: { color: string; index: number }) {
  return (
    <div
      data-testid={`swatch-${index}`}
      className={`${branded} ${swatch}`}
      style={{ '--user-brand': color } as CSSProperties}
    >
      {color}
    </div>
  );
}

export default function RunTimeValues() {
  return (
    <>
      {[25, 50, 75].map((value) => (
        <Progress key={value} value={value} />
      ))}
      {colors.map((color, index) => (
        <Swatch key={index} color={color} index={index} />
      ))}
    </>
  );
}
