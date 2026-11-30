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

/** A color the theme rule knows: one color, or one for each color scheme. */
type Known = string | readonly [light: string, dark: string];

// `light-dark(x, y)`. A side holds at most one level of parentheses, which is
// all a color color2k reads, or a `var()` reference, can have.
const lightDark =
  /^light-dark\(((?:[^(),]|\([^()]*\))+),((?:[^(),]|\([^()]*\))+)\)$/i;

/** The variables a value's color reads directly. */
const reads = (value: Value): string[] => {
  if (value instanceof Expression)
    return value.colors.flatMap((c) =>
      reads(c instanceof Expression ? c : toCss(c)),
    );
  const name = bareVar.exec(value)?.[1];
  if (name) return [name];
  const pair = lightDark.exec(value);
  return pair ? [pair[1]!, pair[2]!].flatMap((x) => reads(x.trim())) : [];
};

/**
 * The theme rule's values (SPEC 2.7). The theme rule knows every token, so a
 * color expression whose colors are all known becomes color2k's result, and
 * any other keeps its formula. Each token is worked out once, after the
 * tokens it reads, by a walk with its own stack, so no chain of references
 * is too long. A token that reads one still on the walk's path is in a
 * cycle, and not known.
 */
const themeValues = (tokens: readonly Declaration[]): Value[] => {
  if (!tokens.some(([, value]) => value instanceof Expression))
    return tokens.map(([, value]) => value);
  const values = new Map(tokens);
  const known = new Map<string, Known | undefined>();
  // What a color is, or undefined when it is not known. A literal is
  // passed on as is, for color2k to read.
  const color = (value: Value): Known | undefined => {
    if (value instanceof Expression) {
      const colors = value.colors.map((c) =>
        color(c instanceof Expression ? c : toCss(c)),
      );
      if (colors.includes(undefined)) return;
      const side = (i: 0 | 1) =>
        value.compute(
          ...colors.map((c) => (typeof c === 'string' ? c : c![i])),
        );
      try {
        return colors.every((c) => typeof c === 'string')
          ? side(0)
          : [side(0), side(1)];
      } catch {
        // color2k throws on a color it cannot read: the call is not known.
        return;
      }
    }
    const name = bareVar.exec(value)?.[1];
    if (name) return known.get(name);
    const pair = lightDark.exec(value);
    if (!pair) return value;
    const [light, dark] = [pair[1]!, pair[2]!].map((x) => color(x.trim()));
    return typeof light === 'string' && typeof dark === 'string'
      ? [light, dark]
      : undefined;
  };
  const open = new Set<string>();
  for (const [first] of tokens) {
    const stack = [first];
    while (stack.length) {
      const name = stack[stack.length - 1]!;
      if (known.has(name) || !values.has(name)) {
        stack.pop();
      } else if (!open.has(name)) {
        open.add(name);
        for (const used of reads(values.get(name)!))
          if (!known.has(used) && !open.has(used)) stack.push(used);
      } else {
        stack.pop();
        known.set(name, color(values.get(name)!));
      }
    }
  }
  return tokens.map(([, value]) => {
    const result = value instanceof Expression ? color(value) : undefined;
    return result === undefined
      ? value
      : typeof result === 'string'
        ? result
        : `light-dark(${result[0]}, ${result[1]})`;
  });
};

export const themeRule = (tokens: readonly Declaration[]) => {
  const values = themeValues(tokens);
  return rule(
    ':root',
    tokens.map(([name], i) => [name, values[i]!]),
  );
};

/** The variable that records that a layer set a token directly (SPEC 3). */
const pin = (name: string) => `${name}--pin`;

/**
 * A layer's rule: its overrides, then every token that depends on one of
 * them, re-declared so it is computed again inside the layer. An override
 * also pins its token, and a re-declared token yields to a pin, so a layer
 * never undoes what a layer around it set directly. A color expression is
 * always its formula here: a token's value is decided on the element, where
 * another layer may change it (SPEC 2.7).
 */
export const layerRule = (
  tokens: readonly Declaration[],
  name: string,
  overrides: readonly Declaration[],
) => {
  const changed = new Set(overrides.map(([name]) => name));
  // Who uses each variable, so that what is affected spreads in one pass.
  // For what a token uses, a color expression is its formula.
  const users = new Map<string, string[]>();
  for (const [token, value] of tokens) {
    if (changed.has(token)) continue;
    for (const used of uses(String(value))) {
      const list = users.get(used);
      if (list) list.push(token);
      else users.set(used, [token]);
    }
  }
  const affected = new Set<string>();
  const stale = [...changed];
  while (stale.length) {
    for (const user of users.get(stale.pop()!) ?? []) {
      if (!affected.has(user)) {
        affected.add(user);
        stale.push(user);
      }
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
