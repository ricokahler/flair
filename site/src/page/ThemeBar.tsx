import { useState } from 'react';
import { css } from 'flair';
import { t } from '../theme';
import { Contrast, useSiteCheck } from './Contrast';
import type { Scheme } from './page-theme';

// Base colors to try. Pink is the theme's own palette.base: a color input
// needs the hex value, not the token. Yellow is the one realistic pick that
// fails a pair, so the check has something to say.
const presets = [
  { name: 'Pink', color: '#d6336c' },
  { name: 'Blue', color: '#3b5bdb' },
  { name: 'Green', color: '#1b5e20' },
  { name: 'Teal', color: '#0c8599' },
  { name: 'Yellow', color: '#f5e663', title: 'Yellow: fails contrast' },
];
const pink = presets[0]!.color;

const schemes: { name: Scheme; label: string; icon: string }[] = [
  {
    name: 'light',
    label: 'Light',
    icon: 'M8 4.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7zM8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3 3l1 1M12 12l1 1M3 13l1-1M12 4l1-1',
  },
  {
    name: 'dark',
    label: 'Dark',
    icon: 'M13.5 9.5A5.5 5.5 0 0 1 6.5 2.5a5.5 5.5 0 1 0 7 7z',
  },
  {
    name: 'system',
    label: 'System',
    icon: 'M2.5 3.5h11v7h-11zM6 13.5h4M8 10.5v3',
  },
];

// On a phone the bar is a row fixed to the bottom of the screen, and the
// contrast panel opens above it as a sheet.
const bar = css`
  position: relative;
  display: flex;
  align-items: center;
  gap: ${t.space.md};

  @media (width < 760px) {
    position: fixed;
    inset: auto 0 0;
    z-index: 20;
    justify-content: space-between;
    gap: ${t.space.xs};
    padding: ${t.space.sm} ${t.space.md} calc(${t.space.sm} + env(safe-area-inset-bottom));
    background: ${t.color.surface};
    border-top: 1px solid ${t.color.border};
  }
`;

const group = css`
  display: flex;
  align-items: center;
  gap: 6px;

  @media (width < 760px) { gap: ${t.space.xs}; }
`;

const swatch = css`
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: ${t.radius.full};
  box-shadow: inset 0 0 0 1px ${t.color.border};
  cursor: pointer;
  transition: transform 120ms ease;

  @media (width < 760px) { width: 32px; height: 32px; }
  &:hover { transform: scale(1.12); }
  &[data-current] {
    box-shadow: 0 0 0 2px ${t.color.surface}, 0 0 0 4px ${t.color.text};
  }
  &:focus-visible, &:has(:focus-visible) {
    outline: 2px solid ${t.color.accentText};
    outline-offset: 5px;
  }
`;

// Any color: the native color input, invisible over a swatch with a plus,
// and the swatch shows the color once it is the base.
const custom = css`
  box-shadow: inset 0 0 0 1.5px ${t.color.muted};
  color: ${t.color.muted};
`;

const input = css`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  opacity: 0;
  cursor: pointer;
`;

// Light, dark and system side by side; on a phone, one button that cycles.
const segmented = css`
  display: flex;

  @media (width < 760px) { display: none; }
  padding: 2px;
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.full};
`;

const option = css`
  display: grid;
  place-items: center;
  width: 30px;
  height: 26px;
  padding: 0;
  border: 0;
  border-radius: ${t.radius.full};
  background: none;
  color: ${t.color.muted};
  cursor: pointer;

  &:hover { color: ${t.color.text}; }
  &[aria-pressed='true'] {
    background: ${t.color.raised};
    box-shadow: inset 0 0 0 1px ${t.color.border};
    color: ${t.color.text};
  }
  &:focus-visible { outline: 2px solid ${t.color.accentText}; outline-offset: 1px; }
`;

const cycle = css`
  display: none;
  flex: none;
  place-items: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.full};
  background: ${t.color.raised};
  color: ${t.color.text};
  cursor: pointer;

  @media (width < 760px) { display: grid; }
  &:focus-visible { outline: 2px solid ${t.color.accentText}; outline-offset: 2px; }
`;

