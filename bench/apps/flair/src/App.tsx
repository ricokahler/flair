import { css } from 'flair';
import { useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { ready } from '../../../shared/harness';
import { products, toggled, type Size } from '../../../shared/products';
import { Card } from './Card';
import { sale, t } from './theme';

const grid = css`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: ${t.space[4]};
  padding: ${t.space[6]};
  background: ${t.color.page};
  color: ${t.color.text};
  font-family: ${t.font.sans};
  font-size: ${t.size.md};
  line-height: 1.5;
`;

export function App() {
  const [size, setSize] = useState<Size>('md');
  useLayoutEffect(() => ready(() => flushSync(() => setSize(toggled))), []);
  return (
    <main className={grid}>
      {products.map((product) => (
        <Card
          key={product.id}
          product={product}
          size={size}
          className={product.sale ? sale : undefined}
        />
      ))}
    </main>
  );
}
