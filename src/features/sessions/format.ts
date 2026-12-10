'use client';

import { differenceInCalendarDays, differenceInCalendarYears, format } from 'date-fns';
import type { Session } from '@/lib/db/schema';
import { SURAHS } from '@/lib/quran/meta';

/** "Al-Kahf" | "Juz 30" | "Pages 50–52" | null for an unscoped session. */
export function rangeText(s: Pick<Session, 'range'>): string | null {
  const r = s.range;
  if (!r) return null;
  if (r.kind === 'surah') return SURAHS[r.surah - 1]?.name ?? `Surah ${r.surah}`;
  if (r.kind === 'juz') return `Juz ${r.juz}`;
  return r.from === r.to ? `Page ${r.from}` : `Pages ${r.from}–${r.to}`;
}

/** Title of a session: its label, else its range, else "Free recitation". */
export function sessionTitle(s: Pick<Session, 'range' | 'label'>): string {
  return s.label?.trim() || rangeText(s) || 'Free recitation';
}

export function formatMinutes(min: number): string {
  if (min < 1) return '< 1 min';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** "Today" | "Yesterday" | "Tue 8 Dec" (never longer than "Wed 28 May", so the list's date column fits it). */
export function dayLabel(at: number, now: number): string {
  const d = differenceInCalendarDays(now, at);
  if (d === 0) return 'Today';
  if (d === 1) return 'Yesterday';
  return format(at, 'EEE d MMM');
}

/** The line under the day: "20:38", or "2025 · 20:38" for a session from another year. */
export function timeLabel(at: number, now: number): string {
  return format(at, differenceInCalendarYears(now, at) === 0 ? 'HH:mm' : 'yyyy · HH:mm');
}

/** Runs of consecutive pages: [50,51,52,60] -> [{50, 52}, {60, 60}]. */
export function pageRuns(pages: number[]): { from: number; to: number }[] {
  const out: { from: number; to: number }[] = [];
  let i = 0;
  while (i < pages.length) {
    let j = i;
    while (j + 1 < pages.length && pages[j + 1] === pages[j] + 1) j++;
    out.push({ from: pages[i], to: pages[j] });
    i = j + 1;
  }
  return out;
}
