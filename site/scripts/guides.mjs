// Serve the exact guides even to clients that don't execute the page.
import { writeFileSync } from 'node:fs';
import { analyze, link, format } from 'flair/compiler';
import { files } from '../src/page/generate.ts';
import { guides } from '../src/guides.ts';

for (const { id, title, intro, sections } of guides) {
  const parts = ['# ' + title, intro];
  for (const { title, body, code } of sections) {
    parts.push('## ' + title, body);
    if (code) parts.push('```\n' + code + '\n```');
  }
  writeFileSync(
    new URL('../dist/' + id + '.md', import.meta.url),
    parts.join('\n\n') + '\n',
  );
}

// Keep examples in sync with the starter theme readers copy into their app.
const starter = guides.find(({ id }) => id === 'get-started').sections;
const theme = analyze(
  'theme.ts',
  starter.find((s) => s.code?.startsWith('// src/theme.ts')).code,
);
for (const guide of guides) {
  for (const { title, code } of guide.sections) {
    if (!code || !code.includes("from 'flair'")) continue;
    const files = [analyze('example.tsx', code)];
    if (code.includes("from './theme'")) {
      if (guide.id === 'system') {
        files.push(analyze('theme.ts', guide.sections[0].code));
      } else files.push(theme);
    }
    const errors = link(files).diagnostics;
    if (errors.length)
      throw new Error(
        title + '\n' + errors.map((d) => format(d, code)).join('\n'),
      );
  }
}

// Check the actual files that go into the starter, including near-black,
// pale and saturated accents and the switch between light and dark text.
const steps = ['00', '33', '66', '99', 'cc', 'ff'];
for (const r of steps) {
  for (const g of steps) {
    for (const b of steps) {
      const base = '#' + r + g + b;
      const result = link(
        files(base).map(({ name, source }) => analyze(name, source)),
      );
      if (result.diagnostics.length) {
        throw new Error(
          'Starter ' +
            base +
            '\n' +
            result.diagnostics.map((d) => format(d)).join('\n'),
        );
      }
    }
  }
}
