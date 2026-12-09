'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { readerHref } from '@/lib/nav';
import { JUZS, juzOfPage, SURAHS, surahsOfPage, TOTAL_PAGES } from '@/lib/quran/meta';
import { cn } from '@/lib/utils';
import { mistakeFill, pageLevel, plural, relativeLevel, type Level } from './heat';
import { useCellTip } from './useCellTip';

type Mode = 'pages' | 'juz' | 'surahs';

const PAGE_LEGEND: { level: Level; label: string }[] = [
  { level: 0, label: '0' },
  { level: 1, label: '1–2' },
  { level: 2, label: '3–5' },
  { level: 3, label: '6–10' },
  { level: 4, label: '>10' },
];

const JUZ_START = new Map(JUZS.map((j) => [j.page, j.id]));

const CELL =
  'outline-none transition-[box-shadow] duration-150 hover:ring-1 hover:ring-foreground/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background';

/** Ink colour for a label sitting on a mistake-tinted cell. */
function labelInk(level: Level): string {
  return level >= 3 ? 'text-background' : 'text-foreground/70';
}

function PageGrid({ pages }: { pages: number[] }): React.JSX.Element {
  const cells = useMemo(
    () =>
      Array.from({ length: TOTAL_PAGES }, (_, i) => {
        const p = i + 1;
        // A juz can begin mid-page (e.g. juz 4 at 3:93 on page 62), so starts come from JUZS, not juzOfPage.
        const startsJuz = JUZ_START.get(p);
        const surah = SURAHS[surahsOfPage(p)[0] - 1];
        return { p, juz: startsJuz ?? juzOfPage(p), juzStart: startsJuz !== undefined, surahName: surah?.name ?? '' };
      }),
    [],
  );
  return (
    <div className="grid grid-cols-[repeat(20,minmax(0,1fr))] gap-[3px] sm:grid-cols-[repeat(30,minmax(0,1fr))]" data-page-grid>
      {cells.map(({ p, juz, juzStart, surahName }) => {
        const n = pages[p - 1] ?? 0;
        const level = pageLevel(n);
        const tip = `Page ${p} · ${surahName} · ${plural(n, 'mistake')}`;
        return (
          <Link
            key={p}
            href={readerHref({ page: p })}
            prefetch={false}
            data-page-cell={p}
            data-count={n}
            data-tip={juzStart ? `${tip} · Juz ${juz} begins` : tip}
            aria-label={tip}
            className={cn('relative flex aspect-square items-center justify-center rounded-[2px]', CELL)}
            style={{ backgroundColor: mistakeFill(level) }}
          >
            {juzStart && (
              <span aria-hidden="true" className={cn('text-[8px] leading-none font-medium tabular-nums sm:text-[9px]', labelInk(level))}>
                {juz}
              </span>
            )}
          </Link>
        );
      })}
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
            className={cn('flex aspect-[4/3] flex-col items-center justify-center rounded-md tabular-nums', CELL)}
            style={{ backgroundColor: mistakeFill(level) }}
          >
            <span className={cn('text-sm font-medium', labelInk(level))}>{j.id}</span>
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
            className={cn('flex aspect-square items-center justify-center rounded-[3px] tabular-nums', CELL)}
            style={{ backgroundColor: mistakeFill(level) }}
          >
            <span className={cn('text-[10px] font-medium', labelInk(level))}>{s.id}</span>
          </Link>
        );
      })}
    </div>
  );
}

/** The mushaf coloured by mistake density: 604 pages, or 30 juz / 114 surahs. Every cell opens the reader. */
export function QuranHeatmap({ density }: { density: { pages: number[]; surahs: number[]; juzs: number[] } }): React.JSX.Element {
  const [mode, setMode] = useState<Mode>('pages');
  const { handlers, bubble } = useCellTip();
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <ToggleGroup
          type="single"
          size="sm"
          variant="outline"
          spacing={0}
          value={mode}
          onValueChange={(v) => v && setMode(v as Mode)}
          aria-label="Heatmap unit"
        >
          <ToggleGroupItem value="pages" className="px-3">Pages</ToggleGroupItem>
          <ToggleGroupItem value="juz" className="px-3">Juz</ToggleGroupItem>
          <ToggleGroupItem value="surahs" className="px-3">Surahs</ToggleGroupItem>
        </ToggleGroup>
        <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums" aria-label="Mistakes per cell">
          {mode === 'pages' ? (
            PAGE_LEGEND.map((l) => (
              <span key={l.level} className="flex items-center gap-1">
                <span className="size-2.5 rounded-[2px]" style={{ backgroundColor: mistakeFill(l.level) }} />
                <span className="mr-1">{l.label}</span>
              </span>
            ))
          ) : (
            <>
              <span>Fewer</span>
              {([0, 1, 2, 3, 4] as Level[]).map((l) => (
                <span key={l} className="size-2.5 rounded-[2px]" style={{ backgroundColor: mistakeFill(l) }} />
              ))}
              <span>More</span>
            </>
          )}
        </span>
      </div>
      <div {...handlers}>
        {mode === 'pages' && <PageGrid pages={density.pages} />}
        {mode === 'juz' && <JuzGrid juzs={density.juzs} />}
        {mode === 'surahs' && <SurahGrid surahs={density.surahs} />}
      </div>
      {mode === 'pages' && (
        <p className="mt-3 text-[11px] text-muted-foreground">Each square is a page; numbers mark where a juz begins.</p>
      )}
      {bubble}
    </div>
  );
}
