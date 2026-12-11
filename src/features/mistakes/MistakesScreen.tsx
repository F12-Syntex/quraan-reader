'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FilterX, Grid3x3, MessageSquareWarning, Play } from 'lucide-react';
import { TabColumn } from '@/components/shell/TabColumn';
import { TabHeader } from '@/components/shell/TabHeader';
import { FilterCircle, FilterRow, FilterToken } from '@/components/system/FilterRow';
import { GlassButton } from '@/components/system/GlassButton';
import { Menu, MenuContent, MenuLabel, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuTrigger } from '@/components/system/Menu';
import { SegmentedControl, type SegmentOption } from '@/components/system/SegmentedControl';
import { useMediaQuery } from '@/components/system/Sheet';
import { EmptyState, Skeleton } from '@/components/system/States';
import { ToggleCircle } from '@/components/system/ToggleCircle';
import { useDensity, useWordStats } from '@/lib/db/hooks';
import { SURAHS } from '@/lib/quran/meta';
import { cn } from '@/lib/utils';
import { buildGroups, juzOfVerse, type Chip, type SortKey } from './model';
import { QuranMap, type MapUnit } from './QuranMap';
import { SurahBreakdown } from './SurahBreakdown';
import { SurahGroup } from './SurahGroup';
import { useScreenReady } from './useScreenReady';

const ALL = 'all';

const CHIPS: SegmentOption<Chip>[] = [
  { value: 'all', label: 'All' },
  { value: 'recurring', label: 'Recurring' },
  { value: 'week', label: '7 days' },
];

const UNITS: SegmentOption<MapUnit>[] = [
  { value: 'pages', label: 'Pages' },
  { value: 'juz', label: 'Juz' },
  { value: 'surahs', label: 'Surahs' },
];

/** `?surah=N` (1..114 only, F008). */
function surahParam(v: string | null): number | null {
  if (!v || !/^\d{1,3}$/.test(v)) return null;
  const n = Number(v);
  return n >= 1 && n <= 114 ? n : null;
}

function plural(n: number, one: string): string {
  return `${n} ${n === 1 ? one : `${one}s`}`;
}

/**
 * Mistakes (LAYOUT_PLAN §3.11, §3.12). One control row whose controls belong to the current view:
 * Words `[All · Recurring · 7 days][sort & filter][map]`, Map `[Pages · Juz · Surahs][map]`. The view
 * and the surah filter live in the URL (`?view=map`, `?surah=N`), so both are linkable and the Map
 * toggle is back-button safe; `?surah` always means Words. From 1024 px the By surah list is a left
 * pane that filters the words in place.
 */
