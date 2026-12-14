import { useEffect, useId, useRef, useState } from 'react';
import { css } from 'flair';
import { hidden } from '../components/press';
import { t } from '../theme';
import { normalize } from './page-theme';

const input = css`
  width: 100%;
  height: 44px;
  padding: 0 10px;
  border: 2px solid ${t.color.border};
  border-radius: ${t.radius.md};
  background: ${t.color.surface};
  color: ${t.color.text};
  font: 600 15px ${t.font.mono};
  transition: border-color 120ms, box-shadow 120ms;

  &:hover { border-color: ${t.color.edge}; }
  &:focus-visible {
    border-color: ${t.color.edge};
    box-shadow: 3px 3px 0 ${t.color.lift};
    outline: 0;
  }
  &[aria-invalid='true'] { border-style: dashed; border-color: ${t.color.danger}; }
`;

const message = css`
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  z-index: 5;
  width: max-content;
  max-width: 240px;
  padding: 6px 10px;
  border: 2px solid ${t.color.edge};
  border-radius: ${t.radius.md};
  background: ${t.color.surface};
  color: ${t.color.dangerText};
  font-size: ${t.fontSize.sm};
  font-weight: 650;
  line-height: 1.35;

  &:empty { display: none; }
`;

const wrap = css`
  position: relative;
  display: block;
`;

/**
 * A hex color field. While the visitor types it keeps a draft: a full
 * six-digit color, with or without `#`, applies at once, and anything else
 * waits for Enter or leaving the field. So typing "abc" on the way to
 * "abcdef" is not expanded to "#aabbcc" under the cursor. A value that is
 * not a color is dropped, and the last good color stays.
 */
export function ColorField({
  value,
  onPick,
  label = 'Hex color',
  className = '',
}: {
  value: string;
  onPick: (color: string) => void;
  label?: string;
  className?: string;
}) {
  const id = useId();
  const [text, setText] = useState(value);
  const [invalid, setInvalid] = useState(false);
  const editing = useRef(false);
  useEffect(() => {
    if (editing.current) return;
    setText(value);
    setInvalid(false);
  }, [value]);

  const commit = () => {
    editing.current = false;
    const color = normalize(text);
    if (color) {
      onPick(color);
      setText(color);
      setInvalid(false);
    } else {
      setInvalid(text.trim() !== '' && text.trim() !== value);
      setText(value);
    }
  };

  return (
    <label className={`${wrap} ${className}`}>
      <span className={hidden}>{label}</span>
      <input
        className={input}
        type="text"
        value={text}
        maxLength={7}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="off"
        aria-invalid={invalid}
        aria-describedby={`${id}-message`}
        onFocus={() => {
          editing.current = true;
        }}
        onChange={(event) => {
          editing.current = true;
          const next = event.currentTarget.value;
          setText(next);
          setInvalid(false);
          if (/^#?[0-9a-f]{6}$/i.test(next.trim())) onPick(normalize(next)!);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit();
          if (event.key === 'Escape') {
            editing.current = false;
            setText(value);
            setInvalid(false);
          }
        }}
        onBlur={commit}
      />
      <span id={`${id}-message`} className={message} role="status">
        {invalid ? `Not a hex color. Keeping ${value}.` : ''}
      </span>
    </label>
  );
}
