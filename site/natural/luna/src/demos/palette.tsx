import { css } from 'flair';
import { t } from '../theme';
const grid = css`display: grid; grid-template-columns: repeat(3, minmax(110px, 1fr)); gap: ${t.space.md};`;
const swatch = css`min-height: 96px; padding: ${t.space.md}; border: 1px solid ${t.color.border}; border-radius: ${t.radius.md}; background: ${t.color.surface}; color: ${t.color.text};`;
const sample = css`height: 34px; margin-bottom: ${t.space.sm}; border-radius: ${t.radius.sm};`;
const label = css`font-size: 13px; font-weight: 650;`;
export default function PaletteDemo() {
  const colors = [
    ['surface', t.color.surface], ['raised', t.color.raised], ['text', t.color.text], ['muted', t.color.muted],
    ['border', t.color.border], ['accent', t.color.accent], ['accent hover', t.color.accentHover],
    ['accent soft', t.color.accentSoft], ['on accent', t.color.onAccent], ['danger', t.color.danger], ['success', t.color.success],
  ];
  return <div className={grid}>{colors.map(([name, value]) => <div className={swatch} key={name}><div className={sample} style={{ background: value as string }} /><div className={label}>{name}</div></div>)}</div>;
}
