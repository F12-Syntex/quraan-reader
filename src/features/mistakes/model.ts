'use client';

import { differenceInCalendarDays, formatDistanceStrict } from 'date-fns';
import type { WordStat } from '@/lib/db/derive';
import { JUZS, parseVerseKey } from '@/lib/quran/meta';
import type { WordKey } from '@/lib/quran/types';

export type SortKey = 'repeated' | 'recent';
export type Chip = 'all' | 'recurring' | 'week';

export interface Filters {
  sort: SortKey;
  chip: Chip;
  surah: number | null;
  juz: number | null;
}

export interface Group {
  surah: number;
  rows: WordStat[];
  count: number; // events in the group
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Juz of a verse (exact, from each juz's first verse), not of its page. */
export function juzOfVerse(surah: number, ayah: number): number {
  let juz = 1;
  for (const j of JUZS) {
    const v = parseVerseKey(j.verse);
    if (v.surah < surah || (v.surah === surah && v.ayah <= ayah)) juz = j.id;
    else break;
  }
  return juz;
}

function compare(sort: SortKey): (a: WordStat, b: WordStat) => number {
  return sort === 'repeated'
    ? (a, b) => b.count - a.count || b.lastAt - a.lastAt || a.ayah - b.ayah || a.word - b.word
    : (a, b) => b.lastAt - a.lastAt || b.count - a.count || a.ayah - b.ayah || a.word - b.word;
}

/** Filter, sort and group word stats by surah. Groups are ordered by their best row. */
export function buildGroups(stats: Map<WordKey, WordStat>, f: Filters, now: number): Group[] {
  const cmp = compare(f.sort);
  const bySurah = new Map<number, WordStat[]>();
  for (const s of stats.values()) {
    if (f.chip === 'recurring' && s.count < 2) continue;
    if (f.chip === 'week' && now - s.lastAt > WEEK_MS) continue;
    if (f.surah !== null && s.surah !== f.surah) continue;
    if (f.juz !== null && juzOfVerse(s.surah, s.ayah) !== f.juz) continue;
    let rows = bySurah.get(s.surah);
    if (!rows) bySurah.set(s.surah, (rows = []));
    rows.push(s);
  }
  const groups: Group[] = [];
  for (const [surah, rows] of bySurah) {
    rows.sort(cmp);
    groups.push({ surah, rows, count: rows.reduce((n, r) => n + r.count, 0) });
  }
  groups.sort((a, b) => cmp(a.rows[0], b.rows[0]) || a.surah - b.surah);
  return groups;
}

/** "last today" | "last yesterday" | "last 3 days ago" | "last 2 months ago". */
export function lastSeen(at: number, now: number): string {
  const days = differenceInCalendarDays(now, at);
  if (days <= 0) return 'last today';
  if (days === 1) return 'last yesterday';
  if (days < 30) return `last ${days} days ago`;
  return `last ${formatDistanceStrict(at, now, { addSuffix: true })}`;
}

/** The marked word with one word of context each side (from the surah file's `w` array). */
export function wordInContext(w: string[] | undefined, word: number): { before?: string; word?: string; after?: string } {
  if (!w) return {};
  return { before: w[word - 2], word: w[word - 1], after: w[word] };
}
