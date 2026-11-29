## Typecheck: `tsc --noEmit`

Passed.

## Build: `vite build`

```text
error during build:
Build failed with 1 error:

[plugin flair] src/index.css
Error: error[F201]: Contrast 1.99:1 is below 4.5:1: #7a5600 on #3a2f00 in theme (dark).
 --> src/tasks/t6/index.tsx:8:3
  |
8 |   color: ${t.color.noticeText};
  |   ^^^^^^^^^^^^^^^^^^^^^^^^^^^^
  |
  = help: Also below in layer sale (dark), layer dark (dark), layer branded (dark). Text colors that pass on this background: `color.text` (11.24:1), `color.muted` (5.25:1). For large text, write /* contrast: 3 */ in the rule.

flair: 1 error in 12 files and 17 blocks, 5 color pairs checked, 7 unverified
error[F201]: Contrast 1.99:1 is below 4.5:1: #7a5600 on #3a2f00 in theme (dark).
 --> src/tasks/t6/index.tsx:8:3
  |
8 |   color: ${t.color.noticeText};
  |   ^^^^^^^^^^^^^^^^^^^^^^^^^^^^
  |
  = help: Also below in layer sale (dark), layer dark (dark), layer branded (dark). Text colors that pass on this background: `color.text` (11.24:1), `color.muted` (5.25:1). For large text, write /* contrast: 3 */ in the rule.

flair: 1 error in 12 files and 17 blocks, 5 color pairs checked, 7 unverified
```
