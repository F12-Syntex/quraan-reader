# Hifz Reader Implementation Plan

**Goal:** A calm, client-side Quran reader for memorisation: exact Madani mushaf pages and a
verse-by-verse view, one-tap word-level mistake marking inside sessions, and heatmaps/lists
derived from an append-only mistake log.

**Architecture:** Next.js static export. Quran text is pre-fetched into `public/data`, fonts are
self-hosted in `public/fonts`. Mistakes and sessions live in IndexedDB (Dexie); everything shown
(counts, intensity, heatmaps, streaks) is derived. Renderers are dumb: they wrap each word in the
shared `WordToken`; all tap behaviour lives in one delegated interaction layer.

**Spec:** `docs/superpowers/specs/2026-12-09-hifz-reader-design.md`. **Stack/commands/pitfalls:** `STACK.md`.

## Global constraints

- Counts that must hold: 114 surahs, 6236 ayahs, 604 pages, 30 juz. Translation id 20.
- Never show glyph text in a fallback font. Never lose mistake history. Marking = one tap.
- Mistake identity = `surah:ayah:word`. Events are append-only; undo deletes the event.
- One accent colour (`--mistake`); warm paper light theme; near-black dark theme; lots of whitespace.
- No AI, audio, accounts, server DB, or sync.
- Tiers: `implementer` = strongest coding agent; `worker` = mid tier; `scaffold` = mechanical.
- **Ownership rule:** a task edits only the files it owns. In Phase 2, `package.json`, lockfile,
  `next.config.ts`, `src/app/**`, `src/lib/**`, `src/components/**`, `scripts/**`,
  `public/data/**`, `public/fonts/**` are frozen. If a contract is wrong or missing, do not edit
  it: work around it inside your own folder and report it under `CONTRACT-ISSUE:` in your handback.
- **Parallel execution (Phase 2):** preferred = one git worktree per task
  (`git worktree add ../qr-<id> -b phase2/<id>` then `npm ci`); files are disjoint so merges are
  trivial. Fallback = one tree with the per-task `NEXT_DIST_DIR`/port below (`next dev` only — never set
  `NEXT_DIST_DIR` for `next build`: under `output: 'export'` it renames the export folder). Either way, Phase 2
  tasks do **not** run `npm run build`; their gate is typecheck + lint + smoke screenshot.

| Task | Port | NEXT_DIST_DIR |
|---|---|---|
| T7 | 3101 | .next-t7 |
| T8 | 3102 | .next-t8 |
| T9 | 3103 | .next-t9 |
| T10 | 3104 | .next-t10 |
| T11 | 3105 | .next-t11 |

## Review focus (conditions most likely to bite; each is pinned in the task named)

1. Page-long verses and page edges (2:282 fills page 48; pages 1–2 have 8 lines; surah header at a page bottom with its basmala on the next page) — data (T2), views (T7, T8).
2. Import of a backup that overlaps existing data, or of a malformed/foreign JSON file — T4.
3. A session left open overnight, or the tab closed mid-session — T4 `reconcileActiveSession`.
4. Browser without COLRv1 (iOS Safari) with Tajweed selected — T5 detection, T7 fallback.
5. Slow font/data load or a failed fetch on a page turn — T7/T8 skeleton + retry, never garbage glyphs.

---

# Phase 1 — foundation (serial, ONE implementer, T1→T6 in order)

At the end of Phase 1 every path named below exists, `npm run build` passes, and the app runs
with placeholder feature components.

