// SPEC 2.7: a call may take another call, worked out where its colors are
// known and written as one formula where they are not.
import { theme, darken, mix, transparentize } from 'flair';

const t = theme({
  color: {
    brand: '#5b5bd6',
    surface: '#ffffff',
    ring: transparentize(
      darken(mix('{color.brand}', '{color.surface}', 0.2), 0.1),
      0.5,
    ),
  },
});

t.layer('branded', { color: { brand: 'var(--user-brand)' } });
