# T15 — Data safety and Quran text review

Independent, read-only review of the production preview (`http://localhost:4173`, build of
`f97fb40`) with Playwright (Chromium, fresh context per check), plus a code read of
`src/lib/db/**` and every caller of delete / import / clear. Known issues in `REVIEW-contracts.md`
(U+06DF dotted circles in `u`/`w`, tap-again-to-unmark, idle check in `touchSession`) are not
repeated here.

**Result:** no P0. No path found that loses mistake history through normal use, and the
Quran text, glyph codes, line numbers and fonts in `public/` match the live API/CDN exactly.
There are 3 P1 and 7 P2 findings, all about import validation, storage persistence and edge
states.

## Checks performed

| # | Check | Result |
|---|---|---|
| 1 | `npm test` (Vitest, 53 tests incl. migration guard, merge-only import, round trip) | pass |
| 2 | `npm run data:validate` | `OK 114 surahs, 6236 ayahs, 604 pages, 226 slots`; 0 verses span pages |
| 3 | Live API spot-check, 40 random verses + 2:282, 3:7, 1:1, 9:1, 114:6 (`/verses/by_key/{k}?words=true&word_fields=text_uthmani,code_v2,line_number,page_number,text_indopak,text_uthmani_tajweed`). For every word: present on its own `page_number` file, `l`, `c`, `u`, `i`, `tj`, end flag equal to the API; word sits inside the right `lines` slot and `verses[].from/to`; `surah/{s}.json` `w[pos-1]` equals `text_uthmani`; `meta.versePage` equals the API page. First 20 random keys: 81:21 30:3 62:8 58:19 27:78 67:29 43:12 99:1 18:2 103:2 45:37 67:25 109:5 89:5 63:3 106:3 19:15 8:58 16:60 108:2; second 20 (uniform over all ayahs): 3:190 2:221 32:29 2:256 85:20 22:12 3:20 16:94 53:29 16:44 6:99 11:119 38:38 100:11 7:33 23:70 55:69 74:26 75:2 20:9 | **0 differences** |
| 4 | Page fonts: sha256 of `public/fonts/qpc-v2/p{N}.woff2` and `tajweed-v4/p{N}.woff2` vs `verses.quran.foundation` for N = 1, 2, 48, 50, 77, 187, 300, 444, 512, 604 | 20/20 identical |
| 5 | Mistake key → rendered word: session marks (+ one past mark) on p48 (2:282:1/64/128), p49 (2:286:1/29), p50 (3:1:1, 3:7:45, 3:9:1), p187 (9:1:1/9), p604 (112:1:1, 113:1:1, 114:6:3) in Uthmani (QPC glyph), Tajweed (COLRv1 glyph), Tajweed CSS fallback (COLRv1 forced off), IndoPak × Mushaf / Verses, at 390 (all pages) and 1440 (p48, p50). Asserted: token count and order equal page data, each token's text equals the expected `c` / tag-stripped `tj` / `i` / ayah marker for that key, `data-page` correct, visible, `[data-s]` and `[data-m]` exactly on the marked keys | 56 combinations, **0 issues** |
| 6 | Mistakes list and session detail rows for 2:255:1, 2:282:64, 3:1:1, 9:1:9, 114:6:3: emphasised word equals `u` of that key | correct |
| 7 | Export → clearAll → import in the UI (seeded 45 sessions + 1 active, 402 events, notes/types) | export equals DB rows; after import every row is deep-equal except the active session, which is stored ended at `lastActiveAt` (documented); `kv` untouched |
| 8 | Re-import same file; overlapping file (10 existing ids with changed `note`, 10 new; 2 existing sessions with changed `label`, 2 new) | "0 added · 448 skipped"; overlap adds 2+10, overwrites 0 |
| 9 | Malformed: not JSON, empty, foreign app, version 2, array root, `115:1:1`, bad page in the last of 402 rows | all rejected with a message; DB byte-identical afterwards (all-or-nothing holds) |
| 10 | Semantically wrong but accepted rows (see P1-2, P2-1) | accepted; some crash screens |
| 11 | Delete session via UI, both ways (390 keep, 1440 delete) | checkbox unchecked by default; keep → 3 events become `sessionId: null`; delete → exactly 3 removed; other session's and out-of-session events untouched |
| 12 | Stale reconcile on load: active sessions idle 2 h / fresh / older-fresh | idle one ended at `lastActiveAt`, older duplicate ended at now, newest stays open; its events kept |
| 13 | Stale session while the tab is open, then tap a word | old session closed, new session started, mark goes to the new one |
| 14 | Dexie version guard: DB at IDB version 30 (a future schema, extra store) then load this build | opens without error, data intact and shown (Dexie 4 opens newer DBs); no wipe |
| 15 | `navigator.storage.persist` call path (wrapped and counted) | called on Start recitation and "Keep my data safe"; **not** on marks outside a session (P1-1) |
| 16 | IndexedDB unavailable (`indexedDB.open` throws) | reader works, no way to mark, no message (P2-5) |
| 17 | `public/sw.js` | only deletes its own `hifz-*` Cache Storage entries; never touches IndexedDB |

