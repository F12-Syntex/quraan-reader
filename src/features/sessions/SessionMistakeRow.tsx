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
      className="focus-ring-inset flex min-h-16 items-center gap-3 py-2.5 pr-3 pl-4 outline-none transition-colors duration-[var(--dur-fast)] [--row-inset:4.25rem] hover:bg-fill-quaternary active:bg-fill-tertiary"
    >
      <span aria-hidden className="flex w-10 shrink-0">
        <CountBadge count={w.inSession} level={w.level} />
      </span>
      <span className="flex w-[6.75rem] shrink-0 flex-col sm:w-[10rem]">
        <span className="text-body text-label tabular-nums">{w.verseKey}</span>
        <span className="text-footnote text-label-secondary">
          <span className="sr-only">Marked {w.inSession === 1 ? 'once' : `${w.inSession} times`} </span>
          this session · ×{w.count} all time
          <span className="sr-only">, {lastSeen(w.lastAt, now)}</span>
        </span>
      </span>
      <span className="flex min-w-0 flex-1 justify-end">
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
      <ChevronRight className="size-4 shrink-0 text-label-tertiary" strokeWidth={2.6} aria-hidden />
    </Link>
  );
});
