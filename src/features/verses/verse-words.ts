'use client';

import type { FullVerse } from '@/lib/quran/data';
import { parseWordKey, TOTAL_PAGES } from '@/lib/quran/meta';
import { parseTajweed } from '@/lib/quran/tajweed';
import type { PageData, Word, WordKey } from '@/lib/quran/types';

/**
 * The neighbour page a verse view also draws from: p+1 when the page's last starting verse
 * continues there (`more`), p-1 when no verse starts on p (a covering verse). The Madani data has
 * neither case, but the schema allows it, so glyph fonts must follow each word's own page.
 */
export function neighbourPage(page: number, data: PageData | undefined): number | null {
  if (!data) return null;
  const starts = data.verses.filter((v) => !v.cont);
  if (starts.length === 0) return page > 1 ? page - 1 : null;
  return starts[starts.length - 1].more === 1 && page < TOTAL_PAGES ? page + 1 : null;
}

/** Page of every word in `verses`: words listed on `page` are there, the rest on the neighbour. */
export function wordPages(verses: FullVerse[], page: number, data: PageData, neighbour: number | null): Map<WordKey, number> {
  const here = new Set<WordKey>(data.words.map((w) => w.k));
  const map = new Map<WordKey, number>();
  for (const v of verses) for (const w of v.words) map.set(w.k, here.has(w.k) ? page : (neighbour ?? page));
  return map;
}

const EXTENDED_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

/**
 * IndoPak ayah marker. The Nastaleeq font has empty glyphs for Arabic-Indic digits (U+0660..),
 * so the number is written in Extended Arabic-Indic digits inside ornate parentheses.
 */
export function indopakAyahMarker(k: WordKey): string {
  const n = String(parseWordKey(k).ayah).replace(/\d/g, (d) => EXTENDED_DIGITS[Number(d)]);
  return `﴿${n}﴾`;
}

/**
 * Plain Uthmani text for the Uthmanic Hafs font. `word.u` (text_uthmani) uses code points this
 * font does not shape (U+06DF after waw draws a dotted circle, e.g. 3:7:45), while the tajweed
 * text uses the font's own encoding, so its rule tags are dropped instead.
 */
export function uthmanicText(word: Word): string {
  return parseTajweed(word.tj)
    .map((s) => s.text)
    .join('');
}
