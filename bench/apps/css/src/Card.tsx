import { badges, type Product, type Size } from '../../../shared/products';

type Props = { product: Product; size: Size; className?: string };

export function Card({ product, size, className }: Props) {
  return (
    <article className={`card card-${size} ${className ?? ''}`}>
      <div className="media" />
      <h3 className={`title title-${size}`}>{product.name}</h3>
      <div className="badge-row">
        {badges.map(({ tone, label }) => (
          <span key={tone} className={`badge badge-${tone}`}>
            {label}
          </span>
        ))}
      </div>
      <p className="note">{product.note}</p>
      <div className="footer">
        <p className="price">{product.price}</p>
        <button type="button" className={`button button-${size}`}>
          Add to cart
        </button>
      </div>
    </article>
  );
}
