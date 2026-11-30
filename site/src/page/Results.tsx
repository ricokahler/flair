import { css } from 'flair';
import { t } from '../theme';
import { Bench } from './Bench';
import { Evals } from './Evals';
import { Section } from './Section';

const part = css`
  max-width: ${t.width.wide};
  margin: 0 auto ${t.space.xl};
  font-size: ${t.fontSize.xl};
  font-weight: 700;
  letter-spacing: -0.015em;

  * + & { margin-top: calc(2 * ${t.space.xxl}); }
`;

export function Results() {
  return (
    <Section
      id="results"
      eyebrow="Results"
      title="What it costs, and what agents did with it"
      lead="Benchmarks against plain CSS and two run-time CSS-in-JS libraries, and agent evals against Tailwind v4, each with its method and its limits."
    >
      <h3 className={part}>Benchmarks</h3>
      <Bench />
      <h3 className={part}>Agent evals</h3>
      <Evals />
    </Section>
  );
}
