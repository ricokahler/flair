import { useEffect } from 'react';
import { dark, light, picked } from '../theme';

export type Scheme = 'light' | 'dark' | 'system';

/** The theme's own base, palette.base in theme.ts. */
export const pink = '#d6336c';

/** The swatches in the toolbar and the studio. Yellow is the pale stress test. */
export const presets: { name: string; color: string; note?: string }[] = [
  { name: 'Pink', color: pink },
  { name: 'Ultramarine', color: '#3b5bdb' },
  { name: 'Tangerine', color: '#e8590c' },
  { name: 'Forest', color: '#1b5e20' },
  { name: 'Teal', color: '#0c8599' },
  { name: 'Grape', color: '#7048e8' },
  { name: 'Yellow', color: '#f5e663', note: 'pale, still passes' },
];

/**
 * A color typed or pasted by a visitor, as lowercase `#rrggbb`, or nothing
 * when it is not a hex color. Only this form travels in a link.
 */
export const normalize = (value: string): string | undefined => {
  const hex = value.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{6}$/.test(hex)) return `#${hex}`;
  if (/^[0-9a-f]{3}$/.test(hex))
    return `#${[...hex].map((c) => c + c).join('')}`;
  return undefined;
};

/**
 * Puts the visitor's base color and scheme on <html>, so the whole page
 * follows them. With no base, the page keeps the theme's own colors, which
 * the build worked out and checked. index.html does the same before the
 * first paint, from the link.
 */
export function usePageTheme(base: string | undefined, scheme: Scheme) {
  useEffect(() => {
    // Migrate old #base=… links before the visitor follows a section link.
    if (location.hash.includes('=')) share(base, scheme);
    const html = document.documentElement;
    html.classList.toggle(picked, base !== undefined);
    if (base) html.style.setProperty('--base', base);
    else html.style.removeProperty('--base');
    html.classList.toggle(light, scheme === 'light');
    html.classList.toggle(dark, scheme === 'dark');
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', base ?? pink);
  }, [base, scheme]);
}

/** The theme a shared link carries, such as `?base=1b5e20&scheme=dark`. */
export const shared = (): { base?: string; scheme: Scheme } => {
  const params = new URLSearchParams(
    location.hash.includes('=') ? location.hash.slice(1) : location.search,
  );
  const base = normalize(params.get('base') ?? '');
  const scheme = params.get('scheme');
  return {
    base: base === pink ? undefined : base,
    scheme: scheme === 'light' || scheme === 'dark' ? scheme : 'system',
  };
};

/** Leave the fragment free for the current guide or example. */
export const link = (base: string | undefined, scheme: Scheme) => {
  const url = new URL(location.href);
  if (url.hash.includes('=')) url.hash = '';
  if (base) url.searchParams.set('base', base.slice(1));
  else url.searchParams.delete('base');
  if (scheme !== 'system') url.searchParams.set('scheme', scheme);
  else url.searchParams.delete('scheme');
  return url.href;
};

/** Writes the visitor's theme into the URL, so that the link shares it. */
export const share = (base: string | undefined, scheme: Scheme) =>
  history.replaceState(null, '', link(base, scheme));
