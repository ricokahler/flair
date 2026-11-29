import { createStyles, ThemeProvider } from 'flair';
import type { ReactNode } from 'react';
import theme from './theme';

const useStyles = createStyles(({ css, theme }) => ({
  root: css`
    min-height: 100vh;
    color-scheme: light dark;
    background: ${theme.colors.surface};
    color: ${theme.colors.text};
    font-family: system-ui;
    font-size: 16px;
  `,
}));

function Page({ children }: { children: ReactNode }) {
  const { Root: Box } = useStyles({});
  return <Box>{children}</Box>;
}

export function Root({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider theme={theme}>
      <Page>{children}</Page>
    </ThemeProvider>
  );
}
