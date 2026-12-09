'use client';

import { memo } from 'react';
import Link from 'next/link';
import { differenceInCalendarDays, formatDistanceStrict } from 'date-fns';
import { readerHref } from '@/lib/nav';
import type { VerseKey, WordKey } from '@/lib/quran/types';

// Same row as src/features/mistakes/MistakeRow.tsx (features may not import each other).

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
    <li>
      <Link
        href={readerHref({ verse: w.verseKey, word: w.word })}
        prefetch={false}
        data-mistake-row={w.wordKey}
        data-count={w.count}
        className="flex min-h-16 items-center gap-4 rounded-md px-2 py-3 outline-none transition-colors duration-150 hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span
          data-m={w.level}
          className="inline-flex h-6 min-w-8 shrink-0 items-center justify-center rounded-md px-1.5 text-xs font-medium tabular-nums"
          aria-label={`Marked ${w.count} ${w.count === 1 ? 'time' : 'times'} in all`}
        >
          ×{w.count}
        </span>
        <span className="flex min-w-0 shrink-0 flex-col gap-0.5">
          <span className="text-sm tabular-nums">{w.verseKey}</span>
          <span className="text-xs text-muted-foreground">{lastSeen(w.lastAt, now)}</span>
        </span>
        <span className="min-w-0 flex-1 text-right">
          {status === 'ready' && word !== undefined ? (
            <span dir="rtl" lang="ar" translate="no" className="block truncate font-uthmani text-[1.6rem] leading-[2.6rem] sm:text-[1.75rem]">
              {before && <span className="text-muted-foreground/70">{before} </span>}
              <span className="text-foreground">{word}</span>
              {after && <span className="text-muted-foreground/70"> {after}</span>}
            </span>
          ) : status === 'error' ? (
            <span className="text-xs text-muted-foreground">Text unavailable</span>
          ) : (
            <span className="ml-auto block h-5 w-28 animate-pulse rounded bg-muted" aria-hidden="true" />
          )}
        </span>
      </Link>
    </li>
  );
});
