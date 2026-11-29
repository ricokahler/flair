// Small projects on disk for the front-door tests.

import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

export const write = (root: string, files: Record<string, string>) => {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
};

/** A new project folder holding `files`, with this package installed as `flair`. */
export const fixture = (files: Record<string, string>) => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'flair-')));
  write(root, files);
  mkdirSync(join(root, 'node_modules'), { recursive: true });
  symlinkSync(
    join(import.meta.dirname, '..'),
    join(root, 'node_modules/flair'),
  );
  return root;
};

export const theme = `import { theme } from 'flair';

export const t = theme({
  color: { text: '#1c1c1f', surface: '#ffffff' },
  space: { md: '16px' },
});
`;

/** A file with one block that uses an unknown token on line 4. */
export const broken = `import { css } from 'flair';
import { t } from './theme';

export const card = css\`padding: \${t.space.lg};\`;
`;
