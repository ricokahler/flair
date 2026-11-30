// SPEC 4.3: a block knows no token's color, so a call of tokens in it is
// its formula.
import { theme, css, transparentize, mix } from 'flair';

const t = theme({ color: { brand: '#5b5bd6', surface: '#ffffff' } });

css`
  outline: 2px solid ${transparentize(t.color.brand, 0.5)};
  border-color: ${mix(t.color.brand, t.color.surface, 0.8)};
`;
