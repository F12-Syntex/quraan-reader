import type { PageMeta, QuranMeta, SurahMeta, VerseKey, WordKey } from './types';
import raw from './meta.json';

const META = raw as unknown as QuranMeta;

export const TOTAL_PAGES = 604;
export const SURAHS: SurahMeta[] = META.surahs;
export const JUZS: QuranMeta['juzs'] = META.juzs;
export const PAGES: PageMeta[] = META.pages;

/**
 * Mushaf lines that are centred instead of justified (glyph modes only, never IndoPak).
 * Verified against quran.com `src/components/Verse/pageUtils.ts` and in Chromium (see
 * src/lib/fonts/NOTES.md §4). Pages 1–2 are fully centred.
 */
export const CENTERED_LINES: Record<number, number[] | 'all'> = {
  1: 'all',
  2: 'all',
  255: [2],
  528: [9],
  534: [6],
  545: [6],
  586: [1],
  593: [2],
  594: [5],
  600: [10],
  602: [5, 15],
  603: [10, 15],
  604: [4, 9, 14, 15],
};

export function parseWordKey(k: WordKey): { surah: number; ayah: number; word: number } {
  const [surah, ayah, word] = k.split(':').map(Number);
  return { surah, ayah, word };
}

export function parseVerseKey(k: VerseKey): { surah: number; ayah: number } {
  const [surah, ayah] = k.split(':').map(Number);
  return { surah, ayah };
}

export function verseKeyOf(k: WordKey): VerseKey {
  const { surah, ayah } = parseWordKey(k);
  return `${surah}:${ayah}`;
}

/** True for "s:a" with s in 1..114 and a in 1..verses(s). */
export function isVerseKey(s: string): s is VerseKey {
  const m = /^(\d{1,3}):(\d{1,3})$/.exec(s);
  if (!m) return false;
  const surah = Number(m[1]);
  const ayah = Number(m[2]);
  const meta = SURAHS[surah - 1];
  return surah >= 1 && !!meta && ayah >= 1 && ayah <= meta.verses;
}

/** Madani page of the verse's first word. Throws RangeError for an unknown verse. */
export function pageOfVerse(k: VerseKey): number {
  const { surah, ayah } = parseVerseKey(k);
  const p = META.versePage[surah - 1]?.[ayah - 1];
  if (p === undefined) throw new RangeError(`Unknown verse ${k}`);
  return p;
}

function clampPage(p: number): number {
  return Math.min(TOTAL_PAGES, Math.max(1, Math.trunc(p) || 1));
}

/** Juz of the first verse on the page. */
export function juzOfPage(p: number): number {
  return PAGES[clampPage(p) - 1].juz;
}

/** Surahs with at least one word on the page, ascending. */
export function surahsOfPage(p: number): number[] {
  return PAGES[clampPage(p) - 1].surahs;
}

/** Inclusive page range of a juz (a page shared by two juz belongs to both ranges). */
export function pagesOfJuz(juz: number): { from: number; to: number } {
  const j = JUZS[juz - 1];
  if (!j) throw new RangeError(`Unknown juz ${juz}`);
  const next = JUZS[juz];
  if (!next) return { from: j.page, to: TOTAL_PAGES };
  const startsPage = PAGES[next.page - 1].first === next.verse;
  return { from: j.page, to: startsPage ? next.page - 1 : next.page };
}

/** Words in the verse, ayah-end marker excluded; 0 for an unknown verse. */
export function wordsInVerse(k: VerseKey): number {
  if (!isVerseKey(k)) return 0;
  const { surah, ayah } = parseVerseKey(k);
  return META.verseWords[surah - 1]?.[ayah - 1] ?? 0;
}

function verseOrdinal(k: VerseKey): number {
  const { surah, ayah } = parseVerseKey(k);
  return surah * 1000 + ayah;
}

/** Juz the verse belongs to (by the juz start verses, so a juz that starts mid-page is exact). */
export function juzOfVerse(k: VerseKey): number {
  const o = verseOrdinal(k);
  let juz = 1;
  for (const j of JUZS) {
    if (verseOrdinal(j.verse) <= o) juz = j.id;
    else break;
  }
  return juz;
}

export function compareWordKeys(a: WordKey, b: WordKey): number {
  const x = parseWordKey(a);
  const y = parseWordKey(b);
  return x.surah - y.surah || x.ayah - y.ayah || x.word - y.word;
}
