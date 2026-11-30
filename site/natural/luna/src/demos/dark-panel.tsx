import { css } from 'flair';
import { t, dark } from '../theme';
const section = css`padding: ${t.space.xl}; border-radius: ${t.radius.lg}; background: ${t.color.raised}; color: ${t.color.text};`;
const panel = css`margin-top: ${t.space.md}; padding: ${t.space.lg}; border-radius: ${t.radius.md}; background: ${t.color.surface}; color: ${t.color.text};`;
const muted = css`color: ${t.color.muted}; margin-bottom: 0;`;
export default function DarkPanelDemo() { return <section className={`${section} light`}><strong>Light section</strong><aside className={`${dark} ${panel}`}><strong>Always dark panel</strong><p className={muted}>This panel keeps its dark colors inside any system scheme.</p></aside></section>; }
