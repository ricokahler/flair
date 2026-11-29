import { vi } from 'vitest';

/** Forgets every module and empties the page, so the next `import('flair')` starts a new runtime. */
export const reset = () => {
  vi.resetModules();
  document.head.replaceChildren();
};

/** Everything the runtime has written to the page. */
export const stylesheet = () =>
  document.querySelector('style[data-flair]')?.textContent ?? '';
