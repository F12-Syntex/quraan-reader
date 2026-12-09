import { format } from 'date-fns';
import { isVerseKey, pagesOfJuz, SURAHS, TOTAL_PAGES } from '@/lib/quran/meta';
import type { WordKey } from '@/lib/quran/types';
import type { SessionRange } from './schema';

/** Local calendar day of an epoch-ms timestamp ('yyyy-MM-dd'). Never UTC. */
export function dayKey(at: number): string {
  return format(at, 'yyyy-MM-dd');
}

export const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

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
