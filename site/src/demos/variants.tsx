import { Fragment, useState } from 'react';
import { css } from 'flair';
import { t } from '../theme';
import { Button } from '../components/Button';

const variants = ['solid', 'outline', 'ghost'] as const;
const sizes = ['sm', 'md', 'lg'] as const;

const grid = css`
  display: grid;
  grid-template-columns: auto repeat(3, max-content);
  align-items: center;
  justify-items: start;
  gap: ${t.space.lg} ${t.space.xl};
  overflow-x: auto;
`;

const label = css`
  font-family: ${t.font.mono};
  font-size: ${t.fontSize.xs};
  color: ${t.color.muted};
`;

export default function Variants() {
  const [choice, setChoice] = useState('');
  return (
    <div className={grid}>
      <span />
      {sizes.map((size) => (
        <span key={size} className={label}>
          {size}
        </span>
      ))}
      {variants.map((variant) => (
        <Fragment key={variant}>
          <span className={label}>{variant}</span>
          {sizes.map((size) => (
            <Button
              key={size}
              variant={variant}
              size={size}
              aria-label={variant + ' ' + size}
              aria-pressed={choice === variant + size}
              onClick={() => setChoice(variant + size)}
            >
              {choice === variant + size ? 'Picked' : 'Button'}
            </Button>
          ))}
        </Fragment>
      ))}
    </div>
  );
}
