import { useEffect, useState, type ReactNode } from 'react';
import { css } from 'flair';
import { Logo } from '../components/Logo';
import { t } from '../theme';

export const github = 'https://github.com/ricokahler/flair';

const links = [
  ['Check', '#check'],
  ['Demos', '#demos'],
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
  flex: none;
  margin-top: -4px;
  font-size: 30px;
  border-radius: ${t.radius.sm};
  transition: opacity 150ms ease;

  &[data-hidden] { opacity: 0; pointer-events: none; }
  &:focus-visible { outline: 2px solid ${t.color.accentText}; outline-offset: 4px; }
`;

// Between a phone and a wide screen, the links scroll sideways in the room
// the theme controls leave.
const nav = css`
  display: flex;
  flex: 1;
  gap: ${t.space.lg};
  min-width: 0;
  overflow-x: auto;
  font-size: ${t.fontSize.sm};
  font-weight: 500;
  white-space: nowrap;
  scrollbar-width: none;
  mask-image: linear-gradient(to right, black calc(100% - 24px), transparent);

  @media (width < 760px) { display: none; }
`;

// Only on a phone, where the theme controls move to the bottom of the screen.
const repo = css`
  margin-left: auto;
  font-size: ${t.fontSize.sm};
  font-weight: 500;

  @media (width >= 760px) { display: none; }
`;

export function Header({ children }: { children: ReactNode }) {
  // One wordmark at a time: the header's shows once the hero's is gone.
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const wordmark = document.getElementById('wordmark');
    if (!wordmark) return;
    const observer = new IntersectionObserver(([entry]) =>
      setHidden(entry!.isIntersecting),
    );
    observer.observe(wordmark);
    return () => observer.disconnect();
  }, []);

  return (
    <header className={header}>
      <div className={inner}>
        <a
          className={home}
          href="#top"
          aria-label="Flair, back to the top"
          data-hidden={hidden ? '' : undefined}
          aria-hidden={hidden || undefined}
          tabIndex={hidden ? -1 : undefined}
        >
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
        <a className={repo} href={github}>
          GitHub
        </a>
        {children}
      </div>
    </header>
  );
}
