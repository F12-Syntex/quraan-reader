# T14: behaviour and user-journey review

Reviewer: independent, read-only. Target: production preview `http://localhost:4173` (`out/`, served
by `npm run preview`), driven with Playwright 1.63 (Chromium). Phone runs used 390×844 with
`hasTouch` and `isMobile`; laptop runs used 1440×900. Scale factor was 1 throughout, and every
journey ran in a fresh browser context, so IndexedDB was empty at the start.
Input was real: `tap` and `touchscreen.tap` on the phone, click and keyboard on the laptop, and CDP
`Input.dispatchTouchEvent` for long-press and swipe. `window.__hifz` was used only to read state
back (DB rows, store values) and, in separate contexts, to run `seedDemo()`.
Screenshots are in `.screenshots/review/behaviour/` (git-ignored).

Not re-reported: the known issues in `REVIEW-contracts.md`, the planned repeated-marking change
(tap again still unmarks for now), and the `touchSession` page-turn idle check.

## Journeys

| # | Journey | Result |
|---|---|---|
| 1 | First run at `/`, `/progress`, `/mistakes` and `/sessions`, both widths, empty DB | Pass. Page 1 renders. Empty states link back to the reader. No console errors |
| 2 | One tap on "Start recitation", then 10 different words tapped fast (≈1.4 s) at 390, page 2 | Pass. The tap started a session in about 110 ms. Bar count, `data-s` tokens and DB rows were all 10 |
| 2b | Tap a word that sits under the Undo toast | Pass. The tap goes through the toast and marks the word, but the toast hides the word (F12) |
| 2c | Scoped start from the chevron: Juz tab → Juz 30 → Start | Pass. Reader moved to p. 582 and the bar showed "Juz 30" |
| 3 | Range by long-press then tap, in verse view | Pass. Exactly the 8 contiguous words were marked. Undo removed all 8 |
| 3b | Range by long-press then tap, in mushaf view | **Fail** when the start word is near the top of the screen (F1). Lower on the page it works: on dark p. 604 a range from 113:5:4 across the An-Nas header to 114:1:3 marked exactly those 5 words |
| 3c | Range by shift-click at 1440 | Pass (7 words) |
| 3d | Finish → summary dialog (duration, mistakes, pages) → View session / Done | Pass |
| 3e | Start, then Finish right away | A 0 s session is recorded and counts as an active day and a streak (F4) |
| 4 | Turn the page after scrolling down, with the button and with ArrowLeft | **Fail** in mushaf: the new page opens scrolled down (F2). Verse view opened at the top in both runs |
| 4b | p. 604: Next button and swipe-next | Pass. Next is disabled. A swipe toward next does nothing and marks nothing |
| 5 | Gesture safety: vertical drag starting on a word; horizontal swipes | Pass. The drag scrolled and marked nothing. Swipe right went to the next page, swipe left to the previous one |
| 5b | Tap outside a session | Pass. Popover shows gloss, "Mark mistake" and "Meaning of verse"; "Mark mistake" writes one row with `sessionId: null` |
| 5c | Tap an ayah marker inside a session | Pass. It opens the ayah sheet and does not mark |
| 6 | Reload mid-session, then go to `/` with no params | Pass. Timer continued (0:19 → 0:20). All 6 marks kept `data-s`. `/` reopened p. 50 with the session active |
| 7 | Mid-session, through the Aa sheet: Uthmani/Tajweed/IndoPak × Mushaf/Verses (6 switches) | Pass. Same 6 word keys marked each time. Same session id, page stayed at 50 |
| 8 | Past-mistakes overlay Off / Subtle / Full (seeded) | Pass. Off removes `data-m` (0 tokens). Subtle and Full give 12 tokens, levels 1/2/4. Subtle shows dots, Full shows tints |
| 9 | Mistakes row → reader, both layouts, both widths | Pass. Lands on `/?v=3:2&w=3` with the word focused and pulsed, mid-screen and clear of the session bar. Back restores the list scroll |
| 9b | Page-heatmap cell (page 600) → reader, both widths | Pass on navigation: one tap or click navigates. Back returns to `/progress` at the top: scrollY was 765 → 0 at 390 and 568 → 0 at 1440 (F7) |
| 10 | ⌘K: `2:255`, `p 50`, `j 30`, `50`, `114`, names, Arabic `الكهف`, `cow`, screens, actions, `/` to open, Ctrl+K to close, "Start recitation" from `/mistakes` | Pass, with gaps (F8, F9) |
| 11 | Keyboard only at 1440 | Partial. The header, page nav and session bar are reachable with visible focus, and arrows turn pages. No word can be focused or marked (F3) |
| 12 | Resume: visit other routes while a session is active | Partial. Progress shows "Active" and Sessions shows an "In progress" row, but no route leads back into the recitation (F5) |
| 13 | Idle limit: session aged by 40 min, then a word tapped | Pass on data: the old session closed at its last activity and the mark went to a new session. The notice about it is lost (F6) |
| 14 | Offline reload after one visit (service worker) | Pass. A fetch of uncached `/data/page/300.json` fails, so the test really was offline. p. 50 reloads with fonts loaded. A session can start. p. 51 (preloaded) renders. Uncached p. 300 shows "This page could not be loaded… Try again" with no garbage glyphs. `/progress`, `/mistakes` and `/sessions` load. Each offline page turn is a full reload (F10) |

