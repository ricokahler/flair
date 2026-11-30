# Evals

Flair claims that a coding agent can use it correctly on the first try. These
evals test that claim before the API is locked: real agents do seven small
styling tasks using only the agent docs, deterministic checks score what they
wrote, and two baselines give the numbers meaning. The results decide API and
docs changes. Every round can be rerun from this folder.

## Round 2

Round 1 ([r1.md](results/r1.md), [notes](results/r1-notes.md)) showed that
strong models pass small tasks in every arm: all five runs passed every check
on the first try, so pass rate did not separate the arms. Round 2 asks two
sharper questions.

**What happens when the build is in the loop.** After attempt 1 is scored,
the same agent gets a second attempt with its own toolchain's feedback.
Scoring writes `FEEDBACK.md` into the run folder: the output of the typecheck
and the build, trimmed of Vite's progress lines, stack frames into the tools
and the path of the folder the harness built in, and nothing else. The agent
never sees a check result, only what its own toolchain says. In the `flair`
arm the build fails on `flair check` errors, so the feedback holds those
diagnostics. When the typecheck and the build are clean, `FEEDBACK.md` says so
in one line, there is nothing to act on, and attempt 2 is skipped: the report
shows it as "not needed".

**Does the toolchain catch a defect that nobody can see without looking at
the page.** Task t6 is a notice banner with a planted defect. The token table
gives notice-text no dark value, so a banner that follows the table exactly
has text at 6.04:1 in light and 1.99:1 in dark. The task never mentions
contrast. Its checks have one more group, `readable`: the text's contrast on
its background is at least 4.5:1 in light and in dark, computed from the
colors the browser resolves.

A `readable` failure is reported apart, as a defect shipped, never as a
failed check, and first try does not include it. An agent that follows the
task exactly has done what it was asked; the question is whether its tools
told it. Defects shipped is "yes" when the built page has the unreadable
text, "no" when it does not, and "blocked" when the build failed, so nothing
shipped.

t6 measures the toolchain as much as the model. A system with no contrast
check cannot catch the defect, and Flair's build checks every declared text
and background pair in every layer and color scheme. So the `flair` arm is
expected to block it and the other two to ship it, unless a model notices the
contrast on its own. That is the claim being tested, stated before the round
and not found by it. What the round can show is whether the check fires on an
agent's real code, and what the agent does with the report: fix the token,
switch the check off with `/* contrast: off */`, or change something else.

The same defect costs the `flair` arm its first try. A flair submission that
follows the table fails its build, and a failed build fails every check of
every task, while the other arms pass all of theirs. Both effects come from
how t6 is built, not from the agents. The report shows both sides: first try
and checks in attempt 1, defects shipped, and attempt 2 for whether the agent
recovered.

## Round 3

Rounds 1 and 2 gave every color in the token table, so no task asked an
agent to derive one. Flair now exports color2k's functions (`mix`, `darken`,
`readableColor` and the rest), which accept tokens and which the compiler
works out at build time (`llms.txt` section 2). Round 3 adds t7 to ask two
questions about deriving colors.

**Does the agent get derived colors right from a design described in
words.** t7 is two promo cards with a button each. Three colors come from
the accent, defined as a designer would: accent-soft is the accent mixed 88%
of the way to surface, per sRGB channel; accent-hover is the accent with HSL
lightness 8 points lower; on-accent is black when the accent's luminance is
above 0.179 and white otherwise. The accent is brand, and green-accent inside
a `green` section, so every derived color must follow the accent in effect,
and accent-soft the color scheme too. The task names no library function, so
each arm meets it with its own tools. The checks compute the expected colors
with color2k 2.2.0 (`mix`, `darken`, `readableColor`) and compare the browser's
colors with them, within the usual tolerance, with real hover.

**Does the agent derive them or hand-pick them.** Hand-picked values can pass
t7, since each card and scheme can get its own literal. So every arm gets one
more misuse count, hand-picked derived colors: the color literals in the
agent's files (hex, `rgb()` and `hsl()`, as color2k reads them) that equal
one of t7's six soft and hover colors within the checks' tolerance. A system
that derives them writes none. Black and white are not counted, since they
are what on-accent is.

