// SPEC 3, 6.1: a layer override may refer to another token, alone or inside a
// template literal, and the layer re-declares what derives from it.
import { theme } from 'flair';

const t = theme({
  color: {
    brand: '#5b5bd6',
    saleBrand: '#e5484d',
    brandHover: 'color-mix(in oklch, {color.brand}, black 15%)',
  },
});

t.layer('sale', { color: { brand: t.color.saleBrand } });
t.layer('soft', {
  color: { brand: `color-mix(in oklch, ${t.color.saleBrand}, white 20%)` },
});
