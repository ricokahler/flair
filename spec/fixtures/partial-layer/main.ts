// SPEC 3: a layer declares only the tokens it overrides, in the order of its
// overrides rather than the theme's.
import { theme } from 'flair';

const t = theme({
  color: { surface: '#fff', text: '#1c1c1f' },
  space: { sm: '8px', md: '16px', lg: '24px' },
});

t.layer('compact', { space: { lg: '16px', md: '12px' } });
