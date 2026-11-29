// The share of pixels that differ between two screenshots, or null when one
// is missing or their sizes differ.
import { existsSync, readFileSync } from 'node:fs';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

export const pixelDiff = (a, b) => {
  if (!existsSync(a) || !existsSync(b)) return null;
  const [x, y] = [a, b].map((path) => PNG.sync.read(readFileSync(path)));
  if (x.width !== y.width || x.height !== y.height) return null;
  const different = pixelmatch(x.data, y.data, null, x.width, x.height, {
    threshold: 0.1,
  });
  return Number((different / (x.width * x.height)).toFixed(4));
};
