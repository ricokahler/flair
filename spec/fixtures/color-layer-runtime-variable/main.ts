// SPEC 2.7 and 3: a layer that points a token at a run-time variable knows
// no color, so a call derived from it is the CSS formula.
import { theme, darken, readableColor } from 'flair';

const t = theme({
  color: {
    brand: '#5b5bd6',
    brandHover: darken('{color.brand}', 0.08),
    onBrand: readableColor('{color.brand}'),
  },
});

t.layer('branded', { color: { brand: 'var(--user-brand)' } });
