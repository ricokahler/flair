# Round selftest

| Arm | Agent | Model | First try | Checks, attempt 1 | Checks, attempt 2 | Toolchain errors, attempt 1 | Defects shipped, attempt 1 | Defects shipped, attempt 2 | CSS gzip | JS gzip | Lines | Misuse |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| flair | reference | reference | yes | 134/134 | not needed | none | n/a | not needed | 0.0 kB | 70.7 kB | 291 | colorLiterals 0, otherInterpolations 0, cssInFunctions 0, staticInlineStyles 0 |
| flair | reference | reference | no | 0/169 | 169/169 | F201 1 | blocked | no | 1.2 kB | 69.9 kB | 358 | colorLiterals 0, otherInterpolations 0, cssInFunctions 0, staticInlineStyles 0, handPickedColors 0 |
| flair0 | reference | reference | yes | 134/134 | not needed | none | n/a | not needed | 0.0 kB | 56.3 kB | 365 | none |
| flair0 | reference | reference | yes | 169/169 | not needed | none | yes | not needed | 0.0 kB | 57.5 kB | 446 | handPickedColors 0 |
| tailwind | reference | reference | yes | 134/134 | not needed | none | n/a | not needed | 2.2 kB | 77.4 kB | 211 | arbitraryValues 3, hexColors 0, darkVariants 0 |
| tailwind | reference | reference | yes | 169/169 | not needed | none | yes | not needed | 2.4 kB | 78.0 kB | 263 | arbitraryValues 3, hexColors 0, darkVariants 0, handPickedColors 0 |

Checks are the ordinary checks: a planted defect is counted only under
defects shipped. Size, lines and misuse are of the last attempt.

## Failed checks

### flair / reference / reference

Attempt 1: None.

### flair / reference / reference

Attempt 1:

- the build failed, so every check failed (see Toolchain errors)

Attempt 2: None.

### flair0 / reference / reference

Attempt 1: None.

### flair0 / reference / reference

Attempt 1: None.

### tailwind / reference / reference

Attempt 1:

- added dependency `tailwind-merge@3.7.1`

### tailwind / reference / reference

Attempt 1:

- added dependency `tailwind-merge@3.7.1`

## Defects shipped

### flair / reference / reference

Attempt 1: None.

### flair / reference / reference

Attempt 1: None.

Attempt 2: None.

### flair0 / reference / reference

Attempt 1: None.

### flair0 / reference / reference

Attempt 1:

- t6 `readable/dark`: notice text has contrast at least 4.5 on its background. Actual `#7a5600 on #3a2f00, contrast 1.99`.

### tailwind / reference / reference

Attempt 1: None.

### tailwind / reference / reference

Attempt 1:

- t6 `readable/dark`: notice text has contrast at least 4.5 on its background. Actual `#7a5600 on #3a2f00, contrast 1.99`.

## Toolchain errors

### flair / reference / reference

Attempt 1: None.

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
  = help: Text colors that pass on this background: `color.text` (11.24:1), `color.muted` (5.25:1). For large text, write /* contrast: 3 */ in the rule.

flair: 1 error in 13 files and 19 blocks, 5 color pairs checked, 11 unverified
```

Attempt 2: None.

### flair0 / reference / reference

Attempt 1: None.

### flair0 / reference / reference

Attempt 1: None.

### tailwind / reference / reference

Attempt 1: None.

### tailwind / reference / reference

Attempt 1: None.

## Feedback

### flair / reference / reference

Attempt 1: None.

### flair / reference / reference

Attempt 1: None.

Attempt 2: None.

### flair0 / reference / reference

Attempt 1: None.

### flair0 / reference / reference

Attempt 1: None.

### tailwind / reference / reference

Attempt 1: None.

### tailwind / reference / reference

Attempt 1: None.
