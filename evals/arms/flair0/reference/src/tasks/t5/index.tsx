import { createStyles } from 'flair';
import { useState } from 'react';

const useStyles = createStyles(({ css, theme }) => ({
  root: css`
    min-height: 100vh;
    padding: ${theme.space.lg};
    box-sizing: border-box;
    background: ${theme.colors.surface};
    color: ${theme.colors.text};
  `,
  light: css`
    color-scheme: light;
  `,
  dark: css`
    color-scheme: dark;
  `,
  toggle: css`
    padding: ${theme.space.sm} ${theme.space.md};
    border: none;
    border-radius: ${theme.radius.md};
    background: ${theme.colors.brand};
    color: ${theme.colors.onBrand};
    font: inherit;
  `,
  muted: css`
    color: ${theme.colors.muted};
  `,
}));

type Scheme = 'light' | 'dark';

const system = (): Scheme =>
  matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

export default function DarkModeToggle() {
  const [scheme, setScheme] = useState<Scheme>();
  const { Root, styles } = useStyles({}, 'main');
  const flip = () =>
    setScheme((current) =>
      (current ?? system()) === 'dark' ? 'light' : 'dark',
    );
  return (
    <Root data-testid="page" className={scheme && styles[scheme]}>
      <button data-testid="toggle" className={styles.toggle} onClick={flip}>
        Toggle theme
      </button>
      <p data-testid="muted" className={styles.muted}>
        Follows the system until you toggle.
      </p>
    </Root>
  );
}
