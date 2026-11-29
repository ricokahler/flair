import { ThemeProvider } from '@emotion/react';
import styled from '@emotion/styled';
import { useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { ready } from '../../../shared/harness';
import { products, toggled, type Size } from '../../../shared/products';
import { Card } from './Card';
import { saleTheme, theme } from './theme';

const Grid = styled.main`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: ${({ theme }) => theme.space[4]};
  padding: ${({ theme }) => theme.space[6]};
  background: ${({ theme }) => theme.color.page};
  color: ${({ theme }) => theme.color.text};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: ${({ theme }) => theme.size.md};
  line-height: 1.5;
`;

export function App() {
  const [size, setSize] = useState<Size>('md');
  useLayoutEffect(() => ready(() => flushSync(() => setSize(toggled))), []);
  return (
    <ThemeProvider theme={theme}>
      <Grid>
        {products.map((product) =>
          product.sale ? (
            <ThemeProvider key={product.id} theme={saleTheme}>
              <Card product={product} size={size} />
            </ThemeProvider>
          ) : (
            <Card key={product.id} product={product} size={size} />
          ),
        )}
      </Grid>
    </ThemeProvider>
  );
}
