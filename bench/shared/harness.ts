// What bench/browser.mjs reads from the page: a `ready` mark once the grid is
// styled, and `window.bench.toggle()`, which changes the size of every card.

declare global {
  interface Window {
    bench: { toggle(): void };
  }
}

/**
 * Called from the grid's layout effect, when every arm has put its rules in
 * the document. `toggle` must re-render synchronously.
 */
export const ready = (toggle: () => void) => {
  const last = document.querySelector('main > article:last-child');
  // Reading a computed style applies every rule now, so the mark means the
  // last card is styled, not only in the DOM.
  if (!last || getComputedStyle(last).borderTopLeftRadius !== '10px') {
    throw new Error('bench: the last card has no styles at the ready mark.');
  }
  performance.mark('ready');
  window.bench = {
    toggle() {
      performance.mark('toggle');
      toggle();
    },
  };
};
