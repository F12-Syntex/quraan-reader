export type VerseKey = `${number}:${number}`;            // "2:255"
export type WordKey = `${number}:${number}:${number}`;   // "2:255:3" (3 = API word `position`)
export type Script = 'uthmani' | 'tajweed' | 'indopak';
export type Layout = 'mushaf' | 'verses';

export interface Word {
  k: WordKey;
  l: number;      // line_number on its page
  c: string;      // code_v2 glyph (used by QPC V2 and Tajweed V4 fonts)
  u: string;      // text_uthmani
  i: string;      // text_indopak
  tj: string;     // text_uthmani_tajweed, raw (<rule class=x>…</rule>)
  t: string;      // word translation (English)
  e?: 1;          // present when char_type_name === 'end' (ayah-number marker)
}
export type PageLine =
  | { n: number; t: 'surah'; s: number }                  // surah header slot
  | { n: number; t: 'basmala'; s: number }                // basmala slot before surah s
  | { n: number; t: 'text'; from: number; to: number };   // words[from, to)
export interface PageVerse {
  k: VerseKey;
  from: number; to: number;   // words[from, to) = this verse's words on this page
  tr: string;                 // full Saheeh International translation, footnote <sup> stripped, plain text
  cont?: 1;                   // verse began on the previous page
  more?: 1;                   // verse continues on the next page
}
export interface PageData {
  p: number; juz: number; hizb: number;   // juz/hizb of the first verse on the page
  lines: PageLine[];          // ascending n, contiguous 1..lines.length (15; pages 1–2 have 8)
  words: Word[];              // page order (line, then position)
  verses: PageVerse[];        // every verse with >= 1 word on this page
}
export interface SurahVerse { k: VerseKey; p: number; w: string[]; tr: string }
// w[i] = Uthmani text of word position i+1 for the Uthmanic Hafs font (text_uthmani_tajweed with its
// rule tags stripped; see stripTajweed), end marker excluded; p = page of the first word
export interface SurahData { s: number; verses: SurahVerse[] }

export interface SurahMeta {
  id: number; name: string; nameAr: string; meaning: string;   // name_simple, name_arabic, translated_name
  verses: number; page: number; endPage: number;
  place: 'makkah' | 'madinah'; basmala: boolean;               // bismillah_pre
}
export interface PageMeta { first: VerseKey; last: VerseKey; juz: number; surahs: number[] }
export interface QuranMeta {
  surahs: SurahMeta[];                                   // 114
  juzs: { id: number; page: number; verse: VerseKey }[]; // 30, first verse of each juz
  pages: PageMeta[];                                     // 604, index = page - 1
  versePage: number[][];                                 // versePage[s-1][a-1] = page of the verse's first word
  verseWords: number[][];                                // verseWords[s-1][a-1] = words in the verse (end marker excluded)
}