export function MistakesScreen(): React.JSX.Element {
  const params = useSearchParams();
  const router = useRouter();
  const surah = surahParam(params.get('surah'));
  const view: 'words' | 'map' = surah === null && params.get('view') === 'map' ? 'map' : 'words';

  const stats = useWordStats();
  const density = useDensity();
  const desktop = useMediaQuery('(min-width: 1024px)');
  const wide = useMediaQuery('(min-width: 768px)');
  const [now] = useState(() => Date.now());
  const [chip, setChip] = useState<Chip>('all');
  const [sort, setSort] = useState<SortKey>('repeated');
  const [juz, setJuz] = useState<number | null>(null);
  const [unit, setUnit] = useState<MapUnit>('pages');

  const filters = useMemo(() => ({ sort, chip, surah, juz }), [sort, chip, surah, juz]);
  const groups = useMemo(() => (stats && view === 'words' ? buildGroups(stats, filters, now) : []), [stats, filters, now, view]);
  const options = useMemo(() => {
    const surahs = new Set<number>();
    const juzs = new Set<number>();
    for (const s of stats?.values() ?? []) {
      surahs.add(s.surah);
      juzs.add(juzOfVerse(s.surah, s.ayah));
    }
    if (surah !== null) surahs.add(surah);
    return { surahs: [...surahs].sort((a, b) => a - b), juzs: [...juzs].sort((a, b) => a - b) };
  }, [stats, surah]);

  const setSurah = useCallback(
    (n: number | null) => router.replace(n === null ? '/mistakes' : `/mistakes?surah=${n}`, { scroll: false }),
    [router],
  );
  const setView = (map: boolean) => router.push(map ? '/mistakes?view=map' : '/mistakes', { scroll: false });
  const clearFilters = () => {
    setChip('all');
    setJuz(null);
    if (surah !== null) setSurah(null);
  };

  // Ready once the first group's surah text has settled (or there is nothing to load).
  const [settled, setSettled] = useState<ReadonlySet<number>>(() => new Set());
  const onSettled = useCallback((s: number) => setSettled((prev) => (prev.has(s) ? prev : new Set(prev).add(s))), []);
  const firstSurah = groups[0]?.surah;
  const loaded = stats !== undefined && density !== undefined;
  const ready = useScreenReady(loaded && (view === 'map' || firstSurah === undefined || settled.has(firstSurah)));

  const hasData = loaded && stats.size > 0;
  const allWords = stats?.size ?? 0;
  const allEvents = useMemo(() => [...(stats?.values() ?? [])].reduce((n, s) => n + s.count, 0), [stats]);
  const words = view === 'words' ? groups.reduce((n, g) => n + g.rows.length, 0) : allWords;
  const events = view === 'words' ? groups.reduce((n, g) => n + g.count, 0) : allEvents;
  const filtered = view === 'words' && (chip !== 'all' || surah !== null || juz !== null);
  const menuSurah = !desktop; // from 1024 px the Surah filter is the left pane
  const activeFilters = (surah !== null ? 1 : 0) + (juz !== null ? 1 : 0);
  const split = desktop && hasData;

  const summary = hasData ? (
    <span data-summary data-words={words} data-events={events} className="tabular-nums">
      {plural(words, 'word')} · {plural(events, 'mistake')}
    </span>
  ) : undefined;

  const mapToggle = <ToggleCircle icon={Grid3x3} label="Map" pressed={view === 'map'} onPressedChange={setView} />;

  const tokens = filtered ? (
      <>
        {surah !== null && <FilterToken label={SURAHS[surah - 1]?.name ?? `Surah ${surah}`} onRemove={() => setSurah(null)} />}
        {juz !== null && <FilterToken label={`Juz ${juz}`} onRemove={() => setJuz(null)} />}
        <GlassButton variant="plain" size="sm" onClick={clearFilters} data-clear-filters>
          Clear filters
        </GlassButton>
      </>
    ) : null;

  return (
    // One content column for every tab (TabColumn): the large title first, then, from 1024 px with
    // data, the split grid of the Surahs pane and the list, so the title and the pane share one left edge.
    <TabColumn data-screen-ready={ready ? 'true' : undefined} data-mistakes-view={view}>
      <TabHeader title="Mistakes" subtitle={summary} />

      <div className={cn(split && 'lg:grid lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-6')}>
        {split && density && (
          <aside
            aria-label="Surahs"
            className="sticky top-[calc(4rem+env(safe-area-inset-top))] max-h-[calc(100dvh-4rem-env(safe-area-inset-top))] self-start overflow-y-auto overscroll-contain pb-8"
          >
            <SurahBreakdown variant="pane" surahs={density.surahs} selected={view === 'words' ? surah : -1} total={allEvents} />
          </aside>
        )}

        <div className="min-w-0">
          <div className="px-4 md:px-0">
            {!loaded && (
              <div className="mt-2 flex flex-col gap-3" aria-busy="true">
                <Skeleton className="h-9 w-full rounded-full" />
                <Skeleton className="h-11 w-1/2" />
                <Skeleton className="h-16 w-full rounded-[var(--radius-xl)]" />
                <Skeleton className="h-16 w-full rounded-[var(--radius-xl)]" />
              </div>
            )}

            {loaded && !hasData && (
              <EmptyState
                data-empty
                className="mt-2"
                icon={<MessageSquareWarning aria-hidden />}
                message="No mistakes yet. Start a recitation from the reader."
                action={
                  <GlassButton asChild variant="filled">
                    <Link href="/">
                      <Play className="fill-current" aria-hidden />
                      Start recitation
                    </Link>
                  </GlassButton>
                }
              />
            )}

            {hasData && view === 'words' && (
              <>
                <FilterRow tokens={tokens} className="mb-3">
                  <SegmentedControl options={CHIPS} value={chip} onValueChange={setChip} aria-label="Show" optionAttr="chip" className="min-w-0 flex-1 md:max-w-[360px]" />
                  <span className="flex-1 max-md:hidden" />
                  {/* non-modal: a modal menu aria-hides the rest of the page while its focusable
                      controls stay in the tab order (axe aria-hidden-focus, VALIDATION 4.1) */}
                  <Menu modal={false}>
                    <MenuTrigger asChild>
                      <FilterCircle active={activeFilters} />
                    </MenuTrigger>
                    {/* The system MenuContent refocuses the circle only after a keyboard close, so a tap
                        never reopens its "Sort & filter" tooltip over the filter tokens. */}
                    <MenuContent className="max-h-[min(32rem,var(--radix-dropdown-menu-content-available-height))] overflow-y-auto">
                      <MenuLabel>Sort</MenuLabel>
                      <MenuRadioGroup value={sort} onValueChange={(v) => setSort(v as SortKey)}>
                        <MenuRadioItem value="repeated">Most repeated</MenuRadioItem>
                        <MenuRadioItem value="recent">Most recent</MenuRadioItem>
                      </MenuRadioGroup>
                      {menuSurah && (
                        <>
                          <MenuSeparator />
                          <MenuLabel>Surah</MenuLabel>
                          <MenuRadioGroup value={surah === null ? ALL : String(surah)} onValueChange={(v) => setSurah(v === ALL ? null : Number(v))}>
                            <MenuRadioItem value={ALL}>All surahs</MenuRadioItem>
                            {options.surahs.map((s) => (
                              <MenuRadioItem key={s} value={String(s)}>
                                <span className="w-7 text-footnote text-label-secondary tabular-nums">{s}</span>
                                {SURAHS[s - 1]?.name}
                              </MenuRadioItem>
                            ))}
                          </MenuRadioGroup>
                        </>
                      )}
                      <MenuSeparator />
                      <MenuLabel>Juz</MenuLabel>
                      <MenuRadioGroup value={juz === null ? ALL : String(juz)} onValueChange={(v) => setJuz(v === ALL ? null : Number(v))}>
                        <MenuRadioItem value={ALL}>All juz</MenuRadioItem>
                        {options.juzs.map((j) => (
                          <MenuRadioItem key={j} value={String(j)}>
                            Juz {j}
                          </MenuRadioItem>
                        ))}
                      </MenuRadioGroup>
                    </MenuContent>
                  </Menu>
                  {mapToggle}
                </FilterRow>

                {groups.length === 0 ? (
                  <EmptyState
                    data-filtered-empty
                    icon={<FilterX aria-hidden />}
                    message="Nothing matches these filters."
                    action={
                      <GlassButton variant="tinted" onClick={clearFilters}>
                        Clear filters
                      </GlassButton>
                    }
                  />
                ) : (
                  <div className="flex flex-col gap-4" data-mistake-list>
                    {groups.map((g) => (
                      <SurahGroup key={g.surah} surah={g.surah} rows={g.rows} count={g.count} now={now} onSettled={onSettled} />
                    ))}
                  </div>
                )}
              </>
            )}

            {hasData && view === 'map' && density && (
              <>
                <FilterRow className="mb-3">
                  <SegmentedControl options={UNITS} value={unit} onValueChange={setUnit} aria-label="Heatmap unit" className="min-w-0 flex-1 md:max-w-[360px]" />
                  <span className="flex-1 max-md:hidden" />
                  {mapToggle}
                </FilterRow>
                <QuranMap density={density} unit={unit} columns={wide ? 40 : 20} />
                {!desktop && (
                  <div className="mt-6">
                    <SurahBreakdown variant="card" surahs={density.surahs} />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </TabColumn>
  );
}
