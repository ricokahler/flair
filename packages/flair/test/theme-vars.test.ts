// @vitest-environment node
import { expect, test } from 'vitest';
import { theme, darken } from 'flair';
import { theme as compiled } from 'flair/static';
import { themeVars } from 'flair/static';

for (const make of [theme, compiled]) {
  const t = make({
    input: { userColor: '#03c' },
    color: { accent: '#03c' },
    space: { 2: '2px' },
    opacity: 1,
  });
  test('server renders get independent variable maps with the declared names', () => {
    const a = themeVars(t, { input: { userColor: '#fc0' }, opacity: 0 });
    const b = themeVars(t, {
      input: { userColor: undefined },
      space: { 2: '4px' },
    });
    expect(a).toEqual({ '--input-user-color': '#fc0', '--opacity': '0' });
    expect(b).toEqual({ '--space-2': '4px' });
    expect(themeVars(t, {})).toEqual({});
    expect(
      themeVars(t, { color: { accent: darken(t.input.userColor, 0.1) } })[
        '--color-accent'
      ],
    ).toContain(t.input.userColor);
  });

  test('invalid token paths fail at the offending key even from JS', () => {
    // @ts-expect-error invalid token
    expect(() => themeVars(t, { input: { other: 'red' } })).toThrow(
      'input.other',
    );
    // @ts-expect-error groups need a nested object
    expect(() => themeVars(t, { color: 'blue' })).toThrow('color');
    // @ts-expect-error layer is a method
    expect(() => themeVars(t, { layer: 'red' })).toThrow('layer');
    // @ts-expect-error prototype properties are not tokens
    expect(() => themeVars(t, { constructor: 0 })).toThrow('constructor');
  });
}
