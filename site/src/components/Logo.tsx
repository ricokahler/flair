import type { ComponentProps } from 'react';
import { css } from 'flair';
import { t } from '../theme';

// The signature: "flair" in Pacifico, inked in the text color and stacked
// on a hard, offset copy in your color. Its size comes from the parent.
const logo = css`
  display: inline-block;
  color: ${t.color.text};
  font-family: ${t.font.script};
  font-weight: 400;
  line-height: 1;
  letter-spacing: 0.01em;
  text-decoration: none;
  text-shadow:
    0.035em 0.035em 0 ${t.color.logo},
    0.06em 0.06em 0 ${t.color.logo};
`;

export function Logo({ className = '', ...props }: ComponentProps<'span'>) {
  return (
    <span className={`${logo} ${className}`} {...props}>
      flair
    </span>
  );
}
