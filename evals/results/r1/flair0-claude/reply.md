Files written:
- arguments.d.ts
- src/theme.ts
- src/root.tsx
- src/tasks/t1/index.tsx
- src/tasks/t2/index.tsx
- src/tasks/t3/Tag.tsx
- src/tasks/t3/index.tsx
- src/tasks/t4/index.tsx
- src/tasks/t5/index.tsx

Feedback
- The docs never say whether `css` supports nesting: no `&:hover`, `@media`, `:focus-visible` or `&&`. I assumed stylis-style nesting, and t1 to t3 depend on it.
- Dark mode has no documented path. "Dark mode" in the feature list points only to ColorContextProvider, and that derives colors instead of taking light and dark token values. I resolved the theme in JS with matchMedia and re-provided it per subtree with nested ThemeProviders (t2 panel, t5 toggle). That nesting isn't documented either.
- Props can't reach styles. createStyles sees only theme, color and surface, so run-time values (t4 width, swatch color) need inline styles or CSS variables. The `color` object is documented only as `.decorative` and `.readable`. There is no `.original` and no word on which color syntaxes it parses, so I kept arbitrary colors away from it.
- Override order isn't specified. Nothing says whether a parent's `className` beats the child's own class, so t3 uses `&&` to be safe. There's also no global-style API (I used a plain `<style>` for the base font), and the color2k re-export has no import path.
- The one change that would help most: a single worked example with hover and media, light/dark tokens following the system, a subtree re-theme, and a run-time value.
