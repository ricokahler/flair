// Type tests for recipes: `tsc` checks this file and nothing runs it.
import { expectTypeOf } from 'vitest';
import {
  css,
  recipe,
  slotRecipe,
  type Recipe,
  type SlotRecipe,
  type VariantProps,
} from 'flair';
import * as compiled from 'flair/static';

const base = css`display: inline-flex;`;
const size = { sm: css`padding: 4px;`, lg: css`padding: 12px;` };

const button = recipe({
  base,
  variants: {
    size,
    tone: { neutral: 'a', danger: 'b' },
    pressed: { true: 'c' },
    level: { 1: 'd', 2: 'e' },
  },
  defaultVariants: { size: 'sm' },
  compoundVariants: [
    { when: { tone: 'danger', pressed: true }, className: 'f' },
    { when: { size: ['sm', 'lg'] }, className: 'g' },
  ],
});

expectTypeOf(button()).toEqualTypeOf<string>();
expectTypeOf(compiled.recipe).toEqualTypeOf(recipe);
expectTypeOf(compiled.slotRecipe).toEqualTypeOf(slotRecipe);

// Every option is optional, and a value is one of the variant's keys.
button({ size: 'lg', tone: 'danger', pressed: true, level: 2 });
button({ size: undefined, tone: null, className: 'mine' });
button({ level: '1' });
// @ts-expect-error An unknown value.
button({ size: 'xl' });
// @ts-expect-error An unknown variant.
button({ shape: 'round' });
// @ts-expect-error A boolean variant takes a boolean.
button({ pressed: 'yes' });
// @ts-expect-error A numeric key takes that number.
button({ level: 3 });

// VariantProps is a component's props, without className.
type ButtonProps = VariantProps<typeof button>;
expectTypeOf<ButtonProps>().toEqualTypeOf<{
  readonly size?: 'sm' | 'lg' | null;
  readonly tone?: 'neutral' | 'danger' | null;
  readonly pressed?: boolean | null;
  readonly level?: 1 | 2 | '1' | '2' | null;
}>();
// A component passes its props on.
const Button = (props: ButtonProps & { className?: string; label: string }) =>
  button(props);
Button({ label: 'Save', size: 'lg' });

recipe({
  variants: { size },
  // @ts-expect-error A default must be one of the variant's keys.
  defaultVariants: { size: 'md' },
});
recipe({
  variants: { size },
  // @ts-expect-error A default must name a variant.
  defaultVariants: { tone: 'danger' },
});
recipe({
  variants: { size },
  // @ts-expect-error A compound's condition must name a variant.
  compoundVariants: [{ when: { tone: 'danger' }, className: 'x' }],
});
recipe({
  variants: { size },
  // @ts-expect-error A compound's value must be one of the variant's keys.
  compoundVariants: [{ when: { size: ['sm', 'md'] }, className: 'x' }],
});
// @ts-expect-error A variant's class is a string.
recipe({ variants: { size: { sm: 1 } } });

// A recipe with no variants takes only a className.
const plain = recipe({ base });
expectTypeOf(plain).toEqualTypeOf<Recipe<{}>>();
// @ts-expect-error No variants to choose.
plain({ size: 'sm' });

// A config declared as a const, with its blocks inside, as the compiler
// requires, works through `as const`.
const config = {
  base: css`gap: 4px;`,
  variants: { size: { sm: css`gap: 2px;`, lg: css`gap: 8px;` } },
  defaultVariants: { size: 'sm' },
} as const;
recipe(config)({ size: 'lg' });

const toolbar = slotRecipe({
  slots: ['root', 'icon'],
  base: { root: 'a' },
  variants: { size: { sm: { icon: 'b' }, lg: { root: 'c', icon: 'd' } } },
  defaultVariants: { size: 'sm' },
  compoundVariants: [{ when: { size: 'lg' }, className: { icon: 'e' } }],
});
expectTypeOf(toolbar()).toEqualTypeOf<{
  readonly root: string;
  readonly icon: string;
}>();
expectTypeOf(toolbar).toEqualTypeOf<
  SlotRecipe<
    'root' | 'icon',
    { size: { sm: { icon: string }; lg: { root: string; icon: string } } }
  >
>();
toolbar({ size: 'lg', className: 'mine' });
toolbar({ className: { icon: 'mine' } });
// @ts-expect-error A className object names slots.
toolbar({ className: { label: 'mine' } });
expectTypeOf<VariantProps<typeof toolbar>>().toEqualTypeOf<{
  readonly size?: 'sm' | 'lg' | null;
}>();

slotRecipe({
  slots: ['root', 'icon'],
  // @ts-expect-error base names slots.
  base: { label: 'a' },
});
slotRecipe({
  slots: ['root', 'icon'],
  // @ts-expect-error A variant names slots, even beside one that is right.
  variants: { size: { sm: { icon: 'a', label: 'b' } } },
});
slotRecipe({
  slots: ['root', 'icon'],
  variants: { size: { sm: { icon: 'a' } } },
  // @ts-expect-error A compound's className names slots.
  compoundVariants: [{ when: { size: 'sm' }, className: { label: 'a' } }],
});
slotRecipe({
  slots: ['root', 'icon'],
  variants: { size: { sm: { icon: 'a' } } },
  // @ts-expect-error A compound's condition names a variant.
  compoundVariants: [{ when: { tone: 'x' }, className: { root: 'a' } }],
});
