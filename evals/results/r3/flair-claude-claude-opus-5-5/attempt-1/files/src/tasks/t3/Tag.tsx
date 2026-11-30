import type { ComponentPropsWithoutRef } from 'react';
import { css } from 'flair';
import { t } from '../../theme';

const tag = css`
  display: inline-block;
  padding: 4px ${t.space.sm};
  border-radius: ${t.radius.md};
  font-size: 14px;
  background: ${t.color.accentSoft};
  color: ${t.color.text};
`;

export function Tag({ className, ...props }: ComponentPropsWithoutRef<'span'>) {
  return <span {...props} className={className ? `${tag} ${className}` : tag} />;
}
