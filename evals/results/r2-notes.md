# Round r2: what we learned

November 29, 2026. Five runs with the build in the loop: Flair 1.0 with
Claude (Opus 5.5), Codex (Sol) and a smaller Codex model (Luna), and Tailwind
v4 with Opus and Luna. Six tasks, the sixth with a planted defect: a notice
whose text is 6.04:1 on its background in light and 1.99:1 in dark. The task
does not mention contrast. The table is in [r2.md](r2.md).

## The result

| Arm | Model | First try | After its toolchain's feedback | Unreadable notice shipped |
| --- | --- | --- | --- | --- |
| Flair | Opus 5.5 | 140 of 140 | not needed | no |
| Flair | Sol | build blocked by `F201` | 140 of 140 | no |
| Flair | Luna | build blocked by `F201` | 140 of 140 | no |
| Tailwind | Opus 5.5 | 140 of 140 | not needed | yes |
| Tailwind | Luna | 137 of 140 | 137 of 140 | yes |

- **Every Flair run ended correct, and none shipped the defect.** Sol and Luna
  followed the token table exactly. The build stopped them with one error
  that named the pair, the color scheme, both resolved colors and two tokens
  that would pass. Each fixed the token with `light-dark()` in one more
  attempt and changed nothing else.
- **Opus fixed the defect before any build.** It read in the docs that the
  build checks contrast, worked the ratio out by hand, and gave the token a
  dark value. Knowing a check exists changed what the agent did.
- **Both Tailwind runs shipped the unreadable text.** Opus noticed it and said
  so in its reply, but kept the values as specified, and nothing in its
  toolchain objected. Luna did not notice.
- **The small model separated the arms.** With Flair, Luna needed one round of
  compiler feedback and then passed everything with no misuse. With Tailwind,
  Luna's hover colors were wrong in three checks, it wrote 15 raw hex colors
  and 9 arbitrary values, and its toolchain reported only a duplicate import,
  so the second attempt fixed that and nothing else.

## What this does and does not show

It shows the claim the round was built to test: a contrast check in the build
catches a defect that agents either miss or see and ship anyway, and a small
model can act on the error in one step. It was stated before the round that a
system with no such check cannot catch the defect, so the split on the last
column is by construction. What the round adds is that the check fired on
real agent code and that the fix took one attempt each time.

It is five runs on six small tasks in one framework. It does not show how
Flair does on large apps, on other frameworks, or against a Tailwind setup
that adds a contrast linter of its own.

## What changed because of it

- The contrast error listed every layer that merely inherits the failing
  colors, and the Vite build printed each error twice. Both are fixed in a
  follow-up.
- Three feedback lists asked the docs for the same thing: an example of
  repairing one color scheme with `light-dark()`, and the rules the compiler
  enforces in one place. `llms.txt` gets both.
