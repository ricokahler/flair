import { css } from 'flair';
import { badges, type Product, type Size } from '../../../shared/products';
import { t } from './theme';

const card = css`
  display: flex;
  flex-direction: column;
  border: 1px solid ${t.color.line};
  border-radius: ${t.radius.md};
  background: ${t.color.surface};
  color: ${t.color.text};
`;

const cardSize = {
  md: css`gap: ${t.space[3]}; padding: ${t.space[4]};`,
  sm: css`gap: ${t.space[2]}; padding: ${t.space[3]};`,
};

const media = css`
  aspect-ratio: 4 / 3;
  border-radius: ${t.radius.sm};
  background: ${t.color.brandSoft};
`;

const title = css`
  margin: 0;
  font-weight: 600;
  line-height: 1.3;
`;

const titleSize = {
  md: css`font-size: ${t.size.lg};`,
  sm: css`font-size: ${t.size.md};`,
};

const badgeRow = css`
  display: flex;
  flex-wrap: wrap;
  gap: ${t.space[1]};
`;

const badge = css`
  padding: 2px ${t.space[2]};
  border-radius: ${t.radius.full};
  font-size: ${t.size.sm};
  font-weight: 600;
`;

const tones = {
  new: css`background: ${t.color.new}; color: ${t.color.newText};`,
  hot: css`background: ${t.color.hot}; color: ${t.color.hotText};`,
  low: css`background: ${t.color.low}; color: ${t.color.lowText};`,
};

const note = css`
  margin: 0;
  color: ${t.color.muted};
  font-size: ${t.size.sm};
`;

const footer = css`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: auto;
`;

const price = css`
  margin: 0;
  color: ${t.color.brand};
  font-weight: 700;
`;

const button = css`
  border: 0;
  border-radius: ${t.radius.sm};
  background: ${t.color.brand};
  color: ${t.color.onBrand};
  font: inherit;
  font-weight: 600;
  cursor: pointer;

  &:hover { background: ${t.color.brandHover}; }
  &:focus-visible { outline: 2px solid ${t.color.brand}; outline-offset: 2px; }
`;

const buttonSize = {
  md: css`padding: ${t.space[2]} ${t.space[3]};`,
  sm: css`padding: ${t.space[1]} ${t.space[2]};`,
};

type Props = { product: Product; size: Size; className?: string };

export function Card({ product, size, className }: Props) {
  return (
    <article className={`${card} ${cardSize[size]} ${className ?? ''}`}>
      <div className={media} />
      <h3 className={`${title} ${titleSize[size]}`}>{product.name}</h3>
      <div className={badgeRow}>
        {badges.map(({ tone, label }) => (
          <span key={tone} className={`${badge} ${tones[tone]}`}>
            {label}
          </span>
        ))}
      </div>
      <p className={note}>{product.note}</p>
      <div className={footer}>
        <p className={price}>{product.price}</p>
        <button type="button" className={`${button} ${buttonSize[size]}`}>
          Add to cart
        </button>
      </div>
    </article>
  );
}
