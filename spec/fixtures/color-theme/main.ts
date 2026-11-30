// SPEC 2.7: the theme rule knows every token, so each color function call
// in it becomes color2k's result.
import { theme, darken, lighten, readableColor, adjustHue } from 'flair';

theme({
  color: {
    brand: '#5b5bd6',
    brandHover: darken('{color.brand}', 0.08),
    brandSoft: lighten('{color.brand}', 0.3),
    onBrand: readableColor('{color.brand}'),
    accent: adjustHue('{color.brand}', 120),
  },
});
