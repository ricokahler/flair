import { createStyles } from 'flair';
import type { CSSProperties } from 'react';
import { colors } from './data';

const useStyles = createStyles(({ css, theme }) => ({
  track: css`
    width: 200px;
    height: 8px;
    margin-bottom: ${theme.space.sm};
    border-radius: ${theme.radius.md};
    background: ${theme.colors.muted};
    overflow: hidden;
  `,
  fill: css`
    height: 100%;
    background: ${theme.colors.brand};
  `,
  swatch: css`
    padding: ${theme.space.md};
    background: var(--swatch);
    color: contrast-color(var(--swatch));

    &:hover {
      background: ${theme.hover('var(--swatch)')};
    }
  `,
}));

function Progress({ value }: { value: number }) {
  const { styles } = useStyles({});
  return (
    <div data-testid={`track-${value}`} className={styles.track}>
      <div
        data-testid={`fill-${value}`}
        className={styles.fill}
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

// `color` stays out of useStyles: flair 0.3 would parse it with color2k, which
// cannot read every CSS color.
function Swatch({ color, index }: { color: string; index: number }) {
  const { styles } = useStyles({});
  return (
    <div
      data-testid={`swatch-${index}`}
      className={styles.swatch}
      style={{ '--swatch': color } as CSSProperties}
    >
      {color}
    </div>
  );
}

export default function RunTimeValues() {
  return (
    <>
      {[25, 50, 75].map((value) => (
        <Progress key={value} value={value} />
      ))}
      {colors.map((color, index) => (
        <Swatch key={index} color={color} index={index} />
      ))}
    </>
  );
}
