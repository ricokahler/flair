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

let sheet: HTMLStyleElement | undefined;

/** Appends a rule to the page. Later rules win, so call order is cascade order. */
const emit = (rule: string) => {
  if (typeof document === 'undefined') return;
  if (!sheet) {
    sheet = document.createElement('style');
    sheet.setAttribute('data-flair', '');
    document.head.append(sheet);
  }
  sheet.append(`${rule}\n`);
};

/** Declares design tokens as CSS variables and returns typed references to them. */
export const theme = <T extends TokenTree>(tokens: T): Theme<T> => {
  const declared = flatten(tokens);
  emit(themeRule(declared));
  return {
    ...references(tokens),
    layer: (name: string, overrides: object) => {
      emit(layerRule(declared, name, flatten(overrides)));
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
    emit(`.${name}{${text}}`);
  }
  return name;
};

const globals = new WeakSet<TemplateStringsArray>();

/** Declares global CSS: resets, `body`, `@keyframes`, `@font-face`. */
css.global = (strings: TemplateStringsArray, ...values: Values): void => {
  if (globals.has(strings)) return;
  globals.add(strings);
  emit(String.raw(strings, ...values));
};
