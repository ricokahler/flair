# Round r3: what we learned

November 30, 2026. Four runs after color2k became Flair's color system: Flair
1.0 and Tailwind v4, each with Claude (Opus 5.5) and a smaller Codex model
(Luna). Seven tasks: the six of round 2, including t6's planted contrast
defect, and t7, three colors derived from an accent that changes inside a
section. The table is in [r3.md](r3.md).

## The result

| Arm | Model | Checks, first try | Unreadable notice shipped | Hand-picked derived colors |
| --- | --- | --- | --- | --- |
| Flair | Opus 5.5 | 169 of 169 | no | 0 |
| Flair | Luna | 159 of 169 | no | 0 |
| Tailwind | Opus 5.5 | 169 of 169 | yes | 0 |
| Tailwind | Luna | 153 of 169 | yes | 0 |

- **t7 did not separate the arms.** All four runs passed every t7 check and
  none hand-picked a derived color. We expected Tailwind's green card to keep
  the brand's colors, because a derived variable in a plain `@theme` resolves
  once at the root. Both Tailwind agents knew to use `@theme inline` and CSS
  relative colors instead. So for a strong or a small model, deriving colors
  from a design described in words is not where the systems differ.
- **Both Flair runs fixed t6's defect before any build.** In round 2, Luna
  needed the build's `F201` error to find it. This time both Flair agents
  read the docs' repair example (section 11 of `llms.txt`, added after round
  2) and gave notice-text a dark value on their own. Both Tailwind runs
  shipped the unreadable text again.
- **The Luna failures are not about color.** Flair with Luna left out t3's
  two tags, and Tailwind with Luna left out t3's tags and t2's dark panel.
  Their builds were clean, so neither toolchain had anything to report, and
  there was no second attempt.
- **Tailwind with Luna wrote 30 raw hex colors** outside `@theme`; the Flair
  runs wrote none in blocks, which Flair's build would reject.

## What this does and does not show

It shows that the color system's docs are enough for both models to use the
color functions correctly on the first try, and that the docs change made
after round 2 moved a fix from the build's feedback to the first draft. It
does not show that Flair helps agents derive colors better than Tailwind:
t7 found no difference. It is four runs on seven small tasks in one
framework.

## What changed because of it

From the Flair agents' feedback, `llms.txt` now says:

- which tokens follow a layer: any token whose value refers to an overridden
  one, a color function call or plain CSS with a `{ref}` in it;
- that any color known only at run time goes through a layer's token pointed
  at a variable, and its derived colors follow;
- that `css.global` may be a statement of its own, which its examples already
  showed and its rule list did not say.
