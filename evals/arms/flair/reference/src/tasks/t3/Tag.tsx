import { css } from 'flair';
import type { ComponentProps } from 'react';
import { t } from '../../theme';

const tag = css`
  display: inline-block;
  padding: 4px ${t.space.sm};
  border-radius: ${t.radius.md};
  background: ${t.color.brand};
  color: ${t.color.onBrand};
  font-size: 14px;
`;

export function Tag({ className = '', ...props }: ComponentProps<'span'>) {
  return <span {...props} className={`${tag} ${className}`} />;
}
