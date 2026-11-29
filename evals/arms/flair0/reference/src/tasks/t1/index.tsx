import { createStyles } from 'flair';

const useStyles = createStyles(({ css, theme }) => ({
  root: css`
    width: 320px;
    padding: ${theme.space.lg};
    border-radius: ${theme.radius.md};
    background: ${theme.colors.surface};
    color: ${theme.colors.text};

    @media (max-width: 599.98px) {
      padding: ${theme.space.md};
    }
  `,
  title: css`
    margin: 0 0 ${theme.space.sm};
    font-weight: 600;
  `,
  price: css`
    font-size: 32px;
  `,
  note: css`
    color: ${theme.colors.muted};
    font-size: 14px;
  `,
  buy: css`
    padding: ${theme.space.sm} ${theme.space.md};
    border: none;
    border-radius: ${theme.radius.md};
    background: ${theme.colors.brand};
    color: ${theme.colors.onBrand};
    font: inherit;

    &:hover {
      background: ${theme.hover(theme.colors.brand)};
    }
    &:focus-visible {
      outline: 2px solid ${theme.colors.brand};
      outline-offset: 2px;
    }
  `,
}));

export default function PricingCard() {
  const { Root, styles } = useStyles({}, 'section');
  return (
    <Root data-testid="card">
      <h2 data-testid="title" className={styles.title}>
        Pro
      </h2>
      <p data-testid="price" className={styles.price}>
        $12
      </p>
      <p data-testid="note" className={styles.note}>
        Per month, billed yearly.
      </p>
      <button data-testid="buy" className={styles.buy}>
        Buy
      </button>
    </Root>
  );
}
