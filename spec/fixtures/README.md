# Conformance fixtures

Each folder is a small program and the stylesheet it must produce (SPEC
6.6). The reference runtime and the compiler are both checked against it.

- `main.ts` is the entry. The other `.ts` files are modules it imports,
  directly or not. Files import `flair` and each other with relative,
  extensionless specifiers.
- `expected.css` is what the runtime writes to its `<style data-flair>`
  element when `main.ts` is imported into an empty page, after canonical
  renaming. Each rule, and each `css.global` text, is followed by one line
  feed.

The first comment in `main.ts` names the behavior and the spec section.

## Canonical renaming

The runtime and the compiler spell class names differently (SPEC 6.3), so a
stylesheet is compared after renaming its classes:

1. Scan the stylesheet from the start for `.` then `f` then eight
   characters from `0-9a-z`, then, if they follow, `-` and as many digits
   as there are. The compiler's names never have the `-` part; the
   runtime's can (`-2`, `-3`, ...).
2. The run is a class name only when the character after it is not one of
   `A-Z a-z 0-9 _ -`, or the stylesheet ends there. Otherwise it is left as
   is.
3. The first distinct class name becomes `c0`, the next new one `c1`, and
   so on. Every occurrence of a name gets the same replacement. The `.`
   stays.

Layer names are never renamed, and nothing else changes: after renaming,
the two stylesheets must be equal byte for byte. In JavaScript this is
`canonical` in `packages/flair/test/canonical.ts`.

## Adding a fixture

- Test one behavior in a few lines, and use only what SPEC 4.3 allows:
  token references and same-file classes. The program must compile with
  no diagnostics.
- Name every file other than `main.ts` so it sorts after `main.ts`. The
  walk in SPEC 6.4 starts at the first file in path order, and the runtime
  starts at `main.ts`; with `main.ts` first the two visit files in the same
  order.
- Use every import (or import only for side effects), so no tool drops
  one, and no `import()`, which the runtime evaluates later.
- Do not name a layer like a class (`f` and eight base-36 characters).

`pnpm --filter flair test` runs the runtime against every fixture.
`pnpm --filter flair test -u` rewrites each `expected.css` from the runtime.
Read every changed file before you commit it.
