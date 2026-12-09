/**
 * Offline validation of the generated Quran data (public/data/** + src/lib/quran/meta.json).
 * `validateBuilt` is also used by fetch-data.ts on the in-memory result before anything is written.
 * Prints `OK 114 surahs, 6236 ayahs, 604 pages, 226 slots` or exits 1.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { PageData, QuranMeta, SurahData, VerseKey, WordKey } from "../src/lib/quran/types";
import { stripTajweed } from "../src/lib/quran/tajweed";

export const EXPECTED = { surahs: 114, ayahs: 6236, pages: 604, juzs: 30, surahSlots: 114, basmalaSlots: 112 };

export function linesOnPage(p: number): number {
  return p <= 2 ? 8 : 15;
}

export interface ValidationResult {
  errors: string[];
  ayahs: number;
  slots: number;
  spanning: number;
}

function parseWordKey(k: WordKey): [number, number, number] {
  const [s, a, w] = k.split(":").map(Number);
  return [s, a, w];
}

export function validateBuilt(pages: PageData[], surahs: SurahData[], meta: QuranMeta): ValidationResult {
  const errors: string[] = [];
  const err = (m: string) => {
    if (errors.length < 50) errors.push(m);
  };

  // ---- meta basics
  if (meta.surahs.length !== EXPECTED.surahs) err(`meta.surahs.length ${meta.surahs.length}`);
  meta.surahs.forEach((s, i) => {
    if (s.id !== i + 1) err(`meta.surahs[${i}].id ${s.id}`);
    if (!s.name || !s.nameAr || !s.meaning) err(`surah ${s.id} missing names`);
  });
  if (pages.length !== EXPECTED.pages) err(`pages.length ${pages.length}`);
  if (meta.pages.length !== EXPECTED.pages) err(`meta.pages.length ${meta.pages.length}`);
  if (meta.juzs.length !== EXPECTED.juzs) err(`meta.juzs.length ${meta.juzs.length}`);

  // ---- per page structure; collect global sequence of verses/words
  type VerseAcc = { positions: number[]; endCount: number; endLast: boolean; pages: number[]; tr: string; u: string[] };
  const verses = new Map<VerseKey, VerseAcc>();
  const verseOrder: VerseKey[] = [];
  let surahSlots = 0;
  let basmalaSlots = 0;
  // global ordered sequence of line items to check slot placement
  type Item = { kind: "surah" | "basmala"; s: number; p: number; n: number } | { kind: "text"; first: WordKey; p: number; n: number };
  const items: Item[] = [];

  pages.forEach((pg, idx) => {
    const p = idx + 1;
    if (pg.p !== p) err(`page ${p}: p=${pg.p}`);
    if (pg.words.length === 0) err(`page ${p}: no words`);
    const L = linesOnPage(p);
    if (pg.lines.length !== L) err(`page ${p}: ${pg.lines.length} lines, expected ${L}`);
    let cursor = 0;
    pg.lines.forEach((ln, i) => {
      if (ln.n !== i + 1) err(`page ${p}: line index ${i} has n=${ln.n}`);
      if (ln.t === "text") {
        if (ln.from !== cursor || ln.to <= ln.from) err(`page ${p} line ${ln.n}: range [${ln.from},${ln.to}) cursor ${cursor}`);
        for (let w = ln.from; w < ln.to; w++) {
          if (pg.words[w]?.l !== ln.n) err(`page ${p} line ${ln.n}: word ${w} has l=${pg.words[w]?.l}`);
        }
        cursor = ln.to;
        items.push({ kind: "text", first: pg.words[ln.from]?.k, p, n: ln.n });
      } else {
        if (ln.t === "surah") surahSlots++;
        else basmalaSlots++;
        items.push({ kind: ln.t, s: ln.s, p, n: ln.n });
      }
    });
    if (cursor !== pg.words.length) err(`page ${p}: lines cover ${cursor}/${pg.words.length} words`);

    // verses partition words
    let vcur = 0;
    pg.verses.forEach((v) => {
      if (v.from !== vcur || v.to <= v.from) err(`page ${p} verse ${v.k}: range [${v.from},${v.to}) cursor ${vcur}`);
      vcur = v.to;
      if (!v.tr || !v.tr.trim()) err(`verse ${v.k}: empty translation`);
      if (/<|&[a-z#0-9]+;/i.test(v.tr)) err(`verse ${v.k}: markup left in translation`);
      let acc = verses.get(v.k);
      if (!acc) {
        acc = { positions: [], endCount: 0, endLast: false, pages: [], tr: v.tr, u: [] };
        verses.set(v.k, acc);
        verseOrder.push(v.k);
        if (v.cont) err(`verse ${v.k}: cont on its first page ${p}`);
      } else if (!v.cont) err(`verse ${v.k}: continued on page ${p} without cont`);
      acc.pages.push(p);
      for (let w = v.from; w < v.to; w++) {
        const word = pg.words[w];
        if (!word) continue;
        const [s, a, pos] = parseWordKey(word.k);
        if (`${s}:${a}` !== v.k) err(`page ${p}: word ${word.k} inside verse ${v.k}`);
        if (acc.endLast) err(`verse ${v.k}: word after end marker`);
        acc.positions.push(pos);
        if (word.e) {
          acc.endCount++;
          acc.endLast = true;
        } else acc.u.push(stripTajweed(word.tj));
        if (!word.c || !word.u || !word.i || !word.tj) err(`word ${word.k}: empty c/u/i/tj`);
      }
    });
    if (vcur !== pg.words.length) err(`page ${p}: verses cover ${vcur}/${pg.words.length} words`);
    pg.verses.forEach((v, i) => {
      const isLast = i === pg.verses.length - 1;
      if (v.more && !isLast) err(`page ${p}: more on non-last verse ${v.k}`);
    });
  });

  let spanning = 0;
  for (const [k, acc] of verses) {
    acc.positions.forEach((pos, i) => {
      if (pos !== i + 1) err(`verse ${k}: positions not contiguous (${acc.positions.join(",")})`);
    });
    if (acc.endCount !== 1 || !acc.endLast) err(`verse ${k}: ${acc.endCount} end markers`);
    if (acc.pages.length > 1) spanning++;
    for (let i = 1; i < acc.pages.length; i++) {
      if (acc.pages[i] !== acc.pages[i - 1] + 1) err(`verse ${k}: non-consecutive pages`);
    }
  }
  // more flags: verse continues -> its earlier page entries carry `more`
  pages.forEach((pg, idx) => {
    for (const v of pg.verses) {
      const acc = verses.get(v.k);
      if (!acc) continue;
      const last = acc.pages[acc.pages.length - 1];
      const shouldMore = idx + 1 !== last;
      if (!!v.more !== shouldMore) err(`page ${idx + 1} verse ${v.k}: more flag ${v.more} expected ${shouldMore}`);
    }
  });

  if (verses.size !== EXPECTED.ayahs) err(`distinct verses ${verses.size}`);
  // reading order + per-surah counts
  const perSurah = new Array<number>(EXPECTED.surahs).fill(0);
  let prev: [number, number] = [0, 0];
  for (const k of verseOrder) {
    const [s, a] = k.split(":").map(Number);
    if (!(s > prev[0] ? a === 1 : s === prev[0] && a === prev[1] + 1)) err(`verse order: ${k} after ${prev.join(":")}`);
    prev = [s, a];
    if (s >= 1 && s <= EXPECTED.surahs) perSurah[s - 1]++;
  }
  meta.surahs.forEach((s) => {
    if (perSurah[s.id - 1] !== s.verses) err(`surah ${s.id}: ${perSurah[s.id - 1]} verses, meta says ${s.verses}`);
  });

  // ---- slots
  if (surahSlots !== EXPECTED.surahSlots) err(`surah slots ${surahSlots}`);
  if (basmalaSlots !== EXPECTED.basmalaSlots) err(`basmala slots ${basmalaSlots}`);
  const seenHeader = new Set<number>();
  items.forEach((it, i) => {
    if (it.kind === "text") return;
    const s = it.s;
    const nextItem = items[i + 1];
    if (it.kind === "surah") {
      if (seenHeader.has(s)) err(`duplicate header for surah ${s}`);
      seenHeader.add(s);
      const wantBasmala = meta.surahs[s - 1]?.basmala;
      if (wantBasmala) {
        if (!(nextItem?.kind === "basmala" && nextItem.s === s)) err(`surah ${s}: header not followed by basmala`);
      } else if (!(nextItem?.kind === "text" && nextItem.first === `${s}:1:1`)) err(`surah ${s}: header not followed by 1:1`);
    } else {
      if (!meta.surahs[s - 1]?.basmala) err(`surah ${s}: unexpected basmala`);
      if (!(nextItem?.kind === "text" && nextItem.first === `${s}:1:1`)) err(`basmala ${s}: not followed by ${s}:1:1`);
    }
  });
  if (seenHeader.size !== EXPECTED.surahs) err(`headers for ${seenHeader.size} surahs`);

  // ---- surah files
  if (surahs.length !== EXPECTED.surahs) err(`surah files ${surahs.length}`);
  surahs.forEach((sd, i) => {
    if (sd.s !== i + 1) err(`surah file ${i + 1}: s=${sd.s}`);
    if (sd.verses.length !== meta.surahs[i]?.verses) err(`surah file ${sd.s}: ${sd.verses.length} verses`);
    sd.verses.forEach((v, j) => {
      if (v.k !== `${sd.s}:${j + 1}`) err(`surah file ${sd.s}: verse ${j} key ${v.k}`);
      const acc = verses.get(v.k);
      if (!acc) return err(`surah file verse ${v.k} not in pages`);
      if (v.p !== acc.pages[0]) err(`surah file ${v.k}: p=${v.p}, pages say ${acc.pages[0]}`);
      if (v.tr !== acc.tr) err(`surah file ${v.k}: translation differs`);
      if (v.w.length !== acc.u.length || v.w.some((w, x) => w !== acc.u[x])) err(`surah file ${v.k}: words differ`);
      if (meta.versePage[sd.s - 1]?.[j] !== v.p) err(`versePage ${v.k}`);
      if (meta.verseWords?.[sd.s - 1]?.[j] !== v.w.length) err(`verseWords ${v.k}`);
    });
  });

  // ---- meta pages / surah pages / juzs
  meta.surahs.forEach((s) => {
    const first = verses.get(`${s.id}:1`);
    const last = verses.get(`${s.id}:${s.verses}`);
    if (first && s.page !== first.pages[0]) err(`surah ${s.id}: page ${s.page}`);
    if (last && s.endPage !== last.pages[last.pages.length - 1]) err(`surah ${s.id}: endPage ${s.endPage}`);
  });
  pages.forEach((pg, idx) => {
    const pm = meta.pages[idx];
    if (!pm) return;
    if (pm.first !== pg.verses[0]?.k || pm.last !== pg.verses[pg.verses.length - 1]?.k) err(`meta.pages[${idx}] first/last`);
    if (pm.juz !== pg.juz) err(`meta.pages[${idx}] juz`);
    const ss = [...new Set(pg.verses.map((v) => Number(v.k.split(":")[0])))];
    if (pm.surahs.join(",") !== ss.join(",")) err(`meta.pages[${idx}] surahs`);
    if (pg.juz < 1 || pg.juz > 30 || pg.hizb < 1 || pg.hizb > 60) err(`page ${idx + 1}: juz/hizb ${pg.juz}/${pg.hizb}`);
  });
  meta.juzs.forEach((j, i) => {
    if (j.id !== i + 1) err(`juz ${i}: id ${j.id}`);
    const [s, a] = j.verse.split(":").map(Number);
    if (meta.versePage[s - 1]?.[a - 1] !== j.page) err(`juz ${j.id}: page ${j.page}`);
    if (i > 0 && j.page < meta.juzs[i - 1].page) err(`juz ${j.id}: not ascending`);
  });
  if (meta.juzs[0]?.verse !== "1:1") err(`juz 1 does not start at 1:1`);

  // ---- pinned layout facts
  const p48 = pages[47];
  if (p48 && (p48.verses.length !== 1 || p48.verses[0].k !== "2:282")) err(`page 48 verses: ${p48.verses.map((v) => v.k).join(",")}`);
  const p50 = pages[49];
  if (p50) {
    const [l1, l2] = p50.lines;
    if (!(l1?.t === "surah" && l1.s === 3 && l1.n === 1)) err(`page 50 line 1: ${JSON.stringify(l1)}`);
    if (!(l2?.t === "basmala" && l2.s === 3 && l2.n === 2)) err(`page 50 line 2: ${JSON.stringify(l2)}`);
  }

  return { errors, ayahs: verses.size, slots: surahSlots + basmalaSlots, spanning };
}

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

function main(): void {
  const root = process.cwd();
  let result: ValidationResult;
  let surahCount = 0;
  try {
    const meta = readJson<QuranMeta>(join(root, "src/lib/quran/meta.json"));
    const pages: PageData[] = [];
    for (let p = 1; p <= EXPECTED.pages; p++) pages.push(readJson<PageData>(join(root, `public/data/page/${p}.json`)));
    const surahs: SurahData[] = [];
    for (let s = 1; s <= EXPECTED.surahs; s++) surahs.push(readJson<SurahData>(join(root, `public/data/surah/${s}.json`)));
    surahCount = meta.surahs.length;
    result = validateBuilt(pages, surahs, meta);
  } catch (e) {
    console.error(`FAIL ${String(e)}`);
    process.exit(1);
  }
  if (result.errors.length) {
    for (const e of result.errors) console.error(`FAIL ${e}`);
    process.exit(1);
  }
  console.log(`verses spanning two pages: ${result.spanning}`);
  console.log(`OK ${surahCount} surahs, ${result.ayahs} ayahs, ${EXPECTED.pages} pages, ${result.slots} slots`);
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/validate-data.ts")) main();
