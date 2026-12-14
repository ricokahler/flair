import { useEffect, useRef, useState } from 'react';
import { css } from 'flair';
import { t } from '../theme';

const copy = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 72px;
  min-height: 36px;
  padding: 0 12px;
  border: 2px solid ${t.color.edge};
  border-radius: ${t.radius.md};
  background: ${t.color.surface};
  color: ${t.color.text};
  font-size: ${t.fontSize.sm};
  font-weight: 700;
  transition: translate 140ms ease, box-shadow 140ms ease;

  &:hover, &:focus-visible {
    box-shadow: 3px 3px 0 ${t.color.lift};
    translate: -1.5px -1.5px;
  }
  &:active { box-shadow: none; translate: 1px 1px; }
`;

/**
 * Copies text. Where the clipboard is unavailable, it selects the text in
 * `select` instead, so a visitor can copy it by hand.
 */
export function useCopy() {
  const [state, setState] = useState<'idle' | 'copied' | 'select'>('idle');
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const run = async (text: string, select?: HTMLElement | null) => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      if (select) {
        const range = document.createRange();
        range.selectNodeContents(select);
        const selection = getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
      setState('select');
    }
    timer.current = window.setTimeout(() => setState('idle'), 2400);
  };
  return [state, run] as const;
}

export function CopyButton({
  text,
  target,
  label = 'Copy',
  className = '',
}: {
  text: string;
  /** What to select when the clipboard is unavailable. */
  target?: () => HTMLElement | null;
  label?: string;
  className?: string;
}) {
  const [state, run] = useCopy();
  return (
    <button
      type="button"
      className={`${copy} ${className}`}
      onClick={() => run(text, target?.())}
    >
      <span aria-live="polite">
        {state === 'copied'
          ? 'Copied'
          : state === 'select'
            ? 'Selected: copy it'
            : label}
      </span>
    </button>
  );
}
