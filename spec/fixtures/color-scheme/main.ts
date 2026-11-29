// SPEC 2.5, 3: the color scheme leads the theme rule, and a layer that sets it
// re-declares every token that uses light-dark() and what derives from it.
import { theme } from 'flair';

const t = theme({
  colorScheme: 'light dark',
  color: {
    surface: 'light-dark(#fff, #111318)',
    brand: '#5b5bd6',
    edge: 'color-mix(in oklch, {color.surface}, {color.brand})',
  },
});

t.layer('dark', { colorScheme: 'dark' });
t.layer('sale', { color: { brand: '#d13438' } });
