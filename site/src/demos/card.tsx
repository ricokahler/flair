import { useState } from 'react';
import { css, mix } from 'flair';
import { t } from '../theme';
import { Button } from '../components/Button';

const card = css`
  display: flex;
  flex-direction: column;
  width: 280px;
  overflow: hidden;
  background: ${t.color.raised};
  color: ${t.color.text};
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.lg};
  box-shadow: 0 8px 24px ${t.color.shadow};
  transition: border-color 150ms ease;

  &:hover { border-color: ${t.color.accent}; }
`;

const image = css`
  display: grid;
  place-items: center;
  aspect-ratio: 4 / 3;
  background: linear-gradient(135deg, ${t.color.accentSoft}, ${mix(t.color.accent, t.color.raised, 0.6)});
`;

const icon = css`
  width: 72px;
  height: 72px;
  color: ${t.color.accent};
`;

const body = css`
  display: grid;
  gap: ${t.space.xs};
  padding: ${t.space.lg};
`;

const heading = css`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: ${t.space.sm};
`;

const title = css`font-size: ${t.fontSize.lg}; font-weight: 600;`;
const price = css`font-weight: 700; font-variant-numeric: tabular-nums;`;
const note = css`color: ${t.color.muted}; font-size: ${t.fontSize.sm};`;
const action = css`width: 100%; margin-top: ${t.space.md};`;

export default function ProductCard() {
  const [added, setAdded] = useState(false);
  return (
    <article className={card}>
      <div className={image}>
        <svg
          className={icon}
          viewBox="0 0 64 64"
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M14 24h30v18a10 10 0 0 1-10 10H24a10 10 0 0 1-10-10z" />
          <path d="M44 29h3a6 6 0 0 1 0 12h-3" />
          <path d="M22 10c0 3-3 4-3 7M30 10c0 3-3 4-3 7M38 10c0 3-3 4-3 7" />
        </svg>
      </div>
      <div className={body}>
        <div className={heading}>
          <h3 className={title}>Stoneware mug</h3>
          <span className={price}>$24</span>
        </div>
        <p className={note}>350 ml, glazed by hand. Ships in 2 days.</p>
        <Button className={action} onClick={() => setAdded(!added)}>
          {added ? 'Remove from cart' : 'Add to cart'}
        </Button>
      </div>
    </article>
  );
}
