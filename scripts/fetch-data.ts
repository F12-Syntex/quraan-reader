/**
 * Fetches the Quran text from the Quran.com API v4 and writes:
 *   public/data/page/{p}.json   (PageData, grouped by each word's own V2 page_number)
 *   public/data/surah/{s}.json  (SurahData)
 *   src/lib/quran/meta.json     (QuranMeta)
 * Raw responses are cached under .cache/api/ so reruns are offline.
 * Every invariant is checked in memory first; on any failure nothing is written.
 */
import { mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import type {
  PageData,
  PageLine,
  PageMeta,
  PageVerse,
  QuranMeta,
  SurahData,
  SurahMeta,
  VerseKey,
  Word,
  WordKey,
} from "../src/lib/quran/types";
import { EXPECTED, linesOnPage, validateBuilt } from "./validate-data";
import { stripTajweed } from "../src/lib/quran/tajweed";

const API = "https://api.quran.com/api/v4";
const WORD_FIELDS = "text_uthmani,code_v2,line_number,page_number,v2_page,line_v2,text_indopak,text_uthmani_tajweed";
const CACHE = join(process.cwd(), ".cache", "api");
const CONCURRENCY = 6;
const RETRIES = 5;
// Pinned facts from the full sweep (PLAN.md T2). If these fail, the API changed: stop and report.
const EXPECTED_WORD_ROWS = 83665;
const EXPECTED_REQUEST_MISMATCHES = 25;

// ---------- API shapes (only the fields used)
interface ApiWord {
  id: number;
  position: number;
  char_type_name: string;
  text_uthmani: string;
  code_v2: string;
  line_number: number;
  page_number: number;
  v2_page: number;
  line_v2: number;
  text_indopak: string;
  text_uthmani_tajweed: string;
  translation?: { text: string | null } | null;
}
interface ApiVerse {
  id: number;
  verse_number: number;
  verse_key: string;
  hizb_number: number;
  juz_number: number;
  page_number: number;
  translations?: { resource_id: number; text: string }[];
  words: ApiWord[];
}
interface ApiPageResponse {
  verses: ApiVerse[];
  pagination: { next_page: number | null; current_page: number; total_pages: number };
}
interface ApiChapter {
  id: number;
  revelation_place: string;
  bismillah_pre: boolean;
  name_simple: string;
  name_arabic: string;
  verses_count: number;
  translated_name: { name: string };
}

class AssertionError extends Error {}
function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new AssertionError(msg);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function getJson<T>(url: string, cacheFile: string): Promise<T> {
  const path = join(CACHE, cacheFile);
  try {
    return JSON.parse(await readFile(path, "utf8")) as T;
  } catch {
    // not cached
  }
  let lastError: unknown;
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    if (attempt > 0) await sleep(500 * 2 ** (attempt - 1));
    try {
      const res = await fetch(url, { headers: { accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const data = JSON.parse(text) as T;
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, text);
      return data;
    } catch (e) {
      lastError = e;
    }
  }
  throw new Error(`${url}: ${String(lastError)}`);
}

async function fetchRequestPage(n: number): Promise<ApiVerse[]> {
  const out: ApiVerse[] = [];
  let page: number | null = 1;
  while (page !== null) {
    const url =
      `${API}/verses/by_page/${n}?words=true&word_fields=${WORD_FIELDS}&translations=20&per_page=50` +
      (page > 1 ? `&page=${page}` : "");
    const data: ApiPageResponse = await getJson<ApiPageResponse>(url, `by_page/${n}-${page}.json`);
    assert(Array.isArray(data.verses), `by_page/${n}: no verses array`);
    out.push(...data.verses);
    page = data.pagination?.next_page ?? null;
  }
  return out;
}

async function pool<T, R>(items: T[], size: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  let done = 0;
  async function worker(): Promise<void> {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
      done++;
      if (done % 100 === 0) console.log(`  ${done}/${items.length}`);
    }
  }
  await Promise.all(Array.from({ length: size }, worker));
  return results;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
function cleanTranslation(raw: string): string {
  return raw
    .replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] === "#") {
        const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return String.fromCodePoint(code);
      }
      return ENTITIES[e.toLowerCase()] ?? m;
    })
    .replace(/\s+/g, " ")
    .trim();
}

interface FlatWord {
  id: number;
  surah: number;
  ayah: number;
  pos: number;
  page: number;
  line: number;
  word: Word;
}

