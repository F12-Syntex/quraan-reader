'use client';

import { useMemo, useRef, useState } from 'react';
import { format } from 'date-fns';
import type { DayActivity } from '@/lib/db/derive';
import { cn } from '@/lib/utils';
import { calendarWeeks, dayLevel, INK_RAMP, plural, type Level } from './heat';
import { useCellTip } from './useCellTip';

const WEEKS = 53;
const MOBILE_WEEKS = 20;
const HIDDEN_ON_MOBILE = WEEKS - MOBILE_WEEKS; // first 33 columns are hidden under 640px
const WEEKDAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', ''];
const COLS = 'grid-cols-[repeat(20,minmax(0,1fr))] sm:grid-cols-[repeat(53,minmax(0,1fr))]';

function tipFor(date: Date, d: DayActivity | undefined): string {
  const day = format(date, 'd MMM');
  if (!d || (d.sessions === 0 && d.mistakes === 0)) return `${day} · No activity`;
  return [day, plural(d.sessions, 'session'), `${d.minutes} min`, plural(d.mistakes, 'mistake')].join(' · ');
}

/**
 * GitHub-style calendar of daily recitation (adapted from the 21st.dev Activity Heatmap Calendar:
 * week columns, month labels, legend, one shared tooltip, arrow-key day navigation). Monday first,
 * last 53 weeks (20 under 640px), neutral ink ramp by minutes.
 */
export function ActivityCalendar({ days, now }: { days: Map<string, DayActivity>; now: number }): React.JSX.Element {
  const today = useMemo(() => new Date(now), [now]);
  const weeks = useMemo(() => calendarWeeks(today, WEEKS), [today]);
  const flat = useMemo(() => weeks.flat(), [weeks]);
  const todayIndex = flat.findIndex((d) => !d.future && d.key === format(today, 'yyyy-MM-dd'));
  const [focusIndex, setFocusIndex] = useState(todayIndex);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const { handlers, bubble } = useCellTip();

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };
    let next: number | null = null;
    if (e.key in step) next = focusIndex + step[e.key];
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = todayIndex;
    if (next === null) return;
    e.preventDefault();
    next = Math.max(0, Math.min(todayIndex, next));
    const el = gridRef.current?.querySelector<HTMLElement>(`[data-index="${next}"]`);
    if (!el || el.offsetParent === null) return; // hidden column (mobile)
    setFocusIndex(next);
    el.focus();
  };

  const first = weeks[0][0].date;
  const firstMobile = weeks[HIDDEN_ON_MOBILE][0].date;

  return (
    <div className="min-w-0" {...handlers}>
      <div className="flex gap-2">
        {/* weekday labels; the empty top cell lines up with the month row */}
        <div className="grid w-7 shrink-0 grid-rows-[auto_1fr] gap-1.5 text-[10px] leading-none text-muted-foreground" aria-hidden="true">
          <span className="h-3" />
          <div className="grid grid-rows-7 gap-[3px]">
            {WEEKDAY_LABELS.map((l, i) => (
              <span key={i} className="flex items-center">
                {l}
              </span>
            ))}
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className={cn('grid h-3 gap-[3px] text-[10px] leading-3 text-muted-foreground', COLS)} aria-hidden="true">
            {weeks.map((col, w) => {
              const firstOfMonth = col.find((d) => d.date.getDate() === 1);
              const label = firstOfMonth && w > 0 ? format(firstOfMonth.date, 'MMM') : '';
              return (
                <span key={col[0].key} className={cn('overflow-visible whitespace-nowrap', w < HIDDEN_ON_MOBILE && 'max-sm:hidden')}>
                  {label}
                </span>
              );
            })}
          </div>

          <div
            ref={gridRef}
            role="group"
            aria-label="Daily recitation, one square per day. Use the arrow keys to move between days."
            className={cn('mt-1.5 grid grid-flow-col grid-rows-7 gap-[3px]', COLS)}
            onKeyDown={onKeyDown}
            data-calendar
          >
            {flat.map((d, i) => {
              const hidden = Math.floor(i / 7) < HIDDEN_ON_MOBILE;
              if (d.future) return <span key={d.key} aria-hidden="true" className={cn('aspect-square', hidden && 'max-sm:hidden')} />;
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
                  tabIndex={i === focusIndex ? 0 : -1}
                  onFocus={() => setFocusIndex(i)}
                  className={cn(
                    'aspect-square rounded-[2px] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background',
                    hidden && 'max-sm:hidden',
                  )}
                  style={{ backgroundColor: INK_RAMP[level] }}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pl-9 text-[11px] text-muted-foreground">
        <span className="tabular-nums">
          <span className="sm:hidden">{format(firstMobile, 'd MMM')}</span>
          <span className="hidden sm:inline">{format(first, 'MMM yyyy')}</span>
          {' – '}
          {format(today, 'd MMM yyyy')}
        </span>
        <span className="flex items-center gap-1.5" aria-label="Colour shows minutes recited: less to more">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as Level[]).map((l) => (
            <span key={l} className="size-2.5 rounded-[2px]" style={{ backgroundColor: INK_RAMP[l] }} />
          ))}
          <span>More</span>
        </span>
      </div>
      {bubble}
    </div>
  );
}
