// Type tests: `tsc` checks this file and nothing runs it.
import { expectTypeOf } from 'vitest';
import type * as color2k from 'color2k';
import { darken, mix, theme } from 'flair';

const t = theme({ color: { brand: '#5b5bd6' }, space: { 2: 8 } });

// A leaf is a string whatever its value (SPEC 2.6).
expectTypeOf(t.color.brand).toEqualTypeOf<string>();
expectTypeOf(t.space[2]).toEqualTypeOf<string>();

// @ts-expect-error An unknown token path is a type error (SPEC 3, F001).
t.color.accent;

// @ts-expect-error An unknown key in a layer's overrides is a type error (SPEC 3).
t.layer('sale', { color: { accent: '#e5484d' } });

// Overrides are partial, and a leaf may be a number.
expectTypeOf(t.layer('dense', { space: { 2: 4 } })).toEqualTypeOf<string>();

// The color scheme is part of the theme but not a token (SPEC 2.1).
const scheme = theme({
  colorScheme: 'light dark',
  color: { brand: '#5b5bd6' },
});
expectTypeOf(
  scheme.layer('dark', { colorScheme: 'dark' }),
).toEqualTypeOf<string>();
// @ts-expect-error The color scheme has no variable to reference.
scheme.colorScheme;
// @ts-expect-error A layer cannot set a color scheme the theme does not declare.
t.layer('dark', { colorScheme: 'dark' });

// A color function takes a token as a color and returns a string, which a
// theme or a layer takes as a value (SPEC 2.7).
expectTypeOf(darken(t.color.brand, 0.1)).toEqualTypeOf<string>();
expectTypeOf(mix).toEqualTypeOf<typeof color2k.mix>();
t.layer('dim', { color: { brand: mix(t.color.brand, '#000', 0.2) } });
