import type { ReactNode } from 'react';
import { css } from 'flair';
import { t } from './theme';

css.global`
  *, *::before, *::after { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: system-ui;
    font-size: 16px;
    background: ${t.color.surface};
    color: ${t.color.text};
  }
  button { font: inherit; }
`;

// Wraps every task: the place for a provider or global setup.
export function Root({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
