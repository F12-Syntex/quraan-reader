'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { Legend } from '@/components/system/HeatmapShells';
import { readerHref } from '@/lib/nav';
import { JUZS, SURAHS, surahsOfPage, TOTAL_PAGES } from '@/lib/quran/meta';
import { cn } from '@/lib/utils';
import { CELL_INK, juzStartingOn, MISTAKE_FILL, pageLevel, pageRows, plural, relativeLevel } from './heat';
import { useCellTip } from './useCellTip';

export type MapUnit = 'pages' | 'juz' | 'surahs';

export interface Density {
  pages: number[];
  surahs: number[];
  juzs: number[];
}

const CELL =
  'focus-ring outline-none transition-[box-shadow] duration-[var(--dur-fast)] hover:shadow-[0_0_0_1.5px_var(--label-tertiary)]';

/**
 * Pages: rows of 20 (one juz each) or 40 (two) cells behind a juz marker column. The marker names
 * the juz whose first page falls in that row (LAYOUT_PLAN §3.12). Built locally on the look of the
 * system `PageMapGrid`, because the checks need `data-page-cell` / `data-count` and the cells need
 * the shared tooltip (`data-tip`).
 */
function PageGrid({ pages, columns }: { pages: number[]; columns: 20 | 40 }): React.JSX.Element {
  const rows = useMemo(() => pageRows(columns), [columns]);
  // 40 / 62 px rather than the plan's 34 / 52: "Juz 30" and "Juz 29·30" at the 11 px caption size.
  const marker = columns === 20 ? 40 : 62;
  return (
    <div data-page-map data-page-grid className="flex flex-col gap-[3px]">
      {rows.map((r) => (
        <div
          key={r.pages[0]}
          className="grid items-center gap-[3px]"
          style={{ gridTemplateColumns: `${marker}px repeat(${columns}, minmax(0, 1fr))` }}
        >
          <span aria-hidden className="pr-1 text-caption-2 whitespace-nowrap text-label-secondary tabular-nums">
            {r.marker}
          </span>
          {r.pages.map((p) => {
            const n = pages[p - 1] ?? 0;
            const level = pageLevel(n);
            const surah = SURAHS[surahsOfPage(p)[0] - 1];
            const juz = juzStartingOn(p);
            const tip = `Page ${p} · ${surah?.name ?? ''} · ${plural(n, 'mistake')}`;
            return (
              <Link
                key={p}
                href={readerHref({ page: p })}
                prefetch={false}
                data-page-cell={p}
                data-count={n}
                data-tip={juz !== undefined ? `${tip} · Juz ${juz} begins` : tip}
                aria-label={tip}
                className={cn('aspect-square rounded-[3px]', MISTAKE_FILL[level], CELL)}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

function JuzGrid({ juzs }: { juzs: number[] }): React.JSX.Element {
  const max = Math.max(0, ...juzs);
  return (
    <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-10">
      {JUZS.map((j) => {
        const n = juzs[j.id - 1] ?? 0;
        const level = relativeLevel(n, max);
        const tip = `Juz ${j.id} · from page ${j.page} · ${plural(n, 'mistake')}`;
        return (
          <Link
            key={j.id}
            href={readerHref({ page: j.page })}
            prefetch={false}
            data-juz-cell={j.id}
            data-count={n}
            data-tip={tip}
            aria-label={tip}
            className={cn('flex aspect-[4/3] items-center justify-center rounded-[var(--radius-sm)] tabular-nums', MISTAKE_FILL[level], CELL)}
          >
            <span className={cn('text-subhead font-semibold', CELL_INK[level])}>{j.id}</span>
          </Link>
        );
      })}
    </div>
  );
}

function SurahGrid({ surahs }: { surahs: number[] }): React.JSX.Element {
  const max = Math.max(0, ...surahs);
  return (
    <div className="grid grid-cols-10 gap-1 sm:grid-cols-[repeat(19,minmax(0,1fr))]">
      {SURAHS.map((s) => {
        const n = surahs[s.id - 1] ?? 0;
        const level = relativeLevel(n, max);
        const tip = `${s.id} · ${s.name} · ${plural(n, 'mistake')}`;
        return (
          <Link
            key={s.id}
            href={readerHref({ page: s.page })}
            prefetch={false}
            data-surah-cell={s.id}
            data-count={n}
            data-tip={tip}
            aria-label={tip}
            className={cn('flex aspect-square items-center justify-center rounded-[4px] tabular-nums', MISTAKE_FILL[level], CELL)}
          >
            <span className={cn('text-caption-2 font-semibold', CELL_INK[level])}>{s.id}</span>
          </Link>
        );
      })}
    </div>
  );
}

const COUNT: Record<MapUnit, string> = { pages: `${TOTAL_PAGES} pages`, juz: '30 juz', surahs: '114 surahs' };

/**
 * "Across the Quran": the mushaf coloured by mistake density, as 604 pages, 30 juz or 114 surahs
 * (F226). Every cell opens the reader. The unit control lives in the screen's control row.
 */
export function QuranMap({ density, unit, columns }: { density: Density; unit: MapUnit; columns: 20 | 40 }): React.JSX.Element {
  const { handlers, bubble } = useCellTip();
  return (
    <section
      aria-labelledby="map-title"
      data-quran-map
      className="corner-continuous rounded-[var(--radius-2xl)] bg-surface p-4 shadow-[0_0_0_0.5px_var(--separator)]"
    >
      <header className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="flex items-baseline gap-2">
          <span id="map-title" className="text-headline text-label">
            Across the Quran
          </span>
          <span className="text-footnote text-label-secondary tabular-nums">{COUNT[unit]}</span>
        </h2>
        <Legend scale="mistake" low="Fewer" high="More" />
      </header>
      <div {...handlers}>
        {unit === 'pages' && <PageGrid pages={density.pages} columns={columns} />}
        {unit === 'juz' && <JuzGrid juzs={density.juzs} />}
        {unit === 'surahs' && <SurahGrid surahs={density.surahs} />}
      </div>
      {bubble}
    </section>
  );
}