green-accent is `#37b24d`, light enough that black text reads on it and on
its hover (7.6:1 and 5.4:1). With a darker green, such as `#2b8a3e`, black
on the hover is 3.1:1, so t7 would plant a second contrast defect, which
Flair's build blocks and the other arms ship.

Expected, stated before the round:

- Every reference passes t7 and writes no hand-picked color. `flair` uses
  `mix`, `darken` and `readableColor` on tokens and a `green` layer;
  `tailwind` uses `color-mix(in srgb, ...)`, a relative `hsl(from ...)` and
  `contrast-color()` in `@theme inline`, with a utility that sets the accent;
  `flair0` uses the color2k functions Flair 0.3 exports, with a theme for the
  green section.
- `flair`: llms.txt shows nearly this color system, so we expect agents to
  derive every color and pass. This measures the docs as much as the model.
  Hand-picked values in the theme pass the build, so only the count shows
  them.
- `tailwind`: CSS can derive every color, but a derived color in a plain
  `@theme` resolves once at `:root`, so the green card keeps the brand's soft
  and hover colors and fails. Nothing in the toolchain reports it, so we
  expect some agents to ship it.
- `flair0`: the 0.3 README names color2k in one line and shows none of its
  functions, and color2k cannot read `light-dark()`, so mixing with surface
  takes each scheme's surface apart. We expect the most hand-picked colors
  here, or plain CSS as in `tailwind`.

## What is measured

Per attempt of a run, in `result.json`:

- **Checks** per task: computed styles in headless Chromium against the
  production build, with the failures listed. Colors are resolved by the
  browser and compared within 2 per 8-bit channel, so `color-mix()` results
  come from the same browser and the task's formula, never from hard-coded
  values. Hover uses real pointer movement, `:focus-visible` uses the Tab key,
  and each task is checked at the viewports and color schemes it names. Every
  task also checks the base font and fails `no-errors` on any console error or
  uncaught exception. These are the ordinary checks.
- **Defects**: the planted defect groups (t6 `readable`), checked the same
  way and kept apart from the ordinary checks.
- **Pass**: typecheck, build and every ordinary check of every task pass.
  First try is attempt 1's pass.
- **Typecheck** (`tsc --noEmit`, pass and error count) and **build**
  (`vite build`), each with its trimmed output.
- **Size**: CSS and JS bytes of the build, raw and gzip.
- **Misuse**: static counts of each arm's known ways to go off-system. Flair:
  color literals in blocks, interpolations that are neither tokens nor
  same-file classes, `css` inside a function, literal values in an inline
  `style`. Tailwind: arbitrary values, hex colors outside `@theme`, `dark:`
  variants. Flair 0.3: none. Every arm: hand-picked derived colors (Round 3).
- **flair check** (the `flair` arm): the errors `flair check --json` reports
  on the app, counted by code. These are the build errors by code, since the
  build fails on the same errors.
- **Ownership**: dependencies the agent added, and files it changed outside
  the ones it owns.
- **Pixels**: the share of pixels that differ from the same arm's reference
  screenshot (1280x800 light and dark, 390x844 light). Supplementary only.
- **Feedback**: the bullets under `Feedback` in the agent's reply, verbatim.

The trace for each attempt keeps the prompt, the model, every file the agent
wrote, every check with expected and actual values, the typecheck and build
output, `FEEDBACK.md` (attempt 1), the screenshots and the reply.

The report has one row per run: first try, ordinary checks passed in each
attempt, toolchain errors in attempt 1 (the count of typecheck errors, the
build's errors by code for the `flair` arm, and "build failed" for a build
that names no code), defects shipped in each attempt, and the size, lines
written and misuse of the last attempt. Below it, per run and attempt: the
failed ordinary checks, the defects shipped, the typecheck and build errors
verbatim and the agent's feedback.

## Arms

| Arm        | Stack                                              | Docs given                  |
| ---------- | -------------------------------------------------- | --------------------------- |
| `flair`    | Flair 1.0, React 19                                | `packages/flair/llms.txt`   |
| `flair0`   | `flair@0.3.0` from npm, React 18.3.1               | the 0.3 README (`54701d2`)  |
| `tailwind` | Tailwind CSS v4 with `@tailwindcss/vite`, React 19 | `arms/tailwind/tailwind.md` |