Code read: `schema.ts` (v1 only, comment forbids editing shipped versions), `actions.ts`,
`backup.ts`, `validate.ts`, `hooks.tsx`, `derive.ts`, `devtools.ts`; callers
`WordInteractionLayer.tsx`, `ClearMarksDialog.tsx`, `SessionDetail.tsx`,
`DeleteSessionDialog.tsx`, `BackupSection.tsx`, `SessionBar.tsx`, `StartSessionDialog.tsx`,
`session-utils.ts`, `useSessionKeepAlive.ts`, `Providers.tsx`, `ReaderScreen.tsx`. All multi-row
writes are in `rw` transactions; import is one transaction and merge-only; no UI path calls
`clear()`.

## Findings

- [P1] persistence — `navigator.storage.persist()` is only requested on "Start recitation" (`src/features/memorise/SessionBar.tsx:45`, `StartSessionDialog.tsx:69`) and the manual button. A user who only marks from the popover or a range outside a session (`src/features/memorise/WordInteractionLayer.tsx:315`, `:143`) or who imports a backup (`src/features/backup/BackupSection.tsx:126`) never asks, so the history stays evictable. Measured: popover mark → 0 `persist()` calls. Expected (STACK pitfall 8, spec "Backup"): call `requestPersistence()` after the first successful write of any kind, including import.
  Resolved (T16): `afterWrite()` in actions.ts calls `requestPersistence()` after markMistake, addSessionMistake, markRange and startSession; `importBackup` calls it when rows were added. Vitest cases.
- [P1] import validation — `parseBackup` accepts any finite number for `at`, `startedAt`, `endedAt`, `lastActiveAt` and any `\d{4}-\d{2}-\d{2}` for `day` (`src/lib/db/backup.ts:64-72`, `src/lib/db/validate.ts:11`). One such row, once merged, crashes a screen on every load with "Invalid time value" / "This page couldn't load": `at: 8.64e15+1` or `-1e17` → `/mistakes`; `day: '2026-00-00'` → `/progress`; session `startedAt: 8.64e15+1` → `/sessions`; `endedAt: 1e300` → `/sessions?id=…` (screenshots `b-bad-import-_mistakes.png`, `h-crash-*.png`). The app has no way to remove the row, so the only fix a user has is clearing site data, which loses everything. Expected: reject timestamps outside a sane range (e.g. 2000-01-01 … now + 1 day) and non-calendar days (`isValid(parseISO(day))`), and make sure `endedAt >= startedAt`.
  Resolved (T16): import accepts timestamps only from 2000-01-01 to now + 1 day and real calendar days, and rejects `endedAt < startedAt` (`backup.ts`, `validate.ts`); every screen reads through `saneEvents` / `saneSessions` so a bad row already stored is skipped, not a crash. Vitest case table.
