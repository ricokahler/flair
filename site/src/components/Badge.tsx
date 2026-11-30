import type { ReactNode } from 'react';
import { css } from 'flair';
import { t } from '../theme';

const badge = css`
  display: inline-flex;
  align-items: center;
  padding: 2px ${t.space.sm};
  border-radius: ${t.radius.full};
  background: ${t.color.accentSoft};
  color: ${t.color.accentText};
  font-size: ${t.fontSize.sm};
  font-weight: 600;
  line-height: 1.5;
`;

export function Badge({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return <span className={`${badge} ${className}`}>{children}</span>;
}