const chip = css`
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 ${t.space.md} 0 ${t.space.sm};
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.full};
  background: ${t.color.surface};
  color: ${t.color.text};
  font-size: ${t.fontSize.sm};
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;

  @media (width < 760px) {
    justify-content: center;
    min-width: 44px;
    height: 40px;
    padding: 0 ${t.space.md};
  }
  &:hover { border-color: ${t.color.muted}; }
  &[data-errors] {
    border-color: ${t.color.danger};
    background: ${t.color.danger};
    color: ${t.color.onDanger};
  }
  &:focus-visible { outline: 2px solid ${t.color.accentText}; outline-offset: 2px; }
`;

// On a phone the chip shows its icon and the error count only.
const wide = css`
  @media (width < 760px) { display: none; }
`;

const sheet = css`
  position: absolute;
  top: calc(100% + 12px);
  right: 0;
  z-index: 30;
  width: min(420px, calc(100vw - 32px));
  max-height: calc(100dvh - 96px);
  overflow: auto;

  @media (width < 760px) {
    top: auto;
    right: ${t.space.sm};
    bottom: calc(100% + ${t.space.sm});
    left: ${t.space.sm};
    width: auto;
    max-height: 70dvh;
  }
`;

/** A 16px line icon, and an optional filled path over it. */
const icon = (path: string, fill?: string) => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path
      d={path}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {fill && <path d={fill} fill="currentColor" />}
  </svg>
);

export function ThemeBar({
  base,
  scheme,
  onBase,
  onScheme,
}: {
  base: string | undefined;
  scheme: Scheme;
  onBase: (base: string | undefined) => void;
  onScheme: (scheme: Scheme) => void;
}) {
  const [open, setOpen] = useState(false);
  // The panel opens by itself on the first pick, then only when asked.
  const [picked, setPicked] = useState(false);
  const result = useSiteCheck(base, open || picked);
  const pick = (color: string) => {
    onBase(color === pink ? undefined : color);
    if (!picked) setOpen(true);
    setPicked(true);
  };
  const current = base ?? pink;
  const isPreset = presets.some((preset) => preset.color === current);
  const errors = result && !result.failed ? result.errors : 0;
  const plural = errors === 1 ? 'error' : 'errors';
  const shown = schemes.findIndex((item) => item.name === scheme);
  const next = schemes[(shown + 1) % schemes.length]!;

  return (
    <div className={bar}>
      <div className={group} role="group" aria-label="Base color">
        {presets.map((preset) => (
          <button
            key={preset.name}
            type="button"
            className={swatch}
            style={{ background: preset.color }}
            aria-label={preset.name}
            aria-pressed={preset.color === current}
            data-current={preset.color === current ? '' : undefined}
            title={preset.title ?? preset.name}
            onClick={() => pick(preset.color)}
          />
        ))}
        <label
          className={`${swatch} ${custom}`}
          style={isPreset ? undefined : { background: current }}
          data-current={isPreset ? undefined : ''}
          title="Any base color"
        >
          {isPreset && icon('M8 4v8M4 8h8')}
          <input
            type="color"
            className={input}
            aria-label="Any base color"
            value={current}
            onChange={(event) => pick(event.currentTarget.value)}
          />
        </label>
      </div>
      <div className={segmented} role="group" aria-label="Color scheme">
        {schemes.map((item) => (
          <button
            key={item.name}
            type="button"
            className={option}
            aria-label={item.label}
            aria-pressed={item.name === scheme}
            title={item.label}
            onClick={() => onScheme(item.name)}
          >
            {icon(item.icon)}
          </button>
        ))}
      </div>
      <button
        type="button"
        className={cycle}
        aria-label={`Color scheme: ${schemes[shown]!.label}. Switch to ${next.label}`}
        title={`${schemes[shown]!.label}: switch to ${next.label}`}
        onClick={() => onScheme(next.name)}
      >
        {icon(schemes[shown]!.icon)}
      </button>
      <button
        type="button"
        className={chip}
        aria-expanded={open}
        aria-controls="contrast"
        data-errors={errors ? '' : undefined}
        aria-label={errors ? `Contrast: ${errors} ${plural}` : 'Contrast'}
        onClick={() => setOpen(!open)}
      >
        {icon(
          'M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2zM8 2v12',
          'M8 2a6 6 0 0 1 0 12z',
        )}
        {errors > 0 && errors}
        <span className={wide}>{errors ? ` ${plural}` : 'Contrast'}</span>
      </button>
      {open && (
        <Contrast
          className={sheet}
          result={result}
          base={base}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
