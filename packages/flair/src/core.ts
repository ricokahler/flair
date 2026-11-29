// The pure half of Flair: how tokens become CSS variables and how a theme or a
// layer becomes a rule. Both entry points (`flair` and `flair/static`) and the
// conformance tests use it. See spec/SPEC.md sections 2 and 3.

type Leaf = string | number;

export type TokenTree = { readonly [key: string]: Leaf | TokenTree };

/** The same shape as the tokens, with every leaf a `var(--name)` string. */
export type Vars<T> = {
  readonly [K in keyof T]: T[K] extends Leaf ? string : Vars<T[K]>;
};

/** A partial token tree: the tokens a layer changes. */
export type Overrides<T> = {
  readonly [K in keyof T]?: T[K] extends Leaf ? Leaf : Overrides<T[K]>;
};

export type Theme<T> = Vars<T> & {
  /** Declares a theme layer and returns its class name, which is `name`. */
  readonly layer: (name: string, overrides: Overrides<T>) => string;
};

/** One token, flattened: its CSS variable and its CSS value. */
export type Declaration = readonly [name: string, value: string];

const segment = (key: string) =>
  key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

export const variable = (path: readonly string[]) =>
  `--${path.map(segment).join('-')}`;

const value = (leaf: Leaf) =>
  String(leaf)
    .trim()
    .replace(
      /\{([A-Za-z0-9_.]+)\}/g,
      (_, path: string) => `var(${variable(path.split('.'))})`,
    );

/** Tokens in order (SPEC 2.4), each as a variable name and a resolved value. */
export const flatten = (
  tree: object,
  path: readonly string[] = [],
): Declaration[] =>
  Object.entries(tree).flatMap(([key, child]) =>
    typeof child === 'object' && child !== null
      ? flatten(child, [...path, key])
      : [[variable([...path, key]), value(child as Leaf)] as const],
  );

/** The tokens' shape with `var(--name)` leaves. */
export const references = <T extends TokenTree>(
  tree: T,
  path: readonly string[] = [],
): Vars<T> =>
  Object.fromEntries(
    Object.entries(tree).map(([key, child]) => [
      key,
      typeof child === 'object' && child !== null
        ? references(child, [...path, key])
        : `var(${variable([...path, key])})`,
    ]),
  ) as Vars<T>;

const rule = (selector: string, declarations: readonly Declaration[]) =>
  `${selector}{${declarations.map(([name, value]) => `${name}:${value};`).join('')}}`;

export const themeRule = (tokens: readonly Declaration[]) =>
  rule(':root', tokens);

/**
 * A layer's rule: its overrides, then every derived token that depends on
 * one of them, re-declared so it is computed again inside the layer.
 */
export const layerRule = (
  tokens: readonly Declaration[],
  name: string,
  overrides: readonly Declaration[],
) => {
  const changed = new Set(overrides.map(([name]) => name));
  const values = new Map([...tokens, ...overrides]);
  const affected = new Set<string>();
  const stale = (name: string) => changed.has(name) || affected.has(name);
  let size = -1;
  while (size !== affected.size) {
    size = affected.size;
    for (const [token] of tokens) {
      if (stale(token)) continue;
      const uses = values.get(token)!.matchAll(/var\((--[A-Za-z0-9_-]+)\)/g);
      if ([...uses].some(([, used]) => stale(used))) affected.add(token);
    }
  }
  return rule(`.${name}`, [
    ...overrides,
    ...tokens.filter(([token]) => affected.has(token)),
  ]);
};

/** cyrb53: a 53-bit string hash over UTF-16 code units (public domain, bryc). */
export const hash53 = (text: string) => {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const unit = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ unit, 2654435761);
    h2 = Math.imul(h2 ^ unit, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
};

/** `f` plus eight base-36 digits of the hash (SPEC 6.3). */
export const className = (key: string) =>
  `f${(hash53(key) % 36 ** 8).toString(36).padStart(8, '0')}`;
