import { css } from 'flair';
import type { ReactNode } from 'react';
import { t } from './theme';

css.global`
  body {
    margin: 0;
    background: ${t.color.surface};
    color: ${t.color.text};
    font-family: system-ui;
    font-size: 16px;
  }

  button { font: inherit; }
`;

export function Root({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
