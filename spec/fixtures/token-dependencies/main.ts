// SPEC 3: a token depends on the variables it uses, with a fallback or spaces
// inside var() too, and on the color scheme through light-dark() in any
// letter case, so a layer re-declares it.
import { theme } from 'flair';

const t = theme({
  colorScheme: 'light dark',
  color: {
    brand: '#5b5bd6',
    ring: 'var(--color-brand, #5b5bd6)',
    edge: 'color-mix(in oklch, var( --color-brand ), white)',
    ink: 'LIGHT-DARK(#1c1c1f, #ececf1)',
  },
});

t.layer('sale', { color: { brand: '#e5484d' } });
t.layer('dark', { colorScheme: 'dark' });
