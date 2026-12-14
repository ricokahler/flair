import { describe, expect, test } from 'vitest';
import * as runtime from 'flair';
import * as compiled from 'flair/static';

// A compiled app imports `flair/static`, and both must choose the same way.
describe.each([
  ['flair', runtime],
  ['flair/static', compiled],
] as const)('%s', (_, { recipe, slotRecipe }) => {
  const button = recipe({
    base: 'button',
    variants: {
      size: { sm: 'sm', md: 'md', lg: 'lg' },
      tone: { neutral: 'neutral', danger: 'danger' },
      pressed: { true: 'pressed' },
      block: { true: 'block', false: 'inline' },
      level: { 1: 'one', 2: 'two' },
    },
    defaultVariants: { size: 'md', tone: 'neutral' },
    compoundVariants: [
      { when: { tone: 'danger', pressed: true }, className: 'danger-pressed' },
      { when: { size: ['sm', 'md'], block: false }, className: 'compact' },
      { when: { pressed: false }, className: 'raised' },
    ],
  });

  test('a call with no options has the base, the defaults and the matching compounds', () => {
    expect(button()).toBe('button md neutral inline compact raised');
    expect(button({})).toBe(button());
  });

  test('variants come in the order they are written, whatever the order of the options', () => {
    expect(button({ tone: 'danger', size: 'lg', block: true })).toBe(
      'button lg danger block raised',
    );
  });

  test('a boolean variant takes true and false, and is false when left out', () => {
    expect(button({ pressed: true })).toBe(
      'button md neutral pressed inline compact',
    );
    expect(button({ pressed: false })).toBe(button());
  });

  test('a compound needs every condition; a list matches any of its values', () => {
    expect(button({ tone: 'danger', pressed: true, size: 'lg' })).toBe(
      'button lg danger pressed inline danger-pressed',
    );
    expect(button({ size: 'sm' })).toContain('compact');
    expect(button({ size: 'lg' })).not.toContain('compact');
  });

  test('numeric keys take a number or its string', () => {
    expect(button({ level: 2 })).toContain(' two');
    expect(button({ level: '1' })).toContain(' one');
  });

  test('undefined takes the default; null chooses nothing, and no compound matches it', () => {
    expect(button({ size: undefined })).toBe(button());
    expect(button({ size: null })).toBe('button neutral inline raised');
  });

  test('className comes last and an empty one adds nothing', () => {
    expect(button({ className: 'mine' })).toBe(`${button()} mine`);
    expect(button({ className: '' })).toBe(button());
  });

  test('a props object passes through: other props are ignored', () => {
    const props = { size: 'lg', children: 'Save', onClick() {} } as const;
    expect(button(props)).toBe('button lg neutral inline raised');
  });

  test('an unknown value, or a key on Object.prototype, adds no class', () => {
    const loose = button as (options: object) => string;
    expect(loose({ size: 'xl' })).toBe('button neutral inline raised');
    expect(loose({ size: 'toString' })).toBe('button neutral inline raised');
    expect(loose({ size: '__proto__' })).toBe('button neutral inline raised');
  });

  test('variant and slot names can coincide with built-in object keys', () => {
    const parts = slotRecipe({
      slots: ['__proto__', 'label'],
      variants: { constructor: { false: { ['__proto__']: 'plain' } } },
    });
    expect(parts()['__proto__']).toBe('plain');
    expect(parts({ constructor: true }).label).toBe('');
  });

  test('base, variants and everything else are optional', () => {
    expect(recipe({})()).toBe('');
    expect(recipe({ base: 'a' })({ className: 'b' })).toBe('a b');
    expect(recipe({ variants: { size: { sm: 'sm' } } })()).toBe('');
    expect(recipe({ variants: { size: { sm: 'sm' } } })({ size: 'sm' })).toBe(
      'sm',
    );
  });

  test('a class can be several classes, such as two blocks joined', () => {
    const joined = recipe({ base: 'a b', variants: { x: { y: 'c d' } } });
    expect(joined({ x: 'y' })).toBe('a b c d');
  });

  test('a recipe holds no state between calls', () => {
    expect(button({ size: 'lg' })).toBe(button({ size: 'lg' }));
    expect(button()).toBe('button md neutral inline compact raised');
  });

  const toolbar = slotRecipe({
    slots: ['root', 'icon', 'label'],
    base: { root: 'root', icon: 'icon' },
    variants: {
      size: { sm: { icon: 'icon-sm' }, lg: { icon: 'icon-lg', label: 'big' } },
      vertical: { true: { root: 'column' } },
    },
    defaultVariants: { size: 'sm' },
    compoundVariants: [
      {
        when: { size: 'lg', vertical: true },
        className: { label: 'stacked', root: 'tall' },
      },
    ],
  });

  test('a slot recipe returns every slot, in order, empty when nothing applies', () => {
    const slots = toolbar();
    expect(slots).toEqual({ root: 'root', icon: 'icon icon-sm', label: '' });
    expect(Object.keys(slots)).toEqual(['root', 'icon', 'label']);
  });

  test('variants and compounds add to the slots they name', () => {
    expect(toolbar({ size: 'lg', vertical: true })).toEqual({
      root: 'root column tall',
      icon: 'icon icon-lg',
      label: 'big stacked',
    });
  });

  test('a className string goes to the first slot; an object to the slots it names', () => {
    expect(toolbar({ className: 'mine' }).root).toBe('root mine');
    expect(toolbar({ className: { label: 'a', icon: 'b' } })).toEqual({
      root: 'root',
      icon: 'icon icon-sm b',
      label: 'a',
    });
  });

  test('a slot recipe with only slots returns empty strings', () => {
    expect(slotRecipe({ slots: ['a', 'b'] })()).toEqual({ a: '', b: '' });
  });

  test('changing the slots array after declaring the recipe changes nothing', () => {
    const slots = ['root'] as ('root' | 'extra')[];
    const box = slotRecipe({ slots, base: { root: 'r' } });
    slots.push('extra');
    expect(box()).toEqual({ root: 'r' });
  });
});

