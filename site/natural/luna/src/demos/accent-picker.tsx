import { useState } from 'react';
import { css } from 'flair';
import { t, userAccent } from '../theme';
const colors = ['#6750e8', '#d43f83', '#087e8b', '#d07819', '#31734c'];
const wrap = css`display: grid; gap: ${t.space.lg}; max-width: 440px;`;
const choices = css`display: flex; gap: ${t.space.sm};`;
const chip = css`width: 38px; height: 38px; border: 2px solid ${t.color.surface}; outline: 1px solid ${t.color.border}; border-radius: ${t.radius.pill}; cursor: pointer;`;
const panel = css`padding: ${t.space.lg}; border: 1px solid ${t.color.border}; border-radius: ${t.radius.lg}; background: ${t.color.surface}; color: ${t.color.text}; display: flex; align-items: center; gap: ${t.space.md};`;
const button = css`padding: ${t.space.sm} ${t.space.md}; border: 0; border-radius: ${t.radius.pill}; background: ${t.color.accent}; color: ${t.color.onAccent}; font: inherit; cursor: pointer; &:hover { background: ${t.color.accentHover}; }`;
const badge = css`padding: ${t.space.xs} ${t.space.sm}; border-radius: ${t.radius.pill}; background: ${t.color.accentSoft}; color: ${t.color.accent}; font-size: 13px;`;
const link = css`color: ${t.color.accent}; font-weight: 650;`;
export default function AccentPickerDemo() {
 const [color, setColor] = useState(colors[0]);
 return <div className={wrap}><div className={choices}>{colors.map(c => <button key={c} aria-label={`Choose ${c}`} className={chip} style={{ background: c }} onClick={() => setColor(c)} />)}</div><section className={`${userAccent} ${panel}`} style={{ '--user-accent': color } as React.CSSProperties}><button className={button}>Continue</button><span className={badge}>New look</span><a href="#preview" className={link}>Learn more</a></section></div>;
}
