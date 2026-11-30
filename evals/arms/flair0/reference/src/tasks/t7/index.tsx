import { createStyles, darken, readableColor, ThemeProvider } from 'flair';
import theme from '../../theme';

// The accent is the brand, so the green area's theme swaps the brand.
const greenTheme = {
  ...theme,
  colors: { ...theme.colors, brand: theme.colors.greenAccent },
};

const useStyles = createStyles(({ css, theme }) => ({
  root: css`
    margin-bottom: ${theme.space.md};
    padding: ${theme.space.md};
    border-radius: ${theme.radius.md};
    background: ${theme.soft(theme.colors.brand)};
    color: ${theme.colors.text};
  `,
  button: css`
    padding: ${theme.space.sm} ${theme.space.md};
    border: none;
    border-radius: ${theme.radius.md};
    background: ${theme.colors.brand};
    color: ${readableColor(theme.colors.brand)};
    font: inherit;

    &:hover {
      background: ${darken(theme.colors.brand, 0.08)};
    }
  `,
}));

function Promo({ place }: { place: string }) {
  const { Root, styles } = useStyles({});
  return (
    <Root data-testid={`promo-${place}`}>
      <p>Two months free when you pay yearly.</p>
      <button data-testid={`button-${place}`} className={styles.button}>
        Upgrade
      </button>
    </Root>
  );
}

export default function PromoCards() {
  return (
    <>
      <Promo place="default" />
      <ThemeProvider theme={greenTheme}>
        <section data-testid="green">
          <Promo place="green" />
        </section>
      </ThemeProvider>
    </>
  );
}
