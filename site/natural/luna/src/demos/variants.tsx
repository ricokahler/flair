import { css } from 'flair';
import { t } from '../theme';
const base = css`border: 1px solid ${t.color.accent}; border-radius: ${t.radius.pill}; font: inherit; font-weight: 650; cursor: pointer;`;
const styles = {
 solid: css`background: ${t.color.accent}; color: ${t.color.onAccent}; &:hover { background: ${t.color.accentHover}; }`,
 outline: css`background: transparent; color: ${t.color.accent};`,
 ghost: css`border-color: transparent; background: ${t.color.accentSoft}; color: ${t.color.accent};`,
};
const sizes = { sm: css`padding: ${t.space.xs} ${t.space.sm}; font-size: 13px;`, md: css`padding: ${t.space.sm} ${t.space.md};`, lg: css`padding: ${t.space.md} ${t.space.lg}; font-size: 17px;` };
const grid = css`display: grid; grid-template-columns: repeat(3, 1fr); gap: ${t.space.md}; align-items: center;`;
const heading = css`color: ${t.color.muted}; font-size: 12px; text-transform: uppercase; letter-spacing: .08em;`;
function Button({ variant, size }: { variant: keyof typeof styles; size: keyof typeof sizes }) { return <button className={`${base} ${styles[variant]} ${sizes[size]}`}>{variant} · {size}</button>; }
export default function VariantsDemo() { return <div className={grid}><span className={heading}>Solid</span><span className={heading}>Outline</span><span className={heading}>Ghost</span>{(['sm', 'md', 'lg'] as const).flatMap(size => (['solid', 'outline', 'ghost'] as const).map(variant => <Button key={`${variant}-${size}`} variant={variant} size={size} />))}</div>; }
