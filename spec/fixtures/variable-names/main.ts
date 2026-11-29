// SPEC 2.2: a variable is `--` and the path joined with `-`, each segment
// split between a lowercase letter or digit and an uppercase letter, then
// lowercased.
import { theme } from 'flair';

theme({
  color: { brand: '#5b5bd6', brandHover: '#4a4ac4', onBrand: '#fff' },
  space: { 2: '8px' },
  font: { sizeXL: '2rem', h1Size: '3rem' },
  radius: '8px',
});