async function main(): Promise<void> {
  console.log("chapters…");
  const chaptersRes = await getJson<{ chapters: ApiChapter[] }>(`${API}/chapters`, "chapters.json");
  const chapters = chaptersRes.chapters;
  assert(chapters.length === EXPECTED.surahs, `chapters: ${chapters.length}`);

  console.log("verses by page (604 requests)…");
  const pageNumbers = Array.from({ length: EXPECTED.pages }, (_, i) => i + 1);
  const responses = await pool(pageNumbers, CONCURRENCY, fetchRequestPage);

  // ---------- collect, dedupe by word id, place by each word's own page/line
  const verseInfo = new Map<VerseKey, { juz: number; hizb: number; tr: string }>();
  const wordsById = new Map<number, FlatWord>();
  let rows = 0;
  let mismatchedRequests = 0;
  const tajweedClasses = new Map<string, number>();
  responses.forEach((verses, i) => {
    const n = i + 1;
    let mismatch = false;
    for (const v of verses) {
      const vk = v.verse_key as VerseKey;
      const [s, a] = vk.split(":").map(Number);
      assert(v.verse_number === a, `${vk}: verse_number ${v.verse_number}`);
      const tr = v.translations?.find((t) => t.resource_id === 20)?.text ?? "";
      if (!verseInfo.has(vk)) verseInfo.set(vk, { juz: v.juz_number, hizb: v.hizb_number, tr: cleanTranslation(tr) });
      for (const w of v.words) {
        rows++;
        assert(w.char_type_name === "word" || w.char_type_name === "end", `${vk}:${w.position}: char_type_name ${w.char_type_name}`);
        assert(w.page_number === w.v2_page, `${vk}:${w.position}: page_number ${w.page_number} != v2_page ${w.v2_page}`);
        assert(w.line_number === w.line_v2, `${vk}:${w.position}: line_number ${w.line_number} != line_v2 ${w.line_v2}`);
        if (w.page_number !== n) mismatch = true;
        for (const m of w.text_uthmani_tajweed.matchAll(/class=["']?([a-z_0-9-]+)/gi)) {
          tajweedClasses.set(m[1], (tajweedClasses.get(m[1]) ?? 0) + 1);
        }
        const word: Word = {
          k: `${s}:${a}:${w.position}` as WordKey,
          l: w.line_number,
          c: w.code_v2,
          u: w.text_uthmani,
          i: w.text_indopak,
          tj: w.text_uthmani_tajweed,
          t: w.translation?.text ?? "",
        };
        if (w.char_type_name === "end") word.e = 1;
        const prev = wordsById.get(w.id);
        if (prev) {
          assert(prev.word.k === word.k && prev.page === w.page_number, `word id ${w.id} seen twice with different data`);
          continue;
        }
        wordsById.set(w.id, { id: w.id, surah: s, ayah: a, pos: w.position, page: w.page_number, line: w.line_number, word });
      }
    }
    if (mismatch) mismatchedRequests++;
  });

  console.log(`word rows (raw): ${rows}; distinct word ids: ${wordsById.size}; requests whose words sit on another page: ${mismatchedRequests}`);
  assert(wordsById.size === EXPECTED_WORD_ROWS, `distinct words ${wordsById.size}, expected ${EXPECTED_WORD_ROWS}`);
  assert(verseInfo.size === EXPECTED.ayahs, `distinct verses ${verseInfo.size}`);
  assert(
    mismatchedRequests === EXPECTED_REQUEST_MISMATCHES,
    `requests with off-page words: ${mismatchedRequests}, expected ${EXPECTED_REQUEST_MISMATCHES}`,
  );

  // reading order
  const all = [...wordsById.values()].sort((x, y) => x.surah - y.surah || x.ayah - y.ayah || x.pos - y.pos);
  // reading order must be monotone in (page, line)
  for (let i = 1; i < all.length; i++) {
    const a = all[i - 1];
    const b = all[i];
    assert(b.page > a.page || (b.page === a.page && b.line >= a.line), `layout order breaks at ${b.word.k}`);
  }

  // per-surah counts against /chapters
  const versesPerSurah = new Array<number>(EXPECTED.surahs).fill(0);
  for (const vk of verseInfo.keys()) versesPerSurah[Number(vk.split(":")[0]) - 1]++;
  chapters.forEach((c) => assert(versesPerSurah[c.id - 1] === c.verses_count, `surah ${c.id}: ${versesPerSurah[c.id - 1]} verses vs ${c.verses_count}`));

  // ---------- pages: group words
  const pageWords: FlatWord[][] = Array.from({ length: EXPECTED.pages }, () => []);
  for (const fw of all) {
    assert(fw.page >= 1 && fw.page <= EXPECTED.pages, `${fw.word.k}: page ${fw.page}`);
    pageWords[fw.page - 1].push(fw);
  }
  // gaps per page
  const used: Set<number>[] = pageWords.map((ws) => new Set(ws.map((w) => w.line)));
  let pagesTo15 = 0;
  let pagesTo14 = 0;
  pageWords.forEach((ws, i) => {
    const p = i + 1;
    const L = linesOnPage(p);
    assert(ws.length > 0, `page ${p}: no words`);
    const maxLine = Math.max(...ws.map((w) => w.line));
    assert(maxLine <= L && Math.min(...ws.map((w) => w.line)) >= 1, `page ${p}: lines out of 1..${L}`);
    if (p > 2 && maxLine === 15) pagesTo15++;
    if (p > 2 && maxLine === 14) pagesTo14++;
  });
  console.log(`pages using line 15: ${pagesTo15}; ending at line 14: ${pagesTo14}`);
  assert(pagesTo15 === 584 && pagesTo14 === 18, `page line usage ${pagesTo15}/${pagesTo14}, expected 584/18`);

  // slot assignment: walk surahs; the gaps immediately before s:1:1 (possibly at the bottom of the previous page)
  const slotAt = new Map<string, { t: "surah" | "basmala"; s: number }>();
  const key = (p: number, n: number) => `${p}:${n}`;
  const isGap = (p: number, n: number) => p >= 1 && p <= EXPECTED.pages && n >= 1 && n <= linesOnPage(p) && !used[p - 1].has(n);
  const stepBack = (p: number, n: number): [number, number] => (n > 1 ? [p, n - 1] : [p - 1, linesOnPage(p - 1)]);
  let totalGaps = 0;
  pageWords.forEach((_, i) => {
    for (let n = 1; n <= linesOnPage(i + 1); n++) if (isGap(i + 1, n)) totalGaps++;
  });
  for (const c of chapters) {
    const first = all.find((w) => w.surah === c.id && w.ayah === 1 && w.pos === 1);
    assert(first, `surah ${c.id}: no first word`);
    const need = c.bismillah_pre ? 2 : 1;
    const slots: [number, number][] = [];
    let cur: [number, number] = [first.page, first.line];
    for (let k = 0; k < need; k++) {
      cur = stepBack(cur[0], cur[1]);
      assert(isGap(cur[0], cur[1]), `surah ${c.id}: line ${cur[1]} of page ${cur[0]} before its first word is not empty`);
      assert(!slotAt.has(key(cur[0], cur[1])), `surah ${c.id}: slot ${key(cur[0], cur[1])} already assigned`);
      slots.unshift(cur);
    }
    slotAt.set(key(slots[0][0], slots[0][1]), { t: "surah", s: c.id });
    if (need === 2) slotAt.set(key(slots[1][0], slots[1][1]), { t: "basmala", s: c.id });
  }
  assert(slotAt.size === totalGaps, `${totalGaps} empty lines but ${slotAt.size} slots assigned`);
  assert(totalGaps === EXPECTED.surahSlots + EXPECTED.basmalaSlots, `empty lines ${totalGaps}`);

  // ---------- build page files
  const firstPageOfVerse = new Map<VerseKey, number>();
  const lastPageOfVerse = new Map<VerseKey, number>();
  for (const fw of all) {
    const vk = `${fw.surah}:${fw.ayah}` as VerseKey;
    if (!firstPageOfVerse.has(vk)) firstPageOfVerse.set(vk, fw.page);
    lastPageOfVerse.set(vk, fw.page);
  }
  let spanning = 0;
  for (const [vk, p] of firstPageOfVerse) if (lastPageOfVerse.get(vk) !== p) spanning++;
  console.log(`verses spanning two pages: ${spanning}`);
  assert(spanning === 0, `${spanning} verses span two pages (expected 0 in the Madani layout)`);

  const pages: PageData[] = pageWords.map((ws, i) => {
    const p = i + 1;
    const sorted = [...ws].sort((x, y) => x.line - y.line || x.surah - y.surah || x.ayah - y.ayah || x.pos - y.pos);
    const words = sorted.map((w) => w.word);
    const lines: PageLine[] = [];
    let cursor = 0;
    for (let n = 1; n <= linesOnPage(p); n++) {
      const slot = slotAt.get(key(p, n));
      if (slot) {
        lines.push({ n, t: slot.t, s: slot.s });
        continue;
      }
      const from = cursor;
      while (cursor < sorted.length && sorted[cursor].line === n) cursor++;
      assert(cursor > from, `page ${p} line ${n}: neither words nor slot`);
      lines.push({ n, t: "text", from, to: cursor });
    }
    assert(cursor === sorted.length, `page ${p}: ${sorted.length - cursor} words unplaced`);
    const verses: PageVerse[] = [];
    sorted.forEach((w, idx) => {
      const vk = `${w.surah}:${w.ayah}` as VerseKey;
      const last = verses[verses.length - 1];
      if (last && last.k === vk) {
        assert(last.to === idx, `page ${p}: verse ${vk} words not contiguous`);
        last.to = idx + 1;
        return;
      }
      const info = verseInfo.get(vk);
      assert(info, `${vk}: no verse info`);
      const pv: PageVerse = { k: vk, from: idx, to: idx + 1, tr: info.tr };
      if (firstPageOfVerse.get(vk) !== p) pv.cont = 1;
      if (lastPageOfVerse.get(vk) !== p) pv.more = 1;
      verses.push(pv);
    });
    const firstInfo = verseInfo.get(verses[0].k);
    assert(firstInfo, `page ${p}: no first verse info`);
    return { p, juz: firstInfo.juz, hizb: firstInfo.hizb, lines, words, verses };
  });

  // ---------- surah files
  const surahs: SurahData[] = chapters.map((c) => ({ s: c.id, verses: [] }));
  for (const fw of all) {
    if (fw.pos !== 1) continue;
    const vk = `${fw.surah}:${fw.ayah}` as VerseKey;
    const info = verseInfo.get(vk);
    assert(info, `${vk}: no info`);
    surahs[fw.surah - 1].verses.push({ k: vk, p: fw.page, w: [], tr: info.tr });
  }
  for (const fw of all) {
    if (fw.word.e) continue;
    const sv = surahs[fw.surah - 1].verses[fw.ayah - 1];
    assert(sv && sv.k === `${fw.surah}:${fw.ayah}`, `${fw.word.k}: surah verse missing`);
    sv.w.push(stripTajweed(fw.word.tj)); // Uthmanic Hafs encoding (see stripTajweed)
  }

  // ---------- meta
  const surahMeta: SurahMeta[] = chapters.map((c) => {
    const place = c.revelation_place.toLowerCase();
    assert(place === "makkah" || place === "madinah", `surah ${c.id}: place ${c.revelation_place}`);
    const firstP = firstPageOfVerse.get(`${c.id}:1` as VerseKey);
    const lastP = lastPageOfVerse.get(`${c.id}:${c.verses_count}` as VerseKey);
    assert(firstP && lastP, `surah ${c.id}: pages`);
    return {
      id: c.id,
      name: c.name_simple,
      nameAr: c.name_arabic,
      meaning: c.translated_name.name,
      verses: c.verses_count,
      page: firstP,
      endPage: lastP,
      place,
      basmala: c.bismillah_pre,
    };
  });
  const juzs: QuranMeta["juzs"] = [];
  const orderedVerseKeys = [...firstPageOfVerse.keys()];
  for (const vk of orderedVerseKeys) {
    const info = verseInfo.get(vk);
    assert(info, `${vk}: info`);
    if (!juzs.some((j) => j.id === info.juz)) juzs.push({ id: info.juz, page: firstPageOfVerse.get(vk) ?? 0, verse: vk });
  }
  const pageMeta: PageMeta[] = pages.map((pg) => ({
    first: pg.verses[0].k,
    last: pg.verses[pg.verses.length - 1].k,
    juz: pg.juz,
    surahs: [...new Set(pg.verses.map((v) => Number(v.k.split(":")[0])))],
  }));
  const versePage: number[][] = surahs.map((sd) => sd.verses.map((v) => v.p));
  const verseWords: number[][] = surahs.map((sd) => sd.verses.map((v) => v.w.length));
  const meta: QuranMeta = { surahs: surahMeta, juzs, pages: pageMeta, versePage, verseWords };

  // ---------- full validation of the built result, then write
  const result = validateBuilt(pages, surahs, meta);
  if (result.errors.length) {
    for (const e of result.errors) console.error(`FAIL ${e}`);
    throw new AssertionError("validation failed; nothing written");
  }

  console.log(
    `tajweed rule classes: ${[...tajweedClasses.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `${k}(${v})`)
      .join(" ")}`,
  );

  const root = process.cwd();
  await rm(join(root, "public/data"), { recursive: true, force: true });
  await mkdir(join(root, "public/data/page"), { recursive: true });
  await mkdir(join(root, "public/data/surah"), { recursive: true });
  await Promise.all(pages.map((pg) => writeFile(join(root, `public/data/page/${pg.p}.json`), JSON.stringify(pg))));
  await Promise.all(surahs.map((sd) => writeFile(join(root, `public/data/surah/${sd.s}.json`), JSON.stringify(sd))));
  await writeFile(join(root, "src/lib/quran/meta.json"), JSON.stringify(meta));
  console.log(`OK ${surahMeta.length} surahs, ${result.ayahs} ayahs, ${pages.length} pages, ${result.slots} slots — written`);
}

main().catch((e) => {
  console.error(e instanceof AssertionError ? `ASSERTION FAILED: ${e.message}` : e);
  process.exit(1);
});
