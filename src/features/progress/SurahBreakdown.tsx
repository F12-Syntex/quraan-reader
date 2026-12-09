'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { SurahName } from '@/components/quran/SurahName';
import { Button } from '@/components/ui/button';
import { readerHref } from '@/lib/nav';
import { SURAHS } from '@/lib/quran/meta';
import type { SurahMeta } from '@/lib/quran/types';

function Row({ s, count, max }: { s: SurahMeta; count: number; max: number }): React.JSX.Element {
  const href = count > 0 ? `/mistakes?surah=${s.id}` : readerHref({ page: s.page });
  return (
    <li>
      <Link
        href={href}
        prefetch={false}
        data-surah-row={s.id}
        data-count={count}
        className="group grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-x-3 rounded-md px-2 py-2.5 outline-none transition-colors duration-150 hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="text-xs text-muted-foreground tabular-nums">{s.id}</span>
        <span className="min-w-0">
          <span className="flex items-baseline gap-2">
            <span className="truncate text-sm">{s.name}</span>
            <span className="hidden truncate text-xs text-muted-foreground sm:inline">{s.meaning}</span>
          </span>
          <span className="mt-1.5 block h-[3px] w-full max-w-56 rounded-full bg-muted" aria-hidden="true">
            {count > 0 && (
              <span
                className="block h-full rounded-full bg-mistake/70"
                style={{ width: `${Math.max(4, (count / max) * 100)}%` }}
              />
            )}
          </span>
        </span>
        <span className="flex items-center gap-4">
          <SurahName id={s.id} className="text-[1.5rem] text-foreground/80 sm:text-[1.6rem]" />
          <span className="w-10 text-right text-sm tabular-nums">{count > 0 ? count : <span className="text-muted-foreground">0</span>}</span>
        </span>
      </Link>
    </li>
  );
}

/** Surahs sorted by mistake count; zero-count surahs collapse behind "Show all". */
export function SurahBreakdown({ surahs }: { surahs: number[] }): React.JSX.Element {
  const [showAll, setShowAll] = useState(false);
  const { withMistakes, without, max } = useMemo(() => {
    const rows = SURAHS.map((s) => ({ s, count: surahs[s.id - 1] ?? 0 }));
    const withMistakes = rows.filter((r) => r.count > 0).sort((a, b) => b.count - a.count || a.s.id - b.s.id);
    const without = rows.filter((r) => r.count === 0);
    return { withMistakes, without, max: Math.max(1, ...withMistakes.map((r) => r.count)) };
  }, [surahs]);

  return (
    <div>
      {withMistakes.length === 0 && <p className="px-2 text-sm text-muted-foreground">No mistakes marked in any surah yet.</p>}
      <ul className="divide-y divide-border/70" data-surah-list>
        {withMistakes.map((r) => (
          <Row key={r.s.id} s={r.s} count={r.count} max={max} />
        ))}
        {showAll && without.map((r) => <Row key={r.s.id} s={r.s} count={0} max={max} />)}
      </ul>
      {without.length > 0 && (
        <Button variant="ghost" size="sm" className="mt-3 h-10 px-3 text-muted-foreground" onClick={() => setShowAll((v) => !v)}>
          {showAll ? 'Hide surahs without mistakes' : `Show all 114 surahs (${without.length} without mistakes)`}
        </Button>
      )}
    </div>
  );
}
