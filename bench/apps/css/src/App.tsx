import { useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { ready } from '../../../shared/harness';
import { products, toggled, type Size } from '../../../shared/products';
import { Card } from './Card';

export function App() {
  const [size, setSize] = useState<Size>('md');
  useLayoutEffect(() => ready(() => flushSync(() => setSize(toggled))), []);
  return (
    <main className="grid">
      {products.map((product) => (
        <Card
          key={product.id}
          product={product}
          size={size}
          className={product.sale ? 'sale' : undefined}
        />
      ))}
    </main>
  );
}
