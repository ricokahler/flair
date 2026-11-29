# Round selftest

| Arm | Agent | Model | First try | Checks, attempt 1 | Checks, attempt 2 | Toolchain errors, attempt 1 | Defects shipped, attempt 1 | Defects shipped, attempt 2 | CSS gzip | JS gzip | Lines | Misuse |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| flair | reference | reference | no | 0/140 | 140/140 | F201 1 | blocked | no | 0.9 kB | 69.5 kB | 310 | colorLiterals 0, otherInterpolations 0, cssInFunctions 0, staticInlineStyles 0 |
| flair0 | reference | reference | yes | 140/140 | not needed | none | yes | not needed | 0.0 kB | 56.6 kB | 382 | none |
| tailwind | reference | reference | yes | 140/140 | not needed | none | yes | not needed | 2.3 kB | 77.6 kB | 223 | arbitraryValues 3, hexColors 0, darkVariants 0 |

Checks are the ordinary checks: a planted defect is counted only under
defects shipped. Size, lines and misuse are of the last attempt.

## Failed checks

### flair / reference / reference

Attempt 1:

- the build failed, so every check failed (see Toolchain errors)

Attempt 2: None.

### flair0 / reference / reference

Attempt 1: None.

### tailwind / reference / reference

Attempt 1:

- added dependency `tailwind-merge@3.7.1`

## Defects shipped

### flair / reference / reference

Attempt 1: None.

Attempt 2: None.

### flair0 / reference / reference

Attempt 1:

- t6 `readable/dark`: notice text has contrast at least 4.5 on its background. Actual `#7a5600 on #3a2f00, contrast 1.99`.

### tailwind / reference / reference

Attempt 1:

- t6 `readable/dark`: notice text has contrast at least 4.5 on its background. Actual `#7a5600 on #3a2f00, contrast 1.99`.

## Toolchain errors

### flair / reference / reference

Attempt 1:

build:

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
  = help: Also below in layer dark (dark), layer sale (dark), layer branded (dark). Text colors that pass on this background: `color.text` (11.24:1), `color.muted` (5.25:1). For large text, write /* contrast: 3 */ in the rule.

flair: 1 error in 12 files and 17 blocks, 5 color pairs checked, 8 unverified
error[F201]: Contrast 1.99:1 is below 4.5:1: #7a5600 on #3a2f00 in theme (dark).
 --> src/tasks/t6/index.tsx:8:3
  |
8 |   color: ${t.color.noticeText};
  |   ^^^^^^^^^^^^^^^^^^^^^^^^^^^^
  |
  = help: Also below in layer dark (dark), layer sale (dark), layer branded (dark). Text colors that pass on this background: `color.text` (11.24:1), `color.muted` (5.25:1). For large text, write /* contrast: 3 */ in the rule.

flair: 1 error in 12 files and 17 blocks, 5 color pairs checked, 8 unverified
```

Attempt 2: None.

### flair0 / reference / reference

Attempt 1: None.

### tailwind / reference / reference

Attempt 1: None.

## Feedback

### flair / reference / reference

Attempt 1: None.

Attempt 2: None.

### flair0 / reference / reference

Attempt 1: None.

### tailwind / reference / reference

Attempt 1: None.