Scope: dark theme was checked once (p. 604, in a session). Page 77, and the full theme × page matrix, are left to T13's visual sweep.

No `pageerror` in any journey. The only `console.error` lines appeared in the offline run (F10).

## Screenshot index (`.screenshots/review/behaviour/`)

| File | Shows |
|---|---|
| `01-firstrun-{reader,progress,mistakes,sessions}-{390,1440}.png` | First run, empty states |
| `02-session-started-390.png`, `02-session-10marks-390.png`, `02-session-toast-390.png` | One-tap start; 10 fast marks; Undo toast |
| `02-word-under-toast-{before,after}-390.png` | Word under the toast is hidden but can still be marked (F12) |
| `02-start-dialog-surah-390.png`, `02-start-dialog-juz30-390.png`, `02-scoped-session-juz30-390.png` | Scoped start |
| `03-rangehint-covers-anchor-390.png` | **F1**: range chip drawn over the long-pressed word |
| `03-range-anchor-mushaf-390.png`, `03-range-done-mushaf-390.png` | **F1**: failed range in mushaf (no anchor; one word marked) |
| `03-range-anchor-verses-390.png`, `03-range-done-verses-390.png` | Range working in verse view (8 words) |
| `03-finish-summary-{mushaf,verses}-390.png` | Finish summary |
| `03-zero-session-summary-390.png`, `03-zero-session-progress-390.png` | **F4**: 0 s session counted as an active day and a streak |
| `04-after-next-mushaf-{390,1440}.png` | **F2**: next page opens scrolled down, top lines hidden |
| `04-after-next-verses-{390,1440}.png` | Verse view after a page turn (top) |
| `05-word-popover-390.png` | Popover outside a session |
| `06-reload-midsession-390.png` | After reload: session and marks intact |
| `07-switch-{mushaf,verses}-{uthmani,tajweed,indopak}-390.png` | Same marks across all 6 script × layout combinations |
| `08-overlay-{off,subtle,full}-{390,1440}.png` | Overlay levels (seeded) |
| `09-mistakes-list-{390,1440}.png`, `09-jump-from-mistakes-{mushaf,verses}-{390,1440}.png`, `09-mistakes-after-back-390.png` | Mistakes list, jump to word, back |
| `09-progress-seeded-{390,1440}.png`, `09-heatmap-tap-to-page5-390.png` | Progress (seeded), heatmap tap |
| `11-palette-kahf-1440.png`, `11-palette-enter-2-255-1440.png`, `11-palette-start-from-mistakes-1440.png` | ⌘K |
| `12-keyboard-focus-1440.png`, `12-shift-click-range-1440.png` | Keyboard focus ring; shift-click range |
| `13-sessions-during-active-1440.png` | **F5**: live session listed, no way back to it |
| `14-offline-reload-p50-*.png`, `14-offline-p51-*.png`, `14-offline-p300-uncached-*.png` | Offline |
| `15-idle-session-replaced-390.png`, `15-ayah-sheet-in-session-390.png` | **F6**: idle replacement (only "Marked" toast); ayah sheet in a session |
| `16-dark-p604-range-across-surah-390.png` | Dark theme, p. 604: touch range across a surah header (5 words, exact) |

## Findings

No P0: no data loss, wrong text, garbage glyphs or broken core flow was seen in any journey.

