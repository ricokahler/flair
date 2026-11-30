import { css } from 'flair';
import { t } from '../../theme';

const card = css`
  box-sizing: border-box;
  width: 320px;
  padding: ${t.space.lg};
  border-radius: ${t.radius.md};
  background: ${t.color.surface};
  color: ${t.color.text};

  @media (width < 600px) { padding: ${t.space.md}; }
`;

const title = css`
  margin: 0 0 ${t.space.sm};
  font-weight: 600;
`;

const price = css`
  margin: 0;
  font-size: 32px;
`;

const note = css`
  margin: ${t.space.sm} 0 ${t.space.md};
  font-size: 14px;
  color: ${t.color.muted};
`;

const buy = css`
  padding: ${t.space.sm} ${t.space.md};
  border: none;
  border-radius: ${t.radius.md};
  background: ${t.color.brand};
  color: ${t.color.onBrand};
  cursor: pointer;

  &:hover { background: ${t.color.brandHover}; }
  &:focus-visible { outline: 2px solid ${t.color.brand}; outline-offset: 2px; }
`;

export default function PricingCard() {
  return (
    <section data-testid="card" className={card}>
      <h2 data-testid="title" className={title}>Pro</h2>
      <p data-testid="price" className={price}>$12/mo</p>
      <p data-testid="note" className={note}>Billed yearly. Cancel any time.</p>
      <button type="button" data-testid="buy" className={buy}>Buy Pro</button>
    </section>
  );
}
