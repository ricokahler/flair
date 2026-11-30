import { useDeferredValue, useEffect, useState } from 'react';
import { css } from 'flair';
import { Code } from '../components/Code';
import { t } from '../theme';

type Color = keyof typeof t.color;

// The page's main text and background pairs. Each is declared together in
// one of the site's rules, so `flair check` measures it as well.
const pairs: { name: string; text: Color; background: Color }[] = [
  { name: 'Text', text: 'text', background: 'surface' },
  { name: 'Muted text', text: 'muted', background: 'surface' },
  { name: 'Links', text: 'accentText', background: 'surface' },
  { name: 'Badges', text: 'accentText', background: 'accentSoft' },
  { name: 'Buttons', text: 'onAccent', background: 'accent' },
  { name: 'Button hover', text: 'onAccent', background: 'accentHover' },
  { name: 'Code keywords', text: 'accentText', background: 'code' },
  { name: 'Code strings', text: 'codeString', background: 'code' },
];

/** The minimum ratio `flair check` asks of text. */
const minimum = 4.5;

export type Result =
  | { failed: true }
  | {
      failed?: false;
      /** Each pair's ratio in light and in dark. */
      ratios: { light: number; dark: number }[];
      /** What `flair check` prints. */
      report: string;
      errors: number;
    };

/**
 * Runs `flair check` on this site's sources with the visitor's base, once
 * `active`. The compiler loads on first use, and a pick made while it works
 * waits for the next run.
 */
export function useSiteCheck(base: string | undefined, active: boolean) {
  const deferred = useDeferredValue(base);
  const [result, setResult] = useState<Result>();
  useEffect(() => {
    if (!active) return;
    let current = true;
    import('./flair-check')
      .then(async (check) => {
        await check.start();
        if (!current) return;
        const { output, text } = check.check(check.siteWith(deferred));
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
        setResult({
          ratios: pairs.map((pair) => ({
            light: ratio(pair, 'light'),
            dark: ratio(pair, 'dark'),
          })),
          report: text,
          errors: output.diagnostics.length,
        });
      })
      .catch(() => current && setResult({ failed: true }));
    return () => {
      current = false;
    };
  }, [deferred, active]);
  return result;
}

const cell = css`
  padding: ${t.space.xs} 0;
  font-variant-numeric: tabular-nums;
  text-align: right;
  white-space: nowrap;
`;

const name = css`
  display: flex;
  align-items: center;
  gap: ${t.space.sm};
  padding: ${t.space.xs} 0;
`;

const panel = css`
  display: grid;
  gap: ${t.space.lg};
  padding: ${t.space.xl};
  background: ${t.color.raised};
  color: ${t.color.text};
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.lg};
  box-shadow: 0 16px 48px ${t.color.shadow};

  & p, & th { color: ${t.color.muted}; }
  & p code { font-family: ${t.font.mono}; font-size: 0.9em; }
  & [data-fail] { color: ${t.color.dangerText}; font-weight: 600; }
`;

const head = css`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${t.space.md};
`;

const title = css`
  font-size: ${t.fontSize.md};
  font-weight: 700;
`;

const close = css`
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  margin: calc(-1 * ${t.space.sm}) calc(-1 * ${t.space.sm}) 0 0;
  padding: 0;
  border: 0;
  border-radius: ${t.radius.full};
  background: none;
  color: inherit;
  cursor: pointer;

  &:hover { background: ${t.color.accentSoft}; }
  &:focus-visible { outline: 2px solid ${t.color.accentText}; }
`;

const note = css`
  font-size: ${t.fontSize.sm};
  text-wrap: pretty;
`;

const table = css`
  width: 100%;
  border-collapse: collapse;
  font-size: ${t.fontSize.sm};

  & th {
    padding-bottom: ${t.space.xs};
    font-size: ${t.fontSize.xs};
    font-weight: 600;
    text-align: right;
  }
  & th:first-child { text-align: left; }
`;

// The pair's own colors, live: tokens are values, so they go in `style`.
const sample = css`
  display: grid;
  place-items: center;
  width: 28px;
  height: 22px;
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.sm};
  font-size: ${t.fontSize.xs};
  font-weight: 700;
`;

// The compiler's long lines wrap, so the report reads without scrolling.
const output = css`
  max-height: 280px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  border-radius: ${t.radius.md};
  font-size: 12px;
`;

const ratio = (value: number) => (
  <td className={cell} data-fail={value < minimum ? '' : undefined}>
    {value.toFixed(2)}
    {value < minimum && ' fail'}
  </td>
);

export function Contrast({
  result,
  base,
  onClose,
  className = '',
}: {
  result: Result | undefined;
  base: string | undefined;
  onClose: () => void;
  className?: string;
}) {
  return (
    <div
      id="contrast"
      className={`${panel} ${className}`}
      role="dialog"
      aria-labelledby="contrast-title"
    >
      <div className={head}>
        <h2 id="contrast-title" className={title}>
          Contrast
        </h2>
        <button
          type="button"
          className={close}
          aria-label="Close"
          onClick={onClose}
        >
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path
              d="M4 4l8 8M12 4l-8 8"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
      <p className={note}>
        The page's main pairs with {base ?? "the theme's own pink"}, as the
        compiler works them out. It runs in this page, on this site's sources.
      </p>
      {!result && <p className={note}>Loading the compiler.</p>}
      {result?.failed && (
        <p className={note}>The compiler did not load. Try a reload.</p>
      )}
      {result && !result.failed && (
        <>
          <table className={table}>
            <thead>
              <tr>
                <th scope="col">Pair</th>
                <th scope="col">Light</th>
                <th scope="col">Dark</th>
              </tr>
            </thead>
            <tbody>
              {pairs.map((pair, i) => (
                <tr key={pair.name}>
                  <td className={name}>
                    <span
                      className={sample}
                      style={{
                        color: t.color[pair.text],
                        background: t.color[pair.background],
                      }}
                      aria-hidden="true"
                    >
                      Aa
                    </span>
                    {pair.name}
                  </td>
                  {ratio(result.ratios[i]!.light)}
                  {ratio(result.ratios[i]!.dark)}
                </tr>
              ))}
            </tbody>
          </table>
          <p className={note}>
            {result.errors
              ? 'Below 4.5:1 fails. '
              : 'Every pair is 4.5:1 or more. '}
            flair check, with your color in place of <code>var(--base)</code>,
            says:
          </p>
          <Code source={result.report} className={output} />
        </>
      )}
    </div>
  );
}
