'use client';

/*
 * Route transitions (DESIGN_SYSTEM.md §6): when the pathname changes (a tab, a pushed view, back),
 * the new screen's `main` fades in over --dur-base on --ease-out-soft (the tab lens springs across
 * at the same time, so the bar carries the motion and the content only settles). Query-only
 * changes (a page turn `?p=`, `?id=`, `?view=map`) do not animate here; the reader has its own page
 * turn. Done with the Web Animations API on the element that is already there, so no wrapper is
 * added around the page (the reader grid stays untouched). Under reduced motion --dur-base is
 * already 120 ms.
 */

import { useEffect, useRef } from 'react';
import { useRoute } from './ShellTabBar';

function token(name: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

export function RouteTransition(): null {
  const route = useRoute();
  const last = useRef<string | null>(null);

  useEffect(() => {
    const prev = last.current;
    last.current = route;
    if (prev === null || prev === route) return;
    let frame = requestAnimationFrame(() => {
      frame = 0;
      const main = document.querySelector<HTMLElement>('main');
      if (!main || typeof main.animate !== 'function') return;
      // Opacity only: a transform on `main` would become the containing block of its fixed
      // children (the session pill, sheets) for the length of the animation and make them jump.
      const dur = parseFloat(token('--dur-base', '240ms')) || 240;
      main.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur, easing: token('--ease-out-soft', 'cubic-bezier(.16,1,.3,1)') });
    });
    return () => {
      if (frame) cancelAnimationFrame(frame);
    };
  }, [route]);

  return null;
}
