import { useEffect, useRef } from 'react';
import { css } from 'flair';
import { Close, GitHub } from '../components/icons';
import { Logo } from '../components/Logo';
import { crumb } from '../components/press';
import { t } from '../theme';
import { nav } from './nav';

export const github = 'https://github.com/ricokahler/flair';
export const siblings = [
  { name: 'color2k', href: 'https://color2k.com', note: 'the color math' },
  {
    name: 'HackerUI',
    href: 'https://hacker-ui.netlify.app/',
    note: 'components on Flair',
  },
];

const brand = css`
  display: flex;
  align-items: baseline;
  gap: ${t.space.md};
  padding: 6px 4px 14px;
  border-radius: ${t.radius.md};
  text-decoration: none;
`;

const mark = css`
  font-size: 46px;
`;

const version = css`
  padding: 1px 6px;
  border: 1.5px solid ${t.color.edge};
  border-radius: ${t.radius.sm};
  font-family: ${t.font.mono};
  font-size: 11px;
  font-weight: 700;
`;

const groups = css`
  display: grid;
  gap: 22px;
`;

const groupName = css`
  margin: 0 0 4px;
  padding: 0 12px;
`;

const list = css`
  margin: 0;
  padding: 0;
  list-style: none;
`;

const item = css`
  display: flex;
  align-items: center;
  min-height: 44px;
  padding: 0 12px;
  border-left: 3px solid transparent;
  font-size: 15px;
  line-height: 1.25;
  text-decoration: none;
  transition: border-color 120ms, padding 140ms cubic-bezier(0.2, 0.8, 0.2, 1);

  &:hover, &:focus-visible { padding-left: 16px; }
  &[aria-current='true'] { font-weight: 700; }

  @media (width >= 1000px) and (pointer: fine) { min-height: 32px; }
`;

const out = css`
  display: grid;
  gap: 2px;
  margin: auto 0 0;
  padding: 14px 0 0;
  list-style: none;
`;

const outLink = css`
  display: flex;
  align-items: center;
  gap: ${t.space.sm};
  min-height: 40px;
  padding: 0 12px;
  border-radius: ${t.radius.md};
  font-size: 14px;
  text-decoration: none;

  & small { font-size: 12px; }
`;

const close = css`
  display: none;
  align-items: center;
  gap: ${t.space.sm};
  justify-self: end;
  min-height: 44px;
  padding: 0 14px;
  border: 2px solid ${t.color.edge};
  border-radius: ${t.radius.md};
  background: ${t.color.surface};
  color: ${t.color.text};
  font-weight: 700;
`;

// Fixed at the left on a wide screen. On a phone it is a sheet over the
// page that the toolbar's Menu button opens.
const rail = css`
  display: none;
  flex-direction: column;
  gap: 22px;
  background: ${t.color.surface};
  color: ${t.color.text};

  & .${brand} { color: ${t.color.text}; }
  & .${groupName} { color: ${t.color.muted}; }
  & .${item} { color: ${t.color.muted}; }
  & .${item}:hover, & .${item}:focus-visible { border-left-color: ${t.color.border}; color: ${t.color.text}; }
  & .${item}[aria-current='true'] { border-left-color: ${t.color.accent}; color: ${t.color.text}; }
  & .${out} { border-top: 1.5px solid ${t.color.border}; }
  & .${outLink} { color: ${t.color.text}; }
  & .${outLink} small { color: ${t.color.muted}; }
  & .${outLink}:hover, & .${outLink}:focus-visible { background: ${t.color.accentSoft}; }

  @media (width >= 1000px) {
    position: fixed;
    inset: 0 auto 0 0;
    z-index: 30;
    display: flex;
    width: ${t.width.rail};
    padding: 18px 14px 14px 18px;
    overflow-y: auto;
    border-right: 2px solid ${t.color.edge};
  }

  @media (width < 1000px) {
    &[data-open] {
      position: fixed;
      inset: 0;
      z-index: 60;
      display: flex;
      padding: 12px 16px 28px;
      overflow-y: auto;
      overscroll-behavior: contain;
    }
    & .${close} { display: inline-flex; }
    & .${item} { font-size: 17px; }
    & .${brand} { display: none; }
  }
`;

const sheetTop = css`
  display: flex;
  align-items: center;
  justify-content: space-between;

  @media (width >= 1000px) { display: block; }
`;

export function Rail({
  active,
  open,
  onClose,
}: {
  active: string;
  open: boolean;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const html = document.documentElement;
    const previous = html.style.overflow;
    html.style.overflow = 'hidden';
    const desktop = matchMedia('(width >= 1000px)');
    desktop.addEventListener('change', onClose);
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    addEventListener('keydown', onKey);
    return () => {
      html.style.overflow = previous;
      desktop.removeEventListener('change', onClose);
      document
        .querySelector<HTMLButtonElement>('[aria-controls="menu"]')
        ?.focus({ preventScroll: true });
      removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return (
    <nav
      id="menu"
      className={rail}
      aria-label="Sections"
      data-open={open ? '' : undefined}
      onClick={(event) => {
        if (!open) return;
        const link = (event.target as HTMLElement).closest<HTMLAnchorElement>(
          'a[href^="#"]',
        );
        if (!link) return;
        onClose();
        requestAnimationFrame(() => {
          const section = document.getElementById(link.hash.slice(1));
          if (!section) return;
          section.tabIndex = -1;
          section.focus({ preventScroll: true });
        });
      }}
    >
      <div className={sheetTop}>
        <a className={brand} href="#top" aria-label="Flair, back to the top">
          <Logo className={mark} />
          <span className={version}>1.0 alpha</span>
        </a>
        <button
          ref={closeRef}
          type="button"
          className={close}
          onClick={onClose}
        >
          <Close /> Close
        </button>
      </div>
      <div className={groups}>
        {nav.map((group) => (
          <section key={group.title} aria-label={group.title}>
            <h2 className={`${crumb} ${groupName}`}>{group.title}</h2>
            <ul className={list}>
              {group.items.map(({ id, title }) => (
                <li key={id}>
                  <a
                    className={item}
                    href={`#${id}`}
                    aria-current={active === id ? 'true' : undefined}
                  >
                    {title}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <ul className={out}>
        {siblings.map(({ name, href, note }) => (
          <li key={name}>
            <a className={outLink} href={href}>
              {name} <small>{note}</small>
            </a>
          </li>
        ))}
        <li>
          <a className={outLink} href={github}>
            <GitHub /> Source on GitHub
          </a>
        </li>
      </ul>
    </nav>
  );
}
