'use client';

/*
 * Both grids are adapted from the 21st.dev "Activity Heatmap" by kuratlielia
 * (https://21st.dev/@kuratlielia/components/activity-heatmap), the reference board's pick for the
 * calendar: weeks as columns, month labels over the first week of each month, alternate weekday
 * labels at the left, roving-tabindex cells with full-sentence labels, and a Less/More legend with
 * swatches. Its rolling numbers and wave reveal are left out (a glance screen should be still); its
 * tooltip is kept as one still capsule per grid. These are shells: data, levels and links come from
 * the screens.
 *
 * Both grids are one tab stop with roving focus (arrow keys move between cells), give every cell an
 * aria-label, and show that label (or a longer `tip`) in a thick-glass capsule on mouse hover and on
 * keyboard focus. Touch never opens it, like the system `Tip`. Per-cell data hooks: `cellData(i)` on
 * the calendar, `MapCell.data` on the map.
 *
 * CalendarGrid uses the neutral ink ramp (--chart-2..5 for levels 1-4, a fill for empty days). PageMapGrid uses the
 * mistake heat ramp (`HEAT_FILL`: the overlay's first two fills, then two steeper steps), with a juz
 * marker column.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { CornerDownRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DataAttrs } from './Sheet';

export type Level = 0 | 1 | 2 | 3 | 4;

// Level 0 is an empty day: a fill, not chart-1, so it stays visible on the dark surface.
const INK = ['bg-fill-tertiary', 'bg-chart-2', 'bg-chart-3', 'bg-chart-4', 'bg-chart-5'] as const;
/**
 * The mistake heat ramp. Levels 1-2 are the overlay's fills (--mistake-1, -2: 14 / 24 %). The top two
 * steps are steeper than the overlay's 32 / 40 %, because a grid of small cells needs more range than
 * a tint behind a word: 40 % was only about 1.4:1 against an empty cell (GATE4 polish). 55 % and 85 %
 * of --mistake put the top step at 3.1:1 against empty in light and dark, with each step about 1.6x
 * the one below. The reader overlay keeps its own levels (--mistake-1..4 are unchanged).
 */
export const HEAT_FILL = [
  'bg-fill-tertiary',
  'bg-mistake-1',
  'bg-mistake-2',
  'bg-[color-mix(in_oklab,var(--mistake)_55%,transparent)]',
  'bg-[color-mix(in_oklab,var(--mistake)_85%,transparent)]',
] as const;
/**
 * Ink for a label printed on a heat cell (the Juz and Surah tiles). The top step is a full terracotta
 * in both themes, so its label is near-black in both: 5.2:1 (light), 4.8:1 (dark), where the theme's
 * own label would be 4.5 (light) and 3.4 (dark).
 */
export const HEAT_INK = ['text-label-secondary', 'text-label', 'text-label', 'text-label', 'text-[#0b0b0c]'] as const;
const MISTAKE = HEAT_FILL;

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
 * One delegated tip for a whole grid (exported for tile grids that are not one of the shells below,
 * e.g. the Mistakes map's Juz and Surah views): spread `handlers` on the grid, render `bubble`, and
 * give each cell `data-cell-tip`; mouse hover or keyboard focus
 * (`:focus-visible`, so a tap never opens it) shows a single fixed capsule above the cell, the same
 * thick-glass capsule as the system `Tip`. It repeats the cell's aria-label for sighted users, so it
 * is hidden from assistive technology.
 */
export function useGridTip(): {
  handlers: {
    onPointerOver(e: React.PointerEvent): void;
    onPointerLeave(): void;
    onFocus(e: React.FocusEvent): void;
    onBlur(): void;
  };
  bubble: React.ReactNode;
} {
  const [tip, setTip] = useState<{ text: string; left: number; top: number; right: number; bottom: number } | null>(null);
  const ref = useRef<HTMLDivElement | null>(null);

  const show = useCallback((target: EventTarget | null) => {
    const el = target instanceof Element ? target.closest<HTMLElement>('[data-cell-tip]') : null;
    const text = el?.dataset.cellTip;
    if (!el || !text) {
      setTip(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setTip({ text, left: r.left, top: r.top, right: r.right, bottom: r.bottom });
  }, []);
  const hide = useCallback(() => setTip(null), []);

  useEffect(() => {
    if (!tip) return;
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    return () => {
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
    };
  }, [tip, hide]);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || !tip) return;
    const b = node.getBoundingClientRect();
    const left = (tip.left + tip.right - b.width) / 2;
    const top = tip.top - b.height - 8 >= 8 ? tip.top - b.height - 8 : tip.bottom + 8;
    node.style.left = `${Math.max(8, Math.min(window.innerWidth - b.width - 8, left))}px`;
    node.style.top = `${Math.max(8, top)}px`;
    node.style.visibility = 'visible';
  }, [tip]);

  // Portalled to <body>: a glass or transformed ancestor would otherwise become the containing block
  // of the fixed capsule.
  const bubble = tip ? createPortal(
    <div
      ref={ref}
      aria-hidden
      data-cell-tip-bubble
      className="glass-thick pointer-events-none fixed z-50 w-max max-w-[calc(100vw-16px)] rounded-full px-3 py-1 text-footnote font-semibold text-label tabular-nums [--glass-elevation:var(--elev-float)] motion-safe:animate-[hifz-fade-in_var(--dur-fast)_var(--ease-out-soft)]"
      style={{ left: 8, top: 8, visibility: 'hidden' }}
    >
      {tip.text}
    </div>,
    document.body,
  ) : null;

  return {
    handlers: {
      onPointerOver: (e) => {
        if (e.pointerType === 'mouse' || e.pointerType === 'pen') show(e.target);
      },
      onPointerLeave: hide,
      onFocus: (e) => {
        if (e.target instanceof Element && e.target.matches(':focus-visible')) show(e.target);
      },
      onBlur: hide,
    },
    bubble,
  };
}

