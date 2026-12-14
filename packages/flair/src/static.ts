// What a compiled app loads instead of the runtime. The compiler has already
// written every rule to the stylesheet and replaced every block with its
// class name, so all that is left is the token references, and the color
// functions for the app's own code (the compiler replaced the calls in theme
// and layer arguments with their values).

import { references, type Theme, type TokenTree } from './core.js';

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

export const theme = <T extends TokenTree>(tokens: T): Theme<T> =>
  ({ ...references(tokens), layer: (name: string) => name }) as Theme<T>;

const uncompiled = (): never => {
  throw new Error(
    'flair: a css block reached the browser uncompiled. Check that this file is covered by the Flair plugin or loader.',
  );
};

export const css: {
  (
    strings: TemplateStringsArray,
    ...values: readonly (string | number)[]
  ): string;
  global(
    strings: TemplateStringsArray,
    ...values: readonly (string | number)[]
  ): void;
} = /* @__PURE__ */ Object.assign(uncompiled, { global: uncompiled });