- [P1] persistence — once the browser declines, `requestPersistence` stores `{granted:false}` in `kv` and never asks again without `force` (`src/lib/db/actions.ts:242`). Chromium grants silently based on engagement or installation and declines on first use (headless Chromium recorded `granted:false` on the first session start). The app therefore never re-asks after the user installs the PWA, which is when Chrome would grant. Expected: re-ask (no prompt in Chromium) on each app start or first write while `persisted()` is false. Only skip the re-ask where the browser shows a prompt (Firefox), e.g. at most once per day.
  Resolved (T16): the answer is remembered per app run only; Firefox (prompting browser) is asked at most once a day. Vitest cases.
- [P2] import validation — rows that pass validation but point at no real word are merged: `1:1:99` (position beyond the verse), `1:1:5` (the ayah-end marker, which the UI cannot mark), and a `page` that does not contain the word (`1:1:1` with page 300). They show as blank-word rows in Mistakes, and the wrong page skews the page/juz heatmap. A `sessionId` with no session and `endedAt < startedAt` are also accepted (`src/lib/db/validate.ts:26-30`, `backup.ts:98-133`, `:74-96`). Expected: check the word position against the verse's word count (meta) and the page against `versePage`, and clamp or reject inverted sessions. Orphan `sessionId` can stay, but the import summary should mention it.
  Resolved (T16): import rejects word positions beyond the verse (`meta.verseWords`), ayah-end markers, a page that does not hold the word, and inverted sessions; orphan sessionIds are kept and counted ("unlinked") in the result. Vitest cases.
- [P2] delete — "Clear marks" in the word popover deletes the whole history of a word in one step with no Undo (`src/features/memorise/WordInteractionLayer.tsx:325-335`, `ClearMarksDialog.tsx`). It has a confirmation, but every other destructive action in the app has an Undo toast. Expected: keep the deleted rows in memory and offer "Undo" (bulkAdd them back).
  Resolved (T16): `removeWordMistakes` returns the rows; "Cleared N marks · Undo" restores them with `restoreMistakes`. Vitest case; memorise.cjs checks Undo.
- [P2] sessions — `bumpSession` returns early for a finished session (`src/lib/db/actions.ts:47`), but `markMistake` / `toggleSessionMistake` / `markRange` still write the event with that `sessionId`. A tap that lands in the short gap after a session was finished elsewhere (second tab, keep-alive) attaches a mark to a closed session. Expected: refuse or re-route writes to an ended session inside the same transaction.
  Resolved (T16): `bumpSession` throws `SessionClosedError` inside the write transaction, so the event rolls back; the UI shows an info toast. Vitest cases for markMistake, addSessionMistake, markRange.
- [P2] storage unavailable — when IndexedDB cannot be opened (private modes, storage blocked), the session bar never appears, taps on words do nothing, and `/mistakes` is empty forever with no explanation (`i-noidb-tap-390.png`, `i-noidb-mistakes-390.png`). `useActiveSession` stays `undefined` and `WordInteractionLayer.tsx:188` ignores the tap. No data is falsely acknowledged. Expected: one quiet notice such as "This browser is not letting Hifz Reader save. Mistakes cannot be recorded here."
  Resolved (T16): startup (`Providers.tsx`) shows exactly that notice when the database cannot be opened.
- [P2] devtools — `window.__hifz` (with `clearAll`, `seedDemo` = replace-all, raw `db`) is attached in production (`src/lib/db/devtools.ts:167`, imported by `Providers.tsx:8`). This is intentional for the check scripts and needs same-origin script access, but `seedDemo()` silently replaces real history. Expected (optional): gate it behind `?debug` or a localStorage flag, or make `seedDemo` refuse when the DB is non-empty.
  Deferred: every check script and the smoke matrix drive the app through `window.__hifz`, and some reseed a non-empty DB; gating it needs those scripts changed together. Same-origin script access is required, so the risk is low.
