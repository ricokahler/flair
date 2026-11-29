import { useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { ColorContextProvider, ThemeProvider, useTheme } from 'flair';
import { createTheme, type Scheme, type Theme } from './theme';

const darkQuery = '(prefers-color-scheme: dark)';

function subscribeToScheme(onChange: () => void) {
  const list = window.matchMedia(darkQuery);
  list.addEventListener('change', onChange);
  return () => list.removeEventListener('change', onChange);
}

function prefersDark() {
  return window.matchMedia(darkQuery).matches;
}

/** The scheme the system prefers, kept current when it changes. */
function useSystemScheme(): Scheme {
  return useSyncExternalStore(subscribeToScheme, prefersDark) ? 'dark' : 'light';
}

/** Provides a theme and the matching flair color context to a subtree. */
function Provide({ theme, children }: { theme: Theme; children: ReactNode }) {
  return (
    <ThemeProvider theme={theme}>
      <ColorContextProvider
        color={theme.colors.brand}
        surface={theme.colors.surface}
      >
        {children}
      </ColorContextProvider>
    </ThemeProvider>
  );
}

interface ThemeScopeProps {
  /** Forces a color scheme for the subtree; inherits the current one if unset. */
  scheme?: Scheme;
  /** Replaces the brand for the subtree; brand-hover follows it. */
  brand?: string;
  children: ReactNode;
}

/** Re-themes a subtree: a different scheme, a different brand, or both. */
export function ThemeScope({ scheme, brand, children }: ThemeScopeProps) {
  const current = useTheme();
  const nextScheme = scheme ?? current.scheme;
  const nextBrand = brand ?? current.colors.brand;
  const theme = useMemo(
    () => createTheme(nextScheme, nextBrand),
    [nextScheme, nextBrand],
  );
  return <Provide theme={theme}>{children}</Provide>;
}

function globalCss(theme: Theme) {
  return `
html {
  font-family: ${theme.font.family};
  font-size: ${theme.font.size};
}
body {
  margin: 0;
  background-color: ${theme.colors.surface};
  color: ${theme.colors.text};
}
button {
  font: inherit;
}
`;
}

// Wraps every task: the place for a provider or global setup.
export function Root({ children }: { children: ReactNode }) {
  const scheme = useSystemScheme();
  const theme = useMemo(() => createTheme(scheme), [scheme]);
  return (
    <Provide theme={theme}>
      <style>{globalCss(theme)}</style>
      {children}
    </Provide>
  );
}
