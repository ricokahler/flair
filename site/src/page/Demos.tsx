import badge from '../components/Badge.tsx?raw';
import button from '../components/Button.tsx?raw';
import AccentPicker from '../demos/accent-picker';
import accentPicker from '../demos/accent-picker.tsx?raw';
import Card from '../demos/card';
import card from '../demos/card.tsx?raw';
import DarkPanel from '../demos/dark-panel';
import darkPanel from '../demos/dark-panel.tsx?raw';
import Override from '../demos/override';
import override from '../demos/override.tsx?raw';
import Palette from '../demos/palette';
import palette from '../demos/palette.tsx?raw';
import Progress from '../demos/progress';
import progress from '../demos/progress.tsx?raw';
import Sale from '../demos/sale';
import sale from '../demos/sale.tsx?raw';
import SiteTheme from '../demos/site-theme';
import siteTheme from '../demos/site-theme.tsx?raw';
import Spinner from '../demos/spinner';
import spinner from '../demos/spinner.tsx?raw';
import ThemeToggle from '../demos/theme-toggle';
import themeToggle from '../demos/theme-toggle.tsx?raw';
import Variants from '../demos/variants';
import variants from '../demos/variants.tsx?raw';
import theme from '../theme.ts?raw';
import { Demo } from './Demo';
import { Section } from './Section';

const files = {
  'Button.tsx': button,
  'Badge.tsx': badge,
  'theme.ts': theme,
};
type Shared = keyof typeof files;

/** The demo's own file first, then the files it uses. */
const sources = (name: string, source: string, ...shared: Shared[]) => [
  { name, source },
  ...shared.map((file) => ({ name: file, source: files[file] })),
];

export function Demos() {
  return (
    <Section
      id="demos"
      eyebrow="Demos"
      title="Eleven small demos, each next to its code"
      lead={
        <>
          A coding agent, Claude Opus 5.5, first wrote these from{' '}
          <a href="https://github.com/ricokahler/flair/blob/master/packages/flair/llms.txt">
            <code>llms.txt</code>
          </a>{' '}
          alone, without running anything. The code shown is the code that runs
          on this page. What changed since, and why, is in{' '}
          <a href="https://github.com/ricokahler/flair/blob/master/site/README.md">
            the site's README
          </a>
          .
        </>
      }
    >
      <Demo
        id="card"
        index={1}
        title="Product card"
        files={sources('card.tsx', card, 'Button.tsx')}
        result={<Card />}
      >
        Spacing, radius, surface, text and accent all come from tokens. Hover
        the card: its border turns to the accent.
      </Demo>
      <Demo
        id="palette"
        index={2}
        title="Palette"
        stack
        files={sources('palette.tsx', palette, 'theme.ts')}
        result={<Palette />}
      >
        This site's color system. The palette is a base, two neutrals and two
        status hues, and every semantic token is derived from them, in light and
        in dark. Pick another base and the swatches follow.
      </Demo>
      <Demo
        id="accent-picker"
        index={3}
        title="Accent picker"
        files={sources(
          'accent-picker.tsx',
          accentPicker,
          'Button.tsx',
          'Badge.tsx',
        )}
        result={<AccentPicker />}
      >
        Five accents known only at run time. A layer points the accent at a CSS
        variable, and its hover, soft, text and on-accent colors follow,
        computed by the browser.
      </Demo>
      <Demo
        id="dark-panel"
        index={4}
        title="Dark panel"
        files={sources('dark-panel.tsx', darkPanel, 'Button.tsx')}
        result={<DarkPanel />}
      >
        A light section holding a panel that is always dark, whatever the system
        setting: a layer for each scheme.
      </Demo>
      <Demo
        id="sale"
        index={5}
        title="Sale, with a dark panel inside"
        files={sources('sale.tsx', sale, 'Button.tsx', 'Badge.tsx')}
        result={<Sale />}
      >
        Two layers at once. The sale makes the accent red, and the dark panel
        inside it is dark and still red.
      </Demo>
      <Demo
        id="progress"
        index={6}
        title="Progress"
        files={sources('progress.tsx', progress)}
        result={<Progress />}
      >
        A block is static. A value known only at run time goes through a CSS
        variable set in <code>style</code>.
      </Demo>
      <Demo
        id="override"
        index={7}
        title="Override"
        files={sources('override.tsx', override, 'Button.tsx')}
        result={<Override />}
      >
        The parent's class beats the button's own padding, with no{' '}
        <code>!important</code>: a file's styles come after the styles of every
        file it imports.
      </Demo>
      <Demo
        id="variants"
        index={8}
        title="Variants"
        files={sources('variants.tsx', variants, 'Button.tsx')}
        result={<Variants />}
      >
        A variant is an object of blocks, and a size is another. There is no
        variant API.
      </Demo>
      <Demo
        id="spinner"
        index={9}
        title="Spinner"
        files={sources('spinner.tsx', spinner)}
        result={<Spinner />}
      >
        Keyframes go in <code>css.global</code>, and a block uses them by name.
      </Demo>
      <Demo
        id="theme-toggle"
        index={10}
        title="Theme toggle"
        files={sources('theme-toggle.tsx', themeToggle, 'Button.tsx')}
        result={<ThemeToggle />}
      >
        Light, dark or the system's: the frame gets the layer for the choice, or
        none.
      </Demo>
      <Demo
        id="site-theme"
        index={11}
        title="Site theme"
        stack
        files={sources('site-theme.tsx', siteTheme, 'theme.ts', 'Button.tsx')}
        result={<SiteTheme />}
      >
        A small page from one base color and a scheme, both picked at run time.
        This whole site works the same way.
      </Demo>
    </Section>
  );
}
