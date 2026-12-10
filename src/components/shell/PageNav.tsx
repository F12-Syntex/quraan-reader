'use client';

import { useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ReaderStatusLine } from '@/features/memorise/ReaderStatusLine';
import { TOTAL_PAGES } from '@/lib/quran/meta';
import { cn } from '@/lib/utils';

/**
 * Dialogs that own the arrow keys. The live marks card (the anchored, non-modal sheet beside the
 * page, LAYOUT_PLAN §3.5) is not one: the page stays live while it is open, as the old inline panel
 * was. Modal sheets, the inspector (settings, ayah: F041), dialogs and the palette still block.
 */
const BLOCKING_DIALOG = '[role="dialog"]:not([data-sheet-form="anchored"])';

function isTypingTarget(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false;
  return t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || !!t.closest(`${BLOCKING_DIALOG},[role="menu"],[role="listbox"]`);
}


/** Page-turn keys and swipe (F041, F042): ArrowLeft = next, ArrowRight = prev; a swipe right = next. */
function usePageTurnInput(onNext: () => void, onPrev: () => void): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || isTypingTarget(e.target)) return;
      if (document.querySelector(`${BLOCKING_DIALOG}[data-state="open"]`)) return;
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
      // the page column, not only `main`: on phones `main` is clipped to the paper card, and a swipe
      // that starts in the gutter beside it still turns the page
      if (e.touches.length !== 1 || !t?.closest('main[data-layout], [data-page-column]') || t.closest('[role="dialog"]')) {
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
}

/**
 * The page turn under the page (LAYOUT_PLAN §1.4, §1.5): the status line, where the chevrons flank
 * the folio on phones and tablets (`‹ next · ٥٠ · prev ›`, the mushaf reads right to left, so the
 * NEXT page is on the left) and only a short message ever replaces the folio. From 1024 px the
 * chevrons give way to the margin arrows and the line keeps the folio and messages. Also owns the
 * arrow keys and the swipe, and the sr-only "Page N of 604" announcement.
 *
 * The row is 40 px; long messages grow down from it into the gap above the bottom band, so it and
 * its ancestors never clip (no overflow hidden).
 */
export function PageNav({
  page,
  onPrev,
  onNext,
  chevrons = false,
  className,
  style,
}: {
  page: number;
  onPrev(): void;
  onNext(): void;
  /** Keep the chevrons from 1024 px too: the margin arrows are hidden (an inspector leaves no room). */
  chevrons?: boolean;
  className?: string;
  style?: React.CSSProperties;
}): React.JSX.Element {
  usePageTurnInput(onNext, onPrev);
  return (
    <nav
      aria-label="Page navigation"
      dir="ltr"
      data-reader-status
      className={cn(
        'relative z-10 mx-auto h-10 w-full shrink-0',
        // desktop: the margin arrows turn the page, the line keeps the folio and messages
        !chevrons && 'lg:[&_[data-status-line]>button]:hidden',
        className,
      )}
      style={style}
    >
      <ReaderStatusLine page={page} onNext={onNext} onPrev={onPrev} />
      <span className="sr-only" aria-live="polite">
        Page {page} of {TOTAL_PAGES}
      </span>
    </nav>
  );
}

/** The arrow's button strip: it starts ARROW_GAP px from the paper and is ARROW_STRIP px wide. */
export const ARROW_GAP = 32;
export const ARROW_STRIP = 96;

/**
 * Desktop page turn (from 1024 px, F040): a 48 px glass circle in each margin, 56 px from the page,
 * centred on the page. No captions; the names "Next page" (left, RTL) and "Previous page" stay. The
 * hover target is a quiet strip the height of the page frame, so the arrow brightens as the pointer
 * nears it, but only the circle's own column is a button. `hidden` takes them away (and out of the
 * tab order) while an inspector leaves them no room; ReaderScreen then keeps the status chevrons.
 */
export function MarginArrows({ page, onPrev, onNext, hidden = false }: { page: number; onPrev(): void; onNext(): void; hidden?: boolean }): React.JSX.Element {
  return (
    <div className={cn('pointer-events-none absolute inset-0 z-20 hidden', !hidden && 'lg:block')} data-margin-arrows>
      <MarginArrow side="left" label="Next page" disabled={page >= TOTAL_PAGES} onClick={onNext} />
      <MarginArrow side="right" label="Previous page" disabled={page <= 1} onClick={onPrev} />
    </div>
  );
}

function MarginArrow({ side, label, disabled, onClick }: { side: 'left' | 'right'; label: string; disabled: boolean; onClick(): void }): React.JSX.Element {
  const Icon = side === 'left' ? ChevronLeft : ChevronRight;
  // The strip starts 32 px from the paper's edge; the 48 px circle in it sits 56 px from the page.
  const offset = `calc(50% + var(--paper-w) / 2 + ${ARROW_GAP}px)`;
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      data-margin-arrow={side === 'left' ? 'next' : 'prev'}
      className="group pointer-events-auto absolute inset-y-0 flex w-24 items-center justify-center outline-none disabled:pointer-events-none"
      style={side === 'left' ? { right: offset } : { left: offset }}
    >
      <span
        className={cn(
          'glass flex size-12 items-center justify-center rounded-full text-label-secondary',
          'transition-[color,opacity,scale] duration-[var(--dur-fast)] ease-[var(--ease-standard)]',
          'group-hover:text-label group-focus-visible:text-label group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-[var(--focus)] group-active:scale-[var(--press-scale)]',
          'group-disabled:opacity-35',
        )}
      >
        <Icon className="size-6" strokeWidth={2} aria-hidden />
      </span>
    </button>
  );
}
