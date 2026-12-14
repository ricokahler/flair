import { useState } from 'react';
import { css } from 'flair';
import { t } from '../theme';
import { Button } from '../components/Button';

// This file imports Button, so its styles come after Button's: `roomy` wins.
const roomy = css`padding: ${t.space.lg} ${t.space.xxl};`;

const row = css`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${t.space.md};
`;

export default function Override() {
  const [padding, setPadding] = useState('');
  const measure = (element: HTMLButtonElement) =>
    setPadding(getComputedStyle(element).padding);
  return (
    <div className={row}>
      <Button onClick={(e) => measure(e.currentTarget)}>Measure default</Button>
      <Button className={roomy} onClick={(e) => measure(e.currentTarget)}>
        Measure override
      </Button>
      <output>{padding && 'padding: ' + padding}</output>
    </div>
  );
}
