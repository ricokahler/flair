import type { ReactNode } from 'react';
import { css } from 'flair';
import { Logo } from '../components/Logo';
import { t } from '../theme';

export const github = 'https://github.com/ricokahler/flair';

const links = [
  ['Demos', '#demos'],
  ['Check', '#check'],
  ['Components', '#components'],
  ['Results', '#results'],
  ['Setup', '#setup'],
] as const;

const header = css`
  position: sticky;
  top: 0;
  z-index: 10;
  background: ${t.color.surface};
  color: ${t.color.text};
  border-bottom: 1px solid ${t.color.border};

  & a { color: ${t.color.muted}; text-decoration: none; }
  & a:hover { color: ${t.color.text}; }
`;

const inner = css`
  display: flex;
  align-items: center;
  gap: ${t.space.xl};
  max-width: ${t.width.wide};
  height: 60px;
  margin: 0 auto;
  padding: 0 ${t.space.lg};
`;

const home = css`
  display: flex;
  margin-top: -4px;
  font-size: 30px;
  border-radius: ${t.radius.sm};

  &:focus-visible { outline: 2px solid ${t.color.accentText}; outline-offset: 4px; }
`;

const nav = css`
  display: flex;
  gap: ${t.space.lg};
  margin-right: auto;
  font-size: ${t.fontSize.sm};
  font-weight: 500;

  @media (width < 1040px) { display: none; }
`;

// Only on a phone, where the theme controls move to the bottom of the screen.
const repo = css`
  margin-left: auto;
  font-size: ${t.fontSize.sm};
  font-weight: 500;

  @media (width >= 760px) { display: none; }
`;

const spacer = css`
  flex: 1;

  @media (width >= 1040px), (width < 760px) { display: none; }
`;

export function Header({ children }: { children: ReactNode }) {
  return (
    <header className={header}>
      <div className={inner}>
        <a className={home} href="#top" aria-label="Flair, back to the top">
          <Logo />
        </a>
        <nav className={nav} aria-label="Sections">
          {links.map(([label, href]) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
          <a href={github}>GitHub</a>
        </nav>
        <span className={spacer} />
        <a className={repo} href={github}>
          GitHub
        </a>
        {children}
      </div>
    </header>
  );
}
