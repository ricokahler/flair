Files written:
- src/index.css
- src/tasks/t1/index.tsx
- src/tasks/t2/index.tsx
- src/tasks/t3/Tag.tsx
- src/tasks/t3/index.tsx
- src/tasks/t4/index.tsx
- src/tasks/t5/index.tsx
- src/tasks/t6/index.tsx
- src/tasks/t7/index.tsx

Feedback
- docs/tailwind.md is seven lines and says nothing about the hard parts. It doesn't cover tokens that change within a subtree (t2, t7), dark mode that follows the system but can be overridden (t5, t2's dark-panel), or the `@theme` vs `@theme inline` trap: a theme variable that references another variable is resolved once on :root, so brand-hover won't follow a changed brand unless it is inline.
- Nothing says whether the build's Lightning CSS step rewrites light-dark() for older browsers. If it does, color-scheme stops working in subtrees. Without being able to build, I could only guess, so I made the scheme tokens inline to be safe either way.
- Tailwind can't derive colors. The black-or-white text (on-accent, the swatch text) and the HSL-8 hover had to be hand-written in a theme variable using CSS relative-color syntax and XYZ luminance math. Reusing one formula for a color set at run time meant setting --color-brand and --color-accent on the swatch.
- Tailwind has no class merging, so a parent's p-md loses to Tag's px/py utilities, and tailwind-merge can't be installed here. I had to know to put Tag's styles in @layer components. Separately, the default hover variant is wrapped in @media (hover: hover), which drops hover styles on touch emulation unless you override it.
- The one change that would help most: a short "contextual tokens" recipe in the docs covering @theme inline for derived tokens, light-dark() with scheme-light/scheme-dark for overrides, a scoped utility for subtree brands, and a statement of what the build transpiles.
