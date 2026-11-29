import { useState } from 'react';
import { createStyles, useTheme, type PropsFromStyles } from 'flair';
import { ThemeScope } from '../../root';
import type { Scheme } from '../../theme';

const useStyles = createStyles(({ css, theme }) => ({
  root: css`
    box-sizing: border-box;
    min-height: 100vh;
    padding: ${theme.space.lg};
    background-color: ${theme.colors.surface};
    color: ${theme.colors.text};
  `,
  toggle: css`
    padding: ${theme.space.sm} ${theme.space.md};
    border: none;
    border-radius: ${theme.radius.md};
    background-color: ${theme.colors.brand};
    color: ${theme.colors.onBrand};
    cursor: pointer;

    &:hover {
      background-color: ${theme.colors.brandHover};
    }

    &:focus-visible {
      outline: 2px solid ${theme.colors.brand};
      outline-offset: 2px;
    }
  `,
  muted: css`
    color: ${theme.colors.muted};
  `,
}));

interface PageProps extends PropsFromStyles<typeof useStyles> {
  scheme: Scheme;
  onToggle: () => void;
}

function Page(props: PageProps) {
  const { Root, styles, scheme, onToggle } = useStyles(props, 'main');
  const next = scheme === 'dark' ? 'light' : 'dark';

  return (
    <Root data-testid="page">
      <button
        type="button"
        data-testid="toggle"
        className={styles.toggle}
        onClick={onToggle}
      >
        Switch to {next} mode
      </button>
      <p data-testid="muted" className={styles.muted}>
        Showing the {scheme} theme.
      </p>
    </Root>
  );
}

export default function DarkModeToggle() {
  // Root's theme follows the system, so its scheme is the system's.
  const system = useTheme().scheme;
  // null follows the system; a scheme overrides it until the next click.
  const [override, setOverride] = useState<Scheme | null>(null);
  const scheme = override ?? system;

  return (
    <ThemeScope scheme={scheme}>
      <Page
        scheme={scheme}
        onToggle={() => setOverride(scheme === 'dark' ? 'light' : 'dark')}
      />
    </ThemeScope>
  );
}
