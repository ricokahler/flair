// The pure half of Flair: how tokens become CSS variables and how a theme or a
// layer becomes a rule. Both entry points (`flair` and `flair/static`) and the
// conformance tests use it. See spec/SPEC.md sections 2 and 3.

type Leaf = string | number;

export type TokenTree = { readonly [key: string]: Leaf | TokenTree };

/** The same shape as the tokens, with every leaf a `var(--name)` string. */
export type Vars<T> = {
  readonly [K in keyof T]: T[K] extends Leaf ? string : Vars<T[K]>;
};

/** The top-level key that is the page's color scheme, not a token (SPEC 2.1). */
type Scheme = 'colorScheme';

/** A partial token tree: the tokens a layer changes. */
export type Overrides<T> = {
  readonly [K in keyof T]?: T[K] extends Leaf ? Leaf : Overrides<T[K]>;
};

export type Theme<T> = Vars<Omit<T, Scheme>> & {
  /** Declares a theme layer and returns its class name, which is `name`. */
  readonly layer: (name: string, overrides: Overrides<T>) => string;
};

/**
 * A color function call with a token among its colors (SPEC 2.7). Its text is
 * the CSS formula that computes the color in the browser, so it works as a
 * string anywhere, and it keeps the call, so a rule that knows every color
 * can write color2k's result instead.
 */
export class Expression extends String {
  constructor(
    formula: string,
    /** The call's colors as given: literals, tokens and expressions. */
    readonly colors: readonly Value[],
    /** color2k's call on those colors, the other arguments bound. */
    readonly compute: (...colors: string[]) => string,
  ) {
    super(formula);
  }
}

type Value = string | Expression;

/** One token, flattened: its CSS variable and its value. */
export type Declaration = readonly [name: string, value: Value];

const scheme = 'color-scheme';
const isScheme = (path: readonly string[]) =>
  path.length === 1 && path[0] === 'colorScheme';

const segment = (key: string) =>
  key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

export const variable = (path: readonly string[]) =>
  `--${path.map(segment).join('-')}`;

const property = (path: readonly string[]) =>
  isScheme(path) ? scheme : variable(path);

/** The CSS of a value: its trimmed text, `{path}` written as `var()` (SPEC 2.3). */
export const toCss = (leaf: Leaf) =>
  String(leaf)
    .trim()
    .replace(
      /\{([A-Za-z0-9_.]+)\}/g,
      (_, path: string) => `var(${variable(path.split('.'))})`,
    );

// A color expression is a String object, and a leaf like any string.
const isGroup = (child: unknown): child is object =>
  typeof child === 'object' && child !== null && !(child instanceof String);

/**
 * Tokens in order (SPEC 2.4), each as a variable name and its value. A color
 * expression stays whole, for its rule to work out.
 */
export const flatten = (
  tree: object,
  path: readonly string[] = [],
): Declaration[] =>
  Object.entries(tree).flatMap(([key, child]) =>
    isGroup(child)
      ? flatten(child, [...path, key])
      : [
          [
            property([...path, key]),
            child instanceof Expression ? child : toCss(child as Leaf),
          ] as const,
        ],
  );

/** The tokens' shape with `var(--name)` leaves. */
export const references = <T extends TokenTree>(
  tree: T,
  path: readonly string[] = [],
): Vars<T> =>
  Object.fromEntries(
    Object.entries(tree)
      .filter(([key]) => !isScheme([...path, key]))
      .map(([key, child]) => [
        key,
        isGroup(child)
          ? references(child, [...path, key])
          : `var(${variable([...path, key])})`,
      ]),
  ) as Vars<T>;

// The color scheme leads its rule, wherever the theme wrote it (SPEC 2.5).
const rule = (selector: string, declarations: readonly Declaration[]) =>
  `${selector}{${[
    ...declarations.filter(([name]) => name === scheme),
    ...declarations.filter(([name]) => name !== scheme),
  ]
    .map(([name, value]) => `${name}:${value};`)
    .join('')}}`;

/**
 * What a value depends on: the variables it uses, with or without a
 * fallback, and the color scheme if it uses `light-dark()`. CSS function
 * names ignore letter case.
 */
const uses = (value: string) => [
  ...[...value.matchAll(/var\([ \t\n\r\f]*(--[\w-]+)[ \t\n\r\f]*[,)]/gi)].map(
    ([, name]) => name,
  ),
  ...(/light-dark\(/i.test(value) ? [scheme] : []),
];

/** A bare `var(--name)`: no fallback, nothing around it. */
export const bareVar = /^var\((--[\w-]+)\)$/;

export const themeRule = (tokens: readonly Declaration[]) =>
  rule(':root', tokens);

/** The variable that records that a layer set a token directly (SPEC 3). */
const pin = (name: string) => `${name}--pin`;

/**
 * A layer's rule: its overrides, then every token that depends on one of
 * them, re-declared so it is computed again inside the layer. An override
 * also pins its token, and a re-declared token yields to a pin, so a layer
 * never undoes what a layer around it set directly.
 */
export const layerRule = (
  tokens: readonly Declaration[],
  name: string,
  overrides: readonly Declaration[],
) => {
  const changed = new Set(overrides.map(([name]) => name));
  // For what a token uses, a color expression is its formula (SPEC 2.7).
  const values = new Map([...tokens, ...overrides]);
  const affected = new Set<string>();
  const stale = (name: string) => changed.has(name) || affected.has(name);
  let size = -1;
  while (size !== affected.size) {
    size = affected.size;
    for (const [token] of tokens) {
      if (stale(token)) continue;
      if (uses(String(values.get(token))).some(stale)) affected.add(token);
    }
  }
  return rule(`.${name}`, [
    ...overrides.flatMap(([token, value]): Declaration[] =>
      token === scheme
        ? [[token, value]]
        : [
            [pin(token), value],
            [token, `var(${pin(token)})`],
          ],
    ),
    ...tokens
      .filter(([token]) => affected.has(token))
      .map(([token, value]): Declaration => [
        token,
        `var(${pin(token)}, ${value})`,
      ]),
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
