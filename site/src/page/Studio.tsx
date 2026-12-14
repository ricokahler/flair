import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { css } from 'flair';
import { button } from '../components/Button';
import { Code } from '../components/Code';
import { useCopy } from '../components/Copy';
import { chip, crumb, cut } from '../components/press';
import { Tabs } from '../components/Tabs';
import { t } from '../theme';
import { ColorField } from './ColorField';
import { files } from './generate';
import { link, pink, presets, type Scheme } from './page-theme';
import { Preview } from './Preview';
import { Section } from './Section';

// ------------------------------------------------------------ the check

/** The pairs the studio's files declare together, which the check measures. */
const pairs = [
  { name: 'Body text', text: 'text', background: 'surface' },
  { name: 'Quiet text', text: 'muted', background: 'surface' },
  { name: 'Badge', text: 'accentText', background: 'accentSoft' },
  { name: 'Button', text: 'onAccent', background: 'accent' },
  { name: 'Button hover', text: 'onAccentHover', background: 'accentHover' },
  { name: 'Soft button', text: 'accentText', background: 'accentSoft' },
] as const;

type Ratios = { light: number; dark: number }[];
type Run =
  | { state: 'loading' }
  | { state: 'failed'; message: string }
  | {
      state: 'done';
      base: string;
      ratios: Ratios;
      errors: number;
      report: string;
    };

/**
 * Runs `flair check` on the studio's files with the visitor's color, in the
 * page, once the studio is near the screen. A failed download keeps the
 * pick and offers a retry; a new pick never shows the last pick's results.
 */
function useStudioCheck(base: string, near: boolean) {
  const deferred = useDeferredValue(base);
  const [run, setRun] = useState<Run>({ state: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!near) return;
    let current = true;
    import('./flair-check')
      .then(async (check) => {
        await check.start();
        if (!current) return;
        const sources = Object.fromEntries(
          files(deferred).map(({ name, source }) => [`src/${name}`, source]),
        );
        const { output, text } = check.check(sources);
        const ratio = (
          pair: (typeof pairs)[number],
          scheme: 'light' | 'dark',
        ) =>
          check.contrast(
            output,
            `color.${pair.text}`,
            `color.${pair.background}`,
            scheme,
          );
        setRun({
          state: 'done',
          base: deferred,
          ratios: pairs.map((pair) => ({
            light: ratio(pair, 'light'),
            dark: ratio(pair, 'dark'),
          })),
          errors: output.diagnostics.length,
          report: text,
        });
      })
      .catch((error: unknown) => {
        if (current)
          setRun({
            state: 'failed',
            message: error instanceof Error ? error.message : String(error),
          });
      });
    return () => {
      current = false;
    };
  }, [deferred, near, attempt]);
  const retry = () => {
    setRun({ state: 'loading' });
    setAttempt((n) => n + 1);
  };
  return { run, retry };
}

// --------------------------------------------------------------- styles

const legend = css`
  margin-bottom: ${t.space.sm};
  padding: 0;
`;

const fieldset = css`
  display: grid;
  gap: ${t.space.md};
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
`;

const pickRow = css`
  display: flex;
  align-items: center;
  gap: ${t.space.md};
`;

const bigSwatch = css`
  position: relative;
  flex: none;
  display: block;
  width: 88px;
  height: 64px;
  transition: translate 140ms ease, filter 140ms ease;

  & > i { display: block; height: 100%; padding: 2px; background: ${t.color.edge}; }
  & > i > i { display: block; height: 100%; }
  & input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
  &:hover, &:focus-within { translate: -2px -2px; filter: drop-shadow(4px 4px 0 ${t.color.lift}); }
  &:focus-within { outline: 3px solid ${t.color.edge}; outline-offset: 3px; }
`;

const hex = css`
  flex: 1;
  max-width: 180px;
`;

const named = css`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;

`;

const chipSwatch = css`
  flex: none;
  width: 16px;
  height: 16px;
  padding: 1.5px;
  background: ${t.color.edge};

  & > i { display: block; height: 100%; }
`;

const actions = css`
  display: flex;
  flex-wrap: wrap;
  gap: ${t.space.sm};
`;

const hint = css`
  font-size: ${t.fontSize.sm};
`;

// Ten derived tokens, each a cut swatch over its name.
const strip = css`
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: ${t.space.md} 6px;
  margin: 0;
  padding: 0;
  list-style: none;

  & li { display: grid; gap: 5px; min-width: 0; }
  & li > i { display: block; height: 40px; padding: 2px; background: ${t.color.edge}; }
  & li > i > i { display: block; height: 100%; transition: background-color 300ms; }
`;

const stripName = css`
  font: 600 10.5px/1.25 ${t.font.mono};
  overflow-wrap: anywhere;
`;

const controls = css`
  display: grid;
  align-content: start;
  gap: ${t.space.xl};
  min-width: 0;
`;

