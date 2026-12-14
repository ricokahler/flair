import { useRef } from 'react';
import { css, hsla, parseToHsla, toHex } from 'flair';
import { button } from '../components/Button';
import { CopyButton } from '../components/Copy';
import { Down } from '../components/icons';
import { crumb, cut, display } from '../components/press';
import { t } from '../theme';
import { pink } from './page-theme';

export const install = 'npm install https://hacker-ui.netlify.app/flair/flair.tgz';

// ------------------------------------------------------------------ proof
// A press proof of the wordmark: three plates of "flair" in Pacifico, each
// inked with a color derived from yours, printed a little off register.
// Pick another color and the plates are inked again, one after another.

// Every plate is positioned, so they print in source order: the key last.
const plate = css`
  position: relative;
  grid-area: 1 / 1;
  transition: color 420ms ease;
`;

// Sized by the proof's width, a container: the word fills the sheet at
// every width, up to a cap.
const plates = css`
  position: relative;
  display: grid;
  align-self: center;
  justify-self: center;
  margin: 0;
  padding: 0.02em 0.1em 0.22em 0.02em;
  font-family: ${t.font.script};
  font-size: min(39cqi, 340px);
  font-weight: 400;
  line-height: 1.12;
  letter-spacing: 0.01em;
  rotate: -5deg;
  user-select: none;

  /* The back plate is a halftone screen: dots of the third ink. */
  & > .${plate}:nth-child(1) {
    background-image: radial-gradient(${t.color.plateThree} 42%, transparent 46%);
    background-size: 0.034em 0.034em;
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
    translate: calc(0.085em + var(--mx, 0) * 14px) calc(0.075em + var(--my, 0) * 12px);
  }
  & > .${plate}:nth-child(2) {
    color: ${t.color.plateTwo};
    translate: calc(0.045em + var(--mx, 0) * 7px) calc(0.04em + var(--my, 0) * 6px);
    transition-delay: 140ms;
    transition-property: color, translate;
  }
  /* The key plate, with a hard edge of ink drawn under it. */
  & > .${plate}:nth-child(3) {
    color: ${t.color.plate};
    -webkit-text-stroke: 0.014em ${t.color.edge};
    paint-order: stroke fill;
    transition-delay: 280ms;
  }
`;

const marks = css`
  position: absolute;
  inset: 10px;
  pointer-events: none;

  & i {
    position: absolute;
    width: 22px;
    height: 22px;
    border: 0 solid ${t.color.edge};
  }
  & i:nth-child(1) { top: 0; left: 0; border-width: 2px 0 0 2px; }
  & i:nth-child(2) { top: 0; right: 0; border-width: 2px 2px 0 0; }
  & i:nth-child(3) { bottom: 0; left: 0; border-width: 0 0 2px 2px; }
  & i:nth-child(4) { bottom: 0; right: 0; border-width: 0 2px 2px 0; }
`;

const target = css`
  position: absolute;
  top: 18px;
  left: 50%;
  width: 26px;
  height: 26px;
  margin-left: -13px;
  border: 2px solid ${t.color.edge};
  border-radius: 50%;
  background:
    linear-gradient(${t.color.edge}, ${t.color.edge}) center / 2px 100% no-repeat,
    linear-gradient(${t.color.edge}, ${t.color.edge}) center / 100% 2px no-repeat;
  pointer-events: none;
`;

const inks = css`
  display: flex;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;

  & li { display: grid; gap: 4px; justify-items: start; }
  & i { display: block; width: 54px; height: 30px; transition: background-color 420ms ease; }
  & li { flex: 1; min-width: 0; }
  & i { width: 100%; max-width: 72px; }
  & span { font: 700 10.5px/1.2 ${t.font.mono}; letter-spacing: 0.04em; text-transform: uppercase; }
`;

const slug = css`
  font-family: ${t.font.mono};
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  overflow-wrap: anywhere;

  @media (width < 1100px) { display: none; }
`;

