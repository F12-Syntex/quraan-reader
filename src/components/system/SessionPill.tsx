'use client';

import Link from 'next/link';
import { ChevronDown, ChevronRight, ChevronUp, Play } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * The session pill, the reader's mini player (LAYOUT_PLAN §1.3; DESIGN_SYSTEM.md §7). Fixed anatomy:
 * nothing inside reflows while marks are added. The clock reserves its width per hour band, the
 * count reserves three digits, and Finish is a fixed-width trailing segment, so the Finish target
 * never moves (Gate 1 carry-over, F102). Idle is `tinted`, not filled: on the reader the page is the
 * hero, and filled lapis is kept for sheet confirmations (Gate 2, point 4). The scope shows in full or not at all: if it does not fit
 * it wraps onto a clipped second line instead of being cut.
 */

export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

type IdleProps = {
  state: 'idle';
  /** Phone: the visible label is "Start" (accessible name stays "Start recitation"). */
  compact?: boolean;
  onStart?(): void;
  onScoped?(): void;
  /** `thick` when content scrolls under the pill (DESIGN_SYSTEM.md §7, Gate 2 point 6). */
  material?: 'regular' | 'thick';
  className?: string;
};

type LiveProps = {
  state: 'live';
  elapsed: number;
  count: number;
  scope?: string;
  expanded?: boolean;
  onToggle?(): void;
  onFinish?(): void;
  material?: 'regular' | 'thick';
  className?: string;
};

export function SessionPill(props: IdleProps | LiveProps): React.JSX.Element {
  if (props.state === 'idle') {
    const { compact, onStart, onScoped, material = 'thick', className } = props;
    return (
      <div data-session-bar="idle" className={cn(material === 'thick' ? 'glass-thick [--glass-elevation:var(--elev-float)]' : 'glass', 'flex h-14 min-w-36 items-center rounded-full p-1.5', className)}>
        <button
          type="button"
          aria-label="Start recitation"
          onClick={onStart}
          className="press focus-ring flex h-full min-w-[5.5rem] flex-1 items-center justify-center gap-2 rounded-full bg-tint-fill px-3 text-callout font-semibold text-tint outline-none hover:bg-[color-mix(in_oklab,var(--tint)_22%,transparent)]"
        >
          <Play className="size-4 fill-current" aria-hidden />
          {/* Never a bare ▶: the pill keeps room for the word (min-w-36); the tab bar gives way first. */}
          <span className="truncate">{compact ? 'Start' : 'Start recitation'}</span>
        </button>
        <button
          type="button"
          aria-label="Start a recitation of a surah, pages or juz"
          onClick={onScoped}
          className="press focus-ring ml-1 flex h-11 w-10 shrink-0 items-center justify-center rounded-full text-label outline-none hover:bg-fill-tertiary"
        >
          <ChevronDown className="size-5" aria-hidden />
        </button>
      </div>
    );
  }

  const { elapsed, count, scope, expanded, onToggle, onFinish, material = 'thick', className } = props;
  const clock = formatClock(elapsed);
  return (
    <div data-session-bar="active" className={cn(material === 'thick' ? 'glass-thick [--glass-elevation:var(--elev-float)]' : 'glass', 'flex h-14 items-center rounded-full p-1.5', className)}>
      <button
        type="button"
        data-session-toggle
        aria-expanded={expanded ?? false}
        onClick={onToggle}
        className="press focus-ring flex h-full min-w-0 flex-1 items-center gap-1.5 rounded-full pr-2 pl-3.5 text-left outline-none hover:bg-fill-quaternary"
      >
        <span aria-hidden className="relative flex size-2.5 shrink-0">
          <span className="absolute inset-0 rounded-full bg-tint opacity-40 motion-safe:animate-ping" />
          <span className="relative size-2.5 rounded-full bg-tint" />
        </span>
        <span
          className="shrink-0 text-callout font-semibold tabular-nums text-label"
          style={{ minWidth: clock.length > 5 ? '7ch' : '5ch' }}
          data-session-clock
        >
          {clock}
        </span>
        <span aria-hidden className="text-label-tertiary">·</span>
        <span
          className={cn('min-w-[3ch] shrink-0 text-callout font-semibold tabular-nums', count > 0 ? 'text-mistake-text' : 'text-label-secondary')}
          data-session-count
          aria-label={`${count} ${count === 1 ? 'mark' : 'marks'}`}
        >
          {count}
        </span>
        {scope && (
          <span className="block h-5 min-w-0 flex-1 overflow-hidden text-subhead leading-5 text-label-secondary" data-session-scope>
            {/* a zero-width space gives the line a break point, so a scope that is too wide drops to
                the clipped second line as a whole instead of being cut */}
            {'\u200B'}
            <span className="inline-block whitespace-nowrap">{scope}</span>
          </span>
        )}
        <ChevronUp className={cn('ml-auto size-4 shrink-0 text-label-secondary transition-transform duration-[var(--dur-base)]', expanded && 'rotate-180')} aria-hidden />
      </button>
      <button
        type="button"
        onClick={onFinish}
        className="press focus-ring ml-1 flex h-full w-[4.25rem] shrink-0 items-center justify-center rounded-full bg-fill-tertiary text-callout font-semibold text-label outline-none hover:bg-fill-secondary"
      >
        Finish
      </button>
    </div>
  );
}

/**
 * The mini pill on the other tabs while a session is live (LAYOUT_PLAN §1.3): `● 12:34 · 5 ›`.
 * A tap returns to the reader (F025). Phone: beside the tab bar. Tablet and desktop: first item of
 * the top band's trailing group, with the words "Continue recitation".
 */
export function MiniPill({
  elapsed,
  count,
  href = '/',
  wide = false,
  material = 'thick',
  className,
}: {
  elapsed: number;
  count: number;
  href?: string;
  /** Show "Continue recitation" (tablet and desktop top band). */
  wide?: boolean;
  material?: 'regular' | 'thick';
  className?: string;
}): React.JSX.Element {
  return (
    <Link
      href={href}
      data-live-session-link
      aria-label={`Continue recitation, ${formatClock(elapsed)}, ${count} ${count === 1 ? 'mark' : 'marks'}`}
      className={cn(
        material === 'thick' ? 'glass-thick [--glass-elevation:var(--elev-float)]' : 'glass',
        'press focus-ring inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full pr-2.5 pl-3.5 outline-none',
        className,
      )}
    >
      <span aria-hidden className="size-2 shrink-0 rounded-full bg-tint" />
      {wide && <span className="text-subhead font-semibold text-label">Continue recitation</span>}
      <span className="min-w-[5ch] text-subhead font-semibold text-label tabular-nums">{formatClock(elapsed)}</span>
      <span aria-hidden className="text-label-tertiary">·</span>
      <span className={cn('min-w-[2ch] text-subhead font-semibold tabular-nums', count > 0 ? 'text-mistake-text' : 'text-label-secondary')}>{count}</span>
      <ChevronRight className="size-4 shrink-0 text-label-tertiary" strokeWidth={2.6} aria-hidden />
    </Link>
  );
}
