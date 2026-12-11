'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { StatusLine, arabicNumeral } from '@/components/system';
import { useUi } from '@/lib/store/ui';
import { cn } from '@/lib/utils';
import { dismissStatus, registerStatusHost, runStatusAction, useStatus, type StatusMessage } from './status';

const RING_R = 7;
const RING_LEN = 2 * Math.PI * RING_R;

/** What can stand on the line: an armed range (F110-F114) or a message from the status store. */
type Item = { kind: 'range' } | { kind: 'msg'; m: StatusMessage };
const keyOf = (it: Item): string => (it.kind === 'range' ? 'range' : `m${it.m.id}`);
const labelOf = (it: Item): string => (it.kind === 'range' ? 'Tap the last word' : it.m.text);

/**
 * The reader's status line (LAYOUT_PLAN §1.4): `‹ next · folio · prev ›` under the page, and the one
 * home of every memorise message on the reader. A short message replaces only the folio, so the
 * chevrons stay while you mark. A message that does not fit between them (F123, and any notice too
 * wide for the phone) spans the column, wraps to two lines at most and grows downward, never up into
 * the page. The row itself stays 40 px: what grows is drawn over the gap below it.
 *
 * One capsule at a time (§1.4, GATE4 C2). An armed range outranks everything (F113); otherwise the
 * newest message takes the line. The store can hold two live messages at once (a routine one, and
 * the 8 s Clear marks Undo of F143 that routine messages never push away). When both are up, the
 * capsule carries a `+1` badge: it brings the other message to the front, with its own Undo and its
 * ring still counting, so both undos stay reachable for their whole lifetime. When the front message
 * ends, the other one simply stays.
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

  const msgs = [primary, kept].filter((m): m is StatusMessage => m !== null).sort((a, b) => b.id - a.id);
  const items: Item[] = [...(anchor ? [{ kind: 'range' } as const] : []), ...msgs.map((m) => ({ kind: 'msg', m }) as const)];

  // The user's pick (via `+1`) holds until something new arrives: a newer message or a range.
  const sig = `${anchor ?? ''}|${msgs[0]?.id ?? 0}`;
  const [pick, setPick] = useState<{ key: string; sig: string } | null>(null);
  const picked = pick && pick.sig === sig ? items.find((it) => keyOf(it) === pick.key) : undefined;
  const front = picked ?? items[0];
  // `+1` walks the live items in turn (range, then newest to oldest), so a third one is reachable too.
  const next = front && items.length > 1 ? items[(items.indexOf(front) + 1) % items.length] : undefined;
  // The badge's capsule is replaced on a swap; a keyboard user keeps focus on the new badge.
  const refocus = useRef(false);
  const more =
    next !== undefined
      ? {
          count: items.length - 1,
          next: labelOf(next),
          onShow: () => {
            refocus.current = document.activeElement?.hasAttribute('data-status-more') ?? false;
            setPick({ key: keyOf(next), sig });
          },
        }
      : undefined;
  const frontKey = front ? keyOf(front) : null;
  useLayoutEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    document.querySelector<HTMLElement>('[data-status-line] [data-status-more]')?.focus();
  }, [frontKey]);

  // A short message that would be cut between the chevrons is shown long instead (measured once per
  // message and badge, since the badge takes room too).
  const measure = useRef<HTMLDivElement>(null);
  const [overflowKey, setOverflowKey] = useState<string | null>(null);
  const shown = front?.kind === 'msg' ? front.m : null;
  const fitKey = shown ? `${shown.id}:${items.length}` : null;
  const long = !!shown && (shown.long === true || overflowKey === fitKey);

  useLayoutEffect(() => {
    if (!shown || long) return;
    const text = measure.current?.querySelector<HTMLElement>('[data-status-text]');
    if (text && text.scrollWidth > text.clientWidth + 1) setOverflowKey(fitKey);
  }, [shown, long, fitKey]);

  const capsule = (m: StatusMessage, isLong: boolean) => (
    <MessageCapsule key={m.id} m={m} long={isLong} more={more} onAction={() => runStatusAction(m === kept ? 'kept' : 'primary', m)} />
  );

  let content: React.ReactNode;
  if (long && shown) {
    content = (
      <div className="relative h-10">
        <div className="absolute inset-x-0 top-0 z-10 flex justify-center">{capsule(shown, true)}</div>
      </div>
    );
  } else if (front?.kind === 'range') {
    content = <RangeCapsule onCancel={() => setRangeAnchor(null)} more={more} />;
  } else if (shown) {
    content = (
      <div ref={measure} className="flex min-w-0 max-w-full justify-center lg:max-w-[420px]">
        {capsule(shown, false)}
      </div>
    );
  } else {
    content = (
      // The digits are Arabic-Indic and hidden from assistive technology; the page is announced as
      // sr-only text ("Page 50"). An aria-label on a span with no role is not allowed (axe
      // aria-prohibited-attr, VALIDATION A1), and the hidden digits left screen readers nothing.
      <span className="text-footnote tabular-nums text-label-secondary" data-folio>
        <span aria-hidden>{arabicNumeral(page)}</span>
        <span className="sr-only">Page {page}</span>
      </span>
    );
  }

  return (
    <StatusLine page={page} onNext={onNext} onPrev={onPrev} long={long} className="relative">
      {content}
    </StatusLine>
  );
}

interface More {
  count: number;
  /** The text of the message the badge brings forward (its accessible name; never "Undo"). */
  next: string;
  onShow(): void;
}

