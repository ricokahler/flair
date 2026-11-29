import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { canonical } from './canonical';
import { reset, stylesheet } from './page';

const fixtures = join(import.meta.dirname, '../../../spec/fixtures');
const names = readdirSync(fixtures, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

// `vitest -u` rewrites each expected.css from the runtime.
test.each(names)('fixture %s (SPEC 6.6)', async (name) => {
  reset();
  await import(/* @vite-ignore */ join(fixtures, name, 'main.ts'));
  await expect(canonical(stylesheet())).toMatchFileSnapshot(
    join(fixtures, name, 'expected.css'),
  );
});