test('the runtime and flair/static export the same recipe functions', () => {
  expect(Object.keys(runtime)).toEqual(
    expect.arrayContaining(['recipe', 'slotRecipe', 'themeVars']),
  );
  expect(Object.keys(compiled)).toEqual(
    expect.arrayContaining(['recipe', 'slotRecipe', 'themeVars']),
  );
  expect(compiled.recipe).toBe(runtime.recipe);
  expect(compiled.slotRecipe).toBe(runtime.slotRecipe);
});

test('a recipe chooses blocks the runtime injected', () => {
  const { css, recipe } = runtime;
  const base = css`display: inline-flex;`;
  const size = { sm: css`padding: 4px;`, lg: css`padding: 12px;` };
  const box = recipe({
    base,
    variants: { size },
    defaultVariants: { size: 'sm' },
  });
  const rules = document.querySelector('style[data-flair]')!.textContent!;
  for (const name of box({ size: 'lg' }).split(' '))
    expect(rules).toContain(`.${name}{`);
  expect(box()).toBe(`${base} ${size.sm}`);
});

test('a control picker can discover the actual options, defaults and slots', () => {
  const size = { sm: 'small', lg: 'large' };
  const button = runtime.recipe({
    variants: {
      size,
      outline: { true: 'outline' },
      level: { 0: 'base', 2: 'raised' },
    },
    defaultVariants: { size: 'sm' },
  });
  expect(button.variantKeys).toEqual({
    size: ['sm', 'lg'],
    outline: ['true'],
    level: ['0', '2'],
  });
  expect(button.defaultVariants).toEqual({ size: 'sm' });
  for (const option of button.variantKeys.size) {
    expect(button({ size: option })).toBe(size[option]);
  }
  const field = compiled.slotRecipe({ slots: ['label', 'input'] });
  expect(field.slots).toEqual(Object.keys(field()));
  expect(field.variantKeys).toEqual({});
});
