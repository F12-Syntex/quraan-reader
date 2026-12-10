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

/** The calendar's ink ramp as classes (DESIGN_SYSTEM §1): a quiet fill for an empty day, then
 * --chart-2..5. The same swatches as the system `Legend scale="ink"`. */
export const INK_FILL: Record<Level, string> = {
  0: 'bg-fill-tertiary',
  1: 'bg-chart-2',
  2: 'bg-chart-3',
  3: 'bg-chart-4',
  4: 'bg-chart-5',
};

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
