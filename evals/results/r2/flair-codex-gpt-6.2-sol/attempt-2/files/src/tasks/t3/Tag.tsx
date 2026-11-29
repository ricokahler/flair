import { css } from 'flair';
import type { ReactNode } from 'react';
import { t } from '../../theme';

const tag = css`
  display: inline-block;
  padding: 4px ${t.space.sm};
  border-radius: ${t.radius.md};
  font-size: 14px;
  background: ${t.color.brand};
  color: ${t.color.onBrand};
`;

type TagProps = {
  children: ReactNode;
  className?: string;
  'data-testid'?: string;
};

export function Tag({ children, className, 'data-testid': testId }: TagProps) {
  return (
    <span className={className ? `${tag} ${className}` : tag} data-testid={testId}>
      {children}
    </span>
  );
}
