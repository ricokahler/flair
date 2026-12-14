import { css } from 'flair';
import { GitHub } from '../components/icons';
import { Logo } from '../components/Logo';
import { crumb, display } from '../components/press';
import { t } from '../theme';
import { github, siblings } from './Rail';

const fonts = `${github}/tree/master/site/src/fonts`;

const family = css`
  display: grid;
  gap: ${t.space.md};
  margin: 0;
  padding: 0;
  list-style: none;

  @media (width >= 900px) { grid-template-columns: repeat(3, minmax(0, 1fr)); }
`;

const sibling = css`
  display: grid;
  gap: 4px;
  height: 100%;
  padding: ${t.space.lg};
  border: 2px solid ${t.color.edge};
  border-radius: ${t.radius.md};
  text-decoration: none;
  transition: translate 140ms ease, box-shadow 140ms ease;

  & b { font-family: ${t.font.display}; font-size: 1.75rem; font-weight: 400; line-height: 1; text-transform: uppercase; }
  & span { font-size: ${t.fontSize.sm}; }
  &:hover, &:focus-visible { translate: -2px -2px; box-shadow: 5px 5px 0 ${t.color.lift}; }
`;

const close = css`
  display: grid;
  gap: ${t.space.lg};
  margin-bottom: ${t.space.xxl};
`;

const big = css`
  font-size: clamp(2.5rem, 1.5rem + 4vw, 4.5rem);
`;

const bottom = css`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: ${t.space.md} ${t.space.xl};
  margin-top: ${t.space.xxl};
  padding-top: ${t.space.lg};
  border-top: 1.5px solid ${t.color.border};
  font-size: ${t.fontSize.sm};
`;

const links = css`
  display: flex;
  flex-wrap: wrap;
  gap: 0 ${t.space.lg};
  margin: 0;
  padding: 0;
  list-style: none;

  & a { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; text-underline-offset: 3px; }
`;

const mark = css`
  font-size: 40px;
`;

const footer = css`
  margin-top: ${t.space.section};
  padding: ${t.space.xxl} ${t.space.gutter} ${t.space.xl};
  border-top: 2px solid ${t.color.edge};
  background: ${t.color.surface};
  color: ${t.color.text};

  & .${sibling} { color: ${t.color.text}; }
  & .${sibling} span, & .${bottom}, & .${close} > p:first-child { color: ${t.color.muted}; }
  & .${links} a { color: ${t.color.text}; }
`;

export function Footer() {
  return (
    <footer className={footer}>
      <div className={close}>
        <p className={crumb}>The family</p>
        <p className={`${display} ${big}`}>Three tools, one color.</p>
      </div>
      <ul className={family}>
        <li>
          <a className={sibling} href={github}>
            <b>Flair</b>
            <span>This style system: source, issues and the 1.0 work.</span>
          </a>
        </li>
        {siblings.map(({ name, href }) => (
          <li key={name}>
            <a className={sibling} href={href}>
              <b>{name}</b>
              <span>
                {name === 'color2k'
                  ? 'The 2.5 kB color library whose functions Flair derives with.'
                  : 'A component library built on Flair, from the same author.'}
              </span>
            </a>
          </li>
        ))}
      </ul>
      <div className={bottom}>
        <Logo className={mark} />
        <ul className={links}>
          <li>
            <a href="./llms.txt">llms.txt, for agents</a>
          </li>
          <li>
            <a href={`${github}/blob/master/site/README.md`}>About this site</a>
          </li>
          <li>
            <a href={fonts}>Fonts: Pacifico and Anton, SIL OFL</a>
          </li>
          <li>
            <a href={github}>
              <GitHub /> GitHub
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
