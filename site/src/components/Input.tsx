import { useId, type ComponentProps } from 'react';
import { css } from 'flair';
import { t } from '../theme';

const field = css`
  display: grid;
  gap: ${t.space.xs};
`;

const label = css`
  font-size: ${t.fontSize.sm};
  font-weight: 600;
`;

const input = css`
  width: 100%;
  min-width: 0;
  padding: ${t.space.sm} ${t.space.md};
  background: ${t.color.surface};
  color: ${t.color.text};
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.md};
  transition: border-color 120ms ease, box-shadow 120ms ease;

  &::placeholder { color: ${t.color.muted}; }
  &:hover { border-color: ${t.color.muted}; }
  &:focus {
    outline: none;
    border-color: ${t.color.accent};
    box-shadow: 0 0 0 3px ${t.color.ring};
  }
  &[aria-invalid='true'] { border-color: ${t.color.danger}; }
`;

const hint = css`
  color: ${t.color.muted};
  font-size: ${t.fontSize.sm};
`;

const error = css`
  color: ${t.color.dangerText};
  font-size: ${t.fontSize.sm};
  font-weight: 500;
`;

export type InputProps = ComponentProps<'input'> & {
  label: string;
  hint?: string;
  /** Shown in place of the hint, and marks the input invalid. */
  error?: string;
};

export function Input({
  label: text,
  hint: hintText,
  error: errorText,
  className = '',
  ...props
}: InputProps) {
  const id = useId();
  const note = errorText ?? hintText;
  return (
    <div className={`${field} ${className}`}>
      <label className={label} htmlFor={id}>
        {text}
      </label>
      <input
        id={id}
        className={input}
        aria-invalid={errorText ? true : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        {...props}
      />
      {note && (
        <span id={`${id}-note`} className={errorText ? error : hint}>
          {note}
        </span>
      )}
    </div>
  );
}
