// SPEC 3: a layer can point a token at a variable the app sets at run time.
import { theme } from 'flair';

const t = theme({
  color: {
    brand: '#5b5bd6',
    brandHover: 'color-mix(in oklch, {color.brand}, black 15%)',
  },
});

t.layer('branded', { color: { brand: 'var(--user-brand)' } });
