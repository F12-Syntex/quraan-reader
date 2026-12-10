'use client';

import { useEffect, useState } from 'react';

/**
 * F020, moved to the scroll container (LAYOUT_PLAN §1.2): true once whatever scrolls under the
 * band has scrolled more than 4 px. That is the window on the tabs and pushed views, and on the
 * reader also `main[data-layout]` when the page frame is its own scroll container (phones shorter
 * than 740 px, verse by verse). One capture listener sees every element's scroll event.
 */
export function useShellScrollEdge(includeReaderMain: boolean, threshold = 4): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const main = includeReaderMain ? document.querySelector<HTMLElement>('main[data-layout]') : null;
      const y = Math.max(window.scrollY, main?.scrollTop ?? 0);
      setOn(y > threshold);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      document.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [includeReaderMain, threshold]);
  return on;
}
