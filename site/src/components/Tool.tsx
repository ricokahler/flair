import type { ComponentProps, ReactNode } from 'react';
import { css, slotRecipe, type VariantProps } from 'flair';
import { t } from '../theme';

// A toolbar button in three parts. One call chooses a class for each part,
// so the icon, the label and the shortcut change size together.

const icon = css`
  display: grid;
  place-items: center;
  flex: none;
  border-radius: ${t.radius.sm};
  background: ${t.color.accentSoft};
  color: ${t.color.accentText};
  font-weight: 800;
  transition: background-color 140ms;
`;

const label = css`
  font-weight: 700;
  white-space: nowrap;
`;

const key = css`
  padding: 1px 5px;
  border: 1.5px solid ${t.color.border};
  border-radius: ${t.radius.sm};
  font-family: ${t.font.mono};
  font-size: 11px;
`;

// The root shows the native states. When its toolbar is narrow, a
// container query hides the label and the shortcut: the icon stays.
const root = css`
  display: inline-flex;
  align-items: center;
  gap: ${t.space.sm};
  border: 2px solid ${t.color.border};
  border-radius: ${t.radius.md};
  background: ${t.color.surface};
  color: ${t.color.text};
  cursor: pointer;
  transition: translate 140ms ease, box-shadow 140ms ease, border-color 140ms;

  &:hover { border-color: ${t.color.edge}; translate: -2px -2px; box-shadow: 3px 3px 0 ${t.color.lift}; }
  &:active { translate: 1px 1px; box-shadow: none; }
  &:focus-visible { outline: 3px solid ${t.color.edge}; outline-offset: 2px; }
  &[aria-pressed='true'] { border-color: ${t.color.edge}; }
  &[aria-pressed='true'] .${icon} { background: ${t.color.accent}; color: ${t.color.onAccent}; }

  @container tools (width < 420px) {
    & .${label}, & .${key} { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  }
`;

// Each size is an object of blocks per slot, declared at the top level.
const sm = {
  root: css`min-height: 36px; padding: 3px 8px 3px 3px; font-size: ${t.fontSize.sm};`,
  icon: css`width: 26px; height: 26px; font-size: 13px;`,
};
const md = {
  root: css`min-height: 44px; padding: 4px 12px 4px 4px;`,
  icon: css`width: 32px; height: 32px; font-size: 15px;`,
};
const lg = {
  root: css`min-height: 56px; padding: 6px 16px 6px 6px; font-size: ${t.fontSize.lg};`,
  icon: css`width: 42px; height: 42px; font-size: 19px;`,
};
const quiet = css`display: none;`;

export const tool = slotRecipe({
  slots: ['root', 'icon', 'label', 'key'],
  base: { root, icon, label, key },
  variants: { size: { sm, md, lg } },
  defaultVariants: { size: 'md' },
  compoundVariants: [
    // A large tool drops its shortcut: the label says enough.
    { when: { size: 'lg' }, className: { key: quiet } },
  ],
});

export type ToolProps = VariantProps<typeof tool> &
  ComponentProps<'button'> & { glyph: ReactNode; shortcut: string };

export function Tool({
  size,
  glyph,
  shortcut,
  children,
  className,
  ...props
}: ToolProps) {
  const parts = tool({ size, className });
  return (
    <button type="button" className={parts.root} {...props}>
      <span className={parts.icon} aria-hidden="true">
        {glyph}
      </span>
      <span className={parts.label}>{children}</span>
      <kbd className={parts.key}>{shortcut}</kbd>
    </button>
  );
}