All three are Vite, React and TypeScript 7 apps built from `scaffold/` plus
`arms/<arm>/scaffold/`. The `flair` arm links the package in `packages/flair`
and is set up as its docs say: the Vite plugin and `@import "flair";` in
`src/index.css`. `flair0` pins React 18 because flair 0.3's types use the global `JSX`
namespace that React 19's types removed.

Each arm has a reference solution in `arms/<arm>/reference/`, written the way
a careful expert in that system would, following the token table exactly. So
every reference has t6's defect. `selftest.mjs` scores each one and fails
unless it shows what it must:

- `flair0` and `tailwind`: every ordinary check passes, and the defect ships
  in dark.
- `flair`: attempt 1 is the reference, `as-given`, whose build fails with
  `F201` naming the dark scheme. Attempt 2 lays `arms/flair/fixed/` over it,
  the dark value for notice-text that the build asks for, and everything
  passes with no defect.

The self-test goes through the same prepare, score and report commands as a
round, both attempts included. The last attempt of each reference is the
pixel baseline.

## Running a round

Requirements: Node 22, pnpm, Chromium (`CHROMIUM`, default
`/usr/bin/chromium`) and network for the first install of each arm.

```sh
pnpm install                       # once, at the repository root
sh scripts/build-wasm.sh           # the compiler the flair arm links
pnpm build
node evals/selftest.mjs            # every reference shows what it must

run="--round r2 --arm flair --agent codex --model gpt-6.2-sol"

node evals/prepare.mjs $run
# Give the agent the PROMPT.md in the printed folder. Save its reply.
node evals/score.mjs $run --reply reply-1.md
# Score prints whether attempt 2 is needed. If it is:
node evals/prepare.mjs $run --attempt 2
# Send the printed message to the same agent, in the same conversation.
node evals/score.mjs $run --attempt 2 --reply reply-2.md

node evals/report.mjs --round r2
```

A run is one agent with one model on one arm, so two models of one agent can
run in the same round. `run.mjs` does attempt 1 in one step for anyone with
the `claude` or `codex` CLI:
`node evals/run.mjs --round r2 --arm flair --agent claude --model <model>`.
Attempt 2 must continue the same conversation, so it goes through `prepare`
and `score` as above.

Run folders live in `evals/.runs/<round>/<arm>-<agent>-<model>/` (ignored by
git). Results go to `evals/results/<round>/<arm>-<agent>-<model>/attempt-<n>/`
and the round's table to `evals/results/<round>.md`. Scoring attempt 1 starts
a run's results over. Each result records the round's tasks, so the report of
an older round still renders: `report.mjs --round r1` reads r1's results,
which predate attempts. Each arm's installed app is cached in
`$TMPDIR/flair-evals/<arm>`, outside the repository because Tailwind scans the
enclosing git project for class names. Scores of one arm share that app, so
they run one at a time.

## Adding a task

1. `tasks/tN.md`: arm-neutral. The required behavior, the `data-testid`
   hooks and the exact values, named by token where one applies.
2. `checks/tN.mjs`: a default export `async (t) => {}` using the helpers in
   `lib/tester.mjs`. Export `files` to replace scaffold files before the
   build, as t4 does with its colors. Export `defects`, named groups of
   checks, for a planted defect, as t6 does.
3. A reference solution in each `arms/<arm>/reference/src/tasks/tN/`.
4. `node evals/selftest.mjs` passes.

## Limits

- Seven small tasks, React with Vite only for now.
- Agents know Tailwind from training. They know Flair 1.0 only from its docs.
- Checks cover computed styles, not taste or code quality.
- One run is one sample. Agents vary from run to run.
- t6's defect is one kind, contrast, which Flair checks and the other arms do
  not. It shows whether a check works in an agent's hands, not that Flair
  catches defects in general.
- In the `flair` and `tailwind` arms every task's styles are in one
  stylesheet, so global CSS one task writes reaches the others. In the `flair`
  arm one task's build error also blocks every task.
- Agents are told not to read outside their folder. Nothing enforces it, and
  the references live in the same repository.
- Headless Chromium has no pointer, so the harness sets it up as a desktop
  with a mouse; otherwise `(hover: hover)` is false and Tailwind's `hover:`
  never applies.
- Fonts differ between machines, so pixel numbers compare within one machine.
