import { css } from 'flair';
import { Plan } from './Plan';
import { ThemeToggle } from './ThemeToggle';
import { dark, sale, t } from './theme';

const shell = css`
  max-width: 1080px;
  margin: 0 auto;
  padding: 0 ${t.space[4]} ${t.space[16]};

  @media (width >= 768px) { padding: 0 ${t.space[8]} ${t.space[16]}; }
`;

const header = css`
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 72px;
`;

const logo = css`
  font-size: ${t.size.lg};
  font-weight: 700;
  letter-spacing: -0.01em;
`;

const intro = css`
  padding: ${t.space[8]} 0 40px;
  text-align: center;

  @media (width >= 768px) { padding: 56px 0 ${t.space[16]}; }
`;

const title = css`
  font-size: ${t.size.title};
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.025em;
  text-wrap: balance;
`;

const lead = css`
  max-width: 34rem;
  margin: ${t.space[4]} auto 0;
  color: ${t.color.muted};
  font-size: ${t.size.lg};
  text-wrap: balance;
`;

const plans = css`
  display: grid;
  gap: ${t.space[4]};

  @media (width >= 900px) {
    grid-template-columns: repeat(3, 1fr);
    gap: ${t.space[6]};
  }
`;

// This page imports Plan, so this rule comes later and wins over Plan's own.
const featured = css`
  padding: ${t.space[8]};
  border-color: ${t.color.brand};

  @media (width >= 900px) { margin-block: calc(-1 * ${t.space[2]}); }
`;

const panel = css`
  display: grid;
  gap: ${t.space[4]};
  margin-top: ${t.space[6]};
  padding: ${t.space[6]};
  border: 1px solid ${t.color.line};
  border-radius: ${t.radius.lg};
  background: ${t.color.surface};
  color: ${t.color.text};

  @media (width >= 768px) {
    grid-template-columns: 1fr auto;
    align-items: center;
    padding: ${t.space[8]};
  }
`;

const panelTitle = css`
  font-size: ${t.size.lg};
  font-weight: 600;
`;

const panelText = css`
  margin-top: ${t.space[1]};
  color: ${t.color.muted};
`;

const contact = css`
  justify-self: start;
  padding: ${t.space[3]} ${t.space[4]};
  border-radius: ${t.radius.md};
  background: ${t.color.text};
  color: ${t.color.surface};
  font-weight: 600;
  text-decoration: none;

  &:hover { background: ${t.color.muted}; }
`;

export default function Page() {
  return (
    <div className={shell}>
      <header className={header}>
        <span className={logo}>Northwind</span>
        <ThemeToggle />
      </header>
      <main>
        <div className={intro}>
          <h1 className={title}>Simple pricing for teams that ship</h1>
          <p className={lead}>
            Start free, upgrade when your team grows, and cancel any time.
          </p>
        </div>
        <div className={plans}>
          <Plan
            id="hobby"
            name="Hobby"
            blurb="For side projects and demos."
            price={0}
            features={['3 projects', 'Preview deploys', 'Community support']}
          />
          <Plan
            id="pro"
            name="Pro"
            blurb="For small teams with real users."
            price={12}
            was={20}
            badge="Launch sale"
            claimed={72}
            features={['Unlimited projects', 'Custom domains', 'Email support']}
            className={`${sale} ${featured}`}
          />
          <Plan
            id="team"
            name="Team"
            blurb="For companies that need control."
            price={49}
            features={[
              'Everything in Pro',
              'Roles and audit log',
              'Priority support',
            ]}
          />
        </div>
        <aside className={`${dark} ${panel}`} data-testid="enterprise">
          <div>
            <h2 className={panelTitle}>Enterprise</h2>
            <p className={panelText}>
              Single sign-on, a 99.99% uptime SLA and an engineer who knows your
              setup.
            </p>
          </div>
          <a className={contact} href="mailto:sales@example.com">
            Talk to sales
          </a>
        </aside>
      </main>
    </div>
  );
}
