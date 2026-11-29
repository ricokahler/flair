// What checks share. The token table is read from tasks/tokens.md, so agents
// and checks read one source.
import { readFileSync } from 'node:fs';

const table = readFileSync(
  new URL('../tasks/tokens.md', import.meta.url),
  'utf8',
);

/** `tokens.surface.dark`, `tokens.brand.light`, ...; a token with one value has it in both. */
export const tokens = Object.fromEntries(
  [
    ...table.matchAll(
      /^\|\s*([a-z-]+)\s*\|\s*`([^`]+)`\s*\|\s*(?:`([^`]+)`)?\s*\|$/gm,
    ),
  ].map(([, name, light, dark]) => [name, { light, dark: dark ?? light }]),
);

/** The hover mix of a color. */
export const hover = (color) =>
  tokens['brand-hover'].light.replace('<brand>', color);
