import { css } from 'flair';
import type { ReactNode } from 'react';
import { t } from './theme';

css.global`
  body {
    margin: 0;
    font: 16px system-ui, sans-serif;
    background: ${t.color.surface};
    color: ${t.color.text};
  }

  button { font: inherit; }
`;

export function Root({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
