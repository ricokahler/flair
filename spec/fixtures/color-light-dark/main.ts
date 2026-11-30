// SPEC 2.7: a call of a `light-dark()` color is worked out once for each
// color scheme.
import { theme, mix } from 'flair';

const t = theme({
  colorScheme: 'light dark',
  color: {
    text: 'light-dark(#18181b, #ececf1)',
    surface: 'light-dark(#ffffff, #111318)',
    muted: mix('{color.text}', '{color.surface}', 0.35),
  },
});

t.layer('dark', { colorScheme: 'dark' });
