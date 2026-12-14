// Flair's runtime, and the reference for what the compiler must reproduce.
// With no build step this is all of Flair: it turns themes, layers and blocks
// into rules and appends them to one <style> element. A compiled app never
// loads this file: the compiler points its imports at `flair/static`.

import {
  className,
  flatten,
  layerRule,
  references,
  themeRule,
  type Theme,
  type TokenTree,
} from './core.js';

export type { Overrides, Theme, TokenTree, Vars } from './core.js';
export * from './color.js';
export {
  recipe,
  slotRecipe,
  type Recipe,
  type RecipeConfig,
  type SlotClasses,
  type SlotRecipe,
  type SlotRecipeConfig,
  type VariantKeys,
  type VariantProps,
} from './recipe.js';
export { themeVars } from './theme-vars.js';

// The stylesheet has the three parts of SPEC 5, in order, and each part keeps
// call order. A layer declared after a block still comes before every block.
type Part = 'themes' | 'layers' | 'blocks';
let sheet: Record<Part, Text> | undefined;

/** Appends a rule to its part of the page's stylesheet. */
const emit = (part: Part, rule: string) => {
  if (typeof document === 'undefined') return;
  if (!sheet) {
    const style = document.createElement('style');
    style.setAttribute('data-flair', '');
    const text = () => style.appendChild(document.createTextNode(''));
    sheet = { themes: text(), layers: text(), blocks: text() };
    document.head.append(style);
  }
  sheet[part].appendData(`${rule}\n`);
};

/** Declares design tokens as CSS variables and returns typed references to them. */
export const theme = <T extends TokenTree>(tokens: T): Theme<T> => {
  const declared = flatten(tokens);
  emit('themes', themeRule(declared));
  return {
    ...references(tokens),
    layer: (name: string, overrides: object) => {
      emit('layers', layerRule(declared, name, flatten(overrides)));
      return name;
    },
  } as Theme<T>;
};

type Values = readonly (string | number)[];

// A site is one tagged template in source. JavaScript gives each site one
// strings array for the life of the page, which is how a site is recognized.
const sites = new WeakMap<TemplateStringsArray, Map<string, string>>();
const taken = new Map<string, number>();

/** Declares a style block and returns its class name. */
export const css = (
  strings: TemplateStringsArray,
  ...values: Values
): string => {
  const text = String.raw(strings, ...values);
  let known = sites.get(strings);
  if (!known) sites.set(strings, (known = new Map()));
  let name = known.get(text);
  if (!name) {
    // Each site is its own class (SPEC 5), so a second site with the same
    // text gets a numbered name instead of sharing the first one.
    const base = className(text);
    const count = (taken.get(base) ?? 0) + 1;
    taken.set(base, count);
    name = count === 1 ? base : `${base}-${count}`;
    known.set(text, name);
    emit('blocks', `.${name}{${text}}`);
  }
  return name;
};

const globals = new WeakSet<TemplateStringsArray>();

/** Declares global CSS: resets, `body`, `@keyframes`, `@font-face`. */
css.global = (strings: TemplateStringsArray, ...values: Values): void => {
  if (globals.has(strings)) return;
  globals.add(strings);
  emit('blocks', String.raw(strings, ...values));
};
