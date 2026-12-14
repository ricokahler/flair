import { useCallback, useEffect, useState } from 'react';
import { css } from 'flair';
import { t } from '../theme';
import { Check } from './Check';
import { Components } from './Components';
import { Demos } from './Demos';
import { Footer } from './Footer';
import { Guides } from './Guides';
import { Hero } from './Hero';
import { Install } from './Install';
import { useActive } from './nav';
import { share, shared, usePageTheme, type Scheme } from './page-theme';
import { Rail } from './Rail';
import { RecipeLab } from './RecipeLab';
import { Results } from './Results';
import { Studio } from './Studio';
import { Toolbar } from './Toolbar';

const skip = css`
  position: absolute;
  top: -80px;
  left: 12px;
  z-index: 100;
  padding: 12px 16px;
  border-radius: ${t.radius.md};
  background: ${t.color.text};
  color: ${t.color.surface};
  font-weight: 700;

  &:focus { top: 12px; }
`;

const column = css`
  min-width: 0;

  @media (width >= 1000px) { margin-left: ${t.width.rail}; }
`;

export function App() {
  const [{ base, scheme }, setTheme] = useState(shared);
  useEffect(() => {
    const restore = () => setTheme(shared());
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);
  const [menu, setMenu] = useState(false);
  const active = useActive();
  usePageTheme(base, scheme);

  function select(base: string | undefined, scheme: Scheme) {
    setTheme({ base, scheme });
    share(base, scheme);
  }
  const onBase = (next: string | undefined) => select(next, scheme);
  const onScheme = (next: Scheme) => select(base, next);
  const reset = () => select(undefined, 'system');
  const closeMenu = useCallback(() => setMenu(false), []);

  return (
    <>
      <a inert={menu} className={skip} href="#content">
        Skip to content
      </a>
      <Rail active={active} open={menu} onClose={closeMenu} />
      <div className={column} inert={menu}>
        <Toolbar
          base={base}
          scheme={scheme}
          onBase={onBase}
          onScheme={onScheme}
          menuOpen={menu}
          onMenu={() => setMenu(true)}
        />
        <main id="content" tabIndex={-1}>
          <Hero base={base} onBase={onBase} />
          <Studio base={base} scheme={scheme} onBase={onBase} onReset={reset} />
          <Install />
          <RecipeLab />
          <Check base={base} />
          <Guides />
          <Demos />
          <Components />
          <Results />
        </main>
        <Footer />
      </div>
    </>
  );
}
