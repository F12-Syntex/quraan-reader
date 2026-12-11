## VETO

CEO GATE 4 (screens).

This is close. The shell is calm and the reader is beautiful. The memorise loop works: tap, mark, undo, finish. The insights screens finally look like one product, and dark mode holds everywhere. I am still not shipping it, for two reasons.

1. **We cut the Quran with an ellipsis.** On the phone, the Mistakes list and the session detail show Arabic verse text cut mid-word with "…". This is a regression: the baseline showed the whole phrase. The text the whole app exists to serve must never be truncated like a long file name. That alone is a veto.
2. **The rest of the vetoes are all the same kind of failure: labels that don't fit.** These are "Juz …", "Al-Huma…", "Mon 30 N…" and "5, 9, 50, 56…". There is also a "Clear marks" button that runs into its card edge, and a page arrow half under the inspector. None of this is a taste question. Each one is something a user can see is unfinished.

Two smaller drifts from the approved plan have no logged reason. The clear-marks Undo shows two status capsules at once, where the plan allows one message. The verses page frame is cut square, where the wireframe shows a closed page.

I checked every shot in `after/INDEX.md` (175, 0 missing): individually where it mattered, and the rest on contact sheets. I served the existing production build (`out/`, built after the last `src` commit) on :4173 and emulated reduced transparency live. The tab bar, sheets and inspector all go solid, so that requirement is met.

## GATE 3 conditions

| # | Condition | Result |
|---|---|---|
| 5a | Word popover at 390 is 100% − 32, so "Clear marks" clears the card edge | **Pass** at 390 (`word-popover-390-light/dark.jpg`). It fails at 1440, which is a new finding (C1 below). |
| 5b | Alert buttons stack full width on phone | **Pass.** `ConfirmDialog.tsx:89` is the one shared layout (`flex-col-reverse`, action on top) (`reader-clear-marks-confirm-390-*.jpg`). |
| 6a | Every empty state has a **Start recitation** button | **Pass** (`progress-empty-*`, `mistakes-empty-*`, `sessions-empty-*`). |
| 6b | The Mistakes stat tile stays a link with "›" | **Pass** (`progress-*`, `progress-with-live-session-*`). |

## Per-area verdict

### A. Shell and navigation: VETOED (2 fixes)

**Approved:** the tab bar (phone) and the centred segmented tabs (desktop). Also the title capsule with ⌘K, the right cluster, back capsules, the mini pill and "Continue recitation" capsule, the desktop palette, the settings content and order (including Data), the backup busy and merged states, and the loading and error states.

1. **The settings inspector half-covers the right page arrow at 1440.** See `settings-sheet-top-1440-light/dark.jpg` and `settings-backup-section-1440-light/dark.jpg`; I confirmed it live with reduced transparency too. The page frame is about 474 px wide, not the planned 417, so the 360 px inspector no longer clears the arrow. The DESIGN_DECISIONS line "inspector blocks" is about arrow *keys*. It is not a licence to cover the control. **Fix:** in `src/components/shell/PageNav.tsx` (`MarginArrow`) and the inspector form of `src/components/system/Sheet.tsx`, either hide the margin arrows while an inspector is open (today they stay clickable under its edge), or shift the page and arrows left so the arrow stays fully visible. Never leave a control half under glass.
2. **The palette at 390 clips its suggestion chips: "amma" is cut off at the edge** (`jump-palette-empty-390-light/dark.jpg`). The whole results card is narrowed to make room for the ✕ circle. The wireframe keeps the results card full width and puts the ✕ beside the field only. **Fix:** in `src/features/jump/JumpPalette.tsx` / `src/components/system/Palette.tsx` (phone layout), give the results card the full width again and narrow only the field row for ✕. Alternatively, make the chip row scroll horizontally with a fade, so no chip is cut mid-word at rest.

### B. Reader: VETOED (2 fixes)

**Approved:** the mushaf in Uthmani, Tajweed and IndoPak at p1, p50 and p604, light and dark. Also the overlays (off, subtle, full), the deep-link pulse, error and loading, page turn controls, the word-by-word verses layout, the ayah sheet at 390, and reduced motion. The Quran text is never blurred or distorted.

