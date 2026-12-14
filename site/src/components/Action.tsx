import type { ComponentProps } from 'react';
import { css, recipe, type VariantProps } from 'flair';
import { sale, t } from '../theme';

// A tone is a layer: it changes the accent, and every color derived from it
// follows, so each fill reads in each tone and the check proves it.
const mono = t.layer('mono', { color: { accent: '{color.text}' } });

const base = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${t.space.sm};
  border: 2px solid transparent;
  border-radius: ${t.radius.md};
  font-weight: 750;
  line-height: 1.2;
  white-space: nowrap;
  cursor: pointer;
  transition: translate 140ms ease, box-shadow 140ms ease, background-color 140ms ease;

  /* Interaction states keep their CSS names. */
  &:hover:not(:disabled) { translate: -2px -2px; box-shadow: 4px 4px 0 ${t.color.edge}; }
  &:active:not(:disabled) { translate: 1px 1px; box-shadow: none; }
  &:focus-visible { outline: 3px solid ${t.color.edge}; outline-offset: 3px; }
  &[aria-pressed='true'] { box-shadow: inset 0 0 0 2px ${t.color.edge}; }
  &:disabled { opacity: 0.45; cursor: not-allowed; }

  /* A finger gets a 44px target, whatever the size. */
  @media (pointer: coarse) { min-height: 44px; }
`;

const fill = {
  solid: css`
    background: ${t.color.accent};
    color: ${t.color.onAccent};
    &:hover:not(:disabled) {
      background: ${t.color.accentHover};
      color: ${t.color.onAccentHover};
    }
  `,
  soft: css`
    background: ${t.color.accentSoft};
    color: ${t.color.accentText};
  `,
  outline: css`
    border-color: ${t.color.accent};
    background: ${t.color.surface};
    color: ${t.color.accentText};
    &:hover:not(:disabled) { background: ${t.color.accentSoft}; }
  `,
};

const size = {
  sm: css`padding: 6px ${t.space.md}; font-size: ${t.fontSize.sm};`,
  md: css`padding: 10px ${t.space.lg}; font-size: ${t.fontSize.md};`,
  lg: css`padding: 14px ${t.space.xl}; font-size: ${t.fontSize.lg};`,
};

const block = { true: css`width: 100%;` };

// Large and solid: it sits lifted even before the pointer arrives.
const raised = css`box-shadow: 4px 4px 0 ${t.color.edge};`;

export const action = recipe({
  base,
  variants: { tone: { brand: '', sale, mono }, fill, size, block },
  defaultVariants: { tone: 'brand', fill: 'solid', size: 'md' },
  compoundVariants: [
    { when: { fill: 'solid', size: 'lg' }, className: raised },
  ],
});

export type ActionProps = VariantProps<typeof action> &
  ComponentProps<'button'>;

// The caller's className goes last, so it wins.
export function Action({
  tone,
  fill: f,
  size: s,
  block: b,
  className,
  ...props
}: ActionProps) {
  return (
    <button
      type="button"
      className={action({ tone, fill: f, size: s, block: b, className })}
      {...props}
    />
  );
}
