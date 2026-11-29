# Eval app

React 19, TypeScript and Vite, styled with Flair:
`import { theme, css } from 'flair'`. Flair is already set up: the Vite plugin
is in `vite.config.ts` and `src/index.css` holds `@import "flair";`.

Docs: `docs/flair.md`.

## Files you own

Write only these. Scoring ignores and flags anything else you create or
change.

- `src/tasks/**`, except `src/tasks/t4/data.ts`.
- `src/root.tsx`: wraps every task. Global setup goes here.
- `src/theme.ts`: your tokens.
- `package.json`: only to add a dependency you cannot do without.

`src/main.tsx` renders the task named in the URL (`?task=t1` renders the
default export of `src/tasks/t1/index.tsx`) inside `Root`, wrapped in
`<div data-testid="task">`.
