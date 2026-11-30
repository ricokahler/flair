import { css } from 'flair';
import { t } from '../theme';

// The wordmark: Pacifico in the accent. Its size comes from the parent.
const logo = css`
  display: inline-block;
  color: ${t.color.accent};
  font-family: ${t.font.script};
  font-weight: 400;
  line-height: 1;
  letter-spacing: 0.01em;
  text-decoration: none;
`;

export function Logo({ className = '' }: { className?: string }) {
  return <span className={`${logo} ${className}`}>flair</span>;
}
