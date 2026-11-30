import { useState } from 'react';
import { Check } from './Check';
import { Components } from './Components';
import { Demos } from './Demos';
import { Footer } from './Footer';
import { Header } from './Header';
import { Hero } from './Hero';
import { usePageTheme, type Scheme } from './page-theme';
import { Results } from './Results';
import { Setup } from './Setup';
import { ThemeBar } from './ThemeBar';

export function App() {
  // No base: the theme's own colors, as the build worked them out.
  const [base, setBase] = useState<string>();
  const [scheme, setScheme] = useState<Scheme>('system');
  usePageTheme(base, scheme);
  return (
    <>
      <Header>
        <ThemeBar
          base={base}
          scheme={scheme}
          onBase={setBase}
          onScheme={setScheme}
        />
      </Header>
      <main>
        <Hero picked={base} />
        <Demos />
        <Check />
        <Components />
        <Results />
        <Setup />
      </main>
      <Footer />
    </>
  );
}
