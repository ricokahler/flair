import { createStyles, ThemeProvider } from 'flair';
import { useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { ready } from '../../../shared/harness';
import { products, toggled, type Size } from '../../../shared/products';
import { Card } from './Card';
import { saleTheme, theme } from './theme';

const useStyles = createStyles(({ css, theme }) => ({
  root: css`
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: ${theme.space[4]};
    padding: ${theme.space[6]};
    background: ${theme.color.page};
    color: ${theme.color.text};
    font-family: ${theme.font.sans};
    font-size: ${theme.size.md};
    line-height: 1.5;
  `,
}));

// A component of its own, so that its styles see the ThemeProvider above it.
function Grid({ size }: { size: Size }) {
  const { Root } = useStyles({}, 'main');
  return (
    <Root>
      {products.map((product) =>
        product.sale ? (
          <ThemeProvider key={product.id} theme={saleTheme}>
            <Card product={product} size={size} />
          </ThemeProvider>
        ) : (
          <Card key={product.id} product={product} size={size} />
        ),
      )}
    </Root>
  );
}

export function App() {
  const [size, setSize] = useState<Size>('md');
  useLayoutEffect(() => ready(() => flushSync(() => setSize(toggled))), []);
  return (
    <ThemeProvider theme={theme}>
      <Grid size={size} />
    </ThemeProvider>
  );
}
