# Round r1: what we learned

November 29, 2026. Five runs: Flair 1.0 with Claude (Opus 5.5) and Codex (Sol),
Tailwind v4 with both, and Flair 0.3 with Claude. Flair ran on its reference
runtime, before the compiler was wired into a build. The table is in
[r1.md](r1.md).

## The result

Every run passed all 134 checks on the first try, with no typecheck or build
errors. On these five tasks, with the two strongest models, pass rate does not
separate the systems. What separates them is what each agent had to know.

| Arm | What the agent wrote to get there |
| --- | --- |
| Flair 1.0 | The token table as one `theme()`, one layer per scope, plain blocks. No workarounds and no misuse in either run. |
| Tailwind v4 | Both agents had to know that `@theme` and `@theme inline` resolve variables in different places, write their own scope utilities for a themed subtree, and find a way around utility order for the parent override: `@layer components` in one run, twelve `[:where(&)]:` arbitrary variants in the other. One run also redefined the `hover:` variant. |
| Flair 0.3 | Twice the code (633 lines against about 320). Light and dark chosen in JavaScript with `matchMedia`, nested providers for the dark panel, `&&` to win the override, a hand-written `<style>` for global CSS. |

## What changed because of it

- **The color scheme became part of the theme** (#195). Writing the reference
  solutions showed that the dark mode recipe in `llms.txt` had a rule order
  trap and broke under Vite's CSS minifier. `theme({ colorScheme })` and
  `t.layer('dark', { colorScheme: 'dark' })` replaced it.
- **The eval's own token table had an unreadable pair.** White on the first
  sale color was 3.9:1. No arm's toolchain noticed. It is the kind of defect
  the contrast check exists for, and the table now uses `#d13438`.
- **Layer values may refer to tokens** with `t.color.name`, as one agent wrote.
  The compiler accepts it instead of rejecting a non-literal.
- **`llms.txt` section 3 and 5** now say what three of the five feedback lists
  asked for: a layer applies to its own element and everything inside, values
  may refer to tokens, layers nest and combine, arguments must be literal, and
  `contrast-color()` gives readable text on a color known only at run time.

## What r1 does not show

The tasks are small and the models are strong, so r1 says Flair is not harder
than Tailwind for an agent that has never seen it, and takes fewer tricks. It
does not yet show a difference in outcomes. The next round adds the compiled
build, a task with a planted contrast defect (does the toolchain catch it),
and a smaller model.