const files_ = css`
  min-width: 0;
  overflow: hidden;
  border: 2px solid ${t.color.edge};
  background: ${t.color.code};
`;

const fileNote = css`
  padding: ${t.space.md} ${t.space.lg} 0;
  font-size: ${t.fontSize.sm};
`;

const scroll = css`
  max-height: 520px;
`;

// --------------------------------------------------------------- report

const table = css`
  width: 100%;
  border-collapse: collapse;
  font-size: ${t.fontSize.sm};
  font-variant-numeric: tabular-nums;

  & th, & td { padding: 8px 6px; text-align: left; border-bottom: 1px solid ${t.color.border}; }
  & th { font-weight: 650; }
  & thead th { font: 700 11px ${t.font.mono}; letter-spacing: 0.08em; text-transform: uppercase; }
  & td { font-family: ${t.font.mono}; white-space: nowrap; }
  & [data-fail] { font-weight: 800; }
`;

const verdict = css`
  display: flex;
  align-items: center;
  gap: ${t.space.md};
  padding: ${t.space.md} ${t.space.lg};
  border: 2px solid ${t.color.edge};
  font-weight: 700;
  line-height: 1.35;

  & b { font-family: ${t.font.display}; font-size: 2rem; font-weight: 400; line-height: 1; }
`;

const pass = css`
  background: ${t.color.accentSoft};
  color: ${t.color.text};
`;

const fail = css`
  background: ${t.color.surface};
  color: ${t.color.dangerText};
`;

const report = css`
  display: grid;
  align-content: start;
  gap: ${t.space.md};
  min-width: 0;

  &[aria-busy='true'] .${table} { opacity: 0.45; }
`;

const raw = css`
  font-size: ${t.fontSize.sm};

  & summary { min-height: 44px; display: flex; align-items: center; font-weight: 650; cursor: pointer; }
`;

const rawCode = css`
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  border: 2px solid ${t.color.edge};
`;

const grid = css`
  display: grid;
  gap: ${t.space.xxl} ${t.space.xxl};
  grid-template-areas: 'controls' 'preview' 'files' 'report';

  & > .${controls} { grid-area: controls; }
  & > .${report} { grid-area: report; }
  & > .${files_} { grid-area: files; }

  @media (width >= 1200px) {
    grid-template-columns: minmax(300px, 5fr) minmax(0, 8fr);
    grid-template-areas: 'controls preview' 'report files';
    align-items: start;
  }
`;

const preview = css`
  grid-area: preview;
  min-width: 0;
`;

const studio = css`
  background: ${t.color.surface};
  color: ${t.color.text};

  & .${hint}, & .${stripName}, & .${fileNote}, & .${table} thead th, & .${legend} { color: ${t.color.muted}; }
  & .${table} [data-fail] { color: ${t.color.dangerText}; }
`;

const tokens = [
  'surface',
  'text',
  'muted',
  'border',
  'accent',
  'accentHover',
  'accentSoft',
  'accentText',
  'onAccent',
  'danger',
] as const;

const minimum = 4.5;

