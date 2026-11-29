# Evals

Flair claims that a coding agent can use it correctly on the first try. These
evals test that claim before the API is locked: real agents do five small
styling tasks using only the agent docs, deterministic checks score what they
wrote, and two baselines give the numbers meaning. The results decide API and
docs changes. Every round can be rerun from this folder.

## What is measured

Per run (one agent, one arm, one round), in `result.json`:

- **Checks** per task: computed styles in headless Chromium against the
  production build, with the failures listed. Colors are resolved by the
  browser and compared within 2 per 8-bit channel, so `color-mix()` results
  come from the same browser and the task's formula, never from hard-coded
  values. Hover uses real pointer movement, `:focus-visible` uses the Tab key,
  and each task is checked at the viewports and color schemes it names. Every
  task also checks the base font and fails `no-errors` on any console error or
  uncaught exception.
- **First try**: typecheck, build and every check of every task pass.
- **Typecheck** (`tsc --noEmit`, pass and error count) and **build**
  (`vite build`).
- **Size**: CSS and JS bytes of the build, raw and gzip.
- **Misuse**: static counts of each arm's known ways to go off-system. Flair:
  color literals in blocks, interpolations that are neither tokens nor
  same-file classes, `css` inside a function, literal values in an inline
  `style`. Tailwind: arbitrary values, hex colors outside `@theme`, `dark:`
  variants. Flair 0.3: none.
- **flair check** (the `flair` arm): the errors `flair check --json` reports
  on the app, counted by code.
- **Ownership**: dependencies the agent added, and files it changed outside
  the ones it owns.
- **Pixels**: the share of pixels that differ from the same arm's reference
  screenshot (1280x800 light and dark, 390x844 light). Supplementary only.
- **Feedback**: the bullets under `Feedback` in the agent's reply, verbatim.

The trace for each run keeps the prompt, the model, every file the agent
wrote, every check with expected and actual values, the typecheck and build
output, the screenshots and the reply.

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
a careful expert in that system would. `selftest.mjs` proves every check can
pass in every arm, and its screenshots are the pixel baseline.

## Running a round

Requirements: Node 22, pnpm, Chromium (`CHROMIUM`, default
`/usr/bin/chromium`) and network for the first install of each arm.

```sh
pnpm install && pnpm build        # once, at the repository root
sh scripts/build-wasm.sh           # the compiler the flair arm links
node evals/selftest.mjs            # every reference passes; pixel baseline

node evals/prepare.mjs --round r1 --arm flair --agent claude --model <model>
# Give the agent the PROMPT.md in the printed folder. Save its reply.
node evals/score.mjs --round r1 --arm flair --agent claude --model <model> --reply <reply.md>
node evals/report.mjs --round r1
```

`run.mjs` does prepare, agent and score in one step for anyone with the
`claude` or `codex` CLI:
`node evals/run.mjs --round r1 --arm flair --agent claude --model <model>`.

Run folders live in `evals/.runs/` (ignored by git). Results go to
`evals/results/<round>/<arm>-<agent>-<model>/` and the round's table to
`evals/results/<round>.md`. Each arm's installed app is cached in
`$TMPDIR/flair-evals/<arm>`, outside the repository because Tailwind scans the
enclosing git project for class names. Scores of one arm share that app, so
they run one at a time.

## Adding a task

1. `tasks/tN.md`: arm-neutral. The required behavior, the `data-testid`
   hooks and the exact values, named by token where one applies.
2. `checks/tN.mjs`: a default export `async (t) => {}` using the helpers in
   `lib/tester.mjs`. Export `files` to replace scaffold files before the
   build, as t4 does with its colors.
3. A reference solution in each `arms/<arm>/reference/src/tasks/tN/`.
4. `node evals/selftest.mjs` passes.

## Limits

- Five small tasks, React with Vite only for now.
- Agents know Tailwind from training. They know Flair 1.0 only from its docs.
- Checks cover computed styles, not taste or code quality.
- One run is one sample. Agents vary from run to run.
- In the `flair` and `tailwind` arms every task's styles are in one
  stylesheet, so global CSS one task writes reaches the others.
- Agents are told not to read outside their folder. Nothing enforces it, and
  the references live in the same repository.
- Headless Chromium has no pointer, so the harness sets it up as a desktop
  with a mouse; otherwise `(hover: hover)` is false and Tailwind's `hover:`
  never applies.
- Fonts differ between machines, so pixel numbers compare within one machine.
