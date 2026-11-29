Updated `src/theme.ts` to keep the specified light-mode notice text and use a lighter amber in dark mode. The dark pair has 10.18:1 contrast. Verification was limited to the diff and contrast calculation.

## Feedback

- The docs describe contrast failures under `flair check`, but Vite also blocks the build. The most helpful addition would be an F201 example showing how `light-dark()` repairs only the failing scheme.
