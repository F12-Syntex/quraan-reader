'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { StatusCapsule, StatusLine, arabicNumeral } from '@/components/system';
import { useUi } from '@/lib/store/ui';
import { cn } from '@/lib/utils';
import { dismissStatus, registerStatusHost, runStatusAction, useStatus, type StatusMessage } from './status';

/**
 * The reader's status line (LAYOUT_PLAN §1.4): `‹ next · folio · prev ›` under the page, and the one
 * home of every memorise message on the reader. A short message replaces only the folio, so the
 * chevrons stay while you mark. A message that does not fit between them (F123, and any notice too
 * wide for the phone) spans the column, wraps to two lines at most and grows downward, never up into
 * the page. The row itself stays 40 px: what grows is drawn over the gap below it.
 *
 * Priority: an armed range outranks everything (F113); then the newest message. The Clear marks
 * Undo (F143) is kept for its 8 s and sits under the routine message when both are up (beside it
 * from 1024 px, where the line is wide and the viewport edge is close below).
 */
export function ReaderStatusLine({ page, onNext, onPrev }: { page: number; onNext(): void; onPrev(): void }): React.JSX.Element {
  const { primary, kept } = useStatus();
  const anchor = useUi((s) => s.rangeAnchor);
  const setRangeAnchor = useUi((s) => s.setRangeAnchor);

  useEffect(() => registerStatusHost(), []);

  // Arming a range clears the routine Undo, as before: the range hint takes the line.
  useEffect(() => {
    if (anchor) dismissStatus();
  }, [anchor]);

  // A short message that would be cut between the chevrons is shown long instead (measured once).
  const measure = useRef<HTMLDivElement>(null);
  const [overflowId, setOverflowId] = useState<number | null>(null);
  const shown = anchor ? null : (primary ?? kept);
  const keptBelow = !anchor && primary && kept ? kept : anchor ? kept : null;
  const long = !!shown && (shown.long === true || overflowId === shown.id);

  useLayoutEffect(() => {
    if (!shown || long) return;
    const text = measure.current?.querySelector<HTMLElement>('[data-status-capsule] > span.min-w-0');
    if (text && text.scrollWidth > text.clientWidth + 1) setOverflowId(shown.id);
  }, [shown, long]);

  const slot = (m: StatusMessage) => (m === kept ? 'kept' : 'primary');
  const capsule = (m: StatusMessage, isLong: boolean, className?: string) => (
    <TimedCapsule key={m.id} m={m} long={isLong} className={className} onAction={() => runStatusAction(slot(m), m)} />
  );
  // Under the row it is a touch shorter (32 px), so the pair fits the gap above the phone's bottom row.
  const keptNode = keptBelow && (
    <div data-status-kept className="flex justify-center">
      {capsule(keptBelow, false, 'max-lg:h-8')}
    </div>
  );

  let content: React.ReactNode;
  if (long && shown) {
    content = (
      <div className="relative h-10">
        <div className="absolute inset-x-0 top-0 z-10 flex flex-col items-center gap-1.5">
          {capsule(shown, true)}
          {keptNode}
        </div>
      </div>
    );
  } else {
    content = (
      <>
        {anchor ? (
          <RangeCapsule onCancel={() => setRangeAnchor(null)} />
        ) : shown ? (
          <div ref={measure} className="flex min-w-0 max-w-full justify-center lg:max-w-[420px]">
            {capsule(shown, false)}
          </div>
        ) : (
          <span className="text-footnote tabular-nums text-label-secondary" aria-label={`Page ${page}`} data-folio>
            <span aria-hidden>{arabicNumeral(page)}</span>
          </span>
        )}
        {/* phones and tablets: under the row, in the gap above the bottom band; laptops (no
            chevrons, a wide line, little room below): beside the newest message */}
        {keptNode && (
          <div className="pointer-events-none absolute inset-x-0 top-full z-10 flex justify-center lg:pointer-events-auto lg:static lg:ml-2">
            {keptNode}
          </div>
        )}
      </>
    );
  }

  return (
    <StatusLine page={page} onNext={onNext} onPrev={onPrev} long={long} className="relative">
      {content}
    </StatusLine>
  );
}

/**
 * A status capsule that knows its age: when the kept Undo moves from the folio slot to the row below
 * (a routine message arrived), it is a new element, so its ring resumes where it was (negative
 * animation delay) and it does not rise again.
 */
function TimedCapsule({ m, long, className, onAction }: { m: StatusMessage; long: boolean; className?: string; onAction(): void }): React.JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const age = Date.now() - m.shownAt;
    el.style.setProperty('--ring-delay', `-${Math.max(0, age)}ms`);
    if (age > 200) el.dataset.settled = '';
  }, [m.shownAt]);
  return (
    <div ref={ref} className={`contents [&_.countdown-ring]:[animation-delay:var(--ring-delay,0ms)] [&[data-settled]>*]:animate-none${long ? '' : ' [&>*]:pointer-events-auto'}`}>
      <StatusCapsule
        message={m.text}
        tone={m.kind === 'error' ? 'error' : 'info'}
        long={long}
        className={cn('animate-rise motion-reduce:animate-none', className)}
        action={m.action ? { label: m.action.label, onClick: onAction, countdownMs: m.kind === 'undo' ? m.durationMs : undefined } : undefined}
      />
    </div>
  );
}

/**
 * `● Tap the last word  ✕ Cancel` while a range start is set (F110, F112-F114). The whole capsule is
 * the cancel button, as the old chip was.
 */
function RangeCapsule({ onCancel }: { onCancel(): void }): React.JSX.Element {
  // Only a press that started on the capsule cancels: the release of the long-press that set the
  // anchor (which began on a word, before this button existed) must not.
  const pressed = useRef(false);
  return (
    <button
      type="button"
      data-range-hint
      data-status-capsule="range"
      onPointerDown={() => {
        pressed.current = true;
      }}
      onClick={(e) => {
        e.stopPropagation();
        // e.detail === 0: keyboard activation (Enter / Space)
        if (!pressed.current && e.detail !== 0) return;
        pressed.current = false;
        onCancel();
      }}
      className="glass press focus-ring flex h-9 max-w-full animate-rise items-center gap-2 rounded-full pr-1.5 pl-3.5 text-subhead text-label outline-none [--glass-elevation:var(--elev-raised)] motion-reduce:animate-none"
    >
      <span className="relative flex size-2 shrink-0" aria-hidden>
        <span className="absolute inset-0 rounded-full bg-mistake opacity-50 motion-safe:animate-ping" />
        <span className="relative size-2 rounded-full bg-mistake" />
      </span>
      <span className="min-w-0 truncate">Tap the last word</span>
      <span className="flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 font-semibold text-tint">
        <X className="size-3.5" strokeWidth={2.6} aria-hidden />
        Cancel
      </span>
    </button>
  );
}
