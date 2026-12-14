# Flair progress

## 1. Job

Help a developer or coding agent take a product from a static theme to a
personalized, responsive interface without duplicating CSS or losing the
ability to check it before shipping.

The December 13 baseline has token references, layers, color2k and a real
compiler. A visitor can recolor the page, but still has to invent the link
from settings to CSS, type a variant table by hand and guess how to share
those choices across the parts of a control.

## 2. Value accounting

A single definition should serve the server render, browser and checker.
Build tooling adds setup cost. Keep a browser path for experiments and
publish a reproducible compiled example. Picking a runtime color also
moves verification to the browser. Distinguish an unknown pair from a
passing pair. Keep selection helpers optional, free of DOM reads and
removable by a bundler. Measure the cost on built output.

## 3. Language

Four concepts to learn. A **theme** names tokens. A **layer** changes inputs
for one subtree. A **block** names a CSS class. A **recipe** selects those
classes by variant, optionally for several named slots. Slots replace
parallel class tables. Focus, pointer, pressed and container conditions
already have names in CSS. Keep them there.

The reference app has shared semantic tokens, a favorite color with separate
paper and ink blending, a saved palette before first paint, and button size,
tone and pressed choices. A useful first adoption would be one embedded
toolbar. Keep the host's color math, storage and window policy. Supply the
resolved colors as CSS variables, map a named layer to them and derive hover
and foreground colors in Flair. Use a recipe for the toolbar's parts.
The host selects layout tiers from posture and available space. A container
query handles the narrower case of a button label that no longer fits.
Compare both schemes and keyboard states with the existing toolbar before
moving any other component.

## 4. Access

People use the live examples, get started guide and typed imports. Agents
read the same examples, package declarations, llms.txt and compiler reports.
Stable token paths, class names and file locations connect those views.
A reviewed change lives in source control with its author, reason and diff.
Demo settings are local or in a link the visitor elects to share. These
public docs have no account, connected chat or send operation.

## 5. Surfacing

**Use case and evaluation plan, before implementation**

1. A designer on a phone chooses an accent and scheme. The page and live
   example change together. The link holds the choice, with no network
   write. Reset restores a known starting point.
2. A teammate opens the link on desktop, inspects derived colors, changes
   a component option and copies the corresponding code. Keep controls
   reachable above the example and source next to the result.
3. An agent adds that component to a project, changes a token, checks the
   result and shows a diff. A reviewer can trace a failed pair back to the
   token, fix it and rerun the check. Only the reviewer merges the code.

| Problem                                   | Expected outcome                                                                |
| ----------------------------------------- | ------------------------------------------------------------------------------- |
| Shared or stale input                     | Only public color and scheme values travel. Invalid values fall back safely.    |
| Simultaneous edits                        | Each visitor experiments independently. Git exposes conflicting source changes. |
| Interrupted load or unavailable clipboard | Keep examples readable and source selectable.                                   |
| Busy or failed analysis                   | Preserve the pick. Show status and recovery without stale results.              |
| Noise and navigation                      | One grouped index, a visible route home and stable anchors on both widths.      |

Choose a live theme editor over a static pitch followed by a separate
playground. Carry color2k's color bar, type hierarchy and grouped reference
through the guide. Keep Flair's own lettering and compiler output.

## 6. Completeness

Baseline gaps are a typed recipe for a multi-part control, a documented
path from a saved color to first paint and a way to take the live result
back to source. Check these in order.

- Safety. Keyboard access, scoped styles, no private data, honest contrast results.
- Fidelity. Render the copied example and exercise variants in the built app.
- Stability. Compare phone and desktop, dark and light, reload, bad input,
  reset, SSR and the built package.
- Cost. Check emitted CSS, optional helper removal and the compiler download.

Record verified outcomes and remaining gaps here as the implementation lands.
