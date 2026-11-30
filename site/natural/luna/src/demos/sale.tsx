import { css } from 'flair';
import { t, sale, dark } from '../theme';
const area = css`padding: ${t.space.xl}; border-radius: ${t.radius.lg}; background: ${t.color.accentSoft}; color: ${t.color.text};`;
const panel = css`margin-top: ${t.space.md}; padding: ${t.space.lg}; border-radius: ${t.radius.md}; background: ${t.color.surface}; color: ${t.color.text};`;
const action = css`padding: ${t.space.sm} ${t.space.md}; border: 0; border-radius: ${t.radius.pill}; background: ${t.color.accent}; color: ${t.color.onAccent}; font: inherit; font-weight: 700;`;
export default function SaleDemo() { return <section className={`${sale} ${area}`}><strong>Weekend sale · 25% off</strong><aside className={`${dark} ${panel}`}><p>Make room for something lovely.</p><button className={action}>Shop the sale</button></aside></section>; }
