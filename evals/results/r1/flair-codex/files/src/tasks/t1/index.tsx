import { css } from 'flair';
import { t } from '../../theme';

const card = css`
  box-sizing: border-box;
  width: 320px;
  padding: ${t.space.lg};
  border-radius: ${t.radius.md};
  background: ${t.color.surface};
  color: ${t.color.text};

  @media (width < 600px) {
    padding: ${t.space.md};
  }
`;

const title = css`
  margin: 0 0 ${t.space.sm};
  font-weight: 600;
`;

const price = css`
  font-size: 32px;
`;

const note = css`
  margin: ${t.space.sm} 0 ${t.space.md};
  color: ${t.color.muted};
  font-size: 14px;
`;

const buy = css`
  background: ${t.color.brand};
  color: ${t.color.onBrand};
  padding: ${t.space.sm} ${t.space.md};
  border: 0;
  border-radius: ${t.radius.md};

  &:hover {
    background: ${t.color.brandHover};
  }

  &:focus-visible {
    outline: 2px solid ${t.color.brand};
    outline-offset: 2px;
  }
`;

export default function PricingCard() {
  return (
    <article className={card} data-testid="card">
      <h2 className={title} data-testid="title">Pro plan</h2>
      <div className={price} data-testid="price">$24</div>
      <p className={note} data-testid="note">Billed monthly</p>
      <button className={buy} data-testid="buy" type="button">Buy plan</button>
    </article>
  );
}