- **F1 [P1] memorise / range — a long-press on a word in the top ~100 px of the screen cancels its own range, and words under the chip cannot be the range end.**
  - **What:** `RangeHint` is a fixed chip at the top of the screen (`top: 3.5rem`, 235×40 px at x 77–312, z-40). It appears as soon as the long-press fires, which is under the finger when the anchor word is in that band. When the finger lifts, the `click` lands on the chip's `onClick={onCancel}`, so the anchor is set and then cleared at once. The store trace was `null → 2:6:3 → null`. The chip also covers the first visible line, so a word there cannot be tapped as the range end.
  - **Reproduced:** 3 times in fresh contexts, mushaf p. 3 at 390, word 2:6:3 at y = 86 (the first line of the page just under the header, or of any scrolled view).
  - **Caveat for T16:** the self-cancel was reproduced with CDP-emulated touch. That emulation delivers a `click` on release and no `contextmenu`, and a real phone may not send that click after a long-press. Check the self-cancel on a device. The other half, the chip covering the first visible line so those words cannot end a range, does not depend on emulation: `elementFromPoint` at the word returned the chip. The fix is the same either way.
  - **Where:** `src/features/memorise/RangeHint.tsx:8-12`; `03-rangehint-covers-anchor-390.png`.
  - **Expected:** the hint never sits over the text. Put it by the session bar or in the header, or ignore the click that ends a long-press, so a long-press anywhere starts a range and any visible word can end it.
  - **Resolved (T16):** the chip now sits above the session bar at the bottom (right-aligned on desktop), never over the first lines; it cancels only on a press that started on the chip (or keyboard), so the click ending a long-press cannot cancel it. memorise.cjs range checks pass at 390 and 1440.
- **F2 [P1] reader / page turn — in mushaf view the next or previous page opens at the old scroll position, not at its top.**
  - **What:** `goToPage` calls `router.replace(…, { scroll: false })`. On a laptop the mushaf page is taller than the viewport, so after scrolling down to the Next button (or pressing ArrowLeft) page 51 opens with scrollY 391 and its first ~5 lines hidden above. At 390 the offset was 85 px. Someone reciting starts mid-page and has to scroll up on every page turn. Verse view opened at the top in both runs.
  - **Reproduced:** at both widths.
  - **Where:** `src/lib/nav.ts:68`; `04-after-next-mushaf-1440.png`.
  - **Expected:** a page turn scrolls to the top of the new page. Keep `scroll:false` only for the `?v=&w=` focus jumps.
  - **Resolved (T16):** `goToPage` in `src/lib/nav.ts` scrolls to the top after the page change; `?v=&w=` jumps keep their focus scroll.
- **F3 [P2] keyboard — no keyboard path to a word.**
  - **What:** Tab cycles header → page nav → session bar → back to the header. `[data-word-key]` elements have no `tabindex` (0 focusable). Inside a session there is no key that marks a word, and outside it nothing opens the popover or the ayah sheet; Space only scrolls. Mouse and trackpad users are fine (click and shift-click range work).
  - **Where:** `src/components/quran/WordToken.tsx:35`; `12-keyboard-focus-1440.png`.
  - **Expected:** at least ayah markers as focusable buttons, and in a session a roving focus (arrow keys, Enter to mark).
  - **Resolved (T16), partly:** every word and ayah marker is focusable (Tab) with a visible ring; Enter or Space acts as a tap (marks in a session, popover or ayah sheet outside), Shift+Enter starts a range. Arrow-key roving focus is deferred: arrows already turn pages, and Tab order works.
- **F4 [P2] sessions / activity — an accidental Start → Finish is stored as a session and counts toward activity.**
  - **What:** It records a 0 s, 0-mistake session that counts as an active day and starts a streak ("Current streak 1 day"). The big Start pill sits where the thumb rests, so this will happen.
  - **Where:** `03-zero-session-summary-390.png`, `03-zero-session-progress-390.png`.
  - **Expected:** drop, or offer to discard, sessions with no marks shorter than ~30 s; at minimum, leave them out of streaks and active days.
  - **Resolved (T16):** finished sessions under 30 s with no marks are left out of active days and streaks (`isTrivialSession` in derive.ts, Vitest case), and the finish summary offers Keep / Discard for them.
- **F5 [P2] sessions / resume — the live session cannot be reached from anywhere but the reader.**
  - **What:** The session bar only exists on `/`. `/sessions` lists the live session ("In progress", "live"), but its detail page has no "Back to recitation" link. A finished session has no "Recite again" button that starts a new session with the same scope. The spec asks for sessions that are "easy to resume and to create new ones".
  - **Where:** `src/features/sessions/SessionDetail.tsx:180-230`; `13-sessions-during-active-1440.png`.
  - **Expected:** a "Continue" link on the live session to the reader at its last page, and a "Recite again" button (same range and label) on finished sessions.
  - **Resolved (T16):** the header shows "Continue recitation" on every other screen while a session is live; the session detail shows "Continue recitation" for the live session and "Recite again" (same range and label) for finished ones.
