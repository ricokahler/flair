import type { ReactNode } from 'react';
import { css } from 'flair';
import { t } from '../../theme';

const tag = css`
  display: inline-block;
  padding: 4px ${t.space.sm};
  border-radius: ${t.radius.md};
  font-size: 14px;
`;

export function Tag({ children, className, testId }: { children: ReactNode; className?: string; testId?: string }) {
  return <span className={`${tag}${className ? ` ${className}` : ''}`} data-testid={testId}>{children}</span>;
}
