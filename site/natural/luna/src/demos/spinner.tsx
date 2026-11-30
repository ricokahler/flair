import { css } from 'flair';
import { t } from '../theme';
css.global`@keyframes flair-demo-spin { to { rotate: 1turn; } }`;
const spinner = css`width: 34px; height: 34px; border: 4px solid ${t.color.accentSoft}; border-top-color: ${t.color.accent}; border-radius: ${t.radius.pill}; animation: flair-demo-spin 800ms linear infinite;`;
const row = css`display: flex; gap: ${t.space.md}; align-items: center; color: ${t.color.muted};`;
export default function SpinnerDemo() { return <div className={row}><span className={spinner} role="status" aria-label="Loading" /><span>Finding your next favorite…</span></div>; }
