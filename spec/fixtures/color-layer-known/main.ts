// SPEC 2.7 and 3: a layer that sets a call's color works the call out
// again with it, for every token derived from the one it changes.
import { theme, darken, readableColor } from 'flair';

const t = theme({
  color: {
    brand: '#5b5bd6',
    brandHover: darken('{color.brand}', 0.08),
    onBrand: readableColor('{color.brand}'),
  },
});

t.layer('sale', { color: { brand: '#d13438' } });
