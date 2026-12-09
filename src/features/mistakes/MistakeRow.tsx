'use client';

import { memo } from 'react';
import Link from 'next/link';
import type { WordStat } from '@/lib/db/derive';
import { readerHref } from '@/lib/nav';
import { lastSeen, wordInContext } from './model';

/**
 * One marked word: the word in Uthmanic Hafs with one word of context each side, its verse key,
 * a count badge tinted by intensity level (the shared `[data-m]` overlay CSS), and when it was
 * last marked. Clicking opens the reader on that word.
 */
export const MistakeRow = memo(function MistakeRow({
  stat,
  words,
  status,
  now,
}: {
  stat: WordStat;
  words: string[] | undefined;
  status: 'loading' | 'ready' | 'error';
  now: number;
}): React.JSX.Element {
  const ctx = wordInContext(words, stat.word);
  return (
    <li>
      <Link
        href={readerHref({ verse: stat.verseKey, word: stat.word })}
        prefetch={false}
        data-mistake-row={stat.wordKey}
        data-count={stat.count}
        className="flex min-h-16 items-center gap-4 rounded-md px-2 py-3 outline-none transition-colors duration-150 hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span
          data-m={stat.level}
          className="inline-flex h-6 min-w-8 shrink-0 items-center justify-center rounded-md px-1.5 text-xs font-medium tabular-nums"
          aria-label={`Marked ${stat.count} ${stat.count === 1 ? 'time' : 'times'}`}
        >
          ×{stat.count}
        </span>
        <span className="flex min-w-0 shrink-0 flex-col gap-0.5">
          <span className="text-sm tabular-nums">{stat.verseKey}</span>
          <span className="text-xs text-muted-foreground">{lastSeen(stat.lastAt, now)}</span>
        </span>
        <span className="min-w-0 flex-1 text-right">
          {status === 'ready' && ctx.word !== undefined ? (
            <span
              dir="rtl"
              lang="ar"
              translate="no"
              className="block truncate font-uthmani text-[1.6rem] leading-[2.6rem] sm:text-[1.75rem]"
            >
              {ctx.before && <span className="text-muted-foreground/70">{ctx.before} </span>}
              <span className="text-foreground">{ctx.word}</span>
              {ctx.after && <span className="text-muted-foreground/70"> {ctx.after}</span>}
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
