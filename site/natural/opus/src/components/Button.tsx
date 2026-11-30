import type { ComponentProps } from 'react';
import { css } from 'flair';
import { t } from '../theme';

const base = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${t.space.sm};
  border: 1px solid transparent;
  border-radius: ${t.radius.md};
  font-weight: 600;
  line-height: 1.25;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;

  &:focus-visible { outline: 2px solid ${t.color.accent}; outline-offset: 2px; }
  &:disabled { opacity: 0.5; cursor: not-allowed; }
`;

const variants = {
  solid: css`
    background: ${t.color.accent};
    color: ${t.color.onAccent};
    &:hover:not(:disabled) { background: ${t.color.accentHover}; }
  `,
  outline: css`
    background: transparent;
    color: ${t.color.accentText};
    border-color: ${t.color.accent};
    &:hover:not(:disabled) { background: ${t.color.accentSoft}; }
  `,
  ghost: css`
    background: transparent;
    color: ${t.color.accentText};
    &:hover:not(:disabled) { background: ${t.color.accentSoft}; }
  `,
};

const sizes = {
  sm: css`padding: ${t.space.xs} ${t.space.md}; font-size: ${t.fontSize.sm};`,
  md: css`padding: ${t.space.sm} ${t.space.lg}; font-size: ${t.fontSize.md};`,
  lg: css`padding: ${t.space.md} ${t.space.xl}; font-size: ${t.fontSize.lg};`,
};

export type ButtonProps = ComponentProps<'button'> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
};

// `className` goes last: a class from the file that uses Button wins.
export function Button({
  variant = 'solid',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    />
  );
}
