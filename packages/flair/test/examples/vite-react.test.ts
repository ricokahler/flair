// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { describe, expect, test } from 'vitest';
import { app, expectCompiled, files, serve } from './app';
import { checkDev } from './dev';
import { checkPricing } from './pricing';

const vite = app('vite-react');

describe('vite build', { timeout: 60_000 }, () => {
  checkPricing(vite, async () => {
    const build = vite.run('vite', ['build']);
    expect(build.status, build.output).toBe(0);
    return serve(vite, 'vite', (port) => [
      'preview',
      '--port',
      `${port}`,
      '--strictPort',
    ]);
  });

  test('blocks are in the stylesheet and nowhere else', () => {
    const dist = join(vite.dir, 'dist');
    expectCompiled(files(dist, '.js'));
    const [css, ...more] = files(dist, '.css');
    expect(more).toEqual([]);
    console.log(
      `vite-react stylesheet: ${gzipSync(readFileSync(css!)).length} bytes gzip`,
    );
  });
});

describe('vite dev', { timeout: 120_000 }, () => {
  checkDev(vite, 'src/Plan.tsx', () =>
    serve(vite, 'vite', (port) => ['--port', `${port}`, '--strictPort']),
  );
});
