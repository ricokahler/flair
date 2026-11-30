import { useState } from 'react';
import { Check } from './Check';
import { Components } from './Components';
import { Demos } from './Demos';
import { Footer } from './Footer';
import { Header } from './Header';
import { Hero } from './Hero';
import { share, shared, usePageTheme, type Scheme } from './page-theme';
import { Results } from './Results';
import { Setup } from './Setup';
import { ThemeBar } from './ThemeBar';

export function App() {
  const [link] = useState(shared);
  // No base: the theme's own colors, as the build worked them out.
  const [base, setBase] = useState(link.base);
  const [scheme, setScheme] = useState(link.scheme);
  usePageTheme(base, scheme);
  const onBase = (next: string | undefined) => {
    setBase(next);
    share(next, scheme);
  };
  const onScheme = (next: Scheme) => {
    setScheme(next);
    share(base, next);
  };
  return (
    <>
      <Header>
        <ThemeBar
          base={base}
          scheme={scheme}
          onBase={onBase}
          onScheme={onScheme}
        />
      </Header>
      <main>
        <Hero picked={base} />
        <Check />
        <Demos />
        <Components />
        <Results />
        <Setup />
      </main>
      <Footer />
    </>
  );
}
