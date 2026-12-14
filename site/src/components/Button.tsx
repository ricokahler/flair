import type { ComponentProps } from 'react';
import { css } from 'flair';
import { t } from '../theme';

const base = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${t.space.sm};
  border: 2px solid ${t.color.edge};
  border-radius: ${t.radius.md};
  font-weight: 700;
  line-height: 1.25;
  white-space: nowrap;
  text-decoration: none;
  cursor: pointer;
  transition:
    translate 140ms ease,
    box-shadow 140ms ease,
    background-color 140ms ease;

  /* Lift onto a flat shadow in the accent, and press back down. */
  &:hover:not(:disabled), &:focus-visible {
    box-shadow: 4px 4px 0 ${t.color.lift};
    translate: -2px -2px;
  }
  &:active:not(:disabled) { box-shadow: none; translate: 1px 1px; }
  &:focus-visible { outline: 2px solid ${t.color.edge}; outline-offset: 3px; }
  &:disabled { opacity: 0.5; cursor: not-allowed; }
`;

const variants = {
  solid: css`
    background: ${t.color.accent};
    color: ${t.color.onAccent};
    &:hover:not(:disabled) {
      background: ${t.color.accentHover};
      color: ${t.color.onAccentHover};
    }
  `,
  outline: css`
    background: ${t.color.surface};
    color: ${t.color.text};
    &:hover:not(:disabled) { background: ${t.color.accentSoft}; }
  `,
  ghost: css`
    border-color: transparent;
    background: transparent;
    color: ${t.color.accentText};
    &:hover:not(:disabled) { border-color: ${t.color.edge}; background: ${t.color.accentSoft}; }
  `,
};

const sizes = {
  sm: css`min-height: 36px; padding: ${t.space.xs} ${t.space.md}; font-size: ${t.fontSize.sm};`,
  md: css`min-height: 44px; padding: ${t.space.sm} ${t.space.lg}; font-size: ${t.fontSize.md};`,
  lg: css`min-height: 52px; padding: ${t.space.md} ${t.space.xl}; font-size: ${t.fontSize.md};`,
};

type Variant = keyof typeof variants;
type Size = keyof typeof sizes;

/** The classes of a button, for a link that looks like one. */
export const button = (variant: Variant = 'solid', size: Size = 'md') =>
  `${base} ${variants[variant]} ${sizes[size]}`;

export type ButtonProps = ComponentProps<'button'> & {
  variant?: Variant;
  size?: Size;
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
      className={`${button(variant, size)} ${className}`}
      {...props}
    />
  );
}
