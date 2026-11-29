// @vitest-environment node
import { expect, test } from 'vitest';
import { withFlair } from '../src/next';
import { fixture } from './fixture';

test('withFlair keeps the config and registers flair/loader for Turbopack and webpack', () => {
  const svg = { loaders: ['@svgr/webpack'], as: '*.js' };
  const config = withFlair({
    reactStrictMode: true,
    turbopack: { rules: { '*.svg': svg } },
    webpack: (webpack) => ({ ...webpack, own: true }),
  });
  expect(config.reactStrictMode).toBe(true);
  expect(config.transpilePackages).toEqual([]);
  expect(config.turbopack.rules).toEqual({
    '*.svg': svg,
    '*.{js,jsx,mjs,cjs,ts,tsx,mts,cts,css}': {
      condition: { content: /["']flair["']/ },
      loaders: ['flair/loader'],
    },
  });
  const webpack = config.webpack({ module: { rules: [] } }, undefined as never);
  expect(webpack).toEqual({
    own: true,
    module: {
      rules: [
        {
          resource: /\.([cm]?[jt]sx?|css)$/,
          enforce: 'pre',
          use: ['flair/loader'],
        },
      ],
    },
  });
});

test('withFlair has Next compile the libs, from package.json', () => {
  const root = fixture({
    'package.json': JSON.stringify({ flair: { libs: ['@acme/ui'] } }),
    'node_modules/@acme/ui/package.json': '{ "name": "@acme/ui" }',
  });
  const cwd = process.cwd();
  process.chdir(root);
  try {
    expect(
      withFlair({ transpilePackages: ['other'] }).transpilePackages,
    ).toEqual(['other', '@acme/ui']);
  } finally {
    process.chdir(cwd);
  }
});
