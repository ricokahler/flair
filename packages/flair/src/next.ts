// flair/next: `withFlair(config)` is the whole Next.js setup. It registers
// flair/loader under Turbopack and under webpack for scripts and CSS files,
// where the loader tells sources apart, and has Next compile the libs.

import { project } from './project.js';

const loader = 'flair/loader';

type Webpack = { module: { rules: unknown[] } };
type Config = {
  transpilePackages?: string[];
  turbopack?: { rules?: Record<string, unknown> };
  webpack?: ((config: Webpack, context: never) => Webpack) | null;
};
type WithFlair = Required<{ [K in keyof Config]: NonNullable<Config[K]> }>;

export const withFlair = <T extends Config>(config: T): T & WithFlair => ({
  ...config,
  // A lib ships its source, which Next leaves alone in node_modules otherwise.
  transpilePackages: [...(config.transpilePackages ?? []), ...project().libs],
  turbopack: {
    ...config.turbopack,
    rules: {
      ...config.turbopack?.rules,
      // Only files that name flair: sources that import it, and the CSS entry.
      '*.{js,jsx,mjs,cjs,ts,tsx,mts,cts,css}': {
        condition: { content: /["']flair["']/ },
        loaders: [loader],
      },
    },
  },
  webpack(webpack: Webpack, context: never) {
    webpack.module.rules.push({
      // In `resource`, not `test`: Next turns its own CSS support off when a
      // rule's `test` matches CSS files.
      resource: /\.([cm]?[jt]sx?|css)$/,
      enforce: 'pre',
      use: [loader],
    });
    return config.webpack ? config.webpack(webpack, context) : webpack;
  },
});