1. **The ayah inspector at 1440 collides with the page arrow and the session pill.** In mushaf it half-covers the right arrow (`ayah-sheet-mushaf-1440-light/dark.jpg`). In verses it hides the right arrow, and "Start recitation" peeks out under the sheet's bottom edge (`ayah-sheet-verses-1440-light/dark.jpg`). **Fix:** the same arrow rule as A1 (`PageNav.tsx`). In `src/features/verses/AyahSheet.tsx` / `Sheet.tsx`, also cap the inspector's height so it ends above the bottom-band pill, or hide the pill while the inspector is open.
2. **The scrolling page frames are cut square at the bottom, slicing a line of Arabic or translation.** This affects `reader-verses-p50-390-*`, `-768-light` and `-1440-*`, as well as `reader-verses-wbw-p50-*` and `reader-script-indopak-p50-390/1440-*`. The approved wireframe (`wireframes/reader-verses-390.png`) shows a closed page with rounded bottom corners and inner padding. What shipped is an open, square crop that looks like a bug, and is the only place where paper loses its radius. **Fix:** in `src/components/shell/ReaderScreen.tsx` (the scrollport at line 236) with `src/features/verses/VerseView.tsx` and `src/features/mushaf/FlowPage.tsx`, make the paper a complete rounded card with bottom padding and scroll its content inside it (clip to the card's radius, with an optional soft fade at the inner edge). Text will still scroll out of view, but it will leave through the page's rounded edge, not a hard cut in the frame.

### C. Memorise: VETOED (2 fixes)

**Approved:** the start sheet (Surah / Pages / Juz, search, label, primary Start) at 390 and 1440, the live pill, and the status line "Marked ×2 · Undo". Also range armed ("Tap the last word · Cancel"), live marks as a phone sheet and as the desktop anchored card, the summary (big mistake count, Done primary, View session), the clear-marks confirm (action on top on phone, side by side on desktop), and progress with a live session. The 390 word popover's width is right (GATE3 5a).

1. **The word popover at 1440: "Clear marks" runs into the card's right edge** (`word-popover-1440-light/dark.jpg`). The popover is about 300 px wide and the two text actions don't fit in it. The pointer to the word that LAYOUT_PLAN §3.3 and `wireframes/word-popover-1440.png` call for is also missing at every width, even though the comment in `src/features/memorise/WordPopover.tsx` says it is there. **Fix:** in `WordPopover.tsx`, lay the secondary actions out as two equal capsules inside the card's padding, as in the wireframe, at the planned 300 px (widen only if they still don't fit). Add the arrow (`GlassPopoverContent` arrow, or Radix `Popover.Arrow`) so it points at the tapped word.
2. **Clear-marks Undo shows two status capsules at once:** "Marked · Undo" plus "Cleared 2 marks · Undo". At 390 they stack, the second sitting tight above the tab bar. At 1440 they sit side by side (`reader-clear-marks-undo-390-light/dark.jpg`, `reader-clear-marks-undo-1440-light/dark.jpg`). LAYOUT_PLAN §1.4 says one message at a time, newest wins. The wireframe (`wireframes/reader-clear-undo-390.png`) shows one capsule. The "kept Undo" behaviour (commits `0f89251`, `f6ad092`) is not in DESIGN_DECISIONS.md. **Fix:** in `src/features/memorise/ReaderStatusLine.tsx`, show one capsule, and **keep both undos reachable for their full 8 s (feature parity, F143)**. For example, the newest message takes the line and the older Undo survives as a compact count badge inside it ("Cleared 2 marks · Undo · 1 more"). During a live session, the older Undo can instead stay reachable from the live-marks list. If the team believes two capsules is right, log it in DESIGN_DECISIONS with the reason and move the phone stack clear of the tab bar. Unlogged drift doesn't pass.

### D. Insights: VETOED (5 fixes)

**Approved:** the Progress hero and stat tiles, the calendar with its range label, recent sessions, and Sessions list and detail structure. Also the map's Pages, Juz and Surahs modes and the surah pane on desktop, the Recite again primary, and all empty states. Dark mode is sound.

