import { bareVar, toCss, type Overrides } from './core.js';

// Keep variable names distinct from regular CSS properties. The string index
// also makes this usable directly as a React style prop without a cast.
type Style = Record<string, string>;

/**
 * Map a partial token tree to inline CSS properties for one element. Pass
 * resolved input values here and use a layer to recompute dependent colors.
 * The result is fresh on every call and needs no document, even on the server.
 */
export function themeVars<T extends { readonly layer: unknown }>(
  theme: T,
  values: Overrides<Omit<NoInfer<T>, 'layer'>>,
): Style {
  const style: Style = {};
  function visit(refs: object, patch: object, path: string) {
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined) continue;
      const ref: unknown = Object.hasOwn(refs, key)
        ? (refs as Record<string, unknown>)[key]
        : undefined;
      if (
        ref &&
        typeof ref === 'object' &&
        value &&
        typeof value === 'object' &&
        !(value instanceof String) &&
        !Array.isArray(value)
      ) {
        visit(ref, value, path + key + '.');
        continue;
      }
      const name = typeof ref === 'string' && bareVar.exec(ref)?.[1];
      if (
        !name ||
        (typeof value !== 'string' &&
          typeof value !== 'number' &&
          !(value instanceof String))
      ) {
        throw new TypeError(
          `flair: expected a theme token and CSS value at ${path}${key}`,
        );
      }
      style[name] = toCss(String(value));
    }
  }
  visit(theme, values, '');
  return style;
}
