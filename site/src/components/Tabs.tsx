import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { css } from 'flair';
import { t } from '../theme';

const root = css`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

const list = css`
  display: flex;
  gap: ${t.space.xs};
  padding: 0 ${t.space.md};
  overflow-x: auto;
  border-bottom: 1px solid ${t.color.border};
  scrollbar-width: none;
`;

const tab = css`
  flex: none;
  margin-bottom: -1px;
  padding: ${t.space.md} ${t.space.sm};
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  color: ${t.color.muted};
  font-size: ${t.fontSize.sm};
  font-weight: 500;
  cursor: pointer;

  &:hover { color: ${t.color.text}; }
  &[aria-selected='true'] {
    border-bottom-color: ${t.color.accent};
    color: ${t.color.text};
  }
  &:focus-visible {
    outline: 2px solid ${t.color.accentText};
    outline-offset: -2px;
    border-radius: ${t.radius.sm};
  }
`;

const panel = css`
  flex: 1;
  min-height: 0;
`;

export type Tab = { label: string; content: ReactNode };

/** Tabs with the keyboard behavior of the ARIA tabs pattern: arrows, Home and End. */
export function Tabs({
  tabs,
  label,
  className = '',
}: {
  tabs: Tab[];
  label: string;
  className?: string;
}) {
  const [active, setActive] = useState(0);
  const id = useId();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent) => {
    const last = tabs.length - 1;
    const next = {
      ArrowRight: active === last ? 0 : active + 1,
      ArrowLeft: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
    buttons.current[next]?.focus();
  };

  return (
    <div className={`${root} ${className}`}>
      <div
        className={list}
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
      >
        {tabs.map((item, i) => (
          <button
            key={item.label}
            ref={(button) => {
              buttons.current[i] = button;
            }}
            type="button"
            role="tab"
            id={`${id}-${i}`}
            className={tab}
            aria-selected={i === active}
            aria-controls={`${id}-panel`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div
        className={panel}
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-${active}`}
      >
        {tabs[active]?.content}
      </div>
    </div>
  );
}
