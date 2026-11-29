// Turns a Chromium trace of one load or one re-render into the numbers the
// README reports, in milliseconds. Only the page's main thread counts.
//
// A trace has two clocks. `ts` and `dur` are wall time. `tts` and `tdur` are
// the CPU time the thread has used: that clock stands still while another
// process has the core, so it is the steady one on a busy machine. CPU
// throttling makes the thread spin, so both clocks show it.

/** What DevTools counts as scripting: running, compiling and collecting JavaScript. */
const script = new Set([
  'EvaluateScript',
  'v8.compile',
  'v8.compileModule',
  'v8.evaluateModule',
  'FunctionCall',
  'EventDispatch',
  'TimerFire',
  'FireAnimationFrame',
  'RunMicrotasks',
  'MinorGC',
  'MajorGC',
]);

/** Parsing stylesheets, matching rules to elements, and layout. */
const style = new Set(['ParseAuthorStyleSheet', 'UpdateLayoutTree', 'Layout']);

export const categories = [
  'devtools.timeline',
  'v8.execute',
  'blink.user_timing',
];

export const parse = (bytes) =>
  JSON.parse(Buffer.from(bytes).toString()).traceEvents;

const ms = (us) => us / 1000;

/** The mark the page set, and every event of the thread that set it, in order. */
const thread = (events, name) => {
  const mark = events.find(
    (e) => e.cat === 'blink.user_timing' && e.name === name,
  );
  if (!mark) throw new Error(`bench: the trace has no "${name}" mark.`);
  const own = events
    .filter((e) => e.pid === mark.pid && e.tid === mark.tid)
    .sort((a, b) => a.ts - b.ts);
  return { mark, own };
};

/** The first main-thread paint that starts after `ts`. */
const paintAfter = (own, ts) => {
  const paint = own.find(
    (e) => e.name === 'Paint' && e.ph === 'X' && e.ts >= ts,
  );
  if (!paint) throw new Error('bench: no paint after the mark.');
  return paint;
};

/** Wall and CPU time from an event's start to the end of a paint. */
const until = (paint, from) => ({
  wall: ms(paint.ts + paint.dur - from.ts),
  cpu: ms(paint.tts + paint.tdur - from.tts),
});

// CPU time by kind. Events nest (a style recalc forced inside a function
// call), so each moment is counted once, for the innermost event over it.
const selfTimes = (own, from, to) => {
  const timed = own
    .filter((e) => e.ph === 'X' && e.ts >= from && e.ts < to)
    .filter((e) => script.has(e.name) || style.has(e.name))
    .sort((a, b) => a.ts - b.ts || b.dur - a.dur);
  const totals = { script: 0, style: 0 };
  const open = [];
  for (const e of timed) {
    while (open.length && open.at(-1).end <= e.ts) open.pop();
    const kind = script.has(e.name) ? 'script' : 'style';
    totals[kind] += e.tdur;
    if (open.length) totals[open.at(-1).kind] -= e.tdur;
    open.push({ kind, end: e.ts + e.dur });
  }
  return { scripting: ms(totals.script), styleLayout: ms(totals.style) };
};

/**
 * A cold load of `url`, from navigation start to the end of the first paint
 * after the page's `ready` mark: wall time, the main thread's CPU time, and
 * how much of that CPU time was scripting and how much style and layout.
 */
export const load = (events, url) => {
  const { mark, own } = thread(events, 'ready');
  const start = own.find(
    (e) =>
      e.name === 'navigationStart' && e.args?.data?.documentLoaderURL === url,
  );
  if (!start) throw new Error(`bench: no navigation to ${url} in the trace.`);
  // The navigation start has no CPU clock, so the next event lends its own.
  const { tts } = own.find((e) => e.ts >= start.ts && e.tts !== undefined);
  const paint = paintAfter(own, mark.ts);
  const { wall, cpu } = until(paint, { ts: start.ts, tts });
  return {
    paint: wall,
    paintCpu: cpu,
    ...selfTimes(own, start.ts, paint.ts + paint.dur),
  };
};

/** From the `toggle` mark to the end of the next paint, in wall and CPU time. */
export const rerender = (events) => {
  const { mark, own } = thread(events, 'toggle');
  const { wall, cpu } = until(paintAfter(own, mark.ts), mark);
  return { rerender: wall, rerenderCpu: cpu };
};
