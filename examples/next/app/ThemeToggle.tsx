'use client';

import { css } from 'flair';
import { dark, light, t } from './theme';

const toggle = css`
  display: inline-flex;
  align-items: center;
  gap: ${t.space[2]};
  padding: ${t.space[2]} ${t.space[4]};
  border: 1px solid ${t.color.line};
  border-radius: ${t.radius.full};
  background: ${t.color.surface};
  color: ${t.color.text};
  font: inherit;
  font-size: ${t.size.sm};
  font-weight: 500;
  cursor: pointer;

  &:hover { border-color: ${t.color.muted}; }
`;

// The page follows the system until the first click, which puts `dark` or
// `light` on <html>: whichever the page is not showing.
const flip = () => {
  const html = document.documentElement;
  const isDark =
    html.classList.contains(dark) ||
    (!html.classList.contains(light) &&
      matchMedia('(prefers-color-scheme: dark)').matches);
  html.classList.toggle(dark, !isDark);
  html.classList.toggle(light, isDark);
};

export function ThemeToggle() {
  return (
    <button
      type="button"
      className={toggle}
      onClick={flip}
      data-testid="toggle"
    >
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <circle
          cx="8"
          cy="8"
          r="6.25"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path d="M8 1.75a6.25 6.25 0 0 1 0 12.5z" fill="currentColor" />
      </svg>
      Theme
    </button>
  );
}
