import type { ComponentProps } from 'react';
import { css } from 'flair';
import { t } from '../theme';

const card = css`
  display: grid;
  gap: ${t.space.lg};
  padding: ${t.space.xl};
  background: ${t.color.raised};
  color: ${t.color.text};
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.lg};
  box-shadow: 0 8px 24px ${t.color.shadow};
`;

// `className` goes last: a class from the file that uses Card wins.
export function Card({ className = '', ...props }: ComponentProps<'section'>) {
  return <section className={`${card} ${className}`} {...props} />;
}
