'use client';

import { memo } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { CountBadge } from '@/components/system/Stats';
import type { WordStat } from '@/lib/db/derive';
import { readerHref } from '@/lib/nav';
import { lastSeen, wordInContext } from './model';

/**
 * One marked word (F242, F246): a count badge tinted by intensity level (the overlay's fills), the
 * verse key over when it was last marked, and the word in Uthmanic Hafs with one word of context
 * each side, set on a slip of paper so the Arabic sits on the same surface as the mushaf. The whole
 * row opens the reader on that word. The phrase is never cut with "…": when it does not fit on one
 * line it wraps between whole words onto a second (GATE4 D1). The badge and verse columns are fixed
 * and every slip is the same width (the column on phones, 14rem from 640 px), right-aligned with the
 * same padding, so the slips line up on both edges instead of hugging their text (GATE4 polish).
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
    <Link
      href={readerHref({ verse: stat.verseKey, word: stat.word })}
      prefetch={false}
      data-mistake-row={stat.wordKey}
      data-count={stat.count}
      // The Arabic box takes what the fixed badge and verse columns leave (a little more on phones:
      // FINAL_GATE note). Under 360 px it moves to a line of its own under the verse, still
      // ending at the same right edge, so it never shrinks to a word per line.
      className="focus-ring-inset flex min-h-16 items-center gap-2.5 py-2.5 pr-2.5 pl-4 sm:gap-3 sm:pr-3 max-[359px]:grid max-[359px]:grid-cols-[2.5rem_minmax(0,1fr)_auto] max-[359px]:gap-y-1.5 outline-none transition-colors duration-[var(--dur-fast)] [--row-inset:4.125rem] hover:bg-fill-quaternary sm:[--row-inset:4.25rem] active:bg-fill-tertiary"
    >
      <span aria-hidden className="flex w-10 shrink-0">
        <CountBadge count={stat.count} level={stat.level} />
      </span>
      <span className="sr-only">Marked {stat.count === 1 ? 'once' : `${stat.count} times`},</span>
      <span className="flex w-[7rem] shrink-0 flex-col max-[359px]:w-auto">
        <span className="text-body text-label tabular-nums">{stat.verseKey}</span>
        <span className="text-footnote text-label-secondary">{lastSeen(stat.lastAt, now)}</span>
      </span>
      <span className="flex min-w-0 flex-1 justify-end max-[359px]:col-start-2 max-[359px]:row-start-2">
        {status === 'ready' && ctx.word !== undefined ? (
          <span
            dir="rtl"
            lang="ar"
            translate="no"
            className="block w-full max-w-full rounded-[var(--radius-sm)] bg-paper px-2.5 py-0.5 text-start font-uthmani text-[1.5rem] leading-[2.5rem] break-normal whitespace-normal text-balance shadow-[0_0_0_0.5px_var(--paper-edge)] sm:w-[14rem] sm:text-[1.65rem]"
          >
            {ctx.before && <span className="text-label-tertiary">{ctx.before} </span>}
            <span className="text-label">{ctx.word}</span>
            {ctx.after && <span className="text-label-tertiary"> {ctx.after}</span>}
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
