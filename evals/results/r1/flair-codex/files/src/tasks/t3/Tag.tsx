import { css } from 'flair';
import type { ComponentPropsWithoutRef } from 'react';
import { t } from '../../theme';

const tag = css`
  display: inline-block;
  padding: 4px ${t.space.sm};
  border-radius: ${t.radius.md};
  background: ${t.color.mutedSurface};
  color: ${t.color.text};
  font-size: 14px;
`;

export function Tag({ className, ...props }: ComponentPropsWithoutRef<'span'>) {
  return <span {...props} className={className ? `${tag} ${className}` : tag} />;
}
