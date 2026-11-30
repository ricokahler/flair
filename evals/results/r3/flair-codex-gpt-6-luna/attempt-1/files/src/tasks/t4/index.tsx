import { css } from 'flair';
import type { CSSProperties } from 'react';
import { colors } from './data';
import { t } from '../../theme';

const track = css`width: 200px; height: 8px; background: ${t.color.muted};`;
const fill = css`height: 100%; background: ${t.color.brand};`;
const runtimeBrand = t.layer('runtime-brand', { color: { brand: 'var(--swatch-color)' } });
const swatch = css`
  display: inline-block;
  padding: ${t.space.sm};
  background: ${t.color.brand};
  color: ${t.color.onBrand};
  &:hover { background: ${t.color.brandHover}; }
`;

function Progress({ value }: { value: number }) {
  return <div className={track} data-testid={`track-${value}`}>
    <div className={fill} data-testid={`fill-${value}`} style={{ width: `${value}%` }} />
  </div>;
}

function Swatch({ color, index }: { color: string; index: number }) {
  const style = { '--swatch-color': color } as CSSProperties;
  return <div className={`${runtimeBrand} ${swatch}`} style={style} data-testid={`swatch-${index}`}>{color}</div>;
}

export default function RuntimeValues() {
  return <div>
    <Progress value={25} /><Progress value={50} /><Progress value={75} />
    {colors.map((color, index) => <Swatch key={index} color={color} index={index} />)}
  </div>;
}
