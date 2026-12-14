// Recipes: choosing blocks by variant. A recipe holds class names, the
// strings `css` returns, so it is plain JavaScript that runs the same in the
// runtime, in a compiled app and on a server. It reads no DOM and writes no
// CSS: its states and sizes live in the blocks it chooses, where media
// queries, container queries and `:hover` already have names.

/** The values a caller passes for an option key: `'true'` takes `true`, `'2'` takes `2`. */
type Value<K> = K extends 'true' | 'false'
  ? boolean
  : K extends number
    ? K | `${K}`
    : K extends `${infer N extends number}`
      ? K | N
      : K;

/** The values one variant takes. */
type ValueOf<T> = Value<Exclude<keyof T, symbol>>;

/** Each variant's options: what to choose for each value. */
type Table<C> = { readonly [variant: string]: { readonly [value: string]: C } };

/** A slot recipe's classes for some of its slots. */
export type SlotClasses<S extends string> = { readonly [K in S]?: string };

/** What a call chooses. `null` chooses nothing, not even the default. */
export type Selection<V> = {
  readonly [P in keyof V]?: ValueOf<V[P]> | null;
};

/** A compound variant's condition: one value, or any of several, per variant. */
export type When<V> = {
  readonly [P in keyof V]?: ValueOf<V[P]> | readonly ValueOf<V[P]>[];
};

export type Defaults<V> = { readonly [P in keyof V]?: ValueOf<V[P]> };

export type RecipeConfig<V> = {
  /** Classes every call returns first. */
  readonly base?: string;
  readonly variants?: V;
  /** The value of each variant a call leaves out. */
  readonly defaultVariants?: Defaults<NoInfer<V>>;
  /** Classes added when every variant in `when` has its value, after the variants'. */
  readonly compoundVariants?: readonly {
    readonly when: When<NoInfer<V>>;
    readonly className: string;
  }[];
};

/** Literal option keys in enumeration order. Numeric keys are strings, as in Object.keys. */
export type VariantKeys<V> = {
  readonly [P in keyof V]: readonly `${Extract<keyof V[P], string | number>}`[];
};

type Metadata<V> = {
  readonly variantKeys: VariantKeys<V>;
  readonly defaultVariants: Defaults<V>;
};

/** Chooses classes. `className` comes last, so a caller can add its own. */
export type Recipe<V> = Metadata<V> &
  ((options?: Selection<V> & { readonly className?: string }) => string);

/** Keeps a slot recipe to its slots: a class for any other slot is `never`. */
type OnlySlots<V, S extends string> = {
  readonly [P in keyof V]: {
    readonly [K in keyof V[P]]: {
      readonly [X in keyof V[P][K]]: X extends S ? string : never;
    };
  };
};

export type SlotRecipeConfig<S extends string, V> = {
  /** The parts of the control. Each call returns a class string for each. */
  readonly slots: readonly S[];
  readonly base?: NoInfer<SlotClasses<S>>;
  readonly variants?: V & OnlySlots<V, S>;
  readonly defaultVariants?: Defaults<NoInfer<V>>;
  readonly compoundVariants?: readonly {
    readonly when: When<NoInfer<V>>;
    readonly className: NoInfer<SlotClasses<S>>;
  }[];
};

/**
 * Chooses classes for every slot. A `className` string goes to the first
 * slot, the control's root, so a component can pass its props on; an object
 * adds to the slots it names.
 */
export type SlotRecipe<S extends string, V> = Metadata<V> & {
  readonly slots: readonly S[];
} & ((
    options?: Selection<V> & {
      readonly className?: string | SlotClasses<S>;
    },
  ) => { readonly [K in S]: string });

/**
 * The options a recipe takes, without `className`, for a component's props:
 * `type ButtonProps = VariantProps<typeof button> & { children: ReactNode }`.
 */
export type VariantProps<R extends (options?: any) => unknown> = Omit<
  NonNullable<Parameters<R>[0]>,
  'className'
>;

type Options = { readonly [name: string]: unknown };

const own = (object: object, key: string) =>
  Object.prototype.hasOwnProperty.call(object, key);

/**
 * What a recipe chooses for a call, in order: each variant's choice in the
 * order the variants are written, then each compound that matches. A
 * variant whose values are only `true` and `false` is `false` when neither
 * the call nor the defaults choose.
 */
