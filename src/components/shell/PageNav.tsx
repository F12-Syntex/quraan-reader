'use client';

import { useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TOTAL_PAGES } from '@/lib/quran/meta';

function isTypingTarget(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false;
  return t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || !!t.closest('[role="dialog"],[role="menu"],[role="listbox"]');
}

/**
 * Prev/next controls under the page. The mushaf reads right-to-left, so the NEXT page is on the
 * left: ArrowLeft = next, ArrowRight = prev; on touch, a horizontal swipe to the right = next.
 */
export function PageNav({ page, onPrev, onNext }: { page: number; onPrev(): void; onNext(): void }): React.JSX.Element {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || isTypingTarget(e.target)) return;
      if (document.querySelector('[role="dialog"][data-state="open"]')) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onNext();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onPrev();
      }
    };
    let start: { x: number; y: number; t: number } | null = null;
    const onTouchStart = (e: TouchEvent) => {
      const t = e.target instanceof Element ? e.target : null;
      if (e.touches.length !== 1 || !t?.closest('main[data-layout]') || t.closest('[role="dialog"]')) {
        start = null;
        return;
      }
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: e.timeStamp };
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!start || e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - start.x;
      const dy = e.changedTouches[0].clientY - start.y;
      const dt = e.timeStamp - start.t;
      start = null;
      if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.6 || dt > 700) return;
      if (dx > 0) onNext();
      else onPrev();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [onNext, onPrev]);

  return (
    <nav className="mx-auto flex max-w-[34rem] items-center justify-between px-5 py-6 sm:px-8" aria-label="Page navigation" dir="ltr">
      <Button
        variant="ghost"
        size="icon"
        className="size-10 text-muted-foreground"
        onClick={onNext}
        disabled={page >= TOTAL_PAGES}
        aria-label="Next page"
      >
        <ChevronLeft className="size-5" />
      </Button>
      {/* The page number is in the header (and the mushaf folio); here it is for screen readers only. */}
      <span className="sr-only" aria-live="polite">
        Page {page} of {TOTAL_PAGES}
      </span>
      <Button
        variant="ghost"
        size="icon"
        className="size-10 text-muted-foreground"
        onClick={onPrev}
        disabled={page <= 1}
        aria-label="Previous page"
      >
        <ChevronRight className="size-5" />
      </Button>
    </nav>
  );
}
