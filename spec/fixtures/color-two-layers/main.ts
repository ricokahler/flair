// SPEC 2.7: a layer rule knows no token's color, so a call it re-declares
// stays a formula. On an element with both classes, `y` is `b`'s blue, and
// `z` follows it in the browser, not `a`'s red.
import { theme, darken } from 'flair';

const t = theme({ x: 'red', y: 'green', z: darken('{y}', 0.1) });

t.layer('a', { x: 'red', y: '{x}' });
t.layer('b', { x: 'blue' });
