// SPEC 3, 5: layer rules follow the theme rule, in declaration order.
import { theme } from 'flair';

const t = theme({ color: { brand: '#5b5bd6', surface: '#fff' } });

t.layer('sale', { color: { brand: '#e5484d' } });
t.layer('dim', { color: { surface: '#eee' } });