## T1 — Scaffold
- **Tier:** scaffold · **Risk:** low · **Depends on:** — · **Status:** done
- **Owns:** `package.json`, lockfile, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`,
  `vitest.config.ts`, `.gitignore`, `components.json`, `src/components/ui/**`, `src/lib/utils.ts`.
- **Spec:** ESLint must ignore `**/*.cjs` (Playwright check scripts use `require`). Follow `STACK.md` exactly (scaffold command, `next.config.ts` edits, pinned
  versions, shadcn init with neutral base colour + CSS variables, the full shadcn component
  list, all scripts from the Commands section). `.gitignore` adds `.next*`, `out`,
  `.screenshots`. ESLint ignores `public/**`, `out/**`, `.next*/**`, `**/*.cjs`, `.cache/**`. `.gitignore` also adds `.cache`. Delete the generated
  `AGENTS.md`, `README.md` boilerplate and default page content.
- **Accept:** `npm run typecheck && npm run lint && npm run build` exit 0; `ls out/index.html`.

## T2 — Quran data + fonts
- **Tier:** implementer · **Risk:** medium · **Depends on:** T1 · **Status:** done
- **Owns:** `scripts/fetch-data.ts`, `scripts/validate-data.ts`, `scripts/fetch-fonts.ts`,
  `public/data/**`, `public/fonts/**`, `src/lib/quran/types.ts`, `src/lib/quran/meta.json`.

**Types — `src/lib/quran/types.ts` (exact):**

```ts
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
// w[i] = text_uthmani of word position i+1 (end marker excluded); p = page of the first word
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
}
```

**`scripts/fetch-data.ts`:** for `n` = 1..604 GET
`https://api.quran.com/api/v4/verses/by_page/{n}?words=true&word_fields=text_uthmani,code_v2,line_number,page_number,v2_page,line_v2,text_indopak,text_uthmani_tajweed&translations=20&per_page=50`
(concurrency 6, 5 retries with exponential backoff, follow `pagination.next_page`), plus
`https://api.quran.com/api/v4/chapters`.

**Verified on the full 604-page sweep (2026-12-09) — the script asserts each of these:**
- The `by_page/{n}` *request* paginates by the older V1 layout; each word's `page_number` /
  `line_number` are the V2 layout (equal to `v2_page` / `line_v2`) that the V2 and V4 fonts need.
  On 25 requests (e.g. n=121 returns 5:77, whose words are on page 120) they differ. So: collect
  all words from all responses, **dedupe by word `id`**, and place every word by its own
  `page_number`/`line_number`. Never trust the request number.
- 83,665 word rows in total; `char_type_name` is only `word` or `end`; 6236 verses; no verse has
  words on two pages (the `cont`/`more` flags stay in the schema as a guard only).
- Placed this way: 584 pages use lines up to 15, 18 pages end at line 14 (line 15 is the next
  surah's header), pages 1–2 have 8 lines; there are exactly 226 empty lines = 114 headers +
  112 basmalas, each run sitting immediately before a surah's first word.
If an assertion fails because the API changed, stop and report; do not loosen it silently.
Raw responses are cached under `.cache/api/` (git-ignored) so reruns are offline. Build:
- `public/data/page/{p}.json` (`PageData`), grouping **by each word's `page_number`**.
- `public/data/surah/{s}.json` (`SurahData`).
- `src/lib/quran/meta.json` (`QuranMeta`).
- JSON is minified. Every `char_type_name` must be `word` or `end`, else abort.
- **Line slots:** for each page, lines 1..15 (pages 1–2: 1..8) with no words are "gaps". Walk
  surahs in order; the gap lines immediately before the first word of `s:1` (they may sit at
  the bottom of the previous page) are assigned, in order, `surah` then `basmala` (basmala only
  when `bismillah_pre`). Abort unless every gap is assigned and totals are 114 `surah` + 112
  `basmala` slots.
- Validation before writing (abort on failure, write nothing): 114 surahs; 6236 distinct
  `verse_key`s; per-surah verse counts equal `/chapters`; 604 pages each with ≥ 1 word; word
  positions per verse contiguous from 1 with exactly one trailing `end`; every word has
  non-empty `c`, `u`, `i`, `tj`; every verse has a non-empty translation.

**`scripts/validate-data.ts`:** re-checks the same invariants from the written files (offline),
prints `OK 114 surahs, 6236 ayahs, 604 pages, 226 slots`, exits 1 otherwise.

**`scripts/fetch-fonts.ts`:** from `https://verses.quran.foundation` (concurrency 8, retries,
skip files already valid, verify `wOF2` magic bytes and size > 5 KB):

| Source path | Destination |
|---|---|
| `/fonts/quran/hafs/v2/woff2/p{N}.woff2` | `public/fonts/qpc-v2/p{N}.woff2` (604) |
| `/fonts/quran/hafs/v4/colrv1/woff2/p{N}.woff2` | `public/fonts/tajweed-v4/p{N}.woff2` (604) |
| `/fonts/quran/hafs/uthmanic_hafs/UthmanicHafs1Ver18.woff2` | `public/fonts/uthmanic-hafs/UthmanicHafs1Ver18.woff2` |
| `/fonts/quran/hafs/nastaleeq/indopak/indopak-nastaleeq-waqf-lazim-v4.2.1.woff2` | `public/fonts/indopak/indopak-nastaleeq-waqf-lazim-v4.2.1.woff2` |
| `/fonts/quran/surah-names/v1/sura_names.woff2` | `public/fonts/surah-names/sura_names.woff2` |

**Discoveries to make and record in `src/lib/fonts/NOTES.md`** (read
`raw.githubusercontent.com/quran/quran.com-frontend-next/master/...`):
1. Confirm in Chromium that V4 renders the same `code_v2` codepoints as V2 (screenshot page 1 and 50).
2. How quran.com handles V4 ink colour in dark mode (`font-palette` / `@font-palette-values`);
   give the exact CSS for T5. quran.com avoids COLRv1 in Firefox dark mode (it serves an OT-SVG
   build we do not host); here that case uses `tajweed-css`.
3. How the surah-name font is addressed (quran.com renders the zero-padded id, e.g. `001`, in
   font `surahnames`; confirm and note any prefix/suffix ligature).
4. The list of centre-aligned mushaf lines (pages 1–2 fully; expected extra lines:
   `255:[2] 528:[9] 534:[6] 545:[6] 586:[1] 593:[2] 594:[5] 600:[10] 602:[5,15] 603:[10,15]
   604:[4,9,14,15]` — verify against the quran.com source and export the verified map as
   `CENTERED_LINES` in T3's `meta.ts`).

- **Accept:** `npm run data:validate` prints the OK line; `ls public/fonts/qpc-v2 | wc -l` = 604;
  `ls public/fonts/tajweed-v4 | wc -l` = 604; `du -sh public` < 80 MB; page 48 holds exactly one verse (`2:282`);
  the script prints how many verses span two pages (expected 0 in the Madani layout — the
  `cont`/`more` fields are a guard, and consumers must still honour them); `public/data/page/50.json` line 1 is
  `{n:1,t:'surah',s:3}` and line 2 is the basmala slot.

## T3 — Quran library (meta, loaders, tajweed parser, navigation)
- **Tier:** implementer · **Risk:** low · **Depends on:** T2 · **Status:** done
- **Owns:** `src/lib/quran/meta.ts`, `src/lib/quran/data.ts`, `src/lib/quran/tajweed.ts`,
  `src/lib/quran/*.test.ts`, `src/lib/nav.ts`.

```ts
// meta.ts
export const TOTAL_PAGES = 604;
export const SURAHS: SurahMeta[]; export const JUZS: QuranMeta['juzs']; export const PAGES: PageMeta[];
export const CENTERED_LINES: Record<number, number[] | 'all'>;
export function parseWordKey(k: WordKey): { surah: number; ayah: number; word: number };
export function parseVerseKey(k: VerseKey): { surah: number; ayah: number };
export function verseKeyOf(k: WordKey): VerseKey;
export function isVerseKey(s: string): s is VerseKey;      // also range-checks against SURAHS
export function pageOfVerse(k: VerseKey): number;
export function juzOfPage(p: number): number;
export function surahsOfPage(p: number): number[];
export function pagesOfJuz(juz: number): { from: number; to: number };
export function compareWordKeys(a: WordKey, b: WordKey): number;

// data.ts  (fetch + in-memory LRU of 12 pages / 6 surahs; dedupes in-flight requests)
export function fetchPage(p: number): Promise<PageData>;
export function fetchSurah(s: number): Promise<SurahData>;
export function prefetchPage(p: number): void;
export type Loadable<T> = { data?: T; error?: Error; loading: boolean; retry(): void };
export function usePage(p: number): Loadable<PageData>;
export function useSurah(s: number): Loadable<SurahData>;
export interface FullVerse { k: VerseKey; words: Word[]; tr: string }   // complete verse, incl. end marker
export function usePageVerses(p: number): Loadable<FullVerse[]>;
// Verses whose first word is on page p (loading p+1 to complete a `more` verse). If none start
// on p, returns the verse covering p. Never returns an empty array on success.

// tajweed.ts
export interface TajweedSegment { text: string; rule?: string }
export function parseTajweed(raw: string): TajweedSegment[];   // handles unquoted class, nested-free input, plain text

// nav.ts
export type ReaderTarget = { page: number } | { verse: VerseKey; word?: number };
export function readerHref(t: ReaderTarget): string;           // "/?p=50" | "/?v=2:255" | "/?v=2:255&w=3"
export interface ReaderLocation {
  page: number;                                             // resolved: ?p, else pageOfVerse(?v), else settings.lastPage
  focus: { verseKey: VerseKey; word?: number } | null;      // from ?v/&w
  goToPage(p: number): void;                                // clamps 1..604, router.replace(readerHref, {scroll:false}), saves lastPage
  next(): void; prev(): void;
}
export function useReaderLocation(): ReaderLocation;        // must be called under <Suspense>
```

- **Tests (Vitest):** `parseTajweed('<rule class=ham_wasl>ٱ</rule>للَّهِ')` → 2 segments, first
  `rule: 'ham_wasl'`; `pageOfVerse('2:255') === 42`; `pageOfVerse('114:6') === 604`;
  `readerHref({verse:'2:255',word:3}) === '/?v=2:255&w=3'`; `isVerseKey('115:1') === false`;
  `pagesOfJuz(30).to === 604`.
- **Accept:** `npm test` green; `npm run typecheck`.

## T4 — Persistence: Dexie schema, actions, derived selectors, backup
- **Tier:** implementer · **Risk:** HIGH (persistence, delete, import, migration) · **Depends on:** T3 · **Status:** done
- **Owns:** `src/lib/db/**`.

```ts
// schema.ts — DB name 'hifz-reader'
export interface MistakeEvent {
  id: string;                       // crypto.randomUUID()
  wordKey: WordKey; verseKey: VerseKey;
  surah: number; ayah: number; word: number;   // parsed from wordKey
  page: number;                     // Madani page of the word (constant; convenience for heatmaps)
  sessionId: string | null;         // null = marked outside a session
  at: number;                       // epoch ms
  day: string;                      // local 'yyyy-MM-dd' of `at`
  note?: string; type?: string;
  charStart?: number; charEnd?: number;        // reserved for letter-level; unused in v1
}
export type SessionRange =
  | { kind: 'surah'; surah: number } | { kind: 'juz'; juz: number }
  | { kind: 'pages'; from: number; to: number };
export interface Session {
  id: string; startedAt: number; endedAt: number | null;   // null = active (at most one)
  lastActiveAt: number; day: string;                       // day = local day of startedAt
  range: SessionRange | null; label?: string;
  pages: number[];                                         // distinct pages viewed, ascending
}
// version(1).stores({
//   mistakes: 'id, wordKey, verseKey, sessionId, at, day, page, surah',
//   sessions: 'id, startedAt, endedAt, day',
//   kv: 'key' })
export const db: HifzDB;
```

```ts
// actions.ts — every multi-row write in one 'rw' transaction
export function markMistake(i: { wordKey: WordKey; page: number; sessionId?: string | null; note?: string; type?: string; at?: number }): Promise<MistakeEvent>;
export function undoMistake(id: string): Promise<void>;
export function toggleSessionMistake(wordKey: WordKey, page: number, sessionId: string): Promise<{ action: 'added' | 'removed'; event: MistakeEvent }>;
//   if this session already has an event for wordKey -> delete the latest one ('removed'), else add.
//   T16: replaced by addSessionMistake (every tap adds; returns {event, count}) and
//   removeLatestSessionMistake(wordKey, sessionId) for the live mark list.
export function markRange(words: { wordKey: WordKey; page: number }[], sessionId: string | null): Promise<MistakeEvent[]>;
//   adds one event per word not already marked in this session; returns only the added events.
//   T16 (lead decision): adds one event per word every time, already-marked words included;
//   the returned events are one Undo batch ("Marked N words · Undo").
export function deleteMistakes(ids: string[]): Promise<void>;
export function removeWordMistakes(wordKey: WordKey): Promise<number>;        // all events of a word; returns count
export function startSession(i?: { range?: SessionRange | null; label?: string }): Promise<Session>;  // finishes any active session first
export function finishSession(id: string, endedAt?: number): Promise<void>;
export function touchSession(id: string, page?: number): Promise<void>;       // lastActiveAt = now; add page
export function renameSession(id: string, label: string): Promise<void>;
export function deleteSession(id: string, opts: { deleteMistakes: boolean }): Promise<void>;
//   deleteMistakes=false (default in UI): events are KEPT with sessionId set to null.
export function reconcileActiveSession(now?: number): Promise<void>;
//   active session idle > 30 min -> finish it with endedAt = lastActiveAt. Called once on app start.
export function requestPersistence(): Promise<boolean>;   // navigator.storage.persist(), memoised in kv
```

```ts
// derive.ts — pure, unit-tested
export interface WordStat { wordKey: WordKey; verseKey: VerseKey; surah: number; ayah: number; word: number; page: number;
  count: number; firstAt: number; lastAt: number; sessions: number; level: 1 | 2 | 3 | 4 }
export function intensityLevel(count: number, lastAt: number, now: number): 1 | 2 | 3 | 4;
//   count 1 -> 1, 2 -> 2, 3..4 -> 3, >=5 -> 4; minus 1 (floor 1) when lastAt is > 60 days before now.
export function aggregateByWord(events: MistakeEvent[], now: number): Map<WordKey, WordStat>;
export interface DayActivity { day: string; sessions: number; minutes: number; mistakes: number }
export function dailyActivity(sessions: Session[], events: MistakeEvent[], now: number): Map<string, DayActivity>;
//   a session counts on its start day; minutes = round((endedAt ?? now) - startedAt), capped at lastActiveAt for active ones.
//   A day is "active" if it has >= 1 session OR >= 1 mistake event.
export interface Totals { current: number; longest: number; activeDays: number; sessions: number; minutes: number; mistakes: number; words: number }
export function totals(activity: Map<string, DayActivity>, stats: Map<WordKey, WordStat>, today: string): Totals;
//   current streak counts back from today; if today is inactive it counts back from yesterday.
export function pageDensity(events: MistakeEvent[]): number[];   // length 604, events per page
export function surahCounts(events: MistakeEvent[]): number[];   // length 114
export function juzCounts(events: MistakeEvent[]): number[];     // length 30 (via juzOfPage)

// hooks.tsx — useLiveQuery wrappers; `undefined` = still loading
export function MistakeStatsProvider(p: { children: React.ReactNode }): React.JSX.Element;  // one live query over all events
export function useWordStats(): Map<WordKey, WordStat> | undefined;
export function useWordStat(k: WordKey): WordStat | undefined;
export function useActiveSession(): Session | null | undefined;
export function useSessionWordKeys(sessionId: string | null | undefined): Set<WordKey>;   // words marked in that session
export function useSessions(): (Session & { mistakeCount: number })[] | undefined;        // newest first
export function useSession(id: string): (Session & { mistakes: MistakeEvent[] }) | null | undefined;
export function useMistakeEvents(): MistakeEvent[] | undefined;                           // newest first
export function useActivity(): { days: Map<string, DayActivity>; totals: Totals } | undefined;
export function useDensity(): { pages: number[]; surahs: number[]; juzs: number[] } | undefined;

// backup.ts
export interface BackupFile { app: 'hifz-reader'; version: 1; exportedAt: number; sessions: Session[]; mistakes: MistakeEvent[] }
export class BackupError extends Error {}
export function exportBackup(): Promise<BackupFile>;
export function downloadBackup(): Promise<void>;                 // file name hifz-backup-YYYY-MM-DD.json
export function parseBackup(text: string): BackupFile;           // throws BackupError; validates every row (keys via isVerseKey, numbers finite, ids strings)
export function importBackup(file: BackupFile): Promise<{ sessionsAdded: number; mistakesAdded: number; skipped: number }>;
//   MERGE ONLY: rows whose id already exists are skipped, never overwritten; nothing is ever deleted.
//   An imported session with endedAt === null is stored with endedAt = lastActiveAt. Single transaction.

// devtools.ts — attaches window.__hifz = { db, actions, seedDemo, clearAll } (used by smoke + reviewers)
//   seedDemo(): deterministic (seeded PRNG) ~45 sessions over the last 90 days, ~400 events across
//   pages 1-60 and 582-604 with repeats on ~40 words, including >= 12 events on page 50.
```

- **Tests (Vitest + fake-indexeddb), required:**
  - `toggleSessionMistake` twice → 0 events; same word in two sessions → count 2, `sessions` 2.
    (T16: now `addSessionMistake` twice → 2 events, count 2; `removeLatestSessionMistake` removes one.)
  - `markRange` skips words already marked in the session; whole range is atomic. (T16: no longer skips; every word gets one more mark.)
  - `deleteSession(id,{deleteMistakes:false})` keeps events with `sessionId === null`;
    `{deleteMistakes:true}` removes exactly that session's events.
  - `startSession` while one is active → previous has `endedAt` set; exactly one active.
  - `reconcileActiveSession`: idle 31 min → finished at `lastActiveAt`; idle 5 min → untouched.
  - `importBackup` twice with the same file → second run adds 0; existing rows unchanged;
    `parseBackup('{}')`, non-JSON, wrong `app`, row with `wordKey: '115:1:1'` all throw `BackupError`.
  - export → `clearAll` → import round-trips to deep-equal data.
  - `intensityLevel` table; `totals` streak cases (gap day, today inactive, empty).
  - Migration guard: a test opens v1, writes rows, reopens with the current schema, rows intact
    (keeps passing when a v2 is added later).
- **Accept:** `npm test` green (all cases above present); `npm run typecheck`.

## T5 — Fonts, stores, design tokens, shared Quran components
- **Tier:** implementer · **Risk:** medium · **Depends on:** T2 (NOTES.md), T3 · **Status:** done
- **Owns:** `src/lib/fonts/**`, `src/lib/store/**`, `src/app/globals.css`, `src/components/quran/**`.

```ts
// lib/fonts/page-fonts.ts
export type RenderMode = 'qpc' | 'tajweed-colr' | 'tajweed-css' | 'indopak';
export function supportsColrV1(): boolean;                         // memoised; false during SSR
export function useRenderMode(): RenderMode;                       // from settings.script + supportsColrV1()
//   tajweed -> 'tajweed-colr' only if COLRv1 is supported AND NOT (Firefox with resolved dark theme); else 'tajweed-css'
export function pageFontFamily(page: number, mode: 'qpc' | 'tajweed-colr'): string;   // 'p50-v2' | 'p50-v4'
export function loadPageFont(page: number, mode: 'qpc' | 'tajweed-colr'): Promise<void>;  // cached per family
export type FontStatus = 'loading' | 'ready' | 'error';
export function usePageFont(page: number, mode: RenderMode): FontStatus;
//   glyph modes: loads the page font and preloads page±1. Text modes: awaits document.fonts.load
//   for 'UthmanicHafs' / 'IndoPak' and returns 'ready'.

// lib/store/settings.ts — zustand persist, key 'hifz-settings', version 1 (with migrate fn)
export interface Settings {
  script: Script;                 // default 'uthmani'
  layout: Layout;                 // default 'mushaf'
  fontScale: number;              // 0.8..1.6 step 0.1, default 1
  showTranslation: boolean;       // default true  (verse view)
  showWordByWord: boolean;        // default false (verse view)
  mistakeOverlay: 'off' | 'subtle' | 'full';   // default 'full'
  lastPage: number;               // default 1
}
export const useSettings: UseBoundStore<StoreApi<Settings & { set<K extends keyof Settings>(k: K, v: Settings[K]): void }>>;

// lib/store/ui.ts — not persisted
export interface UiState {
  ayahSheet: VerseKey | null; openAyah(k: VerseKey): void; closeAyah(): void;
  settingsOpen: boolean; setSettingsOpen(v: boolean): void;
  jumpOpen: boolean; setJumpOpen(v: boolean): void;
  startSessionOpen: boolean; setStartSessionOpen(v: boolean): void;
  rangeAnchor: WordKey | null; setRangeAnchor(k: WordKey | null): void;
}
export const useUi: UseBoundStore<StoreApi<UiState>>;
```

**`globals.css`:** shadcn variables remapped to the palette below, static `@font-face` for
`UthmanicHafs`, `IndoPak`, `SurahNames` (`font-display: block`), Tailwind theme colours `paper`,
`ink`, `mistake`, tajweed rule colours (`.tj-<rule>` classes, light + dark values taken from
quran.com), V4 dark-mode palette CSS from NOTES.md, and the mistake overlay rules.

| Token | Light | Dark |
|---|---|---|
| `--background` (paper) | `#f7f3ea` | `#0b0b0c` |
| `--foreground` (ink) | `#1f1b16` | `#ece8df` |
| `--muted-foreground` | `#8a8274` | `#8b877e` |
| `--border` | `#e6dfd0` | `#232326` |
| `--card` / sheet surface | `#fbf8f1` | `#141416` |
| `--mistake` | `#c8472d` | `#e8674c` |

Overlay CSS contract (attributes set by `WordToken`):
`[data-m="1|2|3|4"]` → background `color-mix(in oklab, var(--mistake) 14% | 26% | 40% | 56%, transparent)`,
radius 0.3em. Under `[data-overlay="subtle"]` (set on the reader root) the tint is replaced by a
2 px underline dot row in `--mistake` at the same alphas. `[data-s]` (marked in the active
session) → solid 1.5 px `--mistake` outline in addition, always visible. `[data-anchor]` → dashed
outline (range start). `[data-focus]` → 1.6 s pulse ring (jump target). Glyph COLR text keeps
its own colours; only the box behind it is tinted.

```tsx
// components/quran/WordToken.tsx — the ONLY element renderers use for a word
export interface WordTokenProps { word: Word; page: number; className?: string; children: React.ReactNode }
export function WordToken(p: WordTokenProps): React.JSX.Element;
// <span data-word-key data-verse-key data-page [data-end] [data-m] [data-s] [data-anchor]> children </span>
// data-m from useWordStat(level) unless settings.mistakeOverlay === 'off' or word.e;
// data-s from the active session's word set (context provided by ReaderScreen);
// no event handlers (delegation lives in WordInteractionLayer). React.memo.

// components/quran/SurahName.tsx      export function SurahName(p: { id: number; className?: string }): React.JSX.Element   // surah-names font
// components/quran/TajweedText.tsx    export function TajweedText(p: { raw: string }): React.JSX.Element                    // parseTajweed -> <span class="tj-…">
// components/quran/PageSkeleton.tsx   export function PageSkeleton(p: { lines?: number }): React.JSX.Element                // quiet pulsing bars
// components/quran/ReaderError.tsx    export function ReaderError(p: { onRetry(): void }): React.JSX.Element
```

- **Accept:** `npm run typecheck && npm run lint`; a temporary Playwright check (not committed)
  shows `loadPageFont(50,'qpc')` resolves and `document.fonts.check("20px p50-v2")` is true.

## T6 — App shell, routes, placeholders, smoke script
- **Tier:** implementer · **Risk:** low · **Depends on:** T4, T5 · **Status:** done
- **Owns:** `src/app/**` (except `globals.css`), `src/components/shell/**`, `scripts/smoke.cjs`,
  the **initial placeholder** version of every Phase 2 entry file listed below, and a minimal
  valid placeholder `public/manifest.webmanifest` (name + `start_url` only; T11 replaces it) so no
  route logs a 404.

**Routes** (each `page.tsx` = `<Suspense><ClientOnly><Screen/></ClientOnly></Suspense>`):
`/` → `ReaderScreen` (shell) · `/progress` → `ProgressScreen` · `/mistakes` → `MistakesScreen` ·
`/sessions` → `SessionsScreen` (list, or detail when `?id=` is present).

**`layout.tsx`:** `<html lang="en" suppressHydrationWarning>`, metadata (title "Hifz Reader",
`manifest: '/manifest.webmanifest'`, theme-color for both schemes, viewport `viewport-fit=cover`),
`Providers` (next-themes, `MistakeStatsProvider`, sonner `Toaster`, runs
`reconcileActiveSession()` once and imports `devtools`), then global overlays:
`<SettingsSheet/> <JumpPalette/> <StartSessionDialog/> <PwaRegister/>`.

**`AppHeader`** (all routes; 48 px, transparent over paper, hairline on scroll): left = nav
dropdown (Reader, Progress, Mistakes, Sessions); centre (reader only) = `SurahName` + "Juz N ·
Page N" as a button that opens the jump palette; right = layout toggle (mushaf/verses icon
buttons), "Aa" (opens settings), search icon with `⌘K` hint on desktop.

**`ReaderScreen`:** reads `useReaderLocation()` and settings; renders
```tsx
<main data-overlay={mistakeOverlay} data-layout={layout} data-script={script}>
  <ActiveSessionWords>            {/* context for WordToken data-s */}
    <WordInteractionLayer>
      {layout === 'mushaf' ? <MushafView page={page}/> : <VerseView page={page}/>}
    </WordInteractionLayer>
  </ActiveSessionWords>
  <PageNav/>                      {/* prev/next chevrons + page number; ArrowLeft = next, ArrowRight = prev; horizontal swipe on touch */}
  <SessionBar/> <AyahSheet/>
