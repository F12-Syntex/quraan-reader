'use client';

/*
 * Both grids are adapted from the 21st.dev "Activity Heatmap" by kuratlielia
 * (https://21st.dev/@kuratlielia/components/activity-heatmap), the reference board's pick for the
 * calendar: weeks as columns, month labels over the first week of each month, alternate weekday
 * labels at the left, roving-tabindex cells with full-sentence labels, and a Less/More legend with
 * swatches. Its rolling numbers, wave reveal and gliding tooltip are left out (a glance screen
 * should be still). These are shells: data, levels and links come from the screens.
 *
 * CalendarGrid uses the neutral ink ramp (--chart-2..5 for levels 1-4, a fill for empty days). PageMapGrid uses the
 * mistake scale (--mistake-1..4), the same fills as the page overlay, with a juz marker column.
 */

import Link from 'next/link';
import { cn } from '@/lib/utils';

export type Level = 0 | 1 | 2 | 3 | 4;

// Level 0 is an empty day: a fill, not chart-1, so it stays visible on the dark surface.
const INK = ['bg-fill-tertiary', 'bg-chart-2', 'bg-chart-3', 'bg-chart-4', 'bg-chart-5'] as const;
const MISTAKE = ['bg-fill-tertiary', 'bg-mistake-1', 'bg-mistake-2', 'bg-mistake-3', 'bg-mistake-4'] as const;

export function Legend({ scale, low = 'Less', high = 'More', className }: { scale: 'ink' | 'mistake'; low?: string; high?: string; className?: string }): React.JSX.Element {
  const sw = scale === 'ink' ? INK : MISTAKE;
  return (
    <span data-legend className={cn('inline-flex items-center gap-1 text-caption-1 text-label-secondary', className)}>
      <span className="mr-1">{low}</span>
      {sw.map((c, i) => (
        <span key={i} aria-hidden className={cn('size-2.5 rounded-[3px]', c, scale === 'mistake' && i > 0 && 'shadow-[inset_0_0_0_0.5px_var(--separator)]')} />
      ))}
      <span className="ml-1">{high}</span>
    </span>
  );
}

/**
 * The recitation calendar: `levels` is column-major (week by week, Monday first), length weeks*7;
 * null = outside the range. `months` gives the label for a column index.
 */
export function CalendarGrid({
  levels,
  weeks,
  months,
  label,
  cell = 11,
  className,
}: {
  levels: (Level | null)[];
  weeks: number;
  months: { col: number; label: string }[];
  /** Accessible name, e.g. "Last 20 weeks · 27 Jul – 10 Dec 2026". */
  label: string;
  cell?: number;
  className?: string;
}): React.JSX.Element {
  const gap = 3;
  return (
    <div data-calendar className={cn('flex flex-col gap-1', className)} style={{ ['--cell' as string]: `${cell}px` }}>
      <div className="relative ml-[26px] h-4 text-caption-2 text-label-secondary" aria-hidden>
        {months.filter((m, i) => i === months.length - 1 || months[i + 1].col - m.col >= 3).map((m) => (
          <span key={m.col} className="absolute top-0" style={{ left: m.col * (cell + gap) }}>
            {m.label}
          </span>
        ))}
      </div>
      <div className="flex gap-0">
        <div className="grid w-[26px] shrink-0 text-caption-2 text-label-secondary" style={{ gridTemplateRows: `repeat(7, ${cell}px)`, rowGap: gap }} aria-hidden>
          {['Mon', '', 'Wed', '', 'Fri', '', ''].map((d, i) => (
            <span key={i} className="leading-[var(--cell)]">
              {d}
            </span>
          ))}
        </div>
        <div
          role="img"
          aria-label={label}
          className="grid grid-flow-col"
          style={{ gridTemplateRows: `repeat(7, ${cell}px)`, gridAutoColumns: `${cell}px`, gap }}
        >
          {Array.from({ length: weeks * 7 }, (_, i) => {
            const lv = levels[i];
            return <span key={i} className={cn('rounded-[3px]', lv == null ? 'bg-transparent' : INK[lv])} />;
          })}
        </div>
      </div>
    </div>
  );
}

export interface MapCell {
  level: Level;
  href: string;
  /** Full sentence, e.g. "Page 50, 6 mistakes". */
  label: string;
}

/** The Mistakes map: rows of cells with a leading marker column ("Juz 3"). */
export function PageMapGrid({
  rows,
  columns,
  marker = 34,
  className,
}: {
  rows: { marker: string; cells: MapCell[] }[];
  columns: number;
  /** Marker column width in px (34 at 20 columns, 52 at 40). */
  marker?: number;
  className?: string;
}): React.JSX.Element {
  return (
    <div data-page-map className={cn('flex flex-col gap-[3px]', className)}>
      {rows.map((r) => (
        <div key={r.marker} className="grid items-center gap-[3px]" style={{ gridTemplateColumns: `${marker}px repeat(${columns}, minmax(0, 1fr))` }}>
          <span className="truncate pr-1 text-caption-2 text-label-secondary tabular-nums">{r.marker}</span>
          {r.cells.map((c) => (
            <Link
              key={c.href}
              href={c.href}
              aria-label={c.label}
              title={c.label}
              data-m={c.level || undefined}
              className={cn('focus-ring aspect-square rounded-[3px] outline-none', MISTAKE[c.level])}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
