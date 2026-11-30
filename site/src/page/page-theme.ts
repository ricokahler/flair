import { useEffect } from 'react';
import { dark, light, picked } from '../theme';

export type Scheme = 'light' | 'dark' | 'system';

/**
 * Puts the visitor's base color and scheme on <html>, so the whole page
 * follows them. With no base, the page keeps the theme's own colors, which
 * the build worked out and checked.
 */
export function usePageTheme(base: string | undefined, scheme: Scheme) {
  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle(picked, base !== undefined);
    if (base) html.style.setProperty('--base', base);
    else html.style.removeProperty('--base');
    html.classList.toggle(light, scheme === 'light');
    html.classList.toggle(dark, scheme === 'dark');
  }, [base, scheme]);
}