// A press proof: crop marks, a registration target, the word in three
// plates, the inks it used and the hue rail that inks it again.
const proof = css`
  position: relative;
  container-type: inline-size;
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto auto auto;
  gap: ${t.space.lg};
  margin: 0;
  padding: 52px 22px 22px;
  overflow: hidden;
  border: 2px solid ${t.color.edge};
  background: ${t.color.raised};
  color: ${t.color.text};

  & .${slug}, & .${inks} span { color: ${t.color.muted}; }

  @media (width >= 1100px) {
    height: clamp(560px, calc(100svh - ${t.width.bar} - 48px), 820px);
    padding: 56px 36px 28px;
  }
`;

// ---------------------------------------------------------------- the ink

const ink = css`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2px;
`;

const inkName = css`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: ${t.space.md};
  font: 700 13px ${t.font.mono};

  & b { font-weight: 700; }
`;

// A native range input over a track of the hues it moves through. The
// track's colors are data, set in `style`.
const track = css`
  position: relative;
  display: block;
  height: 48px;

  & > i {
    position: absolute;
    inset: 6px 0;
    border: 2px solid ${t.color.edge};
  }
  & input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    background: transparent;
    cursor: ew-resize;
    appearance: none;
  }
  & input::-webkit-slider-runnable-track { height: 100%; background: transparent; }
  & input::-moz-range-track { height: 100%; background: transparent; }
  & input::-webkit-slider-thumb {
    width: 16px;
    height: 48px;
    border: 2px solid ${t.color.edge};
    border-radius: ${t.radius.sm};
    background: ${t.color.surface};
    box-shadow: 3px 3px 0 ${t.color.edge};
    appearance: none;
  }
  & input::-moz-range-thumb {
    width: 12px;
    height: 44px;
    border: 2px solid ${t.color.edge};
    border-radius: ${t.radius.sm};
    background: ${t.color.surface};
    box-shadow: 3px 3px 0 ${t.color.edge};
  }
  & input:focus-visible { outline: 0; }
  & input:focus-visible::-webkit-slider-thumb { outline: 3px solid ${t.color.edge}; outline-offset: 2px; }
  & input:focus-visible::-moz-range-thumb { outline: 3px solid ${t.color.edge}; outline-offset: 2px; }
`;

// ------------------------------------------------------------------- copy

const title = css`
  font-size: clamp(3rem, 1.4rem + 4.2vw, 5.75rem);
`;

const lead = css`
  max-width: 34rem;
  font-size: clamp(1.0625rem, 1rem + 0.3vw, 1.1875rem);
  line-height: 1.55;
  text-wrap: pretty;
`;

const actions = css`
  display: flex;
  flex-wrap: wrap;
  gap: ${t.space.md};
`;

const installLine = css`
  display: flex;
  align-items: stretch;
  max-width: 100%;
  border: 2px solid ${t.color.edge};
  border-radius: ${t.radius.md};

  & code {
    flex: 1;
    min-width: 0;
    padding: 10px 12px;
    overflow-x: auto;
    font: 600 12.5px/1.5 ${t.font.mono};
    white-space: nowrap;
    scrollbar-width: none;
  }
  & button { flex: none; margin: 4px; }
`;

const installLabel = css`
  margin-bottom: ${t.space.sm};
`;

const side = css`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: ${t.space.xl};
`;

const hero = css`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: ${t.space.xl};
  padding: ${t.space.lg} ${t.space.gutter} ${t.space.xxl};
  background: ${t.color.surface};
  color: ${t.color.text};

  & > * { min-width: 0; }
  & .${lead}, & .${installLabel}, & .${inkName} span { color: ${t.color.muted}; }
  & .${installLine} { background: ${t.color.code}; }
  & .${installLine} code { color: ${t.color.text}; }

  @media (width >= 1100px) {
    grid-template-columns: minmax(0, 1.1fr) minmax(340px, 0.9fr);
    grid-template-rows: auto 1fr;
    grid-template-areas: 'proof title' 'proof side';
    column-gap: clamp(32px, 3.4vw, 56px);
    row-gap: ${t.space.xl};
    padding-top: ${t.space.xl};

    & > .${proof} { grid-area: proof; }
    & > .${title} { grid-area: title; align-self: start; }
    & > .${side} { grid-area: side; }
  }
`;

