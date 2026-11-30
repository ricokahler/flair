import type { ReactNode } from 'react';
import { css } from 'flair';
import { t } from './theme';

css.global`
  body {
    margin: 0;
    font-family: system-ui, sans-serif;
    font-size: 16px;
    background: ${t.color.surface};
    color: ${t.color.text};
  }
`;

// Wraps every task: the place for a provider or global setup.
export function Root({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
