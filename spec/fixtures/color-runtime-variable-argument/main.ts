// SPEC 2.7: a `var()` of a variable that is not a token is a color, never
// known, so a call of it is its formula, in the theme rule too.
import { theme, mix } from 'flair';

theme({
  color: {
    brandTint: mix('var(--user-brand)', '#ffffff', 0.2),
  },
});