const tokens: { name: string; color: string }[] = [
  { name: 'accent', color: t.color.plate },
  { name: 'hue +52°', color: t.color.plateTwo },
  { name: 'hue +188°', color: t.color.plateThree },
  { name: 'ink', color: t.color.text },
];

/** The color at another hue, its saturation and lightness kept. */
const turn = (color: string, hue: number) => {
  const [, s, l] = parseToHsla(color);
  return toHex(hsla(hue, Math.max(s, 0.35), Math.min(Math.max(l, 0.25), 0.7), 1));
};

export function Hero({
  base,
  onBase,
}: {
  base: string | undefined;
  onBase: (base: string | undefined) => void;
}) {
  const current = base ?? pink;
  const [hue, s, l] = parseToHsla(current);
  const spectrum = `linear-gradient(90deg, ${Array.from(
    { length: 13 },
    (_, i) => toHex(hsla(i * 30, Math.max(s, 0.35), Math.min(Math.max(l, 0.25), 0.7), 1)),
  ).join(', ')})`;

  // The plates drift with the pointer, a little off register.
  const ref = useRef<HTMLElement>(null);
  const onMove = (event: React.PointerEvent) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = ref.current!.getBoundingClientRect();
    ref.current!.style.setProperty('--mx', ((event.clientX - box.left) / box.width - 0.5).toFixed(3));
    ref.current!.style.setProperty('--my', ((event.clientY - box.top) / box.height - 0.5).toFixed(3));
  };

  return (
    <section id="top" className={hero} aria-labelledby="hero-title">
      <figure
        ref={ref}
        className={proof}
        onPointerMove={onMove}
        onPointerLeave={() => {
          ref.current!.style.removeProperty('--mx');
          ref.current!.style.removeProperty('--my');
        }}
      >
        <span className={marks} aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className={target} aria-hidden="true" />
        <div
          className={plates}
          role="img"
          aria-label={`The Flair wordmark, printed in three inks derived from ${current}`}
        >
          <span className={plate} aria-hidden="true">flair</span>
          <span className={plate} aria-hidden="true">flair</span>
          <span className={plate} aria-hidden="true">flair</span>
        </div>
        <ul className={inks} aria-hidden="true">
          {tokens.map(({ name, color }) => (
            <li key={name}>
              <i className={cut} style={{ background: color }} />
              <span>{name}</span>
            </li>
          ))}
        </ul>
        <label className={ink}>
          <span className={inkName}>
            <span>Turn the ink. The whole page follows.</span>
            <b>{Math.round(hue)}°</b>
          </span>
          <span className={track}>
            <i className={cut} style={{ background: spectrum }} />
            <input
              type="range"
              min={0}
              max={359}
              step={1}
              value={Math.round(hue)}
              aria-valuetext={`Hue ${Math.round(hue)} degrees, ${current}`}
              onChange={(event) => {
                const next = turn(current, Number(event.currentTarget.value));
                onBase(next === pink ? undefined : next);
              }}
            />
          </span>
        </label>
        <figcaption className={slug}>
          Proof · palette.base {current} · three plates, one formula each ·
          inked by your browser
        </figcaption>
      </figure>

      <h1 id="hero-title" className={`${display} ${title}`}>
        Real CSS. One color. Checked before it ships.
      </h1>

      <div className={side}>
        <p className={lead}>
          A build-time style system for people and coding agents. Write CSS
          in tagged templates, derive every shade from one color, choose
          classes with typed recipes, and let a Rust compiler check every text
          color against its background, in light and in dark.
        </p>
        <div className={actions}>
          <a className={button('solid', 'lg')} href="#studio">
            Make your theme <Down />
          </a>
          <a className={button('outline', 'lg')} href="#system">
            Read the guides
          </a>
        </div>
        <div>
          <p className={`${crumb} ${installLabel}`}>Install the 1.0 alpha</p>
          <div className={installLine}>
            <code>{install}</code>
            <CopyButton text={install} />
          </div>
        </div>
      </div>
    </section>
  );
}
