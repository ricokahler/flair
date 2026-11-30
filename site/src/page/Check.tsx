import { useEffect, useRef, useState } from 'react';
import { css } from 'flair';
import notice from '../../check/notice.tsx?raw';
import { button } from '../components/Button';
import { Code } from '../components/Code';
import { t } from '../theme';
import { Section } from './Section';

// The agent evals' planted defect, which the site's own build leaves out
// (package.json), and the repair `llms.txt` teaches: give the failing scheme
// its own value and keep the one that works.
const fixed = notice.replace("'#7a5600'", "'light-dark(#7a5600, #f2c86b)'");
const fixedLine =
  fixed.split('\n').findIndex((line) => line.includes('#f2c86b')) + 1;

type Run = {
  report: string;
  errors: number;
  /** The notice's colors in each scheme, as the compiler worked them out. */
  colors: Record<'light' | 'dark', { background: string; color: string }>;
};

/** Runs `flair check` on the example once the section is near the screen. */
function useCheck(source: string) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [run, setRun] = useState<Run>();
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => entry?.isIntersecting && setNear(true),
      { rootMargin: '600px' },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!near) return;
    let current = true;
    void import('./flair-check').then(async (check) => {
      await check.start();
      if (!current) return;
      const { output, text } = check.check({ 'check/notice.tsx': source });
      const colors = (scheme: 'light' | 'dark') => ({
        background: check.color(output, 'color.notice', scheme),
        color: check.color(output, 'color.noticeText', scheme),
      });
      setRun({
        report: text,
        errors: output.diagnostics.length,
        colors: { light: colors('light'), dark: colors('dark') },
      });
    });
    return () => {
      current = false;
    };
  }, [near, source]);
  return { ref, run };
}

const grid = css`
  display: grid;
  gap: ${t.space.xl};
  max-width: ${t.width.wide};
  margin: 0 auto;

  @media (width >= 1100px) { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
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
  min-height: 36px;
  font-family: ${t.font.mono};
  font-size: ${t.fontSize.sm};
  font-weight: 600;
`;

const code = css`
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.lg};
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
  border-radius: ${t.radius.md};
  font-size: ${t.fontSize.sm};
  font-weight: 600;
`;

const scheme = css`
  font-family: ${t.font.mono};
  font-size: ${t.fontSize.xs};
  font-weight: 400;
`;

const wait = css`
  padding: ${t.space.lg} ${t.space.xl};
  border: 1px dashed ${t.color.border};
  border-radius: ${t.radius.lg};
`;

const section = css`
  background: ${t.color.surface};
  color: ${t.color.text};

  & .${label}, & .${wait} { color: ${t.color.muted}; }
`;

export function Check() {
  const [fix, setFix] = useState(false);
  const source = fix ? fixed : notice;
  const { ref, run } = useCheck(source);
  return (
    <Section
      id="check"
      eyebrow="The check"
      title="A bad pair, caught before it ships"
      lead={
        <>
          The planted defect of the agent evals: a notice that reads at 6.04:1
          in light and 1.99:1 in dark. The output is the compiler's, running in
          this page on the file at the left. Then apply the fix that{' '}
          <code>llms.txt</code> teaches.
        </>
      }
    >
      <div ref={ref} className={`${section} ${grid}`}>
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
            className={code}
          />
        </div>
        <div className={pane}>
          <div className={label}>
            <span>$ npx flair check</span>
          </div>
          {run ? (
            <>
              <Code source={run.report} className={`${code} ${report}`} />
              <div className={previews}>
                {(['light', 'dark'] as const).map((name) => (
                  <div key={name} className={preview} style={run.colors[name]}>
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
    </Section>
  );
}
