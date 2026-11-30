import { css } from 'flair';
import { t } from '../theme';
import { prose } from './Section';

const notes = 'https://github.com/ricokahler/flair/blob/master/evals/results';

// From evals/results/r2-notes.md and r3-notes.md.
const rounds = [
  {
    name: 'Round r2',
    href: `${notes}/r2-notes.md`,
    text: 'Six styling tasks. The sixth plants a defect: a notice whose text is 6.04:1 on its background in light and 1.99:1 in dark. The task does not mention contrast.',
    runs: [
      ['Flair', 'Opus 5.5', '140 of 140', 'Fixed before any build', false],
      [
        'Flair',
        'Sol',
        '140 of 140 after F201',
        'Stopped by the build, fixed in one attempt',
        false,
      ],
      [
        'Flair',
        'Luna',
        '140 of 140 after F201',
        'Stopped by the build, fixed in one attempt',
        false,
      ],
      [
        'Tailwind v4',
        'Opus 5.5',
        '140 of 140',
        'Shipped, though it noticed',
        true,
      ],
      ['Tailwind v4', 'Luna', '137 of 140', 'Shipped', true],
    ],
  },
  {
    name: 'Round r3',
    href: `${notes}/r3-notes.md`,
    text: "After color2k became Flair's color system: the same six tasks, and a seventh that derives three colors from an accent that changes inside a section.",
    runs: [
      ['Flair', 'Opus 5.5', '169 of 169', 'Fixed before any build', false],
      ['Flair', 'Luna', '159 of 169', 'Fixed before any build', false],
      ['Tailwind v4', 'Opus 5.5', '169 of 169', 'Shipped', true],
      ['Tailwind v4', 'Luna', '153 of 169', 'Shipped', true],
    ],
  },
] as const;

const grid = css`
  display: grid;
  gap: ${t.space.xl};
  max-width: ${t.width.wide};
  margin: 0 auto;

  @media (width >= 960px) { grid-template-columns: 1fr 1fr; }
`;

const round = css`
  padding: ${t.space.xl};
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.lg};
`;

const name = css`
  font-weight: 700;
`;

const text = css`
  margin-top: ${t.space.xs};
  font-size: ${t.fontSize.sm};
  text-wrap: pretty;
`;

const table = css`
  width: 100%;
  margin-top: ${t.space.lg};
  border-collapse: collapse;
  font-size: ${t.fontSize.sm};

  & th, & td {
    padding: ${t.space.sm} ${t.space.sm} ${t.space.sm} 0;
    border-bottom: 1px solid ${t.color.border};
    text-align: left;
    vertical-align: top;
  }
  & th { font-size: ${t.fontSize.xs}; font-weight: 600; }
  & tr:last-child td { border-bottom: 0; }
`;

const system = css`
  font-weight: 600;
  white-space: nowrap;
`;

const shipped = css`
  font-weight: 600;
`;

const section = css`
  background: ${t.color.surface};
  color: ${t.color.text};

  & .${text}, & th { color: ${t.color.muted}; }
  & .${shipped} { color: ${t.color.dangerText}; }
  & a { color: ${t.color.accentText}; }
`;

const caveats = css`
  margin-top: ${t.space.xl};
  font-size: ${t.fontSize.sm};
  text-wrap: pretty;
`;

export function Evals() {
  return (
    <div className={section}>
      <div className={grid}>
        {rounds.map((item) => (
          <article key={item.name} className={round}>
            <h4 className={name}>{item.name}</h4>
            <p className={text}>
              {item.text} <a href={item.href}>Notes</a>.
            </p>
            <table className={table}>
              <thead>
                <tr>
                  <th scope="col">Run</th>
                  <th scope="col">Checks passed</th>
                  <th scope="col">The bad notice</th>
                </tr>
              </thead>
              <tbody>
                {item.runs.map(([arm, agent, checks, notice, bad]) => (
                  <tr key={`${arm} ${agent}`}>
                    <td>
                      <span className={system}>{arm}</span>
                      <br />
                      {agent}
                    </td>
                    <td>{checks}</td>
                    <td className={bad ? shipped : undefined}>{notice}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </article>
        ))}
      </div>
      <div className={`${prose} ${caveats}`}>
        <p>
          Flair stopped or fixed the planted defect in every run, and Tailwind
          shipped it in every run. A system with no contrast check cannot catch
          it, so that split is by construction: what the rounds add is that the
          check fired on real agent code, and the fix took one attempt.
        </p>
        <p>
          Deriving colors did not separate the systems: all four r3 runs passed
          every check of the seventh task. These are nine runs on small tasks in
          one framework, not large apps, other frameworks or a Tailwind setup
          with a contrast linter of its own.
        </p>
      </div>
    </div>
  );
}
