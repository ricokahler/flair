import type { ReactNode } from 'react';
import { css } from 'flair';
import { Code } from '../components/Code';
import { display } from '../components/press';
import { Tabs } from '../components/Tabs';
import { t } from '../theme';
import { install } from './Hero';
import { Section } from './Section';

const setups = [
  {
    label: 'Vite',
    source: `// vite.config.ts
import react from '@vitejs/plugin-react';
import flair from 'flair/vite';
import { defineConfig } from 'vite';

export default defineConfig({ plugins: [flair(), react()] });`,
  },
  {
    label: 'Next.js',
    source: `// next.config.mjs: webpack or Turbopack
import { withFlair } from 'flair/next';

export default withFlair({});`,
  },
  {
    label: 'SvelteKit',
    source: `// vite.config.ts
import { sveltekit } from '@sveltejs/kit/vite';
import flair from 'flair/vite';
import { defineConfig } from 'vite';

export default defineConfig({ plugins: [flair(), sveltekit()] });`,
  },
  {
    label: 'esbuild',
    source: `// build.mjs, run with \`node build.mjs\`
import { build } from 'esbuild';
import flair from 'flair/esbuild';

await build({
  entryPoints: ['src/main.ts'],
  bundle: true,
  outdir: 'dist',
  plugins: [flair()], // before any plugin that loads .ts or .css files
});`,
  },
];

const steps: { title: string; body: ReactNode; code: ReactNode }[] = [
  {
    title: 'Install the 1.0 alpha',
    body: (
      <>
        Flair 1.0 is not on npm yet, so install the package this site was built
        with. The <code>flair</code> on npm today is 0.3. Or take the studio's
        starter, which has this already.
      </>
    ),
    code: <Code source={install} copy />,
  },
  {
    title: 'Add the plugin for your build tool',
    body: (
      <>
        The plugin runs the compiler: it turns every block into a class name and
        one static stylesheet, and fails the build on an error.
      </>
    ),
    code: (
      <Tabs
        label="Build tool"
        tabs={setups.map(({ label, source }) => ({
          label,
          content: <Code source={source} copy />,
        }))}
      />
    ),
  },
  {
    title: 'One line in your CSS entry',
    body: (
      <>
        The CSS file your app already imports first. With no build tool at all,{' '}
        <code>flair</code> writes the same rules at run time instead.
      </>
    ),
    code: (
      <Code
        source={`/* src/index.css, or app/globals.css in Next.js */\n@import "flair";`}
        copy
      />
    ),
  },
  {
    title: 'Check your work',
    body: (
      <>
        The build runs these checks. Run them alone in CI, or hand the JSON to a
        coding agent with <a href="./llms.txt">llms.txt</a>.
      </>
    ),
    code: (
      <Code
        source={`npx flair check          # unknown tokens, raw colors, contrast in every layer
npx flair check --json   # the same as JSON, with a fix where one is known
npx flair manifest --md  # this project's tokens and layers`}
        copy
      />
    ),
  },
];

const number = css`
  font-size: 3.5rem;
  line-height: 0.9;
  -webkit-text-stroke: 2px ${t.color.edge};
  paint-order: stroke fill;
`;

const text = css`
  display: grid;
  align-content: start;
  gap: ${t.space.sm};

  & h3 { font-size: ${t.fontSize.lg}; font-weight: 800; line-height: 1.25; }
`;

const code = css`
  min-width: 0;
  overflow: hidden;
  border: 2px solid ${t.color.edge};
  background: ${t.color.code};
`;

const step = css`
  display: grid;
  grid-template-columns: 56px minmax(0, 1fr);
  gap: ${t.space.md} ${t.space.lg};
  padding: ${t.space.xl} 0;
  border-top: 1.5px solid ${t.color.border};

  & > .${code} { grid-column: 1 / -1; }

  @media (width >= 1100px) {
    grid-template-columns: 72px minmax(0, 0.8fr) minmax(0, 1.2fr);
    column-gap: ${t.space.xl};
    & > .${code} { grid-column: auto; }
  }
`;

const list = css`
  max-width: ${t.width.wide};
  margin: 0;
  padding: 0;
  list-style: none;
  counter-reset: step;
`;

const install_ = css`
  background: ${t.color.surface};
  color: ${t.color.text};

  & .${number} { color: ${t.color.accentText}; }
  & .${text} p { color: ${t.color.muted}; }
  & .${text} a { color: ${t.color.accentText}; }
  & .${text} code {
    padding: 1px 5px;
    border-radius: ${t.radius.sm};
    background: ${t.color.accentSoft};
    color: ${t.color.accentText};
    font-family: ${t.font.mono};
    font-size: 0.875em;
  }
`;

export function Install() {
  return (
    <Section
      id="install"
      group="Start"
      number="03"
      title="Install"
      kicker="A plugin and one line of CSS."
    >
      <ol className={`${install_} ${list}`}>
        {steps.map(({ title, body, code: source }, index) => (
          <li key={title} className={step}>
            <span className={`${display} ${number}`} aria-hidden="true">
              {index + 1}
            </span>
            <div className={text}>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
            <div className={code}>{source}</div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
