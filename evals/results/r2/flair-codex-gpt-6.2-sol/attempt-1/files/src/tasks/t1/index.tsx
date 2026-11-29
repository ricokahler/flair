import { css } from 'flair';
import { t } from '../../theme';

const card = css`
  box-sizing: border-box;
  width: 320px;
  max-width: 100%;
  padding: ${t.space.lg};
  border-radius: ${t.radius.md};
  background: ${t.color.surface};
  color: ${t.color.text};

  @media (width < 600px) {
    padding: ${t.space.md};
  }
`;

const title = css`
  font-weight: 600;
  margin: 0 0 ${t.space.sm};
`;

const price = css`
  font-size: 32px;
  margin: 0;
`;

const note = css`
  color: ${t.color.muted};
  font-size: 14px;
  margin: ${t.space.sm} 0 ${t.space.md};
`;

const buy = css`
  background: ${t.color.brand};
  color: ${t.color.onBrand};
  padding: ${t.space.sm} ${t.space.md};
  border-radius: ${t.radius.md};
  border: 0;

  &:hover { background: ${t.color.brandHover}; }

  &:focus-visible {
    outline: 2px solid ${t.color.brand};
    outline-offset: 2px;
  }
`;

export default function PricingCard() {
  return (
    <section className={card} data-testid="card">
      <h2 className={title} data-testid="title">Pro</h2>
      <p className={price} data-testid="price">$19</p>
      <p className={note} data-testid="note">Billed monthly</p>
      <button className={buy} data-testid="buy" type="button">Buy now</button>
    </section>
  );
}
