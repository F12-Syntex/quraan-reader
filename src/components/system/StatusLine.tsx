'use client';

/*
 * The Undo countdown ring is adapted from the 21st.dev "Undo Pill" (Spectrum UI,
 * https://21st.dev/@arihantcodes_1f7b8c4d/components/undo-pill): an SVG ring that drains over the
 * toast's lifetime next to the Undo action. Rebuilt with a CSS animation (no framer-motion) that
 * stops under reduced motion.
 */

import { useEffect, useRef } from 'react';
import { AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const RING_R = 7;
const RING_LEN = 2 * Math.PI * RING_R;

export interface StatusAction {
  label: string;
  onClick?(): void;
  /** Lifetime of the message; draws the draining ring. */
  countdownMs?: number;
}

/**
 * One status message (LAYOUT_PLAN §1.4). Short messages are a one-line capsule that fits between
 * the page-turn chevrons; long ones (F123, F127) span the column, wrap to two lines at most and
 * grow downward. The error tone uses the mistake text colour and an icon, never colour alone.
 */
export function StatusCapsule({
  message,
  action,
  tone = 'info',
  long = false,
  className,
}: {
  message: string;
  action?: StatusAction;
  tone?: 'info' | 'error';
  long?: boolean;
  className?: string;
}): React.JSX.Element {
  return (
    <div
      data-status-capsule={tone}
      className={cn(
        'glass flex items-center gap-2 text-label [--glass-elevation:var(--elev-raised)]',
        long ? 'w-full items-start rounded-[1.125rem] px-3.5 py-2 text-footnote' : 'h-9 max-w-full rounded-full pr-1.5 pl-3.5 text-subhead',
        !action && !long && 'pr-3.5',
        className,
      )}
    >
      {tone === 'error' && <AlertCircle className={cn('size-4 shrink-0 text-mistake-text', long && 'mt-px')} aria-hidden />}
      <span className={cn('min-w-0', long ? 'line-clamp-2 flex-1' : 'truncate', tone === 'error' && 'text-mistake-text')}>{message}</span>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className={cn(
            'press focus-ring flex shrink-0 items-center gap-1.5 rounded-full px-2.5 font-semibold text-tint outline-none hover:bg-fill-quaternary',
            // dark: an opaque tint backing, so the action's contrast no longer depends on what scrolls
            // behind the glass (Phase 5 validation: "Undo" was 4.31:1 over the brightest backdrop)
            'dark:bg-[var(--tint-fill-glass)] dark:hover:bg-[var(--tint-fill-glass-hover)]',
            long ? '-my-0.5 h-7 self-center' : 'h-7',
          )}
        >
          {action.countdownMs !== undefined && (
            <svg viewBox="0 0 18 18" className="size-[1.125rem] -rotate-90" aria-hidden>
              <circle cx="9" cy="9" r={RING_R} fill="none" strokeWidth="2" className="stroke-fill" />
              <circle
                cx="9"
                cy="9"
                r={RING_R}
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                className="countdown-ring stroke-tint"
                style={{ '--ring-length': RING_LEN, '--countdown': `${action.countdownMs}ms` } as React.CSSProperties}
              />
            </svg>
          )}
          {action.label}
        </button>
      )}
    </div>
  );
}

/**
 * Announces what the short slot between the chevrons says, except the folio. The page number is
 * announced once, by PageNav's own "Page N of 604" live region; a live slot around the folio read
 * the page a second time on every turn. So the slot itself is not live: this sr-only region mirrors
 * its text whenever it holds a message (marks, Undo, range) and empties itself on the folio.
 */
function useMessageMirror(long: boolean): [React.RefObject<HTMLDivElement | null>, React.RefObject<HTMLSpanElement | null>] {
  const slot = useRef<HTMLDivElement>(null);
  const live = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = slot.current;
    const out = live.current;
    if (!el || !out) return;
    const sync = () => {
      const text = el.querySelector('[data-folio]') ? '' : (el.innerText ?? '').replace(/\s+/g, ' ').trim();
      if (out.textContent !== text) out.textContent = text;
    };
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(el, { childList: true, subtree: true, characterData: true });
    return () => mo.disconnect();
  }, [long]);
  return [slot, live];
}

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export function arabicNumeral(n: number): string {
  return String(n).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)]);
}

/**
 * The 40px row under the page: `‹ next · folio · prev ›`. A short message replaces only the folio;
 * a long one replaces the whole row and grows down into the band gap.
 */
export function StatusLine({
  page,
  children,
  long = false,
  onNext,
  onPrev,
  className,
}: {
  page: number;
  children?: React.ReactNode;
  long?: boolean;
  onNext?(): void;
  onPrev?(): void;
  className?: string;
}): React.JSX.Element {
  const [slot, live] = useMessageMirror(long);
  const chevron =
    'press focus-ring flex size-10 shrink-0 items-center justify-center rounded-full text-label-secondary outline-none hover:bg-fill-quaternary hover:text-label disabled:opacity-40';
  return (
    <div
      data-status-line
      className={cn(
        'flex min-h-10 items-start justify-between gap-1',
        // the folio, wherever it is rendered (here, or by the reader's status line): 15 px medium
        // Arabic-Indic digits, and the primary label in dark, where 13 px regular read as faint
        // over the ambient field (GATE4)
        '[&_[data-folio]]:text-subhead [&_[data-folio]]:font-medium dark:[&_[data-folio]]:text-label',
        className,
      )}
    >
      {long ? (
        <div className="w-full" role="status" aria-live="polite">
          {children}
        </div>
      ) : (
        <>
          <button type="button" aria-label="Next page" onClick={onNext} className={chevron} disabled={page >= 604}>
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <div ref={slot} className="flex h-10 min-w-0 flex-1 items-center justify-center">
            {children ?? (
              // Arabic-Indic digits, hidden from assistive technology; the page is announced as sr-only
              // text. An aria-label on a role-less span is not allowed (axe aria-prohibited-attr, A1).
              <span className="text-footnote tabular-nums text-label-secondary" data-folio>
                <span aria-hidden>{arabicNumeral(page)}</span>
                <span className="sr-only">Page {page}</span>
              </span>
            )}
          </div>
          <button type="button" aria-label="Previous page" onClick={onPrev} className={chevron} disabled={page <= 1}>
            <ChevronRight className="size-5" aria-hidden />
          </button>
          <span ref={live} role="status" aria-live="polite" aria-atomic className="sr-only" />
        </>
      )}
    </div>
  );
}
