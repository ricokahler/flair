// SPEC 2.7 and 3: a layer that sets a call's color to a literal still
// writes the call as its formula, for every token derived from the one it
// changes, since another layer on the element may change it again.
import { theme, darken, readableColor } from 'flair';

const t = theme({
  color: {
    brand: '#5b5bd6',
    brandHover: darken('{color.brand}', 0.08),
    onBrand: readableColor('{color.brand}'),
  },
});

t.layer('sale', { color: { brand: '#d13438' } });
