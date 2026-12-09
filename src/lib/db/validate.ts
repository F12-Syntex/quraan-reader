import { format, isValid, parseISO } from 'date-fns';
import { isVerseKey, pageOfVerse, pagesOfJuz, parseWordKey, SURAHS, TOTAL_PAGES, wordsInVerse } from '@/lib/quran/meta';
import type { VerseKey, WordKey } from '@/lib/quran/types';
import type { MistakeEvent, Session, SessionRange } from './schema';

/** Local calendar day of an epoch-ms timestamp ('yyyy-MM-dd'). Never UTC. */
export function dayKey(at: number): string {
  return format(at, 'yyyy-MM-dd');
}

export const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** True for a real calendar day written 'yyyy-MM-dd' (2026-02-30 and 2026-00-10 are not). */
export function isCalendarDay(v: unknown): v is string {
  if (typeof v !== 'string' || !DAY_RE.test(v)) return false;
  const d = parseISO(v);
  return isValid(d) && format(d, 'yyyy-MM-dd') === v;
}

/** Earliest timestamp a row may carry (the app did not exist before this). */
export const MIN_TIME = Date.UTC(2000, 0, 1);
const DAY_MS = 24 * 60 * 60 * 1000;

/** A timestamp a screen can format: finite, not before 2000, not more than a day ahead of `now`. */
export function isSaneTime(v: unknown, now: number = Date.now()): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= MIN_TIME && v <= now + DAY_MS;
}

/** A timestamp `new Date()` can represent (|v| <= 8.64e15); anything else makes date-fns throw. */
export function isDateTime(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 8.64e15;
}

export function isInt(v: unknown, min: number, max: number): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
}

export function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

export function isPage(v: unknown): v is number {
  return isInt(v, 1, TOTAL_PAGES);
}

/** "s:a:w" where s:a is a real verse and w >= 1. */
export function isWordKey(k: unknown): k is WordKey {
  if (typeof k !== 'string') return false;
  const m = /^(\d{1,3}):(\d{1,3}):(\d{1,3})$/.exec(k);
  if (!m) return false;
  return isVerseKey(`${m[1]}:${m[2]}`) && Number(m[3]) >= 1;
}

/** A word key that names a real word of the Quran (not beyond its verse, not the ayah-end marker). */
export function isRealWordKey(k: unknown): k is WordKey {
  if (!isWordKey(k)) return false;
  const { surah, ayah, word } = parseWordKey(k);
  return word <= wordsInVerse(`${surah}:${ayah}` as VerseKey);
}

/** The Madani page a word is on (no verse spans two pages in this data; scripts/validate-data.ts). */
export function pageOfWord(k: WordKey): number {
  const { surah, ayah } = parseWordKey(k);
  return pageOfVerse(`${surah}:${ayah}` as VerseKey);
}

/**
 * Rows already stored are read through these, so one bad row (an old import, a hand-edited
 * database) can never crash a screen: rows whose fields could not be formatted or placed are left
 * out of what is shown. Nothing is deleted. Deliberately looser than import validation (a row
 * written while the device clock was wrong is still shown).
 */
export function isSaneEvent(e: MistakeEvent): boolean {
  return (
    !!e &&
    typeof e.id === 'string' &&
    isRealWordKey(e.wordKey) &&
    isPage(e.page) &&
    isDateTime(e.at) &&
    isCalendarDay(e.day) &&
    (e.sessionId === null || typeof e.sessionId === 'string')
  );
}

export function isSaneSession(s: Session): boolean {
  return (
    !!s &&
    typeof s.id === 'string' &&
    isDateTime(s.startedAt) &&
    isDateTime(s.lastActiveAt) &&
    (s.endedAt === null || isDateTime(s.endedAt)) &&
    isCalendarDay(s.day) &&
    Array.isArray(s.pages) &&
    s.pages.every(isPage) &&
    (s.range === null || isSessionRange(s.range))
  );
}

export function saneEvents(rows: MistakeEvent[]): MistakeEvent[] {
  return rows.every(isSaneEvent) ? rows : rows.filter(isSaneEvent);
}

export function saneSessions(rows: Session[]): Session[] {
  return rows.every(isSaneSession) ? rows : rows.filter(isSaneSession);
}

export function isSessionRange(r: unknown): r is SessionRange {
  if (!r || typeof r !== 'object') return false;
  const o = r as Record<string, unknown>;
  switch (o.kind) {
    case 'surah':
      return isInt(o.surah, 1, SURAHS.length);
    case 'juz':
      return isInt(o.juz, 1, 30);
    case 'pages':
      return isPage(o.from) && isPage(o.to) && (o.from as number) <= (o.to as number);
    default:
      return false;
  }
}

/** Normalises a range to only its known fields (drops foreign keys). */
export function cleanRange(r: SessionRange): SessionRange {
  switch (r.kind) {
    case 'surah':
      return { kind: 'surah', surah: r.surah };
    case 'juz':
      return { kind: 'juz', juz: r.juz };
    case 'pages':
      return { kind: 'pages', from: r.from, to: r.to };
  }
}

/** First page of a session range (for navigation after starting). */
export function firstPageOfRange(r: SessionRange): number {
  switch (r.kind) {
    case 'surah':
      return SURAHS[r.surah - 1].page;
    case 'juz':
      return pagesOfJuz(r.juz).from;
    case 'pages':
      return r.from;
  }
}