</main>
```
It also: calls `touchSession(active.id, page)` on page change while a session is active; applies
the focus pulse — when `location.focus` is set, waits (MutationObserver, ≤ 4 s) for
`[data-word-key="s:a:w"]` or the first `[data-verse-key="s:a"]`, `scrollIntoView({block:'center'})`,
sets `data-focus` for 1.6 s.

**Phase 2 entry files (placeholders now; signatures are frozen):**

| File | Export | Phase 2 owner |
|---|---|---|
| `src/features/mushaf/MushafView.tsx` | `MushafView({ page }: { page: number })` | T7 |
| `src/features/verses/VerseView.tsx` | `VerseView({ page }: { page: number })` | T8 |
| `src/features/verses/AyahSheet.tsx` | `AyahSheet()` — driven by `useUi().ayahSheet` | T8 |
| `src/features/memorise/WordInteractionLayer.tsx` | `WordInteractionLayer({ children })` | T9 |
| `src/features/memorise/SessionBar.tsx` | `SessionBar()` | T9 |
| `src/features/memorise/StartSessionDialog.tsx` | `StartSessionDialog()` — driven by `useUi().startSessionOpen` | T9 |
| `src/features/progress/ProgressScreen.tsx` | `ProgressScreen()` | T10 |
| `src/features/mistakes/MistakesScreen.tsx` | `MistakesScreen()` | T10 |
| `src/features/sessions/SessionsScreen.tsx` | `SessionsScreen()` | T10 |
| `src/features/settings/SettingsSheet.tsx` | `SettingsSheet()` — driven by `useUi().settingsOpen` | T11 |
| `src/features/jump/JumpPalette.tsx` | `JumpPalette()` — driven by `useUi().jumpOpen` | T11 |
| `src/features/pwa/PwaRegister.tsx` | `PwaRegister()` | T11 |

Placeholders: `MushafView`/`VerseView` render the page's words as plain `u` text in Uthmanic
Hafs through `WordToken` and set `data-reader-ready="true"` (so the shell and smoke script work
end to end); screens render a title and `data-screen-ready="true"`; the rest render `null`.

**Ready contract (kept by Phase 2):** reader views set `data-reader-ready="true"` on their root
only when data **and** font are ready; screens set `data-screen-ready="true"` when their live
queries have resolved.

**`scripts/smoke.cjs`:** as specified in `STACK.md`.

- **Accept:** `npm run typecheck && npm run lint && npm test && npm run build` all exit 0;
  with `npm run dev` running, `node scripts/smoke.cjs --route "/?p=50" --seed --name p1-reader`
  and `--route /progress --name p1-progress` exit 0 and write PNGs; `/?v=2:255&w=3` lands on page
  42 with one `[data-focus]` element; pressing ArrowLeft changes the URL to `?p=43`.
  Commit; tag `phase1-done`.

---

# Phase 2 — features (parallel; 5 workstreams, disjoint files)

All depend on `phase1-done`. Shared rules: replace the placeholder(s) in your folder, add any
private files next to them, keep export names/props, obey the ready contract, handle
`loading` (skeleton) and `error` (`ReaderError` with retry) for every `Loadable`.
Per-task gate: `npm run typecheck && npm run lint` + the smoke commands listed (use your port).

## T7 — Mushaf page renderer
- **Tier:** implementer · **Risk:** medium · **Owns:** `src/features/mushaf/**` · **Status:** done
- **Consumes:** `usePage`, `usePageFont`, `useRenderMode`, `pageFontFamily`, `CENTERED_LINES`,
  `WordToken`, `SurahName`, `TajweedText`, `PageSkeleton`, `ReaderError`, `useSettings`.
- **Spec:**
  - `qpc` / `tajweed-colr`: one row per `PageLine`, exactly as `STACK.md` pitfall 4. Text rows
    render `word.c` in `pageFontFamily(page, mode)` inside `WordToken`. Fit: measure the widest
    text row at a reference size and set the font size so it equals the column width
    (`min(100vw − 2.5rem, 34rem × fontScale)`); all rows share that size and a fixed line height
    (≈ 1.9em) so the page is a stable 15-row block (pages 1–2: 8 rows, vertically centred,
    centred lines). Re-fit on resize and on font ready. Hidden (`visibility:hidden`) with
    `PageSkeleton` over it until font status is `ready`.
  - `surah` slot: a quiet centred header — hairline rule above and below, `SurahName` in the
    surah-names font; no ornate frame image. `basmala` slot: centred basmala text
    (`بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ`) in Uthmanic Hafs, sized to the row.
  - `indopak` and `tajweed-css`: same page, flowing justified paragraph (`text-align: justify`,
    `text-align-last: center`, line-height ≥ 2.4 for Nastaleeq) of `word.i` in `IndoPak` /
    `<TajweedText raw={word.tj}/>` in `UthmanicHafs`; `surah`/`basmala` slots become block
    separators at the right word position. Font size `clamp(1.5rem, 5.2vw, 2.1rem) × fontScale`.
  - End markers (`word.e`) render through `WordToken` too (glyph in glyph modes; in text modes
    the ayah number in an inline circle).
  - Footer: page number centred, muted. No other chrome.
  - Font `error` → `ReaderError`; never fall back to showing glyph codes in another font.
- **Accept:** on port 3101, for `--script uthmani|tajweed|indopak` × `--theme light|dark` ×
  `--width 390|1440` at `/?p=50`, plus `/?p=1`, `/?p=2`, `/?p=604`, `/?p=77` (uthmani): smoke exits 0.
  Playwright assertions (script in your folder's `__checks__/mushaf.cjs`): page 50 has 15 rows,
  row 1 is the surah slot; in glyph modes every text row's `scrollWidth <= clientWidth + 1` and
  non-centred rows are within 2 px of the column width; `[data-word-key]` count equals
  `words.length`; with `--seed` at least one `[data-m]` exists; while the font request is
  delayed 2 s (route interception) no glyph text is visible.

## T8 — Verse-by-verse view + ayah sheet
- **Tier:** implementer · **Risk:** low · **Owns:** `src/features/verses/**` · **Status:** done
- **Consumes:** `usePageVerses`, `usePage`, `usePageFont`, `useRenderMode`, `pageOfVerse`,
  `fetchPage`, `WordToken`, `TajweedText`, `SurahName`, `useSettings`, `useUi`, `useWordStats`.
- **Spec:**
  - `VerseView`: column `max-w-2xl`; one block per `FullVerse`, separated by generous space and
    a hairline. Block = small muted verse key (button → `openAyah(k)`), Arabic line (RTL,
    wrapped, words via `WordToken`; glyph modes use each word's own page font — a `more` verse
    needs page p+1's font too; text modes as T7), then translation (`tr`, serif-free UI font,
    muted, `text-[0.95rem] leading-7`) when `showTranslation`. When `showWordByWord`, each word
    is an inline-block column: Arabic on top, `word.t` gloss beneath (`text-xs`, muted, LTR).
    A surah's first verse is preceded by the same quiet `SurahName` header and basmala as T7.
    Arabic size `clamp(1.6rem, 5vw, 2.25rem) × fontScale`.
  - `AyahSheet`: shadcn `Drawer` on < 768 px, right `Sheet` on desktop; opens for
    `useUi().ayahSheet`. Content: surah name + verse key, the verse in Arabic (Uthmanic Hafs
    text), translation, word-by-word table (Arabic · gloss · mistake count from `useWordStats`),
    and actions "Go to verse" (`readerHref({verse})`) and "Copy translation". Loads the verse via
    `fetchPage(pageOfVerse(k))` (+ next page if `more`).
- **Accept:** port 3102; smoke `--layout verses` for the 3 scripts × 2 themes × 2 widths at
  `/?p=50`, plus `/?p=48` (one verse, 2:282, every word key present exactly once) and `/?p=1` exit 0;
  check script `__checks__/verses.cjs`: toggling `showWordByWord` in localStorage shows glosses;
  clicking a verse key opens a dialog containing "Saheeh"-sourced translation text for that verse;
  no horizontal overflow at 390 px (`document.documentElement.scrollWidth <= 390`).

## T9 — Memorise layer: sessions, tap-to-mark, range, undo
- **Tier:** implementer · **Risk:** HIGH (writes user history) · **Owns:** `src/features/memorise/**` · **Status:** done
- **Consumes:** actions (`toggleSessionMistake` (T16: `addSessionMistake`, `removeLatestSessionMistake`), `markMistake`, `markRange`, `undoMistake`,
  `deleteMistakes`, `removeWordMistakes`, `startSession`, `finishSession`, `requestPersistence`),
  `useActiveSession`, `useSessionWordKeys`, `useWordStat`, `useUi`, `useReaderLocation`,
  `SURAHS`, `JUZS`, `pagesOfJuz`, `readerHref`, `fetchPage`.
- **Spec:**
  - `WordInteractionLayer`: a wrapper `div` with delegated `click`, `pointerdown/up`, `keydown`
    handlers; target = `closest('[data-word-key]')`; reads `data-word-key`, `data-page`, `data-end`.
    - **In a session:** tap word → `toggleSessionMistake` immediately (optimistic feel: no
      dialog, no confirm; `navigator.vibrate?.(8)`). Tap again = undo. After each add, a sonner
      toast "Marked · Undo" (2.5 s, one at a time).
      **T16 (lead decision):** every tap adds a mark (`addSessionMistake`, toast "Marked ×N ·
      Undo"); single marks are removed from the live list behind the session bar.
    - **Range:** long-press (≥ 450 ms without > 8 px movement) or shift-click a word sets
      `rangeAnchor` (WordToken shows `[data-anchor]`; a slim hint chip "Tap the last word" with
      cancel). The next tap marks every non-end word between anchor and target in DOM order
      (`markRange`), clears the anchor, and toasts "N words marked · Undo" (undo =
      `deleteMistakes(ids)`). Esc or tapping the chip cancels. Range across a page turn is not
      supported (anchor clears on page change).
    - **Tap an end marker** (ayah number) → `openAyah(verseKey)`, in or out of a session.
    - **Outside a session:** tap word → small `Popover` anchored to the word: gloss (`word.t`
      looked up from the page data), "N mistakes" if any, buttons "Mark mistake"
      (`markMistake` with `sessionId: null`), "Clear marks" (only when count > 0, confirm via
      `AlertDialog`, `removeWordMistakes`), "Meaning of verse" (`openAyah`).
    - Scrolling/swiping must never mark: ignore taps where the pointer moved > 8 px.
  - `SessionBar`: fixed bottom-centre pill (mobile: full-width minus margins, above the safe
    area; desktop: floating, `max-w-sm`). Idle: single button "Start recitation" (starts an
    unscoped session immediately) with a chevron that opens `StartSessionDialog`. Active:
    live timer (mm:ss, from `startedAt`), mistake count for this session, range label if any,
    "Finish". Finish → `finishSession` then a compact summary dialog (duration, mistakes,
    pages) with "View session" (`/sessions?id=`) and "Done". Calls `requestPersistence()` on
    the first start.
  - `StartSessionDialog`: tabs Surah / Pages / Juz (searchable surah select, two page number
    inputs, juz select), optional label; "Start" → `startSession({range,label})` and navigate
    to the range's first page.
- **Accept:** port 3103; check script `__checks__/memorise.cjs` (uses placeholder or real
  views, both expose `WordToken`): start session via the bar → click word A → `[data-s]`
  count 1 and IndexedDB has 1 event with that `wordKey` and the session id; click A again → 0
  events; shift-click A then click D (3 words later) → 4 events; click "Undo" in the toast → 0;
  finish → session has `endedAt`; outside a session, click a word → popover visible, "Mark
  mistake" → 1 event with `sessionId === null`; reload the page mid-session → bar still shows
  the active session. Smoke with `--session --seed` at 390 and 1440, light and dark, exits 0.

## T10 — Progress, Mistakes, Sessions screens
- **Tier:** implementer · **Risk:** medium (HIGH for the delete-session path) · **Status:** done ·
  **Owns:** `src/features/progress/**`, `src/features/mistakes/**`, `src/features/sessions/**`
- **Consumes:** `useActivity`, `useDensity`, `useWordStats`, `useSessions`, `useSession`,
  `deleteSession`, `renameSession`, `deleteMistakes`, `useSurah`, `SURAHS`, `JUZS`, `PAGES`,
  `readerHref`, `SurahName`.
- **Spec:** every screen is a single centred column (`max-w-3xl`), page title in small caps
  muted text, no cards-within-cards, numbers in tabular figures. Each has a quiet empty state
  ("No sessions yet. Start a recitation from the reader.").
  - `ProgressScreen`:
    1. Stats row (from `totals`): Sessions · Active days · Current streak · Longest streak ·
       Mistakes. Fetch 21st.dev component id **36571** ("Activity Heatmap Calendar") with
       `mcp__21st__get_component` and adapt its structure/stat row to the project tokens.
    2. Calendar heatmap: last 53 weeks (last 20 weeks under 640 px), week columns, Monday
       first, month labels; cell level 0–4 from `minutes` (0, <10, <25, <45, ≥45; a day with
       only mistake events and no session = level 1); neutral ink ramp (not the mistake
       accent); tooltip "12 Mar · 2 sessions · 34 min · 5 mistakes".
    3. Quran heatmap: 604 cells (grid of 30 columns desktop / 20 mobile), `--mistake` at 5
       alpha steps by `pages[p-1]` (0, 1–2, 3–5, 6–10, >10), juz boundaries marked by a subtle
       gap/label; each cell is a link `readerHref({page})` with tooltip "Page 50 · Āl ʿImrān ·
       7 mistakes". A segmented toggle switches to 30 juz or 114 surah cells.
    4. Surah list: rows (number, name, `SurahName`, mistake count, thin density bar), sorted by
       count desc with zero-count surahs collapsed behind "Show all".
  - `MistakesScreen`: built from `useWordStats()`. Controls: sort (Most repeated / Most recent),
    filter chips (All / Recurring = count ≥ 2 / Last 7 days), surah select, juz select. Grouped
    by surah (sticky group header with count). Row: the word in Arabic (Uthmanic Hafs, from
    `useSurah(s).verses[a-1].w[word-1]`, with one word of context each side in muted ink), verse
    key, count badge tinted by `level`, "last 3 days ago". Row click → `readerHref({verse,
    word})`. Render lazily per group (only load a surah file when its group is on screen).
  - `SessionsScreen`: list newest first, grouped by month: date, time, duration, range label or
    "Free recitation", mistake count; active session pinned on top with a "live" dot.
    `?id=` → detail: header stats, editable label, its mistakes in reading order (same row as
    Mistakes, linking to the word), and "Delete session" → `AlertDialog` with a checkbox
    "Also delete its N mistakes" (**unchecked by default**; copy explains mistakes are kept
    otherwise) → `deleteSession(id, { deleteMistakes })`, then back to the list.
- **Accept:** port 3104; smoke `--seed` for `/progress`, `/mistakes`, `/sessions` × 2 themes ×
  2 widths exits 0. Check script `__checks__/insights.cjs` with seeded data: stats row numbers
  equal `window.__hifz` recomputation; 604 page cells; clicking cell 50 navigates to `/?p=50`;
  first Mistakes row click lands on `/?v=…&w=…` with a `[data-focus]` element; Recurring filter
  shows only count ≥ 2; delete a session with the box unchecked → session gone, total mistake
  count unchanged; with it checked → count drops by exactly that session's events; no
  horizontal overflow at 390 px.

## T11 — Settings sheet, jump palette, backup UI, PWA
- **Tier:** worker · **Risk:** medium (HIGH for import) · **Status:** done ·
  **Owns:** `src/features/settings/**`, `src/features/jump/**`, `src/features/backup/**`,
  `src/features/pwa/**`, `public/manifest.webmanifest`, `public/icons/**`, `public/sw.js`
- **Consumes:** `useSettings`, `useUi`, `next-themes`, `downloadBackup`, `parseBackup`,
  `importBackup`, `BackupError`, `requestPersistence`, `SURAHS`, `JUZS`, `isVerseKey`,
  `readerHref`, `supportsColrV1`, shadcn `command`.
- **Spec:**
  - `SettingsSheet` ("Aa"): `Drawer` on phones, right `Sheet` on desktop. Sections, in order:
    Script (3-way segmented: Uthmani / Tajweed / IndoPak; a one-line note under Tajweed when
    `!supportsColrV1()`), Layout (Mushaf / Verse by verse), Text size (slider 0.8–1.6 with a
    live "بِسْمِ ٱللَّهِ" preview), Translation (switch), Word by word (switch), Past mistakes
    (Off / Subtle / Full), Theme (Light / Dark / System), Backup (see below). No save button;
    changes apply live.
  - `src/features/backup/BackupSection.tsx` (rendered inside the sheet): "Export backup"
    (`downloadBackup`), "Import backup" (file input → `parseBackup` → confirmation dialog
    "Merge N sessions and M mistakes? Nothing will be deleted." → `importBackup` → toast with
    added/skipped counts). `BackupError` → inline error text; never a partial import. Shows
    whether storage is persistent, with a "Keep my data safe" button (`requestPersistence`).
  - `JumpPalette`: shadcn `CommandDialog`; opens on `⌘K` / `Ctrl+K` / `/` and from
    `useUi().jumpOpen`. Groups: Surahs (114; match on number, English name, Arabic name,
    meaning; shows `SurahName`-free plain text + page), typed `2:255` → "Go to verse 2:255",
    `p 50` / bare number → "Go to page 50" (and "Surah 50 · Qāf"), `j 30` → "Juz 30"; Pages
    group (Progress, Mistakes, Sessions); Actions (Start recitation → `setStartSessionOpen`,
    Toggle theme, Switch layout). Enter navigates with `router.push(readerHref(...))` and closes.
  - PWA: `manifest.webmanifest` (name "Hifz Reader", `display: standalone`, `start_url: "/"`,
    theme/background `#f7f3ea`, icons 192/512/maskable 512 PNG — a simple ink glyph on paper,
    generated with a Playwright screenshot script kept in `src/features/pwa/make-icons.cjs`),
    `apple-touch-icon`. `sw.js`: hand-written, no dependencies — cache-first for `/fonts/**` and
    `/data/**` (versioned cache name), network-first for navigations with cache fallback,
    stale-while-revalidate for `/_next/static/**`. `PwaRegister` registers it only when
    `process.env.NODE_ENV === 'production'`.
- **Accept:** port 3105; check script `__checks__/settings.cjs`: open "Aa", pick Tajweed →
  `localStorage['hifz-settings']` has `script: 'tajweed'` and `main[data-script="tajweed"]`;
  theme Dark → `html.dark`; `Control+K`, type `2:255`, Enter → URL `/?v=2:255`; type `kahf` →
  first item Al-Kahf, Enter → `/?p=293`; export after `--seed` downloads JSON that
  `parseBackup` accepts; `clearAll` then import → counts equal the export; importing the same
  file again reports 0 added; importing `{"foo":1}` shows an error and changes nothing.
  `manifest.webmanifest` parses and all icon files exist. Smoke of the open sheet and open
  palette at 390 and 1440, light and dark.

---

# Phase 3 — review, fix, gate

## T12 — Integration merge
- **Tier:** worker · **Risk:** low · **Depends on:** T7–T11
- Merge the five branches (or confirm the single tree), resolve nothing by rewriting — files are
  disjoint; collect every `CONTRACT-ISSUE:` into `REVIEW-contracts.md`.
- **Accept:** `npm run typecheck && npm run lint && npm test && npm run build`; `npm run preview`
  + `node scripts/smoke.cjs --base http://localhost:4173 --matrix --seed` exits 0.

## T13, T14, T15 — Independent reviewers (parallel, READ-ONLY; no code edits)
- **Tier:** implementer · **Depends on:** T12 · **Owns:** one review file each
  (T13 → `REVIEW-visual.md`, T14 → `REVIEW-behaviour.md`, T15 → `REVIEW-data.md`).
- Each runs against `npm run preview` (production build) with Playwright, saving screenshots to
  `.screenshots/review/` at **390×844 and 1440×900**, for **Uthmani / Tajweed / IndoPak**,
  **light / dark**, **in and out of a session**, both layouts, pages 1, 2, 50, 77, 604.
  - **T13 visual/design:** judge against the spec's goals and anti-goals — clutter, whitespace,
    typographic quality of Arabic, line justification, any fallback-font flash (throttle
    network, record a video/trace of a page turn), contrast in dark mode, tajweed colours in
    dark mode, overlay legibility at levels 1–4, tap-target sizes, safe-area handling, overflow.
  - **T14 behaviour:** full user journeys — first run; start session → mark 10 words fast →
    range → undo → finish; reload mid-session; switch script/layout mid-session and confirm
    marks stay on the same words; overlay Off/Subtle/Full; jump from Mistakes and from the page
    heatmap; ⌘K routes; keyboard-only use; offline reload after one visit (service worker).
  - **T15 data safety:** code-read `src/lib/db/**` and every caller of delete/import; export →
    clear → import round trip in the browser; import overlapping/malformed files; delete session
    both ways; stale-session reconcile; page 48 (single long verse) and a surah boundary page in both layouts; Dexie
    version/migration guard; `navigator.storage.persist` call path; random spot-check of 20
    verses' text against the live API.
- Findings format: `[P0|P1|P2] area — what, where (file:line or screenshot), expected`.
  P0 = data loss, wrong Quran text, garbage glyphs, broken core flow. P1 = spec gap or clear
  visual defect. P2 = polish.
- **Accept:** three review files exist, each with a screenshot index and a findings list.

## T16 — Fix pass
- **Tier:** implementer · **Risk:** HIGH where fixes touch `src/lib/db/**` · **Depends on:** T13–T15 · **Status:** done
- Fix every P0 and P1 (P2 if trivial). One implementer, serial, so cross-folder edits are
  allowed now. Any change to `src/lib/db/**` needs a new or updated Vitest case first. Any
  schema change = new Dexie version + upgrade + migration test. Append a "Resolved" line per
  finding in the review files; list anything deferred with a reason.
- **Accept:** all P0/P1 marked resolved; affected check scripts (`__checks__/*.cjs`) still pass.

## T17 — Final gate
- **Tier:** worker · **Risk:** low · **Depends on:** T16 · **Status:** done (data:validate, typecheck, lint, 73 tests, build, smoke 60/60, all five feature checks pass; out/ 164 MB, ~20 MB with NEXT_PUBLIC_FONT_BASE)
- **Accept (all must exit 0, output pasted in the handback):**
  ```bash
  npm run data:validate && npm run typecheck && npm run lint && npm test && npm run build
  npm run preview &   # then:
  node scripts/smoke.cjs --base http://localhost:4173 --matrix --seed
  for f in src/features/*/__checks__/*.cjs; do node "$f" --base http://localhost:4173 || exit 1; done
  ```
  Plus: `git status` clean, no file > 5 MB committed, `du -sh out` reported.

---

## Dependency summary

```
T1 → T2 → T3 → T4 → T5 → T6   (one implementer, serial)
T6 → { T7 | T8 | T9 | T10 | T11 }   (parallel)
{T7..T11} → T12 → { T13 | T14 | T15 } → T16 → T17
```

## Spec coverage map

| Spec item | Task |
|---|---|
| QPC V2 / Tajweed V4 / IndoPak fonts, self-hosted, hidden until ready | T2, T5, T7, T8 |
| Mushaf exact lines | T2 (line slots), T7 |
| Verse view, translation, word-by-word, ayah sheet | T8 |
| One-tap marking, range, marking again raises count, undo | T4, T9 |
| Past-mistake tint by count/recency, toggle | T4 (`intensityLevel`), T5 (CSS/WordToken), T11 (setting) |
| Sessions (start, scope, resume, history, delete) | T4, T9, T10 |
| Calendar heatmap + streaks, Quran heatmap, surah/juz breakdown | T4 (derive), T10 |
| Mistakes list with filters and jump-to-word | T10, T3/T6 (focus) |
| Export/Import merge, `storage.persist()` | T4, T11 |
| ⌘K jump, settings sheet, themes | T11, T5 |
| PWA manifest, offline | T11 |
| Letter-level reserved fields | T4 (`charStart`/`charEnd`) |
