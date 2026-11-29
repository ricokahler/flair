// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { describe, expect, test } from 'vitest';
import { app, expectCompiled, files, serve } from './app';
import { checkDev } from './dev';
import { checkPricing } from './pricing';

const next = app('next');
const output = join(next.dir, '.next');

// Next.js 16 builds with Turbopack unless given --webpack.
for (const bundler of ['turbopack', 'webpack']) {
  describe(`next build (${bundler})`, { timeout: 60_000 }, () => {
    checkPricing(next, async () => {
      const build = next.run('next', [
        'build',
        ...(bundler === 'webpack' ? ['--webpack'] : []),
      ]);
      expect(build.status, build.output).toBe(0);
      return serve(next, 'next', (port) => ['start', '--port', `${port}`]);
    });

    test('blocks are in the stylesheet and nowhere else', () => {
      expectCompiled([
        ...files(join(output, 'static'), '.js'),
        ...files(join(output, 'server'), '.js'),
      ]);
      const [css, ...more] = files(join(output, 'static'), '.css');
      expect(more).toEqual([]);
      console.log(
        `next (${bundler}) stylesheet: ${gzipSync(readFileSync(css!)).length} bytes gzip`,
      );
    });
  });
}

describe('next dev (turbopack)', { timeout: 120_000 }, () => {
  checkDev(next, 'app/Plan.tsx', () =>
    serve(next, 'next', (port) => ['dev', '--port', `${port}`]),
  );
});
