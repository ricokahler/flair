import { useEffect, useState } from 'react';
import { guides } from '../guides';

export type NavItem = { id: string; title: string };
export type NavGroup = { title: string; items: NavItem[] };

/** The page in reading order, as the rail and the menu list it. */
export const nav: NavGroup[] = [
  {
    title: 'Start',
    items: [
      { id: 'top', title: 'Overview' },
      { id: 'studio', title: 'Theme studio' },
      { id: 'install', title: 'Install' },
    ],
  },
  {
    title: 'Try it live',
    items: [
      { id: 'recipe-lab', title: 'Recipe lab' },
      { id: 'check', title: 'The contrast check' },
    ],
  },
  {
    title: 'Guides',
    items: guides.map(({ id, title }) => ({ id, title })),
  },
  {
    title: 'Examples',
    items: [
      { id: 'demos', title: 'Eleven demos' },
      { id: 'components', title: 'Components' },
    ],
  },
  {
    title: 'Evidence',
    items: [{ id: 'results', title: 'Benchmarks and evals' }],
  },
];

const ids = nav.flatMap((group) => group.items.map((item) => item.id));

function fragmentTarget(hash: string) {
  if (!hash) return null;
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    // Malformed escapes in a pasted URL should not break navigation.
    return null;
  }
}

/**
 * The section being read: the last one whose top has passed a line a third
 * of the way down the window.
 */
export function useActive() {
  const [active, setActive] = useState('top');
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const line = innerHeight / 3;
      let current = ids[0]!;
      for (const id of ids) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= line)
          current = id;
      }
      setActive(current);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    // The browser may have looked for the fragment before React mounted.
    // Wait for the display face to settle and respect restored positions.
    const hash = location.hash;
    const target = fragmentTarget(hash);
    if (target) {
      void document.fonts.ready.then(() => {
        if (
          location.hash === hash &&
          window.scrollY === 0 &&
          target.isConnected
        )
          target.scrollIntoView();
      });
    }
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
    return () => {
      removeEventListener('scroll', schedule);
      removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, []);
  return active;
}
