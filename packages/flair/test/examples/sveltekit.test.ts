// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { describe, expect, test } from 'vitest';
import { app, expectCompiled, files, serve } from './app';
import { checkPricing } from './pricing';

const kit = app('sveltekit');

describe('vite build', { timeout: 60_000 }, () => {
  checkPricing(kit, async () => {
    const build = kit.run('vite', ['build']);
    expect(build.status, build.output).toBe(0);
    return serve(kit, 'vite', (port) => [
      'preview',
      '--port',
      `${port}`,
      '--strictPort',
    ]);
  });

  test('blocks are in the stylesheet and nowhere else', () => {
    const output = join(kit.dir, '.svelte-kit/output');
    expectCompiled(files(output, '.js'));
    const [css, ...more] = files(join(output, 'client'), '.css');
    expect(more).toEqual([]);
    console.log(
      `sveltekit stylesheet: ${gzipSync(readFileSync(css!)).length} bytes gzip`,
    );
  });
});
