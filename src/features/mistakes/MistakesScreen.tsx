'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useWordStats } from '@/lib/db/hooks';
import { SURAHS } from '@/lib/quran/meta';
import { buildGroups, juzOfVerse, type Chip, type Filters, type SortKey } from './model';
import { SurahGroup } from './SurahGroup';
import { useScreenReady } from './useScreenReady';

const ALL = 'all';

function initialSurah(v: string | null): number | null {
  if (!v || !/^\d{1,3}$/.test(v)) return null;
  const n = Number(v);
  return n >= 1 && n <= 114 ? n : null;
}

/** Every marked word, grouped by surah, with filters and a jump to the word in the reader. */
export function MistakesScreen(): React.JSX.Element {
  const params = useSearchParams();
  const stats = useWordStats();
  const [now] = useState(() => Date.now());
  const [filters, setFilters] = useState<Filters>(() => ({
    sort: 'repeated',
    chip: 'all',
    surah: initialSurah(params.get('surah')),
    juz: null,
  }));
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setFilters((f) => ({ ...f, [k]: v }));

  const groups = useMemo(() => (stats ? buildGroups(stats, filters, now) : []), [stats, filters, now]);
  const options = useMemo(() => {
    const surahs = new Set<number>();
    const juzs = new Set<number>();
    for (const s of stats?.values() ?? []) {
      surahs.add(s.surah);
      juzs.add(juzOfVerse(s.surah, s.ayah));
    }
    if (filters.surah !== null) surahs.add(filters.surah);
    return { surahs: [...surahs].sort((a, b) => a - b), juzs: [...juzs].sort((a, b) => a - b) };
  }, [stats, filters.surah]);

  // Ready once the first group's surah text has settled (or there is nothing to load).
  const [settled, setSettled] = useState<ReadonlySet<number>>(() => new Set());
  const onSettled = useCallback((s: number) => setSettled((prev) => (prev.has(s) ? prev : new Set(prev).add(s))), []);
  const firstSurah = groups[0]?.surah;
  const ready = useScreenReady(stats !== undefined && (firstSurah === undefined || settled.has(firstSurah)));

  const words = groups.reduce((n, g) => n + g.rows.length, 0);
  const events = groups.reduce((n, g) => n + g.count, 0);
  const filtered = filters.chip !== 'all' || filters.surah !== null || filters.juz !== null;

  return (
    <div className="mx-auto max-w-3xl px-5 pt-8 pb-24 sm:px-8 sm:pt-12" data-screen-ready={ready ? 'true' : undefined}>
      <h1 className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Mistakes</h1>

      {stats === undefined && (
        <div className="mt-10 space-y-4" aria-busy="true">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      )}

      {stats !== undefined && stats.size === 0 && (
        <p className="mt-10 max-w-sm text-sm leading-6 text-muted-foreground" data-empty>
          No mistakes yet. Start a recitation from the{' '}
          <Link href="/" className="text-foreground underline underline-offset-4">
            reader
          </Link>{' '}
          and tap a word you got wrong.
        </p>
      )}

      {stats !== undefined && stats.size > 0 && (
        <>
          <div className="mt-8 flex flex-col gap-3">
            <ToggleGroup
              type="single"
              size="sm"
              variant="outline"
              spacing={0}
              value={filters.chip}
              onValueChange={(v) => v && set('chip', v as Chip)}
              aria-label="Show"
            >
              <ToggleGroupItem value="all" className="px-3" data-chip="all">All</ToggleGroupItem>
              <ToggleGroupItem value="recurring" className="px-3" data-chip="recurring">Recurring</ToggleGroupItem>
              <ToggleGroupItem value="week" className="px-3" data-chip="week">Last 7 days</ToggleGroupItem>
            </ToggleGroup>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              <Select value={filters.sort} onValueChange={(v) => set('sort', v as SortKey)}>
                <SelectTrigger size="sm" className="w-full sm:w-auto" aria-label="Sort">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="repeated">Most repeated</SelectItem>
                  <SelectItem value="recent">Most recent</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={filters.surah === null ? ALL : String(filters.surah)}
                onValueChange={(v) => set('surah', v === ALL ? null : Number(v))}
              >
                <SelectTrigger size="sm" className="order-last col-span-2 w-full sm:order-none sm:w-auto" aria-label="Surah">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All surahs</SelectItem>
                  {options.surahs.map((s) => (
                    <SelectItem key={s} value={String(s)}>
                      {s} · {SURAHS[s - 1]?.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={filters.juz === null ? ALL : String(filters.juz)} onValueChange={(v) => set('juz', v === ALL ? null : Number(v))}>
                <SelectTrigger size="sm" className="w-full sm:w-auto" aria-label="Juz">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All juz</SelectItem>
                  {options.juzs.map((j) => (
                    <SelectItem key={j} value={String(j)}>
                      Juz {j}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <p className="mt-6 text-xs text-muted-foreground tabular-nums" data-summary data-words={words} data-events={events}>
            {words} {words === 1 ? 'word' : 'words'} · {events} {events === 1 ? 'mistake' : 'mistakes'}
            {filtered && (
              <button
                type="button"
                className="ml-3 underline underline-offset-4 hover:text-foreground"
                onClick={() => setFilters((f) => ({ ...f, chip: 'all', surah: null, juz: null }))}
              >
                Clear filters
              </button>
            )}
          </p>

          {groups.length === 0 ? (
            <p className="mt-10 text-sm text-muted-foreground">Nothing matches these filters.</p>
          ) : (
            <div className="mt-4 space-y-8" data-mistake-list>
              {groups.map((g) => (
                <SurahGroup key={g.surah} surah={g.surah} rows={g.rows} count={g.count} now={now} onSettled={onSettled} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
