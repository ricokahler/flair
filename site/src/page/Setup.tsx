import { css } from 'flair';
import { Code } from '../components/Code';
import { Tabs } from '../components/Tabs';
import { t } from '../theme';
import { Section } from './Section';

const entry = `/* The CSS file your app already imports first */
@import "flair";`;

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
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import flair from 'flair/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [flair(), sveltekit({ adapter: adapter() })],
});`,
  },
];

const check = `npx flair check          # unknown tokens, raw colors, contrast in every layer
npx flair check --json   # the same as JSON, with a fix where one is known
npx flair manifest --md  # this project's tokens and layers`;

const steps = css`
  display: grid;
  gap: ${t.space.xl};
  max-width: ${t.width.wide};
  margin: 0 auto;

  & > * { max-width: ${t.width.read}; }
`;

const step = css`
  display: grid;
  gap: ${t.space.md};
`;

const label = css`
  font-weight: 700;
`;

const box = css`
  overflow: hidden;
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.lg};
  background: ${t.color.code};
`;

const bordered = css`
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.lg};
`;

export function Setup() {
  return (
    <Section
      id="setup"
      eyebrow="Setup"
      title="A plugin and one line of CSS"
      lead={
        <>
          Flair 1.0 is in development and not on npm yet: <code>master</code> is
          1.0, and Flair 0.3 remains on npm as <code>flair</code>. With no build
          tool, importing <code>flair</code> writes the same rules to a{' '}
          <code>&lt;style&gt;</code> element at run time.
        </>
      }
    >
      <div className={steps}>
        <div className={step}>
          <h3 className={label}>1. The plugin for your build tool</h3>
          <Tabs
            className={box}
            label="Build tool"
            tabs={setups.map(({ label: name, source }) => ({
              label: name,
              content: <Code source={source} />,
            }))}
          />
        </div>
        <div className={step}>
          <h3 className={label}>2. One line in your CSS entry</h3>
          <Code source={entry} className={bordered} />
        </div>
        <div className={step}>
          <h3 className={label}>3. Check your work</h3>
          <Code source={check} className={bordered} />
          <p>The build runs the same checks and fails on any error.</p>
        </div>
      </div>
    </Section>
  );
}
