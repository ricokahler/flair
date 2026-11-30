import { css } from 'flair';
import { Badge } from '../components/Badge';
import { button } from '../components/Button';
import { Card } from '../components/Card';
import { Logo } from '../components/Logo';
import { t } from '../theme';
import { github } from './Header';

type Color = keyof typeof t.color;
const groups: { name: string; tokens: Color[] }[] = [
  {
    name: 'Neutrals',
    tokens: ['surface', 'raised', 'text', 'muted', 'border'],
  },
  {
    name: 'Accent',
    tokens: ['accent', 'accentHover', 'accentSoft', 'accentText', 'onAccent'],
  },
];

const lead = css`
  max-width: 36rem;
  margin-top: ${t.space.xl};
  font-size: clamp(1.0625rem, 0.95rem + 0.5vw, 1.25rem);
  line-height: 1.55;
  text-wrap: pretty;
`;

const points = css`
  display: grid;
  gap: ${t.space.xl};
  max-width: ${t.width.wide};
  margin: ${t.space.section} auto 0;
  padding: 0;
  list-style: none;

  @media (width >= 860px) { grid-template-columns: repeat(3, 1fr); }
`;

const point = css`
  padding-top: ${t.space.lg};
  border-top: 2px solid ${t.color.accent};
`;

const pointTitle = css`
  font-size: ${t.fontSize.md};
  font-weight: 700;
`;

const pointText = css`
  margin-top: ${t.space.sm};
  font-size: ${t.fontSize.sm};
  line-height: 1.6;
`;

const hero = css`
  padding: clamp(24px, 4vw, 56px) ${t.space.lg} 0;
  background: ${t.color.surface};
  color: ${t.color.text};

  & .${lead}, & .${pointText} { color: ${t.color.muted}; }
`;

const columns = css`
  display: grid;
  align-items: center;
  gap: ${t.space.xxl} 64px;
  max-width: ${t.width.wide};
  margin: 0 auto;

  @media (width >= 1100px) { grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); }
`;

// Pacifico's f reaches far below the line, so the title keeps its distance.
const wordmark = css`
  display: block;
  margin: 0 0 0.22em -0.04em;
  font-size: clamp(96px, 20vw, 176px);
  line-height: 1.2;
`;

const title = css`
  max-width: 20ch;
  font-size: clamp(2.25rem, 1.6rem + 2.4vw, 3.5rem);
  font-weight: 750;
  line-height: 1.05;
  letter-spacing: -0.035em;
  text-wrap: balance;
`;

const actions = css`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${t.space.md};
  margin-top: ${t.space.xxl};
`;

const link = css`
  text-decoration: none;
`;

const status = css`
  margin-top: ${t.space.xl};
`;

const derived = css`
  gap: ${t.space.xl};
`;

const base = css`
  display: flex;
  align-items: center;
  gap: ${t.space.md};
`;

const dot = css`
  width: 44px;
  height: 44px;
  border-radius: ${t.radius.full};
  background: ${t.color.accent};
`;

const mono = css`
  font-family: ${t.font.mono};
  font-size: ${t.fontSize.xs};
`;

const groupName = css`
  margin-bottom: ${t.space.sm};
  font-size: ${t.fontSize.xs};
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
`;

const swatches = css`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(88px, 1fr));
  gap: ${t.space.md} ${t.space.sm};
  margin: 0;
  padding: 0;
  list-style: none;
`;

// The token itself is the value, so it goes in `style`.
const swatch = css`
  height: 36px;
  margin-bottom: ${t.space.xs};
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.md};
`;

const caption = css`
  font-size: ${t.fontSize.sm};
  text-wrap: pretty;
`;

const card = css`
  & .${mono}, & .${groupName}, & .${caption} { color: ${t.color.muted}; }
`;

export function Hero({ picked }: { picked: string | undefined }) {
  return (
    <section id="top" className={hero} aria-labelledby="hero-title">
      <div className={columns}>
        <div>
          <Logo className={wordmark} />
          <h1 id="hero-title" className={title}>
            Real CSS, with colors checked before they ship.
          </h1>
          <p className={lead}>
            A build-time style system for people and coding agents. You write
            CSS in tagged templates, tokens are CSS variables, and colors are
            derived with color2k. A compiler written in Rust turns it all into
            one static stylesheet, and checks every text and background declared
            together, in light and in dark.
          </p>
          <div className={actions}>
            <a className={`${button('solid', 'lg')} ${link}`} href="#demos">
              See the demos
            </a>
            <a className={`${button('outline', 'lg')} ${link}`} href={github}>
              GitHub
            </a>
          </div>
          <p className={status}>
            <Badge>1.0 in development</Badge>
          </p>
        </div>
        <Card className={`${card} ${derived}`} aria-label="This page's colors">
          <div className={base}>
            <span className={dot} />
            <div>
              <div>One base color</div>
              <code className={mono}>
                {picked ? `--base: ${picked}` : "palette.base: '#d6336c'"}
              </code>
            </div>
          </div>
          {groups.map((group) => (
            <div key={group.name}>
              <h2 className={groupName}>{group.name}</h2>
              <ul className={swatches}>
                {group.tokens.map((token) => (
                  <li key={token}>
                    <div
                      className={swatch}
                      style={{ background: t.color[token] }}
                    />
                    <code className={mono}>{token}</code>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className={caption}>
            {picked
              ? 'Every swatch is a token, computed by your browser from your color with the formulas in theme.ts.'
              : 'Every swatch is a token, derived from the base in theme.ts and worked out by the compiler at build time.'}
          </p>
        </Card>
      </div>
      <ul className={points}>
        <li className={point}>
          <h2 className={pointTitle}>This page is a demo</h2>
          <p className={pointText}>
            Pick a base color and a scheme in the theme bar. Every color here is
            derived from them by your browser, from the formulas the compiler
            checked, and the contrast panel runs the compiler on this site with
            your color.
          </p>
        </li>
        <li className={point}>
          <h2 className={pointTitle}>Contrast in every layer</h2>
          <p className={pointText}>
            Text and background declared together below 4.5:1 fail the build,
            under the theme and every layer, in light and in dark. The error
            names the case that fails and the tokens that would pass.
          </p>
        </li>
        <li className={point}>
          <h2 className={pointTitle}>Shaped by agent evals</h2>
          <p className={pointText}>
            The API and its one page of docs were chosen by giving coding agents
            styling tasks and scoring what they built. Every rule the compiler
            enforces is on that page.
          </p>
        </li>
      </ul>
    </section>
  );
}
