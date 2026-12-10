'use client';

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { format } from 'date-fns';
import { Legend } from '@/components/system/HeatmapShells';
import { useMediaQuery } from '@/components/system/Sheet';
import type { DayActivity } from '@/lib/db/derive';
import { cn } from '@/lib/utils';
import { calendarWeeks, dayLevel, INK_FILL, plural, type Level } from './heat';
import { useCellTip } from './useCellTip';

const GAP = 3;
const WEEKDAY_COL = 26;
const WEEKDAYS = ['Mon', '', 'Wed', '', 'Fri', '', ''];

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
 * the week a month begins in, Mon/Wed/Fri at the left. Built on the look of the system
 * `CalendarGrid` shell, but with a cell per day (`data-day`, full-sentence labels, roving focus on the
 * arrow keys and the shared tooltip), which the shell does not carry.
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
  const todayKey = format(today, 'yyyy-MM-dd');
  const todayIndex = flat.findIndex((d) => d.key === todayKey);
  const [focus, setFocus] = useState<string>(todayKey);
  const focusIndex = Math.max(0, flat.findIndex((d) => d.key === focus));
  const rovingIndex = flat[focusIndex]?.future ? todayIndex : focusIndex;
  const gridRef = useRef<HTMLDivElement | null>(null);
  const { handlers, bubble } = useCellTip();

  const months = useMemo(() => {
    const out: { col: number; label: string }[] = [];
    weeks.forEach((col, w) => {
      const first = col.find((d) => d.date.getDate() === 1);
      if (first && w > 0) out.push({ col: w, label: format(first.date, 'MMM') });
    });
    // Drop a label that would collide with the next one (needs 3 columns of room).
    return out.filter((m, i) => i === out.length - 1 || out[i + 1].col - m.col >= 3);
  }, [weeks]);

  const label = rangeLabel(weekCount, weeks[0][0].date, today);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };
    let next: number | null = null;
    if (e.key in step) next = rovingIndex + step[e.key];
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = todayIndex;
    if (next === null) return;
    e.preventDefault();
    next = Math.max(0, Math.min(todayIndex, next));
    setFocus(flat[next].key);
    gridRef.current?.querySelector<HTMLElement>(`[data-index="${next}"]`)?.focus();
  };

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

      <div ref={box} className="min-w-0" {...handlers}>
        <div className="relative h-4 text-caption-2 text-label-secondary" style={{ marginLeft: WEEKDAY_COL }} aria-hidden>
          {months.map((m) => (
            <span key={m.col} className="absolute top-0 whitespace-nowrap" style={{ left: m.col * (cell + GAP) }}>
              {m.label}
            </span>
          ))}
        </div>
        <div className="mt-1 flex">
          <div
            aria-hidden
            className="grid shrink-0 text-caption-2 text-label-secondary"
            style={{ width: WEEKDAY_COL, gridTemplateRows: `repeat(7, ${cell}px)`, rowGap: GAP }}
          >
            {WEEKDAYS.map((d, i) => (
              <span key={i} className="flex items-center leading-none">
                {d}
              </span>
            ))}
          </div>
          <div
            ref={gridRef}
            role="group"
            aria-label={`${label}. One square per day; use the arrow keys to move between days.`}
            onKeyDown={onKeyDown}
            data-calendar
            data-weeks={weekCount}
            className="grid grid-flow-col"
            style={{ gridTemplateRows: `repeat(7, ${cell}px)`, gridAutoColumns: `${cell}px`, gap: GAP }}
          >
            {flat.map((d, i) => {
              if (d.future) return <span key={d.key} aria-hidden="true" />;
              const act = days.get(d.key);
              const level: Level = dayLevel(act);
              const tip = tipFor(d.date, act);
              return (
                <span
                  key={d.key}
                  role="img"
                  aria-label={tip}
                  data-tip={tip}
                  data-index={i}
                  data-day={d.key}
                  data-level={level}
                  tabIndex={i === rovingIndex ? 0 : -1}
                  onFocus={() => setFocus(d.key)}
                  className={cn('rounded-[3px] outline-none focus-visible:shadow-[0_0_0_2px_var(--focus)]', INK_FILL[level])}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-3 flex justify-end">
        <Legend scale="ink" />
      </div>
      {bubble}
    </section>
  );
}
