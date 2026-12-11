'use client';

import { memo } from 'react';
import Link from 'next/link';
import { differenceInCalendarDays, formatDistanceStrict } from 'date-fns';
import { ChevronRight } from 'lucide-react';
import { CountBadge } from '@/components/system/Stats';
import { readerHref } from '@/lib/nav';
import type { VerseKey, WordKey } from '@/lib/quran/types';

// Same row as src/features/mistakes/MistakeRow.tsx (features may not import each other). The badge
// counts this session; the line under the verse key gives the all-time count (`data-count`). The
// Arabic wraps between whole words rather than being cut with "…" (GATE4 D1), on slips of one width.

export interface SessionWord {
  wordKey: WordKey;
  verseKey: VerseKey;
  surah: number;
  ayah: number;
  word: number;
  inSession: number; // events of this word in the session
  count: number; // all-time count (falls back to inSession)
  level: 1 | 2 | 3 | 4;
  lastAt: number;
}

function lastSeen(at: number, now: number): string {
  const days = differenceInCalendarDays(now, at);
  if (days <= 0) return 'last today';
  if (days === 1) return 'last yesterday';
  if (days < 30) return `last ${days} days ago`;
  return `last ${formatDistanceStrict(at, now, { addSuffix: true })}`;
}

export const SessionMistakeRow = memo(function SessionMistakeRow({
  w,
  words,
  status,
  now,
}: {
  w: SessionWord;
  words: string[] | undefined;
  status: 'loading' | 'ready' | 'error';
  now: number;
}): React.JSX.Element {
  const word = words?.[w.word - 1];
  const before = words?.[w.word - 2];
  const after = words?.[w.word];
  return (
    <Link
      href={readerHref({ verse: w.verseKey, word: w.word })}
      prefetch={false}
      data-mistake-row={w.wordKey}
      data-count={w.count}
      // The Arabic box takes what the fixed badge and verse columns leave (a little more on phones:
      // FINAL_GATE note). Under 360 px it moves to a line of its own under the verse, still
      // ending at the same right edge, so it never shrinks to a word per line.
      className="focus-ring-inset flex min-h-16 items-center gap-2.5 py-2.5 pr-2.5 pl-4 sm:gap-3 sm:pr-3 max-[359px]:grid max-[359px]:grid-cols-[2.5rem_minmax(0,1fr)_auto] max-[359px]:gap-y-1.5 outline-none transition-colors duration-[var(--dur-fast)] [--row-inset:4.125rem] hover:bg-fill-quaternary sm:[--row-inset:4.25rem] active:bg-fill-tertiary"
    >
      <span aria-hidden className="flex w-10 shrink-0">
        <CountBadge count={w.inSession} level={w.level} />
      </span>
      <span className="flex w-[6.75rem] shrink-0 flex-col sm:w-[10rem] max-[359px]:w-auto">
        <span className="text-body text-label tabular-nums">{w.verseKey}</span>
        <span className="text-footnote text-label-secondary">
          <span className="sr-only">Marked {w.inSession === 1 ? 'once' : `${w.inSession} times`} </span>
          this session · ×{w.count} all time
          <span className="sr-only">, {lastSeen(w.lastAt, now)}</span>
        </span>
      </span>
      <span className="flex min-w-0 flex-1 justify-end max-[359px]:col-start-2 max-[359px]:row-start-2">
        {status === 'ready' && word !== undefined ? (
          <span
            dir="rtl"
            lang="ar"
            translate="no"
            className="block w-full max-w-full rounded-[var(--radius-sm)] bg-paper px-2.5 py-0.5 text-start font-uthmani text-[1.5rem] leading-[2.5rem] break-normal whitespace-normal text-balance shadow-[0_0_0_0.5px_var(--paper-edge)] sm:w-[14rem] sm:text-[1.65rem]"
          >
            {before && <span className="text-label-tertiary">{before} </span>}
            <span className="text-label">{word}</span>
            {after && <span className="text-label-tertiary"> {after}</span>}
          </span>
        ) : status === 'error' ? (
          <span className="text-footnote text-label-secondary">Text unavailable</span>
        ) : (
          <span className="skeleton block h-9 w-32 rounded-[var(--radius-sm)]" aria-hidden="true" />
        )}
      </span>
      <ChevronRight className="size-4 shrink-0 text-label-tertiary max-[359px]:col-start-3 max-[359px]:row-span-2 max-[359px]:row-start-1 max-[359px]:self-center" strokeWidth={2.6} aria-hidden />
    </Link>
  );
});
