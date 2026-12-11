'use client';

/*
 * "The page goes on" (GATE4 round 2 polish). A framed page (verses, word by word, IndoPak, CSS
 * tajweed, and a glyph page that overflows) scrolls inside its closed paper card with no scrollbar
 * and no fade, so a page whose last visible line ends cleanly gave no sign that more follows. This is that sign: a small, quiet
 * chevron hanging just below the card's bottom rim, outside the card and so never over ayat. It
 * shows only while the page has more below; it fades out at the end, and is absent on a page that
 * fits. Exact glyph pages get it too whenever they have to scroll (a small phone, fontScale above 1):
 * ReaderScreen frames them by overflow, not by script (FINAL_GATE fix 1).
 *
 * It sits in the 2 to 9 px under the rim. Verse layouts have a 12 px gap there (`--frame-b`); flowing
 * mushaf pages have none, so the cue overlaps the top of the status row, clear of the folio (which
 * starts at about 11 px). A status message capsule fills that row from 2 px, so on those pages the
 * cue steps aside while a message shows. No looping animation: it only fades in and out.
 */

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

/** Left to scroll (px) below which the page counts as ended: the clipped band under the rim plus slack. */
const END_SLACK = 16;

export function ContinuesCue({ enabled, gap, page, layout }: { enabled: boolean; gap: boolean; page: number; layout: string }): React.JSX.Element | null {
  const [more, setMore] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const main = document.querySelector<HTMLElement>('main[data-layout]');
    const status = document.querySelector<HTMLElement>('nav[data-reader-status]');
    if (!main) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const left = main.scrollHeight - main.clientHeight - main.scrollTop;
      // without a gap under the card, a status message capsule owns the row the cue would touch
      const message = !gap && !!status && !status.querySelector('[data-folio]');
      setMore(left > END_SLACK && !message);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    main.addEventListener('scroll', schedule, { passive: true });
    const ro = new ResizeObserver(schedule);
    ro.observe(main);
    if (main.firstElementChild) ro.observe(main.firstElementChild);
    const mo = new MutationObserver(schedule);
    mo.observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-reader-ready'] });
    if (status) mo.observe(status, { childList: true, subtree: true });
    return () => {
      main.removeEventListener('scroll', schedule);
      ro.disconnect();
      mo.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [enabled, gap, page, layout]);

  if (!enabled) return null;
  return (
    <div
      aria-hidden
      data-continues={more ? 'on' : 'off'}
      className={cn(
        // secondary label: >= 3:1 against the canvas and the paper (a non-text UI cue, WCAG 1.4.11; GATE r2)
        'pointer-events-none absolute left-1/2 flex h-[7px] w-4 -translate-x-1/2 items-center justify-center text-label-secondary',
        'transition-opacity duration-[var(--dur-fast)] ease-[var(--ease-standard)]',
        more ? 'opacity-100' : 'opacity-0',
      )}
      style={{ top: 'calc(100% - var(--frame-b) + 2px)' }}
    >
      <svg width="16" height="7" viewBox="0 0 16 7" fill="none" className="shrink-0">
        <path d="M2.5 1.5 8 5.5l5.5-4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
