'use client';

/*
 * Route transitions (DESIGN_SYSTEM.md §6): when the pathname changes (a tab, a pushed view, back),
 * the new screen fades in over --dur-base on --ease-out-soft (the tab lens springs across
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

/**
 * The element that holds the new screen: the reader's `main`, or for the tab screens (which
 * render a plain div) the child of `body` that holds their large-title header.
 */
function screenRoot(): HTMLElement | null {
  const main = document.querySelector<HTMLElement>('main');
  if (main) return main;
  let el = document.querySelector<HTMLElement>('[data-tab-header], [data-title-bar]');
  while (el && el.parentElement && el.parentElement !== document.body) el = el.parentElement;
  return el && el.parentElement === document.body ? el : null;
}

export function RouteTransition(): null {
  const route = useRoute();
  const last = useRef<string | null>(null);

  useEffect(() => {
    const prev = last.current;
    last.current = route;
    if (prev === null || prev === route) return;
    let tries = 0;
    const run = (): void => {
      frame = 0;
      const root = screenRoot();
      if (!root) {
        // the new screen mounts a frame or two after the route commits (ClientOnly)
        if (++tries < 8) frame = requestAnimationFrame(run);
        return;
      }
      if (typeof root.animate !== 'function') return;
      // Opacity only: a transform would become the containing block of the screen's fixed
      // children (the session pill, the tab bar) for the length of the animation and make them jump.
      const dur = parseFloat(token('--dur-base', '240ms')) || 240;
      root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur, easing: token('--ease-out-soft', 'cubic-bezier(.16,1,.3,1)') });
    };
    let frame = requestAnimationFrame(run);
    return () => {
      if (frame) cancelAnimationFrame(frame);
    };
  }, [route]);

  return null;
}