- **F6 [P2] memorise / idle replacement — the "earlier session ended, a new one has started" notice is never seen.**
  - **What:** `replaceStaleSession` shows an info toast, and the mark's "Marked · Undo" toast replaces it straight away because both use the same toast id. The data outcome is correct.
  - **Where:** `src/features/memorise/session-utils.ts:9,118`, `WordInteractionLayer.tsx:94-99`; `15-idle-session-replaced-390.png`.
  - **Expected:** one combined toast ("Marked · new session started · Undo"), or show the notice after the undo window.
  - **Resolved (T16):** one combined toast: "Marked · new session (the earlier one ended after 30 idle min)" with Undo.
- **F7 [P2] progress — Back from a heatmap jump returns to `/progress` scrolled to the top.**
  - **What:** Seeded data, cell for page 600 scrolled into view. On Back, scrollY went 765 → 0 at 390 and 568 → 0 at 1440, so every heatmap round trip loses the place. The Mistakes list does restore its scroll (3991 px kept).
  - **Where:** journey 9b; `src/features/progress/QuranHeatmap.tsx:53`.
  - **Expected:** scroll restored on Back, as `/mistakes` does.
  - Deferred: the progress screen renders after its live queries resolve, so the browser's restore runs on an empty page; a fix needs saved scroll state per screen. Low impact for daily use.
- **F8 [P2] jump — a surah result goes to the surah's first page, not the surah.**
  - **What:** "kahf" → `/?p=293`. The header then shows surah 017 (the page opens with the end of Al-Isra), and nothing pulses at 18:1. The same applies to every surah that starts mid-page.
  - **Where:** `src/features/jump/jump-query.ts:51`.
  - **Expected:** `readerHref({ verse: \`${id}:1\` })`, so the reader focuses the surah's first verse.
  - **Resolved (T16):** surah results go to `/?v=N:1` and juz results to the juz's first verse; settings.cjs expectations updated.
- **F9 [P2] jump — common spellings find nothing.**
  - **What:** "yaseen" and "juz amma" return "Nothing matches". "yasin", "mulk", "nas", `الكهف`, "cow", "114" and "p604" all work.
  - **Where:** `src/features/jump/jump-query.ts` (`scoreSurah`, juz regex).
  - **Expected:** a small alias list for common transliterations and named juz (Amma, Tabarak).
  - **Resolved (T16):** aliases added (yaseen, yaasin and similar; amma / juz amma → 30, tabarak → 29, qad sami → 28).
- **F10 [P2] PWA — offline page turns do a full reload.**
  - **What:** The RSC payload for `/?p=N` is not cached, so Next logs `Failed to fetch RSC payload … Falling back to browser navigation` (console.error) and reloads the app on every offline page turn. It still works, because the HTML and data are cached.
  - **Where:** `public/sw.js` (only visited RSC requests are cached); `14-offline-p51-390.png`.
  - **Expected:** either cache the reader route's RSC payload once (it is the same shell for every `?p=`), or turn pages without a router fetch, so offline turns stay instant and the console stays clean.
  - Deferred: offline page turns work (full reload from cache); changing RSC caching or routing is a larger change than this pass should take.
- **F11 [P2] progress — activity-calendar days are not actionable.**
  - **What:** Day cells are `role="img"` with a tooltip only, so you cannot open that day's sessions.
  - **Where:** `src/features/progress/ActivityCalendar.tsx:99`.
  - **Expected (nice-to-have):** a click on a day with activity opens `/sessions` filtered to that day.
  - Deferred: needs a day filter on `/sessions`, a new feature rather than a fix.
- **F12 [P2] memorise / toast — the Undo toast covers about 58 px of text just above the session bar on phones for 2.5 s after every mark.**
  - **What:** Taps pass through it correctly (verified), but while reciting fast the words under it are hidden, so the next mistake can fall under the toast.
  - **Where:** `src/features/memorise/session-utils.ts:16`; `02-word-under-toast-before-390.png`.
  - **Expected:** a compact toast that does not cover the reading column (for example, folded into the session bar as "Marked · Undo"), or a translucent one.
  - Deferred: taps already pass through the toast to the word below; folding Undo into the session bar is a design change. The toast is now cleared when the live list or range chip opens.
- **F13 [P2] marking accuracy — some mushaf word targets are very narrow on a phone.**
  - **What:** Particles on p. 2 at 390 are about 11×33 px, and nothing makes the tap area bigger than the glyph. No mis-tap happened in the tests, which tapped word centres, but a thumb will miss. Overlaps with T13's tap-target check.
  - **Where:** `02-session-10marks-390.png`.
  - **Expected:** hit-testing that picks the nearest word within a few px, or padding inside the line that does not change the justification.
  - Deferred: nearest-word hit-testing needs geometry per line and device testing; no mis-taps were seen. Range marking and the live list make misses cheap to fix.

Counts: P0 0 · P1 2 · P2 11.
