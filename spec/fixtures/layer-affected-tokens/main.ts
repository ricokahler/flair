// SPEC 3: after its overrides, a layer re-declares every derived token they
// affect, directly or through another derived token, in theme order.
import { theme } from 'flair';

const t = theme({
  color: {
    ring: 'color-mix(in oklch, {color.brandHover}, transparent 50%)',
    brand: '#5b5bd6',
    brandHover: 'color-mix(in oklch, {color.brand}, black 15%)',
    text: '#1c1c1f',
    muted: 'color-mix(in oklch, {color.text}, white 40%)',
  },
});

t.layer('sale', { color: { brand: '#e5484d' } });