/**
 * The recitation calendar: `levels` is column-major (week by week, Monday first), length weeks*7;
 * null = outside the range (not focusable, hidden from assistive technology). `months` gives the
 * label for a column index.
 *
 * Without `cellLabel` it is one image named by `label`. With `cellLabel` every day is a labelled,
 * focusable cell (one tab stop): ↑/↓ move a day, ←/→ a week, Home/End the first/last day; hover or
 * keyboard focus shows the day's label as a tip. `cellData(i)` adds per-cell hooks (`data-day`…), and
 * `data` adds hooks to the grid, which also carries `data-calendar` and the aria-label.
 */
export function CalendarGrid({
  levels,
  weeks,
  months,
  label,
  cell = 11,
  cellLabel,
  cellData,
  initialFocus,
  data,
  className,
}: {
  levels: (Level | null)[];
  weeks: number;
  months: { col: number; label: string }[];
  /** Accessible name, e.g. "Last 20 weeks · 27 Jul – 10 Dec 2026". */
  label: string;
  cell?: number;
  /** Full sentence for cell `i` (aria-label and tip), e.g. "10 Dec · 2 sessions · 35 min". */
  cellLabel?(i: number): string;
  /** Data hooks for cell `i`, e.g. `{ 'data-day': '2026-12-10' }`. */
  cellData?(i: number): DataAttrs;
  /** The cell that holds the tab stop at first (default: the last day in range, i.e. today). */
  initialFocus?: number;
  /** Data hooks on the grid. */
  data?: DataAttrs;
  className?: string;
}): React.JSX.Element {
  const gap = 3;
  const total = weeks * 7;
  const valid: number[] = [];
  for (let i = 0; i < total; i++) if (levels[i] != null) valid.push(i);
  const first = valid[0] ?? 0;
  const last = valid[valid.length - 1] ?? 0;
  const [focus, setFocus] = useState<number | null>(null);
  const roving = focus != null && levels[focus] != null ? focus : initialFocus != null && levels[initialFocus] != null ? initialFocus : last;
  const gridRef = useRef<HTMLDivElement | null>(null);
  const { handlers, bubble } = useGridTip();
  const interactive = cellLabel !== undefined;

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };
    let next: number | null = null;
    if (e.key in step) {
      // skip cells outside the range; stay put at either end
      for (let i = roving + step[e.key]; i >= first && i <= last; i += step[e.key]) {
        if (levels[i] != null) {
          next = i;
          break;
        }
      }
      if (next === null) next = roving;
    } else if (e.key === 'Home') next = first;
    else if (e.key === 'End') next = last;
    if (next === null) return;
    e.preventDefault();
    setFocus(next);
    gridRef.current?.querySelector<HTMLElement>(`[data-cell-index="${next}"]`)?.focus();
  };

  return (
    <div className={cn('flex flex-col gap-1', className)} style={{ ['--cell' as string]: `${cell}px` }}>
      <div className="relative ml-[26px] h-4 text-caption-2 text-label-secondary" aria-hidden>
        {months.filter((m, i) => i === months.length - 1 || months[i + 1].col - m.col >= 3).map((m) => (
          <span key={m.col} className="absolute top-0 whitespace-nowrap" style={{ left: m.col * (cell + gap) }}>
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
          {...data}
          ref={gridRef}
          data-calendar
          role={interactive ? 'group' : 'img'}
          aria-label={label}
          onKeyDown={interactive ? onKeyDown : undefined}
          {...(interactive ? handlers : {})}
          className="grid grid-flow-col"
          style={{ gridTemplateRows: `repeat(7, ${cell}px)`, gridAutoColumns: `${cell}px`, gap }}
        >
          {Array.from({ length: total }, (_, i) => {
            const lv = levels[i];
            if (!interactive || lv == null) return <span key={i} aria-hidden={interactive || undefined} className={cn('rounded-[3px]', lv == null ? 'bg-transparent' : INK[lv])} />;
            const name = cellLabel(i);
            return (
              <span
                key={i}
                {...cellData?.(i)}
                role="img"
                aria-label={name}
                data-cell-tip={name}
                data-cell-index={i}
                data-level={lv}
                tabIndex={i === roving ? 0 : -1}
                onFocus={() => setFocus(i)}
                className={cn('rounded-[3px] outline-none focus-visible:shadow-[0_0_0_2px_var(--focus)]', INK[lv])}
              />
            );
          })}
        </div>
      </div>
      {bubble}
    </div>
  );
}

export interface MapCell {
  level: Level;
  href: string;
  /** Full sentence, e.g. "Page 50, 6 mistakes" (the aria-label, and the tip unless `tip` is set). */
  label: string;
  /** A longer tip for sighted users, e.g. "Page 50 · Al-Baqarah · 6 mistakes · Juz 3 begins". */
  tip?: string;
  /** Data hooks on the cell, e.g. `{ 'data-page-cell': '50', 'data-count': '6' }`. */
  data?: DataAttrs;
}

/**
 * The Mistakes map: rows of cells with a leading marker column ("Juz 3"). Every cell is a link and
 * the grid is one tab stop: ←/→ move a cell, ↑/↓ a row, Home/End the row's ends, Ctrl+Home/End the
 * first/last cell. Hover or keyboard focus shows the cell's tip.
 */
export function PageMapGrid({
  rows,
  columns,
  marker = 34,
  label,
  data,
  className,
}: {
  /** `continued`: a row that carries on the one above (the last pages of Juz 30), marked with a hook. */
  rows: { marker: string; continued?: boolean; cells: MapCell[] }[];
  columns: number;
  /** Minimum marker column width in px (34 at 20 columns, 52 at 40); it grows to fit the labels. */
  marker?: number;
  /** Accessible name of the grid, e.g. "Mistakes on each page". */
  label?: string;
  /** Data hooks on the grid (which always carries `data-page-map`). */
  data?: DataAttrs;
  className?: string;
}): React.JSX.Element {
  const flat = rows.flatMap((r) => r.cells);
  const n = flat.length;
  const [focus, setFocus] = useState(0);
  const roving = Math.min(focus, Math.max(0, n - 1));
  const gridRef = useRef<HTMLDivElement | null>(null);
  const { handlers, bubble } = useGridTip();

  const onKeyDown = (e: React.KeyboardEvent) => {
    const col = roving % columns;
    let next: number | null = null;
    if (e.key === 'ArrowLeft') next = roving - 1;
    else if (e.key === 'ArrowRight') next = roving + 1;
    else if (e.key === 'ArrowUp') next = roving - columns;
    else if (e.key === 'ArrowDown') next = roving + columns;
    else if (e.key === 'Home') next = e.ctrlKey || e.metaKey ? 0 : roving - col;
    else if (e.key === 'End') next = e.ctrlKey || e.metaKey ? n - 1 : roving - col + columns - 1;
    if (next === null) return;
    e.preventDefault();
    next = next < 0 || next >= n ? (e.key === 'End' ? n - 1 : roving) : next;
    setFocus(next);
    gridRef.current?.querySelector<HTMLElement>(`[data-cell-index="${next}"]`)?.focus();
  };

  let index = 0;
  return (
    <div
      {...data}
      ref={gridRef}
      data-page-map
      role={label ? 'group' : undefined}
      aria-label={label}
      onKeyDown={onKeyDown}
      {...handlers}
      className={cn('grid items-center gap-[3px]', className)}
      // One grid for every row (rows are `display: contents`), so the marker column is as wide as
      // the widest label ("Juz 30", "Juz 29·30") in any font, never less than `marker`, and the
      // label is never cut (GATE4 D2).
      style={{ gridTemplateColumns: `max-content repeat(${columns}, minmax(0, 1fr))` }}
    >
      {rows.map((r, ri) => (
        <div key={ri} className="contents">
          <span aria-hidden className="col-start-1 pr-1 text-caption-2 whitespace-nowrap text-label-secondary tabular-nums" style={{ minWidth: marker }}>
            {r.continued ? (
              // the row's cells carry on the row above: a hook under its label, indented, so they read
              // as the end of that juz and not as an unlabelled row (GATE4 round 2 polish)
              <CornerDownRight data-map-continued className="ml-2 block size-3 text-label-tertiary" strokeWidth={2.4} />
            ) : (
              r.marker
            )}
          </span>
          {r.cells.map((c) => {
            const i = index++;
            return (
              <Link
                key={c.href}
                {...c.data}
                href={c.href}
                prefetch={false}
                aria-label={c.label}
                data-cell-tip={c.tip ?? c.label}
                data-cell-index={i}
                // `data-level`, not `data-m`: the reader overlay's global `[data-m]` rule would paint the
                // overlay fill over the heat ramp
                data-level={c.level}
                tabIndex={i === roving ? 0 : -1}
                onFocus={() => setFocus(i)}
                className={cn(
                  'focus-ring aspect-square rounded-[3px] outline-none transition-[box-shadow] duration-[var(--dur-fast)] hover:shadow-[0_0_0_1.5px_var(--label-tertiary)]',
                  MISTAKE[c.level],
                )}
              />
            );
          })}
        </div>
      ))}
      {bubble}
    </div>
  );
}
