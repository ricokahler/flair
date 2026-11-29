// SPEC 2.4: array index keys come first in numeric order, then the other keys
// in insertion order. 4294967295 is one past the largest array index.
import { theme } from 'flair';

theme({
  space: {
    lg: '24px',
    10: '40px',
    2: '8px',
    '01': '1px',
    4294967295: '3px',
    4294967294: '2px',
  },
  radius: '4px',
});
