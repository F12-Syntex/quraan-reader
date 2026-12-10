'use client';

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { format } from 'date-fns';
import { CalendarGrid, Legend } from '@/components/system/HeatmapShells';
import { useMediaQuery } from '@/components/system/Sheet';
import type { DayActivity } from '@/lib/db/derive';
import { calendarWeeks, dayLevel, plural, type Level } from './heat';

// The system CalendarGrid's geometry: 3 px gaps and a 26 px weekday column.
const GAP = 3;
const WEEKDAY_COL = 26;

function tipFor(date: Date, d: DayActivity | undefined): string {
  const day = format(date, 'd MMM');
  if (!d || (d.sessions === 0 && d.mistakes === 0)) return `${day} · No activity`;
  return [day, plural(d.sessions, 'session'), `${d.minutes} min`, plural(d.mistakes, 'mistake')].join(' · ');
}

/** "Last 20 weeks · 27 Jul – 10 Dec 2026" (the year on the start only when it differs). */
function rangeLabel(weeks: number, first: Date, today: Date): string {
  const sameYear = first.getFullYear() === today.getFullYear();
  return `Last ${weeks} weeks · ${format(first, sameYear ? 'd MMM' : 'd MMM yyyy')} – ${format(today, 'd MMM yyyy')}`;
}

/**
 * The recitation calendar (F223-F225, LAYOUT_PLAN §3.10). Weeks are columns, Monday first; 53 weeks
 * at 13 px from 1024 px, 30 at 12 px from 768 px, 20 at 11 px on phones, and fewer if the card is
 * narrower still, so the range label always states the weeks actually shown. Month labels sit over
 * the week a month begins in, Mon/Wed/Fri at the left. Drawn by the system `CalendarGrid`: one
 * labelled cell per day (`data-day`, `data-level`), one tab stop with arrow-key roving focus (↑/↓ a
 * day, ←/→ a week, Home/End), and the day's sentence as a tip on hover and keyboard focus.
 */
export function ActivityCalendar({ days, now }: { days: Map<string, DayActivity>; now: number }): React.JSX.Element {
  const desktop = useMediaQuery('(min-width: 1024px)');
  const tablet = useMediaQuery('(min-width: 768px)');
  const target = desktop ? 53 : tablet ? 30 : 20;
  const cell = desktop ? 13 : tablet ? 12 : 11;

  const box = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const fits = width > 0 ? Math.floor((width - WEEKDAY_COL + GAP) / (cell + GAP)) : target;
  const weekCount = Math.max(8, Math.min(target, fits));

  const today = useMemo(() => new Date(now), [now]);
  const weeks = useMemo(() => calendarWeeks(today, weekCount), [today, weekCount]);
  const flat = useMemo(() => weeks.flat(), [weeks]);
  const levels = useMemo(() => flat.map((d): Level | null => (d.future ? null : dayLevel(days.get(d.key)))), [flat, days]);

  // A month's label sits over the week it begins in (the grid drops labels closer than 3 columns).
  const months = useMemo(() => {
    const out: { col: number; label: string }[] = [];
    weeks.forEach((col, w) => {
      const first = col.find((d) => d.date.getDate() === 1);
      if (first && w > 0) out.push({ col: w, label: format(first.date, 'MMM') });
    });
    return out;
  }, [weeks]);

  const label = rangeLabel(weekCount, weeks[0][0].date, today);

  return (
    <section
      aria-labelledby="calendar-title"
      className="corner-continuous rounded-[var(--radius-2xl)] bg-surface p-4 shadow-[0_0_0_0.5px_var(--separator)]"
      data-recitation-card
    >
      <header className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <h2 id="calendar-title" className="text-headline text-label">
          Recitation
        </h2>
        <p className="text-caption-1 text-label-secondary tabular-nums" data-calendar-range>
          {label}
        </p>
      </header>

      <div ref={box} className="min-w-0">
        <CalendarGrid
          levels={levels}
          weeks={weekCount}
          months={months}
          cell={cell}
          label={`${label}. One square per day; use the arrow keys to move between days.`}
          cellLabel={(i) => tipFor(flat[i].date, days.get(flat[i].key))}
          cellData={(i) => ({ 'data-day': flat[i].key })}
          data={{ 'data-weeks': String(weekCount) }}
        />
      </div>

      <div className="mt-3 flex justify-end">
        <Legend scale="ink" />
      </div>
    </section>
  );
}
