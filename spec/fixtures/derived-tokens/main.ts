// SPEC 2.3: `{path}` in a value is a reference and becomes `var(--path)`.
import { theme } from 'flair';

theme({
  color: {
    brand: '#5b5bd6',
    brandHover: 'color-mix(in oklch, {color.brand}, black 15%)',
  },
  space: { 2: '8px', inset: '{space.2} calc({space.2} * 2)' },
});
