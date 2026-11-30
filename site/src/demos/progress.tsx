import { useId, useState, type CSSProperties } from 'react';
import { css } from 'flair';
import { t } from '../theme';

const root = css`
  display: grid;
  gap: ${t.space.md};
  max-width: 420px;
`;

const header = css`
  display: flex;
  justify-content: space-between;
  font-weight: 600;
`;

const percent = css`
  color: ${t.color.muted};
  font-variant-numeric: tabular-nums;
`;

const track = css`
  height: 10px;
  overflow: hidden;
  background: ${t.color.accentSoft};
  border-radius: ${t.radius.full};
`;

// The width is a run-time value, so it comes in through a CSS variable.
const bar = css`
  width: var(--progress);
  height: 100%;
  background: ${t.color.accent};
  border-radius: inherit;
  transition: width 120ms ease-out;
`;

const slider = css`
  width: 100%;
  accent-color: ${t.color.accent};
`;

export default function Progress() {
  const [value, setValue] = useState(40);
  const id = useId();

  return (
    <div className={root}>
      <div className={header}>
        <label htmlFor={id}>Upload</label>
        <span className={percent}>{value}%</span>
      </div>
      <div
        className={track}
        role="progressbar"
        aria-label="Upload"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
      >
        <div
          className={bar}
          style={{ '--progress': `${value}%` } as CSSProperties}
        />
      </div>
      <input
        id={id}
        className={slider}
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={(e) => setValue(e.currentTarget.valueAsNumber)}
      />
    </div>
  );
}
