import { useState } from 'react';
import { css } from 'flair';
import { t } from '../theme';
const wrap = css`display: grid; gap: ${t.space.md}; max-width: 440px; color: ${t.color.text};`;
const track = css`height: 12px; overflow: hidden; border-radius: ${t.radius.pill}; background: ${t.color.border};`;
const fill = css`height: 100%; width: var(--progress); border-radius: inherit; background: ${t.color.accent}; transition: width 180ms ease;`;
const slider = css`accent-color: ${t.color.accent}; width: 100%;`;
export default function ProgressDemo() { const [value, setValue] = useState(64); return <div className={wrap}><label htmlFor="progress-range">Your progress <strong>{value}%</strong></label><div className={track} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}><div className={fill} style={{ '--progress': `${value}%` } as React.CSSProperties} /></div><input id="progress-range" className={slider} type="range" min="0" max="100" value={value} onChange={e => setValue(Number(e.target.value))} /></div>; }
