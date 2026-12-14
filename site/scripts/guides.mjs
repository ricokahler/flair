// Serve the exact guides even to clients that don't execute the page.
import { writeFileSync } from 'node:fs';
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
