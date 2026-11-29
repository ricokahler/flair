import { css } from 'flair';
import { t } from '../../theme';

const card = css`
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
  margin: 0 0 ${t.space.sm};
  font-size: 32px;
`;

const note = css`
  margin: 0 0 ${t.space.md};
  color: ${t.color.muted};
  font-size: 14px;
`;

const buy = css`
  padding: ${t.space.sm} ${t.space.md};
  border: none;
  border-radius: ${t.radius.md};
  background: ${t.color.brand};
  color: ${t.color.onBrand};
  cursor: pointer;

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
    <section data-testid="card" className={card}>
      <h2 data-testid="title" className={title}>
        Pro
      </h2>
      <p data-testid="price" className={price}>
        $12/mo
      </p>
      <p data-testid="note" className={note}>
        Billed yearly. Cancel any time.
      </p>
      <button data-testid="buy" type="button" className={buy}>
        Buy now
      </button>
    </section>
  );
}
