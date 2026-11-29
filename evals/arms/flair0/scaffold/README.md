# Eval app

React 18, TypeScript and Vite, styled with Flair 0.3 (`flair` on npm), which
is already in `package.json`.

Docs: `docs/flair-0.3.md`.

## Files you own

Write only these. Scoring ignores and flags anything else you create or
change.

- `src/tasks/**`, except `src/tasks/t4/data.ts`.
- `src/root.tsx`: wraps every task. Providers and global setup go here.
- `src/theme.ts`: your theme.
- `arguments.d.ts`: the type augments.
- `package.json`: only to add a dependency you cannot do without.

`src/main.tsx` renders the task named in the URL (`?task=t1` renders the
default export of `src/tasks/t1/index.tsx`) inside `Root`, wrapped in
`<div data-testid="task">`.