const chooser = <C, V>(
  variants: Table<C> = {},
  defaultVariants: Defaults<V> = {},
  compounds: readonly { readonly when: Options; readonly className: C }[] = [],
) => {
  const defaults: Options = { ...defaultVariants };
  const names = Object.keys(variants).map((name) => {
    const keys = Object.keys(variants[name]!);
    const boolean =
      keys.length > 0 && keys.every((key) => key === 'true' || key === 'false');
    return [name, boolean, keys] as const;
  });
  const choose = (options: Options = {}) => {
    const chosen = compounds.length ? new Map<string, string>() : undefined;
    const picked: C[] = [];
    for (const [name, boolean] of names) {
      let value = own(options, name) ? options[name] : undefined;
      if (value === undefined && own(defaults, name)) value = defaults[name];
      if (value === undefined && boolean) value = false;
      if (value === undefined || value === null) continue;
      const key = String(value);
      chosen?.set(name, key);
      const table = variants[name]!;
      if (own(table, key)) picked.push(table[key]!);
    }
    for (const { when, className } of compounds) {
      const matches = Object.keys(when).every((name) => {
        const wanted = when[name];
        if (wanted === undefined) return true;
        const key = chosen?.get(name);
        return (
          key !== undefined &&
          (Array.isArray(wanted)
            ? wanted.some((value) => String(value) === key)
            : String(wanted) === key)
        );
      });
      if (matches) picked.push(className);
    }
    return picked;
  };
  const metadata: Metadata<V> = {
    variantKeys: Object.fromEntries(
      names.map(([name, , keys]) => [name, keys]),
    ) as unknown as VariantKeys<V>,
    defaultVariants: { ...defaultVariants },
  };
  return { choose, metadata };
};

const join = (classes: readonly unknown[]) =>
  classes.filter((c) => typeof c === 'string' && c !== '').join(' ');

/**
 * Declares a component's variants as blocks and returns a function that
 * chooses its class names:
 *
 * ```ts
 * const size = { sm: css`...`, lg: css`...` };
 * export const button = recipe({ base, variants: { size }, defaultVariants: { size: 'sm' } });
 * <button className={button({ size: 'lg' })} />
 * ```
 */
export const recipe = <V extends Table<string> = {}>(
  config: RecipeConfig<V>,
): Recipe<V> => {
  const { choose, metadata } = chooser<string, V>(
    config.variants,
    config.defaultVariants,
    config.compoundVariants,
  );
  const base = config.base;
  return Object.assign(
    (options?: Parameters<Recipe<V>>[0]) =>
      join([base, ...choose(options), options?.className]),
    metadata,
  );
};

/**
 * A recipe for a control of several parts. Each call returns a class string
 * for every slot, so the parts change together:
 *
 * ```ts
 * const field = slotRecipe({
 *   slots: ['root', 'label', 'input'],
 *   base: { root: root, input: input },
 *   variants: { size: { sm: { input: small }, lg: { input: large, label: big } } },
 * });
 * const { root, label, input } = field({ size: 'lg' });
 * ```
 */
export const slotRecipe = <
  const S extends string,
  V extends Table<SlotClasses<S>> = {},
>(
  config: SlotRecipeConfig<S, V>,
): SlotRecipe<S, V> => {
  const slots = [...config.slots];
  const { choose, metadata } = chooser<SlotClasses<S>, V>(
    config.variants,
    config.defaultVariants,
    config.compoundVariants,
  );
  const base: SlotClasses<S> = config.base ?? {};
  const select = (options?: Parameters<SlotRecipe<S, V>>[0]) => {
    const extra = options?.className;
    const added: SlotClasses<S> =
      typeof extra === 'string'
        ? ({ [slots[0]!]: extra } as SlotClasses<S>)
        : (extra ?? {});
    const picked: SlotClasses<S>[] = [base, ...choose(options), added];
    return Object.fromEntries(
      slots.map((slot) => [
        slot,
        join(
          picked.map((classes) => (own(classes, slot) ? classes[slot] : '')),
        ),
      ]),
    ) as Record<S, string>;
  };
  return Object.assign(select, metadata, { slots });
};
