import type { CSSProperties } from 'react';
import { css } from 'flair';
import results from '../../../bench/results/2026-11-29.json';
import { t } from '../theme';

const bench = 'https://github.com/ricokahler/flair/blob/master/bench/README.md';

type Arm = keyof typeof results.browser;
const arms: { arm: Arm; name: string }[] = [
  { arm: 'css', name: 'Plain CSS' },
  { arm: 'flair', name: 'Flair, compiled' },
  { arm: 'emotion', name: 'Emotion' },
  { arm: 'styled-components', name: 'styled-components' },
];

/** The value at fraction `p` of the sorted values, as bench/report.mjs takes it. */
const quantile = (values: number[], p: number) => {
  const sorted = [...values].sort((a, b) => a - b);
  const at = (sorted.length - 1) * p;
  const low = Math.floor(at);
  const high = Math.ceil(at);
  return sorted[low]! + (sorted[high]! - sorted[low]!) * (at - low);
};

const number = (value: number) =>
  value.toLocaleString('en-US', { maximumFractionDigits: 0 });

const cpu = arms.map(({ arm, name }) => {
  const times = results.browser[arm].samples.map((sample) => sample.paintCpu);
  return {
    name,
    flair: arm === 'flair',
    value: quantile(times, 0.5),
    note: `${number(quantile(times, 0.25))} to ${number(quantile(times, 0.75))}`,
  };
});

const floor = results.browser.css.shipped.js.gzip;
const bytes = arms.map(({ arm, name }) => ({
  name,
  flair: arm === 'flair',
  value: results.browser[arm].shipped.js.gzip - floor,
  note: '',
}));

const charts = css`
  display: grid;
  gap: ${t.space.xxl};
  max-width: ${t.width.wide};
  margin: 0 auto;

  @media (width >= 960px) { grid-template-columns: 1fr 1fr; }
`;

const figure = css`
  margin: 0;
  padding: ${t.space.xl};
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.lg};
`;

const caption = css`
  font-weight: 700;
`;

const unit = css`
  margin-top: ${t.space.xs};
  font-size: ${t.fontSize.sm};
`;

const rows = css`
  display: grid;
  gap: ${t.space.lg};
  margin: ${t.space.xl} 0 0;
  padding: 0;
  list-style: none;
`;

const footnote = css`
  margin-top: ${t.space.lg};
  font-size: ${t.fontSize.sm};
`;

const head = css`
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0 ${t.space.md};
  font-size: ${t.fontSize.sm};
`;

const value = css`
  margin-left: auto;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  text-align: right;
`;

const note = css`
  font-weight: 400;
`;

const track = css`
  height: 10px;
  margin-top: 6px;
`;

// The bar's length is data, so it comes in through a CSS variable.
const bar = css`
  width: calc(var(--share) * 100%);
  min-width: 2px;
  height: 100%;
  border-radius: 0 4px 4px 0;
  background: ${t.color.muted};
`;

const flairBar = css`
  background: ${t.color.accent};
`;

const method = css`
  max-width: ${t.width.wide};
  margin: ${t.space.lg} auto 0;
  font-size: ${t.fontSize.sm};
`;

const section = css`
  background: ${t.color.surface};
  color: ${t.color.text};

  & .${unit}, & .${note}, & .${method}, & .${footnote} { color: ${t.color.muted}; }
  & a { color: ${t.color.accentText}; }
`;

function Chart({
  title,
  description,
  data,
  format,
  reading,
}: {
  title: string;
  description: string;
  data: typeof cpu;
  format: (value: number) => string;
  /** What to read from it, under the bars. */
  reading?: string;
}) {
  const max = Math.max(...data.map((row) => row.value));
  return (
    <figure className={figure}>
      <figcaption>
        <div className={caption}>{title}</div>
        <div className={unit}>{description}</div>
      </figcaption>
      <ul className={rows}>
        {data.map((row) => (
          <li key={row.name}>
            <div className={head}>
              <span>{row.name}</span>
              <span className={value}>
                {format(row.value)}
                {row.note && <span className={note}> ({row.note})</span>}
              </span>
            </div>
            <div className={track} aria-hidden="true">
              <div
                className={`${bar} ${row.flair ? flairBar : ''}`}
                style={{ '--share': row.value / max } as CSSProperties}
              />
            </div>
          </li>
        ))}
      </ul>
      {reading && <p className={footnote}>{reading}</p>}
    </figure>
  );
}

export function Bench() {
  return (
    <div className={section}>
      <div className={charts}>
        <Chart
          title="Main-thread CPU to the first styled paint"
          description="Milliseconds, median of 30 loads, quartiles in parentheses. Lower is better."
          data={cpu}
          format={(ms) => `${number(ms)} ms`}
          reading="Flair and plain CSS are within noise."
        />
        <Chart
          title="JavaScript shipped beyond plain CSS"
          description="Bytes of the production build, gzip. Lower is better."
          data={bytes}
          format={(size) => `${number(size)} B`}
        />
      </div>
      <p className={method}>
        One page of 1,000 product cards, written once per library with the same
        computed styles, in Chromium with the CPU throttled 4x, run on{' '}
        {results.date}.{' '}
        <a href={bench}>The method, every number and what it does not show</a>.
      </p>
    </div>
  );
}