1. **Arabic Quran text is cut mid-word with "…"** in Mistakes rows at 390 (`mistakes-390-light/dark.jpg`, `mistakes-words-390-light/dark.jpg`: "ٱلْكِ…", "هَٰذَا …"), and in session detail at 390 (`session-detail-390-light/dark.jpg`: "فَأَمَّا ٱلَّ…"). The baseline showed the full phrase. The sources are `src/features/mistakes/MistakeRow.tsx:51`, `src/features/sessions/SessionMistakeRow.tsx:73`, and `src/features/memorise/LiveMarks.tsx:39`, which uses the same pattern. **Fix:** never CSS-truncate Quran text. Choose the number of context words to fit, cutting only at word boundaries (drop whole words, mark the elision with a separate "…" outside the Arabic run). Alternatively, let the phrase wrap to a second line.
2. **The Map at 390 truncates the Juz row labels to "Juz …" from Juz 10 down** (`mistakes-map-page-390-light/dark.jpg`; `src/components/system/HeatmapShells.tsx:324`). **Fix:** size the label column to fit "Juz 30" (LAYOUT_PLAN §3.12 asks for a marker column; on phone use the bare number "30" or "J30" with the full label in the accessible name). Don't truncate.
3. **The desktop surah pane truncates names to "Al-Huma…"** (`mistakes-1440-light/dark.jpg`, `mistakes-words-1440-*`, and every `mistakes-map-*-1440-*`; `src/features/mistakes/SurahBreakdown.tsx:32`). **Fix:** give the name column the space (the pane is wide enough if the Arabic chip and count are fixed width), or let the name wrap. "Al-Humazah" is ten characters.
4. **The Sessions list at 390 truncates the date to "Mon 30 N…"** (`sessions-390-light/dark.jpg`; `src/features/sessions/SessionList.tsx:40`). **Fix:** use a fixed date column wide enough for the longest short date ("Mon 30 Nov"), or a shorter format on phone ("30 Nov"). Don't truncate the one fact the row is about.
5. **The session detail Pages tile truncates at every width ("5, 9, 50, 56…")**, with only a `title` tooltip that touch users can't reach (`session-detail-390-light/dark.jpg`, `session-detail-1440-light/dark.jpg`, `sessions-detail-768-light.jpg`; `src/features/sessions/SessionDetail.tsx:287`). **Fix:** let the tile span the full row and wrap. Alternatively, summarise it ("4 pages") with the list on a second line or in the mistakes list's headers. Data must not hide behind a tooltip.

## Polish notes for Phase 5 (not blocking)

- The title capsule has no ⌄ affordance, as the wireframe shows. Add it, or log its removal.
- Empty states are a bare sentence plus a tinted capsule. The wireframe has a card, an icon and a filled primary. The 1440 copy leaves "reader." as a widow; balance the text or widen the measure.
- Title left edges differ across tabs at 1440: Progress at about 240, empty Mistakes and Sessions at about 360, Mistakes with its pane at about 522. Pick one rule.
- The settings inspector at 1440 stacks the Layout row while Script stays inline. Make them consistent.
- At 768 the settings inspector covers the page and the pill (`settings-sheet-768-light.jpg`). Consider the phone sheet below 1024.
- The calendar heatmap doesn't fill its card at 390 and 768.
- Section headers are mixed: "BY SURAH", "READING" (caps) against "Recent sessions" and "Mistakes in reading order" (sentence case). Choose one style per level.
- The By surah rows dropped the English meaning shown in the wireframe and baseline.
- The light mistake heatmap ramp is too pale: the top step against empty is about 1.4:1. Steepen the top two steps.
- Desktop live marks shows Finish twice, on the anchored card and on the pill. Keep one.
- The session detail placeholder title ("Free recitation") is grey enough to read as disabled. It measured 3.82 at 390 light, which passes only as large text.
- When the sheet is open at 1440, the "Backup merged" toast sits bottom-centre over the list, not top-centre as logged.
- In `progress-bottom-1440-*`, the scrolled title is half visible under the band. Fade it under the band, or snap it.
- The reduced-transparency and reduced-motion evidence (`*-reduced-*-1440-light.jpg`) has no glass over content, so the shots prove nothing. Re-shoot with a sheet open and the list scrolled under the bars. (I verified live that the bars and sheets go solid.)
- There is no after-shot of the import confirm. The only one (`phase4/A/import-confirm-390-light.jpg`) predates the shared `ConfirmDialog` order. Add it to `capture-after.cjs`.
- The Arabic boxes in mistake rows are ragged widths. Align them to a right edge with consistent padding.
- The folio is faint in dark mode.
- The phone Sessions title sits tight under the top band (`sessions-empty-390-*`). Add 8 px.

## Round 2

### APPROVED

This is the app now. Every veto from round 1 has landed, and none of the fixes is a patch over the problem. The inspector makes room instead of covering things. The page is a closed sheet of paper, and the ayat scroll inside it with no fade over the text. The popover points at the word it is about. The status line shows one message, and +1 keeps the other Undo reachable. Quran text is never cut. Every changed plan is logged in DESIGN_DECISIONS.md under "Gate 4 round 1 fixes", and I judged against that log.

Two things the fixes introduced still need fixing. They don't stop the gate, but they are **conditions for Phase 5** (below), not polish.

**Coverage.** At full size I opened the per-fix close-ups in `gate4-fixes/R`, `gate4-fixes/M` and `gate4-fixes/I` that matter for each fix. I read all 175 re-shot `after/` screens on contact sheets, and opened four of them at full size: `reader-verses-p50-768-light`, `progress-with-live-session-390-light`, `session-summary-dialog-390-light` and the 1440 inspector states. The typecheck, lint, 78 tests, build, 60-step smoke run and check scripts were run by the lead; I did not rerun them.

### Round 1 fixes

