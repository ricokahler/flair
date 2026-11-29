Files written:
- src/theme.ts
- src/root.tsx
- src/tasks/t1/index.tsx
- src/tasks/t2/index.tsx
- src/tasks/t3/Tag.tsx
- src/tasks/t3/index.tsx
- src/tasks/t4/index.tsx
- src/tasks/t5/index.tsx

Feedback
- The docs never say whether `{color.x}` references work inside `t.layer` values. I used `t.color.saleBrand` (a plain `var()`) so it would work either way.
- There's no way to pick black or white text for a color only known at run time. The docs show `contrast-color()` but don't say whether it works on a `var()` or which browsers support it, so I wrote a WCAG luminance formula by hand with relative color syntax.
- The docs don't say whether a layer class applies to its own element or only to what's inside it. t2's dark panel and t4's swatches depend on it applying to the element itself.
- It's unclear whether layers count as "constants". Section 5 bans interpolation in `css`, but nothing says whether JS-built strings are allowed in `theme`/`t.layer`, which matters if a build-time compiler replaces the runtime.
- The one change that would help most: a short "layers in depth" section covering where a layer applies, references in override values, how derived tokens are re-emitted, and a run-time contrast example.
