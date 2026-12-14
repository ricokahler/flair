import { css } from 'flair';
import { Menu, Moon, Sun, System } from '../components/icons';
import { cut, hidden } from '../components/press';
import { t } from '../theme';
import { ColorField } from './ColorField';
import { normalize, pink, presets, type Scheme } from './page-theme';

const schemes: { name: Scheme; label: string; icon: React.ReactNode }[] = [
  { name: 'system', label: 'System', icon: <System /> },
  { name: 'light', label: 'Light', icon: <Sun /> },
  { name: 'dark', label: 'Dark', icon: <Moon /> },
];

// The color input sits over a cut-corner tile of the color, so the
// browser's own picker opens on a tap. The color is data, set in `style`.
const swatch = css`
  position: relative;
  flex: none;
  display: block;
  width: 44px;
  height: 44px;
  transition: translate 140ms ease, filter 140ms ease;

  & > i { display: block; height: 100%; padding: 2px; background: ${t.color.edge}; }
  & > i > i { display: block; height: 100%; }
  & input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }
  &:hover, &:focus-within {
    translate: -2px -2px;
    filter: drop-shadow(3px 3px 0 ${t.color.lift});
  }
  &:focus-within { outline: 3px solid ${t.color.edge}; outline-offset: 3px; }
`;

const field = css`
  flex: 0 1 112px;
  min-width: 96px;

  @media (width < 560px) { display: none; }
`;

const strip = css`
  display: flex;
  flex: 0 1 auto;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar { display: none; }
`;

const preset = css`
  flex: none;
  display: grid;
  width: 44px;
  height: 44px;
  padding: 7px;
  border: 0;
  background: transparent;

  & > i {
    display: block;
    padding: 2px;
    background: ${t.color.edge};
    transition: translate 140ms ease, filter 140ms ease;
  }
  & > i > i { display: block; height: 100%; }
  &:hover > i, &:focus-visible > i {
    translate: -2px -2px;
    filter: drop-shadow(3px 3px 0 ${t.color.lift});
  }
  &:focus-visible { outline-offset: -2px; }
  &[aria-pressed='true'] > i { padding: 4px; }
`;

const segmented = css`
  display: flex;
  flex: none;
  margin-left: auto;
  padding: 2px;
  border: 2px solid ${t.color.edge};
  border-radius: ${t.radius.md};

  & button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    padding: 0 10px;
    border: 0;
    border-radius: ${t.radius.sm};
    background: ${t.color.surface};
    color: ${t.color.text};
    font-size: ${t.fontSize.sm};
    font-weight: 650;
  }
  & button:hover { background: ${t.color.accentSoft}; }
  & button[aria-pressed='true'] { background: ${t.color.text}; color: ${t.color.surface}; }
  & button:focus-visible { outline-offset: 1px; }

  @media (width < 760px) { display: none; }
`;

const cycle = css`
  display: none;
  flex: none;
  place-items: center;
  width: 44px;
  height: 44px;
  margin-left: auto;
  border: 2px solid ${t.color.edge};
  border-radius: ${t.radius.md};
  background: ${t.color.surface};
  color: ${t.color.text};

  @media (width < 760px) { display: grid; }
`;

const menu = css`
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 6px;
  height: 44px;
  padding: 0 12px;
  border: 2px solid ${t.color.edge};
  border-radius: ${t.radius.md};
  background: ${t.color.text};
  color: ${t.color.surface};
  font-weight: 700;

  @media (width >= 1000px) { display: none; }
`;

const inner = css`
  display: flex;
  align-items: center;
  gap: ${t.space.sm};
  height: calc(${t.width.bar} - 2px);
`;

const bar = css`
  position: sticky;
  top: 0;
  z-index: 20;
  padding: 0 ${t.space.gutter};
  border-bottom: 2px solid ${t.color.edge};
  background: ${t.color.surface};
  color: ${t.color.text};
`;

export function Toolbar({
  base,
  scheme,
  onBase,
  onScheme,
  menuOpen,
  onMenu,
}: {
  base: string | undefined;
  scheme: Scheme;
  onBase: (base: string | undefined) => void;
  onScheme: (scheme: Scheme) => void;
  menuOpen: boolean;
  onMenu: () => void;
}) {
  const current = base ?? pink;
  const pick = (value: string) => {
    const next = normalize(value);
    onBase(next === pink ? undefined : next);
  };
  const next = schemes[(schemes.findIndex((s) => s.name === scheme) + 1) % 3]!;
  const now = schemes.find((s) => s.name === scheme)!;

  return (
    <div className={bar} role="region" aria-label="Theme">
      <div className={inner}>
        <label className={swatch} title="Pick any color">
          <i className={cut}>
            <i className={cut} style={{ background: current }} />
          </i>
          <span className={hidden}>Your color</span>
          <input
            type="color"
            value={current}
            onChange={(event) => pick(event.currentTarget.value)}
          />
        </label>
        <ColorField className={field} value={current} onPick={pick} />
        <div className={strip} role="group" aria-label="Preset colors">
          {presets.map(({ name, color, note }) => (
            <button
              key={color}
              type="button"
              className={preset}
              aria-pressed={current === color}
              aria-label={note ? `${name}, ${note}` : name}
              title={note ? `${name}: ${note}` : name}
              onClick={() => pick(color)}
            >
              <i className={cut}>
                <i className={cut} style={{ background: color }} />
              </i>
            </button>
          ))}
        </div>
        <div className={segmented} role="group" aria-label="Color scheme">
          {schemes.map(({ name, label, icon }) => (
            <button
              key={name}
              type="button"
              aria-pressed={scheme === name}
              onClick={() => onScheme(name)}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={cycle}
          aria-label={`Color scheme: ${now.label}. Switch to ${next.label}.`}
          title={`Color scheme: ${now.label}`}
          onClick={() => onScheme(next.name)}
        >
          {now.icon}
        </button>
        <button
          type="button"
          className={menu}
          aria-controls="menu"
          aria-expanded={menuOpen}
          onClick={onMenu}
        >
          <Menu /> Menu
        </button>
      </div>
    </div>
  );
}
