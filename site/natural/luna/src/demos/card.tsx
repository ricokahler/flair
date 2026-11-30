import { css } from 'flair';
import { t } from '../theme';

const card = css`
  width: 260px; overflow: hidden; border: 1px solid ${t.color.border};
  border-radius: ${t.radius.lg}; background: ${t.color.surface}; color: ${t.color.text};
  box-shadow: ${t.shadow.card}; transition: border-color 180ms ease, transform 180ms ease;
  &:hover { border-color: ${t.color.accent}; transform: translateY(-3px); }
`;
const art = css`height: 148px; display: grid; place-items: center; background: ${t.color.accentSoft}; font-size: 64px;`;
const body = css`padding: ${t.space.lg};`;
const title = css`margin: 0 0 ${t.space.xs}; font-size: 20px;`;
const note = css`margin: 0 0 ${t.space.md}; color: ${t.color.muted}; font-size: 14px;`;
const price = css`font-size: 18px; font-weight: 700;`;
const button = css`
  width: 100%; margin-top: ${t.space.md}; padding: ${t.space.sm} ${t.space.md};
  border: 0; border-radius: ${t.radius.pill}; background: ${t.color.accent}; color: ${t.color.onAccent}; font: inherit; font-weight: 700; cursor: pointer;
  &:hover { background: ${t.color.accentHover}; }
`;

export default function CardDemo() {
  return <article className={card}><div className={art} aria-hidden="true">☕</div><div className={body}><h2 className={title}>Morning ritual</h2><p className={note}>Hand-thrown stoneware · 12 oz</p><span className={price}>$32</span><button className={button}>Add to bag</button></div></article>;
}
