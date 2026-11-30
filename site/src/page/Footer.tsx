import { css } from 'flair';
import { Logo } from '../components/Logo';
import { t } from '../theme';
import { github } from './Header';

const blob = `${github}/blob/master`;
const links = [
  ['GitHub', github],
  ['Specification', `${blob}/spec/SPEC.md`],
  ['llms.txt', `${blob}/packages/flair/llms.txt`],
  ['Benchmarks', `${blob}/bench/README.md`],
  ['Evals', `${blob}/evals/README.md`],
  ['This site', `${blob}/site/README.md`],
] as const;

const footer = css`
  margin-top: ${t.space.section};
  padding: ${t.space.xxl} ${t.space.lg};
  border-top: 1px solid ${t.color.border};
  background: ${t.color.surface};
  color: ${t.color.muted};
  font-size: ${t.fontSize.sm};

  & a { color: ${t.color.text}; text-decoration: none; }
  & a:hover { color: ${t.color.accentText}; }

  @media (width < 760px) { padding-bottom: 96px; }
`;

const inner = css`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${t.space.lg} ${t.space.xxl};
  max-width: ${t.width.wide};
  margin: 0 auto;
`;

const logo = css`
  font-size: 28px;
`;

const nav = css`
  display: flex;
  flex-wrap: wrap;
  gap: ${t.space.sm} ${t.space.xl};
`;

const fine = css`
  flex-basis: 100%;
`;

export function Footer() {
  return (
    <footer className={footer}>
      <div className={inner}>
        <Logo className={logo} />
        <nav className={nav} aria-label="More">
          {links.map(([label, href]) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
        </nav>
        <p className={fine}>
          MIT license. This site is built with Flair. Its logo is set in
          Pacifico, under the SIL Open Font License.
        </p>
      </div>
    </footer>
  );
}
