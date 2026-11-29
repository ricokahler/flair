# Round selftest

| Arm | Agent | Model | First try | Tasks passed | Checks passed | Typecheck | Build | CSS gzip | JS gzip | Misuse |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| flair | reference | reference | yes | 5/5 | 134/134 | pass | pass | 0.0 kB | 70.7 kB | colorLiterals 0, otherInterpolations 0, cssInFunctions 0, staticInlineStyles 0 |
| flair0 | reference | reference | yes | 5/5 | 134/134 | pass | pass | 0.0 kB | 56.3 kB | none counted |
| tailwind | reference | reference | yes | 5/5 | 134/134 | pass | pass | 2.2 kB | 77.4 kB | arbitraryValues 3, hexColors 0, darkVariants 0 |

## Failed checks

### flair / reference

None.

### flair0 / reference

None.

### tailwind / reference

- added dependency `tailwind-merge@3.7.1`

## Feedback

### flair / reference

No feedback given.

### flair0 / reference

No feedback given.

### tailwind / reference

No feedback given.
