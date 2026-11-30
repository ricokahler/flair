# Benchmarks

Two questions about what Flair costs, each answered by a measurement that
one command repeats from scratch. The numbers are under [Results](#results),
and what they do not show is at the [end](#what-this-does-not-show).

## 1. What does Flair cost in the browser?

Flair's claim is that compiled styles cost nothing at run time: no rule text
ships in JavaScript, and nothing is computed or injected to style the page.
The test is one page, written once per arm, with plain CSS on one side and
run-time CSS-in-JS on the other.

### The page

A grid of 1,000 product cards. A card is 11 styled elements: the card, an
image box, a title, a row of three badges in three variants, a muted line,
a footer, a price, and a button with `:hover` and `:focus-visible` styles.
The card, the title and the button each have two sizes. The theme has 27
tokens, and every third card is in a `sale` scope that changes the brand
color and the two colors mixed from it. React 19, Vite, production build.

### The arms

| Arm                 | How the page is styled                                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `css`               | Hand-written classes in one stylesheet. The floor: what no library costs.                                                                                     |
| `flair`             | Flair, compiled by `flair/vite`.                                                                                                                              |
| `flair-runtime`     | The `flair` arm's source files with no plugin, so `flair` writes the rules to a `<style>` element as the modules load.                                        |
| `emotion`           | `@emotion/styled` components that read the theme and their variant from props, under `ThemeProvider` from `@emotion/react`, with one more around a sale card. |
| `styled-components` | The `emotion` arm's code with `styled-components` 6 in place of both packages.                                                                                |
| `flair-0.3`         | `flair@0.3.0` from npm: `createStyles` hooks under its `ThemeProvider`, with one more around a sale card.                                                     |

Each arm is written the way its library documents, and the sources are as
close to each other as that allows: the same elements in the same order with
the same declarations. Flair 0.3 asks for React 16.8 or later and runs
unchanged on React 19, so all six arms ship the same React and a difference
in JavaScript bytes is styling code alone.

### The same work in every arm

Before anything is timed, the runner loads every arm and reads every computed
property of every element of the first card, card 501 (a sale card) and the
last card, and of the grid. It reads them at rest, with the button's `:hover`
forced, with its `:focus-visible` forced, and again after the re-render. Any
difference from the `css` arm fails the run.

Two things are left out of the comparison. Custom properties, which only the
three arms that keep tokens in CSS variables have. And `-webkit-box-align`
and `-webkit-box-pack`: `emotion` and `flair-0.3` add those 2009 flexbox
prefixes, which apply only to `display: -webkit-box`, a value no element
here has.

### What is measured

Each load is in a new browser context, so nothing is cached, in headless
Chromium at 1280x800 with the CPU throttled 4x through the DevTools protocol.
The build is served uncompressed from a local static server, so the network
costs nothing and the bytes are reported on their own. The arms take turns:
a round loads each arm once, and the next round starts from the next arm.
`flair-0.3` is loaded in every sixth round only, because one of its loads
takes minutes ([why](#notes-on-the-results)).

Times come from the browser's trace of the page's main thread, which keeps
two clocks. The wall clock is what a person waits. The CPU clock is the time
the thread had a core: it stands still while the thread waits for the server,
for the next frame, or for a core that another process has. So on a busy
machine the CPU clock is the steady one. Throttling slows both.

- **JS and CSS shipped**: gzip bytes of every script and stylesheet in the
  build.
- **Rules in the page**: the CSS rules in the loaded page, nested ones
  included.
- **First styled paint (wall)**: from navigation start to the end of the main
  thread's paint of the first frame after the page's `ready` mark. The grid
  sets that mark in its layout effect, after it has read a computed style of
  the last card and found it styled. Raster and display happen on other
  threads and are not included.
- **Main thread (CPU)**: the main thread's CPU time over that span.
- **Scripting (CPU)**: the part of it in JavaScript: compiling, running and
  garbage collection, and with them the DOM calls a library makes to insert
  its rules.
- **Style and layout (CPU)**: the part of it parsing stylesheets,
  recalculating style and laying out. Where one of these events is inside
  another, the time counts once, for the inner one.
- **Re-render**: one state change, flushed at once, flips the size of all
  1,000 cards, which changes the card's padding and gap, the title's font
  size and the button's padding. From the call to the end of the next
  main-thread paint, on both clocks.
- **Heap after load**: the JavaScript heap in use after a forced collection.
  What the style engine holds is not in it.

## 2. What does Flair cost at build time?

`generate.mjs` writes a synthetic project from a fixed seed: 1,000 component
files with 5 blocks each, and a theme of 200 tokens and 5 layers. The first
400 components import no other component, the next 550 import 1 to 4 earlier
ones, and the last 50 are pages that import 10 to 20. The project passes
`flair check`. `node bench/generate.mjs <dir>` writes it for you to read.

- **`flair build`**: the whole command in a new process, from its start to
  its exit, by which time the stylesheet is written. That is Node starting,
  the compiler's WebAssembly loading, and 1,001 files read, analyzed and
  linked, with every check that `flair check` makes.
- **The compiler alone**: in a new process, with the sources in memory and
  the WebAssembly instantiated, `analyze` on every file and then `link`. It
  fails unless its stylesheet is the one `flair build` wrote.

Both are timed on the wall clock and as the CPU time of the whole process.
No other tool is timed: none does the same work (1,000 files of CSS in
JavaScript to one stylesheet, with contrast checks), so there is no other
build time to compare this one with honestly.

## Run it

```sh
pnpm install
sh scripts/build-wasm.sh   # needs the Rust target wasm32-unknown-unknown
pnpm --filter flair build
node bench/run.mjs         # writes bench/results/<date>.json
node bench/report.mjs      # rewrites Results below from the latest file
```

`CHROMIUM` is the browser's path (default `/usr/bin/chromium`). `--rounds`
and `--builds` set the number of samples (default 30 and 20). The run saves
its file after every round, and `--resume <file>` goes on from the file of a
run that was stopped. The run below took 82 minutes, most of them for the
five loads of `flair-0.3`.

## Results

<!-- results -->

Run on 2026-11-29.

- Machine: AMD EPYC 7B12, 8 cores, 31 GB, shared with
  other work. The run had niceness 10, and the one-minute load average
  through it was 29.2 at the median (6.9 to 41.2).
- Node v22.23.3, Chrome/156.0.8078.114.
- Wall clock over CPU clock, at the median first styled paint of `css`: 2.3.
- react 19.3.1, react-dom 19.3.1, vite 8.4.0, flair 1.0.0-alpha.0 at 58bb76f, @emotion/react 11.14.0, @emotion/styled 11.14.1, styled-components 6.7.0, flair (the flair-0.3 arm) 0.3.0.

Every range below is median (first quartile to third quartile).

### What ships

Bytes of the production build, and the CSS rules in the page once it has
loaded.

| Arm                 | JS gzip | JS gzip, more than `css` | CSS gzip | Rules in the page |
| ------------------- | ------: | -----------------------: | -------: | ----------------: |
| `css`               |  68,330 |                        0 |      835 |                23 |
| `flair`             |  69,144 |                      814 |      935 |                23 |
| `flair-runtime`     |  70,248 |                    1,918 |        0 |                23 |
| `emotion`           |  78,149 |                    9,819 |        0 |                19 |
| `styled-components` |  79,876 |                   11,546 |        0 |                19 |
| `flair-0.3`         |  77,923 |                    9,593 |        0 |            20,001 |

### Cold load

Milliseconds from navigation start to the first styled paint, with the CPU
throttled 4x: on the wall clock, on the main thread's CPU clock, and the
parts of that CPU time that were scripting and style and layout.

| Arm                 | Loads |    First styled paint (wall) |            Main thread (CPU) |              Scripting (CPU) | Style and layout (CPU) |
| ------------------- | ----: | ---------------------------: | ---------------------------: | ---------------------------: | ---------------------: |
| `css`               |    30 |       4,244 (3,332 to 5,571) |       1,865 (1,745 to 1,963) |             533 (471 to 575) |     993 (958 to 1,105) |
| `flair`             |    30 |       5,120 (3,373 to 5,630) |       1,848 (1,721 to 2,103) |             566 (498 to 632) |     968 (897 to 1,084) |
| `flair-runtime`     |    30 |       5,109 (4,102 to 6,446) |       1,989 (1,872 to 2,129) |             615 (526 to 682) |   1,062 (967 to 1,097) |
| `emotion`           |    30 |       6,315 (5,147 to 8,265) |       2,638 (2,477 to 2,819) |       1,274 (1,193 to 1,409) |   1,036 (962 to 1,101) |
| `styled-components` |    30 |       5,425 (4,468 to 6,937) |       2,354 (2,177 to 2,454) |           984 (913 to 1,054) |   1,046 (903 to 1,134) |
| `flair-0.3`         |     5 | 601,767 (597,224 to 680,683) | 244,612 (242,027 to 253,418) | 242,811 (240,412 to 251,795) | 1,340 (1,323 to 1,383) |

### Re-render and heap

Milliseconds from the change of one prop on all 1,000 cards to the next
paint, with the CPU throttled 4x, on both clocks, and the JavaScript heap
after the load in MB. Same loads.

| Arm                 | Re-render to paint (wall) |      Main thread (CPU) |     Heap after load |
| ------------------- | ------------------------: | ---------------------: | ------------------: |
| `css`               |    2,767 (1,879 to 3,958) |   1,069 (976 to 1,172) |    3.8 (3.8 to 3.8) |
| `flair`             |    2,421 (2,001 to 3,627) | 1,136 (1,014 to 1,237) |    3.9 (3.9 to 3.9) |
| `flair-runtime`     |    2,446 (1,718 to 3,441) | 1,098 (1,007 to 1,215) |    3.9 (3.9 to 3.9) |
| `emotion`           |    4,240 (2,999 to 5,328) | 1,739 (1,591 to 1,815) | 11.2 (11.2 to 11.2) |
| `styled-components` |    3,534 (2,908 to 4,345) | 1,449 (1,354 to 1,572) |    6.6 (6.6 to 6.6) |
| `flair-0.3`         |    3,840 (3,616 to 5,312) | 1,491 (1,456 to 1,558) |    8.2 (8.2 to 8.2) |

### Build

The synthetic project is 1,001 files, 5,000 blocks, 200 tokens, 5 layers
and 82,576 lines of source, and its stylesheet is 1,434 kB. Milliseconds
over 20 runs, and the project's lines over the median of each clock.

| Measured                                          |              Wall time |               CPU time | Lines per second (wall) | Lines per second (CPU) |
| ------------------------------------------------- | ---------------------: | ---------------------: | ----------------------: | ---------------------: |
| `flair build`, from process start to exit         | 1,875 (1,592 to 2,593) | 1,704 (1,641 to 1,715) |                  44,040 |                 48,448 |
| The compiler alone: analyze every file, then link | 1,486 (1,285 to 1,658) | 1,524 (1,483 to 1,551) |                  55,566 |                 54,184 |

<!-- /results -->

### Notes on the results

- **Compare arms on the CPU clock when the machine was busy.** The wall
  clock also counts the time the main thread was not running, and the ratio
  of the two clocks above shows how much of that there was. On a busy
  machine most of it is waiting for a core, and the spread of the wall
  columns is then the machine's more than the arm's.
- **What `flair` ships beyond `css`.** The theme object and `flair/static`,
  which builds the `var(--name)` references once as the module loads. No rule
  text is in the bundle and nothing is injected.
- **Why `flair-0.3` takes minutes.** Flair 0.3 gives every component instance
  its own class names and its own copy of the rules, which is its rule count
  in the first table. Each instance adds its copy with `innerHTML +=` on one
  `<style>` element, which reads back the whole text and sets it again, so
  the work grows with the square of the number of instances. It happens
  inside the library's calls, so the trace counts it as scripting. A page of
  1,000 instances of one component is close to the worst case for it, and it
  is why that arm has few loads.

## What this does not show

- **Other pages.** This is one page shape, chosen to stress styling: many
  instances of few components.
- **Other machines.** One machine, and a busy one.
- **Real projects.** The build-time project is synthetic, and only a full
  build of it is timed: no watch mode and no bundler around the compiler.
- **Phones.** A desktop Chromium with a throttled CPU is not a phone.
- **Tuned libraries.** Every library runs as installed, with no Babel plugin,
  no server rendering and no tuning by hand.
- **The network.** Bytes are counted, but downloading them is not timed.
- **Pixels.** Timings end with the main thread's paint. Raster and display
  are not measured.