export function Studio({
  base,
  scheme,
  onBase,
  onReset,
}: {
  base: string | undefined;
  scheme: Scheme;
  onBase: (base: string | undefined) => void;
  onReset: () => void;
}) {
  const current = base ?? pink;
  const pick = (color: string) => onBase(color === pink ? undefined : color);
  const generated = useMemo(() => files(current), [current]);

  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => entry?.isIntersecting && setNear(true),
      { rootMargin: '600px' },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  // A pick from anywhere on the page starts the compiler too.
  useEffect(() => {
    if (base) setNear(true);
  }, [base]);
  const { run, retry } = useStudioCheck(current, near);
  const fresh = run.state === 'done' && run.base === current ? run : undefined;
  const failures = fresh
    ? fresh.ratios.filter((r) => r.light < minimum || r.dark < minimum).length
    : 0;

  const [shared, copyLink] = useCopy();
  const [starter, setStarter] = useState<'idle' | 'busy' | 'failed'>('idle');
  const download = () => {
    setStarter('busy');
    import('./starter')
      .then((module) => module.downloadStarter(current))
      .then(() => setStarter('idle'))
      .catch(() => setStarter('failed'));
  };

  return (
    <Section
      id="studio"
      group="Start"
      number="02"
      title="Theme studio"
      kicker="Pick one color. Take home a theme the compiler has checked."
      lead="Your pick becomes palette.base in a real theme file. Every other color is a formula on it, worked out in light and in dark. The preview below wears those formulas, and the compiler in this page checks the same files you copy."
    >
      <div ref={ref} className={`${studio} ${grid}`}>
        <div className={controls}>
          <fieldset className={fieldset}>
            <legend className={`${crumb} ${legend}`}>Your color</legend>
            <div className={pickRow}>
              <label className={bigSwatch} title="Open the color picker">
                <i className={cut}>
                  <i className={cut} style={{ background: current }} />
                </i>
                <input
                  type="color"
                  value={current}
                  aria-label="Your color"
                  onChange={(event) => pick(event.currentTarget.value)}
                />
              </label>
              <ColorField className={hex} value={current} onPick={pick} />
            </div>
            <div className={named} role="group" aria-label="Presets">
              {presets.map(({ name, color, note }) => (
                <button
                  key={color}
                  type="button"
                  className={chip}
                  aria-pressed={current === color}
                  title={note}
                  onClick={() => pick(color)}
                >
                  <i className={`${cut} ${chipSwatch}`}>
                    <i className={cut} style={{ background: color }} />
                  </i>
                  {name}
                </button>
              ))}
            </div>
          </fieldset>

          <div className={fieldset}>
            <p className={`${crumb} ${legend}`}>Derived, not picked</p>
            <ul className={strip}>
              {tokens.map((token) => (
                <li key={token}>
                  <i className={cut} aria-hidden="true">
                    <i className={cut} style={{ background: t.color[token] }} />
                  </i>
                  <span className={stripName}>{token}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className={fieldset}>
            <p className={`${crumb} ${legend}`}>Take it with you</p>
            <div className={actions}>
              <button
                type="button"
                className={button('solid', 'md')}
                onClick={download}
                disabled={starter === 'busy'}
              >
                {starter === 'busy' ? 'Packing…' : 'Download starter'}
              </button>
              <button
                type="button"
                className={button('outline', 'md')}
                onClick={() => copyLink(link(base, scheme))}
              >
                {shared === 'copied' ? 'Link copied' : 'Share link'}
              </button>
              <button
                type="button"
                className={button('ghost', 'md')}
                onClick={onReset}
                disabled={!base && scheme === 'system'}
              >
                Reset
              </button>
            </div>
            <p className={hint} role="status">
              {starter === 'failed'
                ? 'The starter could not be made here. Copy the files below instead.'
                : shared === 'select'
                  ? `Copy this link: ${link(base, scheme)}`
                  : 'Unzip, run npm install, then npm run dev. The link holds only your color and scheme.'}
            </p>
          </div>
        </div>

        <div className={preview}>
          <Preview />
        </div>

        <div className={files_}>
          <Tabs
            label="Your theme's files"
            tabs={generated.map(({ name, source, note }) => ({
              label: name,
              content: (
                <>
                  <p className={fileNote}>{note}</p>
                  <Code source={source} copy className={scroll} />
                </>
              ),
            }))}
          />
        </div>

        <div
          className={report}
          aria-busy={
            run.state === 'loading' || (run.state === 'done' && !fresh)
          }
        >
          <p className={`${crumb} ${legend}`}>
            $ npx flair check, in this page
          </p>
          {run.state === 'failed' ? (
            <div className={`${verdict} ${fail}`} role="alert">
              <span>
                The compiler did not load ({run.message}). Your color is kept.
              </span>
              <button
                type="button"
                className={button('outline', 'sm')}
                onClick={retry}
              >
                Retry
              </button>
            </div>
          ) : fresh ? (
            <div
              className={`${verdict} ${fresh.errors || failures ? fail : pass}`}
              role="status"
            >
              <b>{fresh.errors || failures ? '✕' : '✓'}</b>
              <span>
                {fresh.errors || failures
                  ? `${current}: ${fresh.errors} error${fresh.errors === 1 ? '' : 's'}. A pair is below 4.5:1.`
                  : `${current} passes: every pair, in light and in dark.`}
              </span>
            </div>
          ) : (
            <div className={`${verdict} ${pass}`} role="status">
              <span>
                {run.state === 'loading' && !near
                  ? 'The compiler loads when you get here.'
                  : `Checking ${current}…`}
              </span>
            </div>
          )}
          <table className={table}>
            <thead>
              <tr>
                <th scope="col">Pair</th>
                <th scope="col">Light</th>
                <th scope="col">Dark</th>
              </tr>
            </thead>
            <tbody>
              {pairs.map((pair, index) => {
                const ratio = fresh?.ratios[index];
                const cell = (value: number | undefined) =>
                  value === undefined ? (
                    <td>…</td>
                  ) : (
                    <td data-fail={value < minimum ? '' : undefined}>
                      {value.toFixed(2)}
                      {value < minimum ? ' ✕' : ''}
                    </td>
                  );
                return (
                  <tr key={pair.name}>
                    <th scope="row">{pair.name}</th>
                    {cell(ratio?.light)}
                    {cell(ratio?.dark)}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {fresh && (
            <details className={raw}>
              <summary>The compiler's report</summary>
              <Code source={fresh.report} className={rawCode} />
            </details>
          )}
        </div>
      </div>
    </Section>
  );
}
