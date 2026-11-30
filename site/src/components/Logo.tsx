import type { ComponentProps } from 'react';
import { css } from 'flair';
import { t } from '../theme';

// The wordmark: Pacifico in the logo color. Its size comes from the parent.
const logo = css`
  display: inline-block;
  color: ${t.color.logo};
  font-family: ${t.font.script};
  font-weight: 400;
  line-height: 1;
  letter-spacing: 0.01em;
  text-decoration: none;
`;

export function Logo({ className = '', ...props }: ComponentProps<'span'>) {
  return (
    <span className={`${logo} ${className}`} {...props}>
      flair
    </span>
  );
}