/** `+1`: another live message is waiting; a tap brings it to the front of the capsule. */
function MoreBadge({ more }: { more: More }): React.JSX.Element {
  return (
    <button
      type="button"
      data-status-more={more.count}
      onClick={(e) => {
        e.stopPropagation();
        more.onShow();
      }}
      aria-label={`Show ${more.count === 1 ? 'the other message' : `${more.count} more messages`}: ${more.next}`}
      className="press focus-ring flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full bg-fill-tertiary px-2 text-footnote font-semibold text-label-secondary tabular-nums outline-none hover:bg-fill-secondary hover:text-label"
    >
      +{more.count}
    </button>
  );
}

/**
 * One status message: the system `StatusCapsule` (same material, sizes and ring) with room for the
 * `+1` badge. It knows its age: when it comes back to the front (after `+1`, or when a newer message
 * ends) it is a new element, so its ring resumes where it was (negative animation delay) and it does
 * not rise again.
 */
function MessageCapsule({ m, long, more, onAction }: { m: StatusMessage; long: boolean; more?: More; onAction(): void }): React.JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const age = Date.now() - m.shownAt;
    el.style.setProperty('--ring-delay', `-${Math.max(0, age)}ms`);
    if (age > 200) el.dataset.settled = '';
  }, [m.shownAt]);
  const error = m.kind === 'error';
  const countdownMs = m.kind === 'undo' ? m.durationMs : undefined;
  return (
    <div
      ref={ref}
      data-status-capsule={error ? 'error' : 'info'}
      data-status-id={m.id}
      className={cn(
        'glass flex items-center gap-2 text-label [--glass-elevation:var(--elev-raised)]',
        'animate-rise motion-reduce:animate-none [&[data-settled]]:animate-none [&_.countdown-ring]:[animation-delay:var(--ring-delay,0ms)]',
        long ? 'w-full items-start rounded-[1.125rem] px-3.5 py-2 text-footnote' : cn('h-9 max-w-full rounded-full pl-3.5 text-subhead', more ? 'pr-1' : 'pr-1.5'),
        !m.action && !more && !long && 'pr-3.5',
      )}
    >
      {error && <AlertCircle className={cn('size-4 shrink-0 text-mistake-text', long && 'mt-px')} aria-hidden />}
      <span data-status-text className={cn('min-w-0', long ? 'line-clamp-2 flex-1' : 'truncate', error && 'text-mistake-text')}>
        {m.text}
      </span>
      {m.action && (
        <button
          type="button"
          onClick={onAction}
          className={cn(
            'press focus-ring flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 font-semibold text-tint outline-none hover:bg-fill-quaternary dark:bg-[var(--tint-fill-glass)] dark:hover:bg-[var(--tint-fill-glass-hover)]',
            long && '-my-0.5 self-center',
          )}
        >
          {countdownMs !== undefined && (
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
                style={{ '--ring-length': RING_LEN, '--countdown': `${countdownMs}ms` } as React.CSSProperties}
              />
            </svg>
          )}
          {m.action.label}
        </button>
      )}
      {more && (
        <span className={cn('flex shrink-0', long && '-my-0.5 self-center')}>
          <MoreBadge more={more} />
        </span>
      )}
    </div>
  );
}

/**
 * `● Tap the last word  ✕ Cancel` while a range start is set (F110, F112-F114). The capsule's main
 * button is the cancel button, as the old chip was; a pending message adds its `+1` beside it.
 */
function RangeCapsule({ onCancel, more }: { onCancel(): void; more?: More }): React.JSX.Element {
  // Only a press that started on the capsule cancels: the release of the long-press that set the
  // anchor (which began on a word, before this button existed) must not.
  const pressed = useRef(false);
  return (
    <div
      data-status-capsule="range"
      className="glass flex h-9 max-w-full animate-rise items-center rounded-full pr-1 text-subhead text-label [--glass-elevation:var(--elev-raised)] motion-reduce:animate-none"
    >
      <button
        type="button"
        data-range-hint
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
        className="press focus-ring flex h-9 min-w-0 items-center gap-2 rounded-full pr-0.5 pl-3.5 outline-none"
      >
        <span className="relative flex size-2 shrink-0" aria-hidden>
          <span className="absolute inset-0 rounded-full bg-mistake opacity-50 motion-safe:animate-ping" />
          <span className="relative size-2 rounded-full bg-mistake" />
        </span>
        <span className="min-w-0 truncate">Tap the last word</span>
        {/* with a `+1` beside it the phone line is too narrow for the word: ✕ alone (still named) */}
        <span className={cn('flex h-7 shrink-0 items-center gap-1 rounded-full font-semibold text-tint', more ? 'px-1.5' : 'px-2.5')}>
          <X className="size-3.5" strokeWidth={2.6} aria-hidden />
          <span className={cn(more && 'max-lg:sr-only')}>Cancel</span>
        </span>
      </button>
      {more && <MoreBadge more={more} />}
    </div>
  );
}
