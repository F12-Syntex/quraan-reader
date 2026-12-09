'use client';

import { addDays, differenceInCalendarDays, format, startOfWeek } from 'date-fns';
import type { DayActivity } from '@/lib/db/derive';

export type Level = 0 | 1 | 2 | 3 | 4;

/** Calendar level from minutes: 0, <10, <25, <45, >=45. Any active day is at least level 1. */
export function dayLevel(d: DayActivity | undefined): Level {
  if (!d || (d.sessions === 0 && d.mistakes === 0)) return 0;
  if (d.sessions === 0) return 1;
  const m = d.minutes;
  return m < 10 ? 1 : m < 25 ? 2 : m < 45 ? 3 : 4;
}

/** Page density level: 0, 1–2, 3–5, 6–10, >10. */
export function pageLevel(n: number): Level {
  return n <= 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : n <= 10 ? 3 : 4;
}

/** Relative level for juz/surah cells (counts are much larger than per page). */
export function relativeLevel(n: number, max: number): Level {
  if (n <= 0 || max <= 0) return 0;
  return Math.min(4, Math.max(1, Math.ceil((n / max) * 4))) as Level;
}

/** Neutral ink ramp for the activity calendar (chart tokens are an ink ramp in both themes). */
export const INK_RAMP: Record<Level, string> = {
  0: 'var(--chart-1)',
  1: 'var(--chart-2)',
  2: 'var(--chart-3)',
  3: 'var(--chart-4)',
  4: 'var(--chart-5)',
};

const MISTAKE_ALPHA: Record<Level, number> = { 0: 0, 1: 30, 2: 50, 3: 72, 4: 94 };

/** The mistake accent at 5 steps; level 0 is a neutral empty cell. */
export function mistakeFill(level: Level): string {
  return level === 0 ? 'var(--chart-1)' : `color-mix(in oklab, var(--mistake) ${MISTAKE_ALPHA[level]}%, transparent)`;
}

export interface CalendarDay {
  key: string; // yyyy-MM-dd (local)
  date: Date;
  future: boolean;
}

/** `weeks` Monday-first week columns ending with the week that contains `today`. */
export function calendarWeeks(today: Date, weeks: number): CalendarDay[][] {
  const lastMonday = startOfWeek(today, { weekStartsOn: 1 });
  const first = addDays(lastMonday, -7 * (weeks - 1));
  const out: CalendarDay[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col: CalendarDay[] = [];
    for (let d = 0; d < 7; d++) {
      const date = addDays(first, w * 7 + d);
      col.push({ key: format(date, 'yyyy-MM-dd'), date, future: differenceInCalendarDays(date, today) > 0 });
    }
    out.push(col);
  }
  return out;
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}
