import { css } from 'flair';
import { t } from '../theme';
const base = css`padding: ${t.space.sm} ${t.space.md}; border: 0; border-radius: ${t.radius.pill}; background: ${t.color.accent}; color: ${t.color.onAccent}; font: inherit; font-weight: 650;`;
const roomy = css`padding: ${t.space.md} ${t.space.xl};`;
const row = css`display: flex; gap: ${t.space.md}; align-items: center;`;
function Button({ className = '', children }: { className?: string; children: React.ReactNode }) { return <button className={`${base} ${className}`}>{children}</button>; }
export default function OverrideDemo() { return <div className={row}><Button>Default</Button><Button className={roomy}>Roomier</Button></div>; }
