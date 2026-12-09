# Hifz Reader — Design

## Intent

A minimal, beautiful Quran reader for **memorisation (hifz)**. The owner reads and recites from it,
and **manually** marks the words they got wrong. Mistakes persist across sessions so that every
future read shows the weak spots, recurring mistakes glow stronger, and review is easy.
Inspired by Quran.com's reading quality (fonts, mushaf layout), with a calmer, more focused UI.

Reading and memorising are **one interface**: memorising is a layer on top of the reader
(mistake overlay + session controls), not a separate app.

## Goals

- Excellent Arabic rendering: QPC (King Fahd Complex) Uthmani glyph fonts per page (same as
  Quran.com "Madani V2"), Tajweed colour font, and IndoPak Nastaleeq. Never a default system font.
- Two switchable layouts:
  - **Mushaf** — the 604-page Madani layout with exact line breaks.
  - **Verse-by-verse** — ayahs with translation (English, Saheeh International by default) and
    optional word-by-word meaning.
- **Word-level mistakes**, quick to add: tap a word to mark it; mark several words fast
  (tap-start → tap-end range; in a session every tap adds a mark). The same word can be
  marked again in a later (or same) session → occurrence count increases.
- Mistake visibility: past mistakes tinted on the text with intensity by count/recency;
  can be toggled off (e.g. to test yourself clean).
- **Sessions**: one tap to start a session ("Start recitation"), optionally scoped to a range
  (surah / page range / juz). Session records start/end time, range, mistakes made. Easy to resume
  and to create new ones.
- **Activity & heatmaps**:
  - Calendar heatmap (GitHub-style) of daily recitation activity with streaks and totals.
  - Quran heatmap: 604 pages (and 114 surahs / 30 juz) coloured by mistake density.
- **Mistakes review**: a list of all past mistakes (filterable by surah/juz, "recurring",
  "recent"), each jumping to the word in the reader.
- Meaning of verses: tap an ayah → sheet with translation (and word-by-word gloss).
- Fully client-side; deploys to Vercel as a static/Next.js app.
- Phone and laptop both first-class; installable (PWA manifest).

## Non-goals

- No AI, no speech-to-text, no audio recognition, no automatic detection.
- No accounts, no server database, no sync (v1).
- No audio recitation playback (v1).
- Letter-level mistakes are **not** built now, but the data model must allow them later.

## Anti-goals (failure even if it "works")

- Cluttered UI; dashboards that overshadow the reader.
- Bad/default Arabic font, or glyph text flashing in a fallback font (garbage glyphs).
- Losing the user's mistake history (eviction, schema changes without migration).
- Marking a mistake taking more than one tap.

## Constraints & decisions

- **Stack (builder's call, stated to user):** Next.js (App Router, TypeScript), Tailwind CSS,
  shadcn/ui (Radix) as the single component library; `cmdk` for the jump/search palette;
  Dexie (IndexedDB) for persistence; Zustand for UI state. Vercel deploy.
- **Quran data** is fetched **at build-prep time** by a script from the Quran.com API v4
  (`api.quran.com/api/v4`), and committed as static JSON under `public/data/` (split per page
  and per surah, so the client loads only what it needs). Fields needed per word: `position`,
  `char_type_name` (word/end), `code_v2` (glyph), `line_number`, `page_number`,
  `text_uthmani`, `text_indopak`, `text_uthmani_tajweed`, word translation. Per verse:
  `verse_key`, page, juz, hizb, translation id 20 (Saheeh International).
  The script validates 114 surahs, 6236 ayahs, 604 pages before writing.
- **Fonts self-hosted** under `public/fonts/` (downloaded by script from the Quran Foundation
  font CDN, CORS `*`, ~15–40 KB per page): QPC V2 per-page woff2 (604), Tajweed V4 COLRv1
  per-page woff2 (604), Uthmanic Hafs (fallback/verse-view), IndoPak Nastaleeq, surah-name font.
  Per-page fonts load on demand via the `FontFace` API; text is hidden until the font is ready.
  Font paths/logic follow the quran.com-frontend-next repo (`src/utils/fontFaceHelper.ts`).
- **Tajweed**: use the V4 COLRv1 font; where the browser can't render COLRv1, fall back to
  `text_uthmani_tajweed` (rule-tagged HTML) coloured via CSS with Uthmanic Hafs.
- **IndoPak**: rendered from `text_indopak` with the Nastaleeq font. In Mushaf view it is grouped
  by the same Madani page (flowing lines, not exact IndoPak 15/16-line layout). Builder's call.
- **Mistake identity** is `surah:ayah:word` (word position), never page/line/glyph, so marks
  survive switching script/layout. Optional `charStart/charEnd` fields reserved for letter-level.
- **Storage model**: append-only **mistake events** `{id, wordKey, verseKey, sessionId, at,
  note?, type?}` plus `sessions {id, startedAt, endedAt, range, label}`. Counts, heatmaps and
  history are derived. Unmarking an accidental tap deletes that event (undo). Dexie schema is
  versioned with migrations.
- **Backup**: Settings → Export JSON / Import JSON (merge). Request `navigator.storage.persist()`.
- **Tap behaviour**: outside a session, tap a word → small popover (meaning, "mark mistake");
  tap ayah number → ayah sheet. Inside a session (memorise mode), tap a word = mark mistake
  instantly; every further tap on the same word adds another mark ("Marked ×N · Undo" toast).
  Single marks are removed from the live session's mistake list (expand the session bar) or by
  Undo; long-press/shift-click = range marking. (Changed in T16; tap-again-unmarks was removed.)
  Drag-selection is avoided (fights scrolling on phones).

## Approaches considered

1. **Static JSON + self-hosted QPC fonts, all client-side (chosen).** Fast, offline-capable,
   matches Quran.com rendering, trivial Vercel deploy. Cost: ~30–50 MB of static assets in repo.
2. **Call Quran.com API at runtime.** Smaller repo, but network-dependent, rate limits, slower
   page turns, no offline.
3. **Unicode text + single font (e.g. Amiri/Uthmanic Hafs) only.** Simplest, but loses the exact
   mushaf line layout that matters for memorisation and looks weaker; rejected by user's taste.

## UX shape

- **Reader (home)**: top bar (surah name, juz/page, layout toggle, "Aa" settings, ⌘K jump),
  centered column, warm paper background in light mode, true dark mode. Bottom (mobile) / floating
  (desktop) session bar: "Start session" → live timer, mistake count, Finish.
- **Settings sheet ("Aa")**: script (Uthmani / Tajweed / IndoPak), font size, show translation,
  show word-by-word, show past mistakes (on/off/intensity), theme.
- **Progress page**: calendar heatmap + streaks/totals; Quran page heatmap (604 cells, click →
  page); surah list with mistake counts.
- **Mistakes page**: list grouped by surah, sort by count/recency, filter recurring; jump to word.
- **Sessions page**: history list; open a session to see its mistakes; delete session.

Visual references: Mobbin reader screens (Headway, Medium — calm paper reading, minimal chrome);
21st.dev "Activity Heatmap Calendar" (stats row: total, active days, longest/current streak)
and shadcn Command for the jump palette.

## Left to the builder

Exact component breakdown, colour tokens, animation details, file layout, and how per-page data
is chunked — within the constraints above.
