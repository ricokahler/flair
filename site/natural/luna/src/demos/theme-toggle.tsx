import { useState } from 'react';
import { css } from 'flair';
import { t, dark, light } from '../theme';
const controls = css`display: flex; gap: ${t.space.sm}; margin-bottom: ${t.space.md};`;
const toggle = css`padding: ${t.space.xs} ${t.space.md}; border: 1px solid ${t.color.border}; border-radius: ${t.radius.pill}; background: ${t.color.surface}; color: ${t.color.text}; font: inherit; cursor: pointer;`;
const frame = css`padding: ${t.space.lg}; border: 1px solid ${t.color.border}; border-radius: ${t.radius.lg}; background: ${t.color.surface}; color: ${t.color.text};`;
const title = css`margin: 0 0 ${t.space.xs};`;
const muted = css`margin: 0; color: ${t.color.muted};`;
export default function ThemeToggleDemo() {
 const [mode, setMode] = useState<'light' | 'dark' | 'system'>('system');
 return <div><div className={controls}>{(['light', 'dark', 'system'] as const).map(item => <button key={item} className={toggle} aria-pressed={mode === item} onClick={() => setMode(item)}>{item[0].toUpperCase() + item.slice(1)}</button>)}</div><section className={`${mode === 'dark' ? dark : mode === 'light' ? light : ''} ${frame}`}><h2 className={title}>A calmer inbox</h2><p className={muted}>A card that follows the selected scheme.</p></section></div>;
}
