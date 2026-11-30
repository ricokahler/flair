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

/** The theme a shared link carries, such as `#base=1b5e20&scheme=dark`. */
export const shared = (): { base?: string; scheme: Scheme } => {
  const params = new URLSearchParams(location.hash.slice(1));
  const base = params.get('base');
  const scheme = params.get('scheme');
  return {
    base: base && /^[0-9a-f]{6}$/i.test(base) ? `#${base}` : undefined,
    scheme: scheme === 'light' || scheme === 'dark' ? scheme : 'system',
  };
};

/** Writes the visitor's theme into the URL, so that the link shares it. */
export const share = (base: string | undefined, scheme: Scheme) => {
  const params = new URLSearchParams();
  if (base) params.set('base', base.slice(1));
  if (scheme !== 'system') params.set('scheme', scheme);
  const hash = params.size ? `#${params}` : '';
  history.replaceState(
    null,
    '',
    `${location.pathname}${location.search}${hash}`,
  );
};
