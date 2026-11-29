import { css } from 'flair';
import type { CSSProperties } from 'react';
import { colors } from './data';
import { t } from '../../theme';

const track = css`width: 200px; height: 8px; background: ${t.color.muted};`;
const fill = css`height: 100%; width: var(--progress); background: ${t.color.brand};`;
const swatch = css`
  padding: ${t.space.sm};
  background: var(--swatch-color);
  color: contrast-color(var(--swatch-color));
  &:hover { background: color-mix(in oklch, var(--swatch-color), black 15%); }
`;

function Progress({ value }: { value: number }) {
  return <div className={track} data-testid={`track-${value}`}>
    <div className={fill} data-testid={`fill-${value}`} style={{ '--progress': `${value}%` } as CSSProperties} />
  </div>;
}

function Swatch({ color, index }: { color: string; index: number }) {
  return <div className={swatch} data-testid={`swatch-${index}`} style={{ '--swatch-color': color } as CSSProperties}>
    {color}
  </div>;
}

export default function RuntimeValues() {
  return <div>
    {[25, 50, 75].map((value) => <Progress key={value} value={value} />)}
    {colors.map((color, index) => <Swatch key={index} color={color} index={index} />)}
  </div>;
}
