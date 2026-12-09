import { addDays, format, parseISO } from 'date-fns';
import { isVerseKey, juzOfVerse, SURAHS, TOTAL_PAGES } from '@/lib/quran/meta';
import type { VerseKey, WordKey } from '@/lib/quran/types';
import type { MistakeEvent, Session } from './schema';

const DAY_MS = 24 * 60 * 60 * 1000;
const STALE_MS = 60 * DAY_MS;

export interface WordStat {
  wordKey: WordKey; verseKey: VerseKey; surah: number; ayah: number; word: number; page: number;
  count: number; firstAt: number; lastAt: number; sessions: number; level: 1 | 2 | 3 | 4;
}

/** count 1 -> 1, 2 -> 2, 3..4 -> 3, >=5 -> 4; minus 1 (floor 1) when lastAt is > 60 days before now. */
export function intensityLevel(count: number, lastAt: number, now: number): 1 | 2 | 3 | 4 {
  let level = count >= 5 ? 4 : count >= 3 ? 3 : count >= 2 ? 2 : 1;
  if (now - lastAt > STALE_MS) level = Math.max(1, level - 1);
  return level as 1 | 2 | 3 | 4;
}

/** `sessions` = number of distinct sessions the word was marked in (null-session marks excluded). */
export function aggregateByWord(events: MistakeEvent[], now: number): Map<WordKey, WordStat> {
  const acc = new Map<WordKey, WordStat & { sessionIds: Set<string> }>();
  for (const e of events) {
    let s = acc.get(e.wordKey);
    if (!s) {
      s = {
        wordKey: e.wordKey, verseKey: e.verseKey, surah: e.surah, ayah: e.ayah, word: e.word, page: e.page,
        count: 0, firstAt: e.at, lastAt: e.at, sessions: 0, level: 1, sessionIds: new Set(),
      };
      acc.set(e.wordKey, s);
    }
    s.count++;
    if (e.at < s.firstAt) s.firstAt = e.at;
    if (e.at > s.lastAt) s.lastAt = e.at;
    if (e.sessionId !== null) s.sessionIds.add(e.sessionId);
  }
  const out = new Map<WordKey, WordStat>();
  for (const [k, s] of acc) {
    const { sessionIds, ...stat } = s;
    stat.sessions = sessionIds.size;
    stat.level = intensityLevel(stat.count, stat.lastAt, now);
    out.set(k, stat);
  }
  return out;
}

export interface DayActivity { day: string; sessions: number; minutes: number; mistakes: number }

/** Minutes of a session: (endedAt ?? now) - startedAt; an active session is capped at lastActiveAt. */
export function sessionMinutes(s: Session, now: number): number {
  const end = s.endedAt ?? Math.min(now, s.lastActiveAt);
  return Math.max(0, Math.round((end - s.startedAt) / 60000));
}

/** Shorter than this, with no marks, a finished session is an accidental Start → Finish. */
export const TRIVIAL_SESSION_MS = 30 * 1000;

/** A finished session with no marks that lasted under 30 s: not recitation, not activity. */
export function isTrivialSession(s: Session, mistakeCount: number): boolean {
  return s.endedAt !== null && mistakeCount === 0 && s.endedAt - s.startedAt < TRIVIAL_SESSION_MS;
}

/**
 * Activity per local day. A session counts on its start day; accidental sessions
 * (isTrivialSession) do not count. A day is "active" if it has >= 1 session OR >= 1 mistake event
 * (see isActiveDay).
 */
export function dailyActivity(sessions: Session[], events: MistakeEvent[], now: number): Map<string, DayActivity> {
  const days = new Map<string, DayActivity>();
  const get = (day: string) => {
    let d = days.get(day);
    if (!d) days.set(day, (d = { day, sessions: 0, minutes: 0, mistakes: 0 }));
    return d;
  };
  const marks = new Map<string, number>();
  for (const e of events) if (e.sessionId !== null) marks.set(e.sessionId, (marks.get(e.sessionId) ?? 0) + 1);
  for (const s of sessions) {
    if (isTrivialSession(s, marks.get(s.id) ?? 0)) continue;
    const d = get(s.day);
    d.sessions++;
    d.minutes += sessionMinutes(s, now);
  }
  for (const e of events) get(e.day).mistakes++;
  return days;
}

export function isActiveDay(d: DayActivity | undefined): boolean {
  return !!d && (d.sessions > 0 || d.mistakes > 0);
}

export interface Totals { current: number; longest: number; activeDays: number; sessions: number; minutes: number; mistakes: number; words: number }

function shiftDay(day: string, delta: number): string {
  return format(addDays(parseISO(day), delta), 'yyyy-MM-dd');
}

/** Current streak counts back from today; if today is inactive it counts back from yesterday. */
export function totals(activity: Map<string, DayActivity>, stats: Map<WordKey, WordStat>, today: string): Totals {
  let sessions = 0;
  let minutes = 0;
  let mistakes = 0;
  const active: string[] = [];
  for (const d of activity.values()) {
    sessions += d.sessions;
    minutes += d.minutes;
    mistakes += d.mistakes;
    if (isActiveDay(d)) active.push(d.day);
  }
  active.sort();

  let longest = 0;
  let run = 0;
  for (let i = 0; i < active.length; i++) {
    run = i > 0 && shiftDay(active[i - 1], 1) === active[i] ? run + 1 : 1;
    longest = Math.max(longest, run);
  }

  const activeSet = new Set(active);
  let cursor = activeSet.has(today) ? today : shiftDay(today, -1);
  let current = 0;
  while (activeSet.has(cursor)) {
    current++;
    cursor = shiftDay(cursor, -1);
  }

  return { current, longest, activeDays: active.length, sessions, minutes, mistakes, words: stats.size };
}

/** Events per page; length 604, index = page - 1. */
export function pageDensity(events: MistakeEvent[]): number[] {
  const out = new Array<number>(TOTAL_PAGES).fill(0);
  for (const e of events) if (e.page >= 1 && e.page <= TOTAL_PAGES) out[e.page - 1]++;
  return out;
}

/** Events per surah; length 114. */
export function surahCounts(events: MistakeEvent[]): number[] {
  const out = new Array<number>(SURAHS.length).fill(0);
  for (const e of events) if (e.surah >= 1 && e.surah <= SURAHS.length) out[e.surah - 1]++;
  return out;
}

function verseOfWordKey(k: unknown): VerseKey | null {
  if (typeof k !== 'string') return null;
  const vk = k.split(':').slice(0, 2).join(':');
  return isVerseKey(vk) ? vk : null;
}

/** Events per juz (by the event's verse, like the Mistakes juz filter); length 30. */
export function juzCounts(events: MistakeEvent[]): number[] {
  const out = new Array<number>(30).fill(0);
  const memo = new Map<string, number>();
  for (const e of events) {
    // defensive: a row without a usable verseKey falls back to its word key; anything else is skipped
    const vk = typeof e.verseKey === 'string' && isVerseKey(e.verseKey) ? e.verseKey : verseOfWordKey(e.wordKey);
    if (!vk) continue;
    let j = memo.get(vk);
    if (j === undefined) memo.set(vk, (j = juzOfVerse(vk)));
    if (j >= 1 && j <= 30) out[j - 1]++;
  }
  return out;
}
