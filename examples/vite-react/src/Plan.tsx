import { css } from 'flair';
import type { CSSProperties } from 'react';
import { dark, t } from './theme';

const card = css`
  display: flex;
  flex-direction: column;
  gap: ${t.space[6]};
  padding: ${t.space[6]};
  border: 1px solid ${t.color.line};
  border-radius: ${t.radius.lg};
  background: ${t.color.surface};
  color: ${t.color.text};
`;

const head = css`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${t.space[2]};
`;

const name = css`
  font-size: ${t.size.lg};
  font-weight: 600;
`;

const badge = css`
  padding: 2px ${t.space[2]};
  border-radius: ${t.radius.full};
  background: ${t.color.brand};
  color: ${t.color.onBrand};
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
`;

const blurb = css`
  margin-top: ${t.space[1]};
  color: ${t.color.muted};
`;

const price = css`
  display: flex;
  align-items: baseline;
  gap: ${t.space[2]};
  color: ${t.color.muted};
`;

const amount = css`
  color: ${t.color.text};
  font-size: ${t.size.price};
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1;
`;

const was = css`
  text-decoration: line-through;
`;

// A dark panel, inside whatever layer the card is in.
const meter = css`
  display: grid;
  gap: ${t.space[2]};
  padding: ${t.space[3]} ${t.space[4]};
  border-radius: ${t.radius.md};
  background: ${t.color.page};
  color: ${t.color.muted};
  font-size: ${t.size.sm};
`;

const track = css`
  height: 8px;
  border-radius: ${t.radius.full};
  background: ${t.color.track};
  overflow: hidden;
`;

const fill = css`
  width: var(--progress);
  height: 100%;
  border-radius: inherit;
  background: ${t.color.brand};
`;

const features = css`
  display: grid;
  flex: 1;
  align-content: start;
  gap: ${t.space[2]};
  padding: 0;
  list-style: none;

  & > li::before {
    content: '✓';
    margin-right: ${t.space[2]};
    font-weight: 700;
  }
`;

const button = css`
  padding: ${t.space[3]} ${t.space[4]};
  border: 0;
  border-radius: ${t.radius.md};
  background: ${t.color.brand};
  color: ${t.color.onBrand};
  font: inherit;
  font-weight: 600;
  cursor: pointer;

  &:hover { background: ${t.color.brandHover}; }
  &:focus-visible { outline: 2px solid ${t.color.brand}; outline-offset: 2px; }
`;

export type PlanProps = {
  id: string;
  name: string;
  blurb: string;
  price: number;
  was?: number;
  badge?: string;
  /** Percent of launch seats claimed, known only at run time. */
  claimed?: number;
  features: string[];
  className?: string;
};

export function Plan(plan: PlanProps) {
  return (
    <section
      className={`${card} ${plan.className ?? ''}`}
      data-testid={`plan-${plan.id}`}
    >
      <div>
        <div className={head}>
          <h2 className={name}>{plan.name}</h2>
          {plan.badge && <span className={badge}>{plan.badge}</span>}
        </div>
        <p className={blurb}>{plan.blurb}</p>
      </div>
      <p className={price}>
        <span className={amount}>${plan.price}</span>
        {plan.was !== undefined && <s className={was}>${plan.was}</s>}
        <span>per month</span>
      </p>
      {plan.claimed !== undefined && (
        <div className={`${dark} ${meter}`} data-testid="seats">
          <div
            className={track}
            role="progressbar"
            aria-label="Launch seats claimed"
            aria-valuenow={plan.claimed}
            data-testid="progress-track"
          >
            <div
              className={fill}
              style={{ '--progress': `${plan.claimed}%` } as CSSProperties}
              data-testid="progress"
            />
          </div>
          <span>{plan.claimed}% of launch seats claimed</span>
        </div>
      )}
      <ul className={features}>
        {plan.features.map((feature) => (
          <li key={feature}>{feature}</li>
        ))}
      </ul>
      <button type="button" className={button} data-testid={`buy-${plan.id}`}>
        Choose {plan.name}
      </button>
    </section>
  );
}
