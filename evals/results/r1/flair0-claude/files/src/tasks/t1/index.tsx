import { createStyles, type PropsFromStyles } from 'flair';

const useStyles = createStyles(({ css, theme }) => ({
  root: css`
    width: 320px;
    padding: ${theme.space.lg};
    border-radius: ${theme.radius.md};
    background-color: ${theme.colors.surface};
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
    background-color: ${theme.colors.brand};
    color: ${theme.colors.onBrand};
    cursor: pointer;

    &:hover {
      background-color: ${theme.colors.brandHover};
    }

    &:focus-visible {
      outline: 2px solid ${theme.colors.brand};
      outline-offset: 2px;
    }
  `,
}));

type Props = PropsFromStyles<typeof useStyles>;

export default function PricingCard(props: Props) {
  const { Root, styles } = useStyles(props, 'article');

  return (
    <Root data-testid="card">
      <h2 data-testid="title" className={styles.title}>
        Pro
      </h2>
      <div data-testid="price" className={styles.price}>
        $12 / month
      </div>
      <p data-testid="note" className={styles.note}>
        Billed yearly. Cancel any time.
      </p>
      <button type="button" data-testid="buy" className={styles.buy}>
        Buy Pro
      </button>
    </Root>
  );
}