- [P2] import UX — the confirmation shows the file's totals ("Merge 46 sessions and 402 mistakes?") even when most rows are already present; the real counts only appear after merging (`BackupSection.tsx:241`). Expected: compute new/skipped counts before confirming. This is cosmetic: merge-only makes it safe.
  Resolved (T16): `previewImport` counts new and skipped rows before the confirm ("Merge N sessions and M mistakes?" / "Nothing new in this backup"). Vitest case.
- [P2] test gap — `db.test.ts` has no case for out-of-range timestamps, non-calendar `day`, or word position beyond the verse. T16 must add these with the P1 import fix (PLAN: "Any change to `src/lib/db/**` needs a new or updated Vitest case first").
  Resolved (T16): `db.test.ts` covers out-of-range timestamps, non-calendar days, positions beyond the verse, end markers and wrong pages (73 tests).

## Screenshot index (`.screenshots/review/data/`)

- `a1-backup-section-390.png`, `a2-import-result-390.png` — export/import round trip
- `b-bad-import-_mistakes.png` (crash), `b-bad-import-_progress.png`, `_sessions.png`, `_p_1.png`, `_p_300.png`, `_v_1_1_w_99.png` — screens after importing invalid rows
- `h-crash-badDayMistake-_progress.png`, `h-crash-sessionHugeStart-_sessions.png`, `h-crash-sessionHugeStart-_sessions_id_cs.png`, `h-crash-sessionHugeEnd-_sessions_id_cs.png` — P1 import crashes
- `d-delete-dialog-390-keep.png`, `d-delete-dialog-1440-also.png` — delete session both ways
- `d-reconcile-390.png`, `d-stale-tap-390.png` — stale-session reconcile and tap after idle
- `e-future-version-390.png` — future schema version opens with data intact
- `f-p{48,50,604}-{uthmani,tajweed,tajweed-css,indopak}-{mushaf,verses}-session-390.png`, `f-p{48,50}-…-1440.png` — marks on the same words in every script and layout
- `h-rows-mistakes-390.png`, `h-rows-sessions-390.png` — mistake rows show the right word
- `g-no-indexeddb-390.png`, `i-noidb-tap-390.png`, `i-noidb-mistakes-390.png` — storage unavailable

## Follow-up review of the T16 fix pass

- [P1] Export dropped rows stamped while the device clock was wrong; import rejected out-of-range times.
  Resolved (T16): `exportBackup` writes every stored row as stored. `parseBackupReport` takes rows one by one: impossible times are clamped (before 2000 → 2000-01-01, ahead of now → now) with the day recomputed, missing derivable fields are filled in, and only structurally broken rows are left out. The confirm dialog says how many were corrected and left out. Stored rows with odd dates are shown (made formattable), not hidden. Vitest: round trip with a time-0 and a future mark loses 0 rows. settings.cjs checks the dialog and the merge.
- [P2] `isSaneEvent` ignored verseKey; `juzCounts` threw on a row without one.
  Resolved (T16): import checks verseKey/surah/ayah/word/page against the word key (filled in when missing, rejected when contradicting); reads derive them; `juzCounts` falls back to the word key and skips unusable rows. Vitest cases.
- [P2] Non-canonical word keys ("2:255:01", "002:255:1") were accepted.
  Resolved (T16): `isWordKey` requires the canonical form; with `isRealWordKey` this also excludes positions beyond the verse and ayah-end markers. Vitest cases.
- [P2] The Clear marks Undo lasted 2.5 s and the next toast replaced it.
  Resolved (T16): `destructiveUndoToast` shows it for 8 s at the top, apart from routine toasts, which never dismiss it. memorise.cjs checks it survives a routine mark and 3 s.