| Fix | Result | Evidence |
|---|---|---|
| A1 Settings inspector vs arrow | **Pass.** The page and both arrows slide left and clear the inspector. | `after/settings-sheet-top-1440-*`, `after/settings-backup-section-1440-*` |
| A2 Palette chips at 390 | **Pass.** The results card is full width and "amma" is whole; only the field row narrows for ✕. | `gate4-fixes/R/jump-palette-empty-390-light/dark` |
| B1 Ayah inspector vs arrow and pill | **Pass.** It clears both arrows and ends above the pill. At 1100 the arrows hide and the status-line chevrons turn the page (logged). | `gate4-fixes/R/ayah-sheet-mushaf-1440-*`, `ayah-sheet-verses-1440-*`, `ayah-sheet-verses-1100-light` |
| B2 Square-cut page frame | **Pass.** It is a closed rounded card at every width, and text scrolls out through its rounded edge, with no fade over ayat. | `gate4-fixes/R/reader-verses-p50-*`, `reader-script-indopak-p50-*` (including `scrolled-end`), `after/reader-verses-p50-768-light` |
| C1 Popover actions and pointer | **Pass.** Two equal capsules sit inside a 300 px card, and the arrow points at the word at 390 and 1440. | `gate4-fixes/M/word-popover-390-*`, `word-popover-1440-*` |
| C2 Two Undo capsules | **Pass.** One capsule, with +1 bringing the other message forward. Both undos last their full 8 s, and the change is logged. The +1 badge measures about 6.2 (light) and 5.6 (dark). | `gate4-fixes/M/reader-clear-marks-undo-*`, `reader-clear-marks-undo-other-*`, `reader-range-with-kept-undo-*` |
| D1 Arabic cut with "…" | **Pass.** Arabic wraps between whole words and no ellipsis remains, in Mistakes, session detail and live marks. | `gate4-fixes/I/mistakes-390-*`, `session-detail-390-*`, `gate4-fixes/M/session-live-marks-panel-390-light` |
| D2 "Juz …" on the 390 map | **Pass.** Juz 1 to Juz 30 are all in full. | `gate4-fixes/I/mistakes-map-page-390-*` |
| D3 "Al-Huma…" in the surah pane | **Pass.** It reads "Al-Humazah" in full. | `gate4-fixes/I/mistakes-1440-*` |
| D4 Sessions date "Mon 30 N…" | **Pass.** It reads "Mon 30 Nov" in full. | `gate4-fixes/I/sessions-390-*` |
| D5 Pages tile cut off | **Pass.** The tile shows a count, with the full list as visible reader links below it (logged). | `gate4-fixes/I/session-detail-*`, `sessions-detail-768-light` |

### Conditions for Phase 5 (required, introduced by the round 1 fixes)

1. **The summary tile reads as a page number.** When a session covers one page, the tile says **"Page" over "1"**, directly above "Read on page **50**". Round 1 showed "Page 50", so a reader now sees "page 1" (`after/session-summary-dialog-390-light/dark.jpg`, `-1440-light/dark.jpg`). **Fix:** in `src/features/memorise/SessionSummaryDialog.tsx:90`, keep the label "Pages" for every count, or show the value as "1 page". Apply the same check to the session detail tile.
2. **"Free recitation" wraps on some rows and not others.** In the same list the label is one line next to "6 mistakes" but breaks onto two lines next to "10 mistakes". The middle column's width depends on the count beside it. This is the side effect of D4's "titles wrap" fix. It shows in `after/sessions-390-light/dark.jpg`, `after/progress-with-live-session-390-*` (the "In progress" row), and the session list in the 1440 split view (`after/session-detail-1440-*`). **Fix:** in `src/features/sessions/SessionList.tsx` (`SessionRow`) and `src/features/progress/RecentSessions.tsx`, give the trailing count column a fixed width sized for "14 mistakes", so the title column is the same width in every row. A title may still wrap, but only because it is long.

### New polish notes (in addition to round 1's list)

- **390 map, Juz 30:** Juz 30 has more pages than the row has columns, so a short unlabelled row of dots wraps under "Juz 30" (`after/mistakes-map-page-390-*`). Either size the columns for the longest juz, or let the last row read as a continuation with an indent.
- **No cue that a framed page continues.** With the scrollbar hidden and no fade over ayat, a flowing page whose visible last line ends cleanly (IndoPak 1440, `gate4-fixes/R/reader-script-indopak-p50-1440-dark.jpg`) doesn't show that it scrolls. Add a faint mark outside the text area, such as a small chevron or a soft shadow under the card's inner bottom edge. Never put a fade over ayat.
- **The page no longer centres under the tab bar** while an inspector is open (logged), and the jump is large at 1440. Make sure the slide is animated, and instant under reduced motion.
- At 768 the settings inspector still covers the page and pill (round 1 note stands).
