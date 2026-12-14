import { useDeferredValue, useEffect, useRef, useState } from 'react';
import { css } from 'flair';
import notice from '../../check/notice.tsx?raw';
import { button } from '../components/Button';
import { Code } from '../components/Code';
import { crumb } from '../components/press';
import { t } from '../theme';
import { pink } from './page-theme';
import { Section } from './Section';

// The agent evals' planted defect, which the site's own build leaves out
// (package.json), and the repair `llms.txt` teaches: give the failing scheme
// its own value and keep the one that works. This is the one place on the
// site where a bad pair is shown on purpose.
const fixed = notice.replace("'#7a5600'", "'light-dark(#7a5600, #f2c86b)'");
const fixedLine =
  fixed.split('\n').findIndex((line) => line.includes('#f2c86b')) + 1;

type Colors = Record<'light' | 'dark', { background: string; color: string }>;
type Run<T> =
  | { state: 'waiting' }
  | { state: 'failed'; message: string }
  | ({ state: 'done' } & T);

/** True once the element has come within a screen of the window. */
function useNear() {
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
  return { ref, near };
}

/**
 * Loads the compiler and runs `job` with it, again whenever `key` changes.
 * A failed download is shown with a retry; the inputs are kept.
 */
function useCompiler<T>(
  near: boolean,
  key: string,
  job: (check: typeof import('./flair-check')) => T,
) {
  const [run, setRun] = useState<Run<T> & { key?: string }>({
    state: 'waiting',
  });
  const [attempt, setAttempt] = useState(0);
  const latest = useRef(job);
  latest.current = job;
  useEffect(() => {
    if (!near) return;
    let current = true;
    import('./flair-check')
      .then(async (check) => {
        await check.start();
        if (current) setRun({ state: 'done', key, ...latest.current(check) });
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
  }, [near, key, attempt]);
  const retry = () => {
    setRun({ state: 'waiting' });
    setAttempt((n) => n + 1);
  };
  return { run, retry };
}

// ------------------------------------------------------------------ styles

const grid = css`
  display: grid;
  gap: ${t.space.xl};

  @media (width >= 1200px) { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
`;

const pane = css`
  display: grid;
  align-content: start;
  gap: ${t.space.md};
  min-width: 0;
`;

const label = css`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${t.space.md};
  min-height: 44px;
  font-family: ${t.font.mono};
  font-size: ${t.fontSize.sm};
  font-weight: 650;
`;

const code = css`
  border: 2px solid ${t.color.edge};
`;

// The compiler's long lines wrap, so the whole report reads without scrolling.
const report = css`
  white-space: pre-wrap;
  overflow-wrap: anywhere;
`;

const previews = css`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: ${t.space.md};
`;

// The compiler's colors for the notice, so they are data in `style`.
const preview = css`
  display: grid;
  gap: ${t.space.xs};
  padding: ${t.space.md} ${t.space.lg};
  border: 2px solid ${t.color.edge};
  font-size: ${t.fontSize.sm};
  font-weight: 650;
`;

const scheme = css`
  font-family: ${t.font.mono};
  font-size: ${t.fontSize.xs};
  font-weight: 400;
`;

const wait = css`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${t.space.md};
  padding: ${t.space.lg} ${t.space.xl};
  border: 2px dashed ${t.color.border};
`;

const yours = css`
  margin-top: ${t.space.section};
  padding-top: ${t.space.xl};
  border-top: 1.5px solid ${t.color.border};
`;

const yoursTitle = css`
  font-size: ${t.fontSize.xl};
  font-weight: 800;
  letter-spacing: -0.015em;
`;

const yoursText = css`
  max-width: ${t.width.read};
  margin: ${t.space.sm} 0 ${t.space.lg};
`;

const count = css`
  font-family: ${t.font.mono};
  font-weight: 700;
`;

const section = css`
  background: ${t.color.surface};
  color: ${t.color.text};

  & .${label}, & .${wait}, & .${yoursText} { color: ${t.color.muted}; }
`;

function Failed({ message, retry }: { message: string; retry: () => void }) {
  return (
    <p className={wait} role="alert">
      The compiler did not load ({message}).
      <button type="button" className={button('outline', 'sm')} onClick={retry}>
        Retry
      </button>
    </p>
  );
}

function Planted() {
  const [fix, setFix] = useState(false);
  const source = fix ? fixed : notice;
  const { ref, near } = useNear();
  const { run, retry } = useCompiler(near, source, (check) => {
    const { output, text } = check.check({ 'check/notice.tsx': source });
    const colors = (name: 'light' | 'dark') => ({
      background: check.color(output, 'color.notice', name),
      color: check.color(output, 'color.noticeText', name),
    });
    return {
      report: text,
      colors: { light: colors('light'), dark: colors('dark') } as Colors,
    };
  });
  const done = run.state === 'done' && run.key === source ? run : undefined;
  return (
    <div ref={ref} className={grid}>
      <div className={pane}>
        <div className={label}>
          <span>check/notice.tsx</span>
          <button
            type="button"
            className={button(fix ? 'outline' : 'solid', 'sm')}
            aria-pressed={fix}
            onClick={() => setFix(!fix)}
          >
            {fix ? 'Undo the fix' : 'Apply the fix'}
          </button>
        </div>
        <Code
          source={source}
          mark={fix ? fixedLine : undefined}
          copy
          className={code}
        />
      </div>
      <div className={pane} aria-live="polite">
        <div className={label}>
          <span>$ npx flair check</span>
        </div>
        {run.state === 'failed' ? (
          <Failed message={run.message} retry={retry} />
        ) : done ? (
          <>
            <Code source={done.report} className={`${code} ${report}`} />
            <div className={previews}>
              {(['light', 'dark'] as const).map((name) => (
                <div key={name} className={preview} style={done.colors[name]}>
                  <span className={scheme}>{name}</span>
                  Your trial ends in 3 days.
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className={wait}>Loading the compiler.</p>
        )}
      </div>
    </div>
  );
}

function ThisSite({ base }: { base: string | undefined }) {
  const deferred = useDeferredValue(base);
  const { ref, near } = useNear();
  const { run, retry } = useCompiler(near, deferred ?? '', (check) => {
    const { output, text } = check.check(check.siteWith(deferred));
    return { report: text, errors: output.diagnostics.length };
  });
  const done =
    run.state === 'done' && run.key === (base ?? '') ? run : undefined;
  return (
    <div ref={ref} className={yours}>
      <p className={crumb}>This page, with your color</p>
      <h3 className={yoursTitle}>
        Every source file of this site, checked with {base ?? pink}
      </h3>
      <p className={yoursText}>
        Your color goes in as a literal: as the theme's base, and in place of
        each run-time variable a layer points at, so that every pair is
        measured. What stays unverified is text on a transparent background.
      </p>
      {run.state === 'failed' ? (
        <Failed message={run.message} retry={retry} />
      ) : done ? (
        <>
          <p className={label}>
            <span className={count}>
              {done.errors === 0
                ? '0 errors'
                : `${done.errors} error${done.errors === 1 ? '' : 's'}`}
            </span>
          </p>
          <Code source={done.report} className={`${code} ${report}`} />
        </>
      ) : (
        <p className={wait}>Checking with {base ?? pink}…</p>
      )}
    </div>
  );
}

export function Check({ base }: { base: string | undefined }) {
  return (
    <Section
      id="check"
      group="Try it live"
      number="05"
      title="The contrast check"
      kicker="A bad pair, caught before it ships."
      lead={
        <>
          The planted defect of the agent evals: a notice that reads at 6.04:1
          in light and 1.99:1 in dark. The output is the real compiler's,
          running in this page on the file at the left. Then apply the fix that{' '}
          <a href="./llms.txt">llms.txt</a> teaches.
        </>
      }
    >
      <div className={section}>
        <Planted />
        <ThisSite base={base} />
      </div>
    </Section>
  );
}
