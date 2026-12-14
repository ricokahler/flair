// Build from the same sources the visitor inspected. No project or color
// goes to a server. The zip library loads only on a download.
import { files } from './generate';

export function project(base: string) {
  if (!/^#[a-f0-9]{6}$/i.test(base)) throw new Error('Expected a hex color');
  const manifest = {
    name: 'my-flair-theme',
    private: true,
    type: 'module',
    scripts: { dev: 'vite', build: 'tsc && vite build', check: 'flair check' },
    dependencies: {
      flair: 'file:./flair.tgz',
      react: '19.3.1',
      'react-dom': '19.3.1',
    },
    devDependencies: {
      '@types/react': '19.3.3',
      '@types/react-dom': '19.3.0',
      typescript: '7.0.2',
      vite: '8.4.0',
    },
  };
  return {
    'package.json': JSON.stringify(manifest, null, 2),
    'tsconfig.json': JSON.stringify(
      {
        compilerOptions: {
          target: 'ES2022',
          module: 'ESNext',
          moduleResolution: 'bundler',
          jsx: 'react-jsx',
          strict: true,
          noEmit: true,
          skipLibCheck: true,
          types: ['vite/client'],
        },
        include: ['src'],
      },
      null,
      2,
    ),
    'vite.config.ts': `import flair from 'flair/vite';

export default { plugins: [flair()] };
`,
    'index.html': `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>My Flair theme</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,
    'src/index.css': `@import "flair";

body {
  margin: 0;
  font: 1rem/1.5 system-ui, sans-serif;
  background: var(--color-surface);
  color: var(--color-text);
}

#root { max-width: 44rem; margin: auto; padding: var(--space-xl); }
label { display: flex; align-items: center; gap: var(--space-sm); }
main { display: grid; gap: var(--space-lg); margin-top: var(--space-lg); }
h2, p { margin: 0; }
button { cursor: pointer; font: inherit; }
`,
    'src/main.tsx': `import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';

// Production CSS may shorten #ffff00 to #ff0 or replace #ff0000 with red.
// The color picker needs the full six-digit value.
function defaultColor() {
  const css = getComputedStyle(document.documentElement);
  const context = document.createElement('canvas').getContext('2d')!;
  context.fillStyle = css.getPropertyValue('--input-base').trim();
  return context.fillStyle;
}

function Preview() {
  const [color, setColor] = useState(defaultColor);
  return (
    <>
      <label>
        Accent
        <input type="color" value={color} onChange={e => setColor(e.target.value)} />
        {color}
      </label>
      <App color={color} />
    </>
  );
}

createRoot(document.getElementById('root')!).render(<Preview />);
`,
    'README.md': `# Your Flair theme

Use Node 22.13 or newer. Run npm install, then npm run dev.
Edit src/theme.ts to change the palette. Use the color input to try
a different accent without rebuilding. Run npm run check to inspect
the default colors and npm run build to produce the static app.
`,
    ...Object.fromEntries(
      files(base).map(({ name, source }) => ['src/' + name, source]),
    ),
  };
}

export async function downloadStarter(base: string) {
  const [{ zipSync, strToU8 }, response] = await Promise.all([
    import('fflate'),
    fetch(import.meta.env.DEV ? './dist/flair.tgz' : './flair.tgz'),
  ]);
  const pkg = new Uint8Array(await response.arrayBuffer());
  if (!response.ok || pkg[0] !== 0x1f || pkg[1] !== 0x8b) {
    throw new Error('Could not load the Flair package');
  }
  const archive = zipSync({
    'flair-starter/flair.tgz': [pkg, { level: 0 }],
    ...Object.fromEntries(
      Object.entries(project(base)).map(([path, text]) => [
        'flair-starter/' + path,
        strToU8(text),
      ]),
    ),
  });
  const url = URL.createObjectURL(
    new Blob([new Uint8Array(archive)], { type: 'application/zip' }),
  );
  const link = document.createElement('a');
  link.download = 'flair-' + base.slice(1) + '.zip';
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
