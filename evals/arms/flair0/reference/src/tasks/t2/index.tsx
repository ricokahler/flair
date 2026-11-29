import { createStyles, ThemeProvider, type PropsFromStyles } from 'flair';
import type { ReactNode } from 'react';
import theme from '../../theme';

const saleTheme = {
  ...theme,
  colors: { ...theme.colors, brand: theme.colors.saleBrand },
};

const useButtonStyles = createStyles(({ css, theme }) => ({
  root: css`
    padding: ${theme.space.sm} ${theme.space.md};
    border: none;
    border-radius: ${theme.radius.md};
    background: ${theme.colors.brand};
    color: ${theme.colors.onBrand};
    font: inherit;

    &:hover {
      background: ${theme.hover(theme.colors.brand)};
    }
  `,
}));

interface ButtonProps extends PropsFromStyles<typeof useButtonStyles> {
  children: ReactNode;
}

function Button(props: ButtonProps) {
  const { Root, children, ...rest } = useButtonStyles(props, 'button');
  return <Root {...rest}>{children}</Root>;
}

const useStyles = createStyles(({ css, theme }) => ({
  root: css``,
  sale: css`
    display: grid;
    justify-items: start;
    gap: ${theme.space.md};
    padding: ${theme.space.md};
  `,
  panel: css`
    color-scheme: dark;
    padding: ${theme.space.md};
    background: ${theme.colors.surface};
    color: ${theme.colors.text};
  `,
}));

function SaleSection() {
  const { styles } = useStyles({});
  return (
    <section data-testid="sale" className={styles.sale}>
      <Button data-testid="btn-sale">Sale</Button>
      <div data-testid="dark-panel" className={styles.panel}>
        <Button data-testid="btn-nested">Nested</Button>
      </div>
    </section>
  );
}

export default function ThemedSubtree() {
  return (
    <>
      <Button data-testid="btn-default">Default</Button>
      <ThemeProvider theme={saleTheme}>
        <SaleSection />
      </ThemeProvider>
      <Button data-testid="btn-after">After</Button>
    </>
  );
}
