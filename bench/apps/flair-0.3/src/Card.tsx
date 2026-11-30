import { createStyles, type PropsFromStyles } from 'flair';
import { badges, type Product, type Size } from '../../../shared/products';

const useStyles = createStyles(({ css, theme }) => ({
  root: css`
    display: flex;
    flex-direction: column;
    border: 1px solid ${theme.color.line};
    border-radius: ${theme.radius.md};
    background: ${theme.color.surface};
    color: ${theme.color.text};
  `,
  rootMd: css`gap: ${theme.space[3]}; padding: ${theme.space[4]};`,
  rootSm: css`gap: ${theme.space[2]}; padding: ${theme.space[3]};`,
  media: css`
    aspect-ratio: 4 / 3;
    border-radius: ${theme.radius.sm};
    background: ${theme.color.brandSoft};
  `,
  title: css`
    margin: 0;
    font-weight: 600;
    line-height: 1.3;
  `,
  titleMd: css`font-size: ${theme.size.lg};`,
  titleSm: css`font-size: ${theme.size.md};`,
  badgeRow: css`
    display: flex;
    flex-wrap: wrap;
    gap: ${theme.space[1]};
  `,
  badge: css`
    padding: 2px ${theme.space[2]};
    border-radius: ${theme.radius.full};
    font-size: ${theme.size.sm};
    font-weight: 600;
  `,
  new: css`background: ${theme.color.new}; color: ${theme.color.newText};`,
  hot: css`background: ${theme.color.hot}; color: ${theme.color.hotText};`,
  low: css`background: ${theme.color.low}; color: ${theme.color.lowText};`,
  note: css`
    margin: 0;
    color: ${theme.color.muted};
    font-size: ${theme.size.sm};
  `,
  footer: css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: auto;
  `,
  price: css`
    margin: 0;
    color: ${theme.color.brand};
    font-weight: 700;
  `,
  button: css`
    border: 0;
    border-radius: ${theme.radius.sm};
    background: ${theme.color.brand};
    color: ${theme.color.onBrand};
    font: inherit;
    font-weight: 600;
    cursor: pointer;

    &:hover { background: ${theme.color.brandHover}; }
    &:focus-visible { outline: 2px solid ${theme.color.brand}; outline-offset: 2px; }
  `,
  buttonMd: css`padding: ${theme.space[2]} ${theme.space[3]};`,
  buttonSm: css`padding: ${theme.space[1]} ${theme.space[2]};`,
}));

interface Props extends PropsFromStyles<typeof useStyles> {
  product: Product;
  size: Size;
}

export function Card(props: Props) {
  const { Root, styles, product, size } = useStyles(props, 'article');
  const sm = size === 'sm';
  return (
    <Root className={sm ? styles.rootSm : styles.rootMd}>
      <div className={styles.media} />
      <h3 className={`${styles.title} ${sm ? styles.titleSm : styles.titleMd}`}>
        {product.name}
      </h3>
      <div className={styles.badgeRow}>
        {badges.map(({ tone, label }) => (
          <span key={tone} className={`${styles.badge} ${styles[tone]}`}>
            {label}
          </span>
        ))}
      </div>
      <p className={styles.note}>{product.note}</p>
      <div className={styles.footer}>
        <p className={styles.price}>{product.price}</p>
        <button
          type="button"
          className={`${styles.button} ${sm ? styles.buttonSm : styles.buttonMd}`}
        >
          Add to cart
        </button>
      </div>
    </Root>
  );
}
