# Feature inventory (Phase 0 baseline)

Every behaviour of Hifz Reader that the redesign must keep. Derived from the code in `src/`,
`public/sw.js` and the `__checks__` scripts, not from the docs alone.

How to read a line: `ID | feature | where | HOW TO VERIFY (Playwright) -> expected`.

Conventions for the verify steps:
- Base URL `http://localhost:4173` (`npm run build && npm run preview`).
- `await page.evaluate(() => window.__hifz.seedDemo())` seeds 45 finished sessions and about 400 marks (pages 1-60, 582-604, always 1, 2, 50, 604). `__hifz.clearAll()` empties them. `__hifz.stores.ui` / `.settings` are the Zustand stores.
- Reader ready: `[data-reader-ready="true"]` on the reader page. Other screens: `[data-screen-ready="true"]`.
- Settings persist in `localStorage['hifz-settings']` (zustand persist envelope `{state, version:1}`); theme in `localStorage['theme']` (next-themes).
- Word tokens: `[data-word-key="s:a:w"]`, ayah markers add `[data-end]`; past-mistake level `[data-m="1..4"]`; marked in the active session `[data-s]`; range start `[data-anchor]`; jump pulse `[data-focus]`.
- Test on 390x844 (touch) and 1440x900 (mouse) wherever a line says "both".

---

## 1. Routes and deep links

| ID | Feature | Where | Verify -> expect |
|---|---|---|---|
| F001 | Static routes `/`, `/progress`, `/mistakes`, `/sessions` (static export, no dynamic segments) | `src/app/*/page.tsx`, `next.config.ts` | `goto` each -> HTTP 200, `[data-reader-ready]` on `/`, `[data-screen-ready]` on the others |
| F002 | `/?p=N` opens Madani page N; N clamps to 1..604; non-numeric ignored | `src/lib/nav.ts` `useReaderLocation` | `/?p=50` -> `[data-reader-ready][data-page="50"]`; `/?p=9999` -> data-page 604; `/?p=0` -> 1; `/?p=abc` -> falls back to last page |
| F003 | `/?v=S:A` opens the page containing that verse and centres + pulses it | `nav.ts`, `ReaderScreen.useFocusPulse` | `/?v=3:7` -> page 50, `[data-verse-key="3:7"][data-focus]` appears (verse words in mushaf; block in verses layout) and clears after ~1.6 s |
| F004 | `/?v=S:A&w=N` focuses that single word | same | `/?v=3:7&w=3` -> `[data-word-key="3:7:3"][data-focus]`, scrolled to viewport centre |
| F005 | No query: opens `settings.lastPage` (default 1) | `nav.ts` | set `hifz-settings.state.lastPage=77`, `goto('/')` -> data-page 77; first visit (clean storage) -> page 1 |
| F006 | Page changes use `router.replace` (no history entries) and save `lastPage`; page turn scrolls to top | `nav.ts goToPage` | press ArrowLeft twice -> URL `?p=` +2, `history.length` unchanged, `scrollY===0`, `localStorage.hifz-settings` lastPage updated |
| F007 | Invalid verse key in `?v=` ignored (falls to p / lastPage) | `nav.ts` `isVerseKey` | `/?v=3:999` -> no `[data-focus]`, page = lastPage |
| F008 | `/mistakes?surah=N` pre-selects the surah filter (1..114 only) | `MistakesScreen initialSurah` | seed; `/mistakes?surah=2` -> Surah select shows Baqarah, only `[data-surah-group="2"]`; `?surah=500` -> All surahs |
| F009 | `/sessions?id=<uuid>` shows one session; unknown id shows not-found | `SessionsScreen`, `SessionDetail` | click a row -> URL has `?id=`, `[data-session-detail]`; `?id=nope` -> `[data-not-found]` and a back link |
| F010 | Heatmap cells and mistake rows deep-link into the reader (`/?p=` or `/?v=&w=`) | `QuranHeatmap`, `MistakeRow`, `SessionMistakeRow`, `SurahBreakdown` | click `[data-page-cell="50"]` -> `/?p=50`; click a `[data-mistake-row]` -> `/?v=S:A&w=N` with the word pulsing |
| F011 | Progress "By surah" row links: rows with mistakes -> `/mistakes?surah=N`, else reader page | `SurahBreakdown` | click `[data-surah-row]` with `data-count>0` -> `/mistakes?surah=`; with 0 -> `/?p=` |

## 2. Shell, header, navigation

| ID | Feature | Where | Verify -> expect |
|---|---|---|---|
| F020 | Sticky 48 px app header on every route; border appears after scrolling >4 px; safe-area top padding | `AppHeader.tsx` | scroll reader 200 px -> header border colour changes from transparent |
| F021 | Navigate menu (hamburger, label of current screen from `sm`): Reader, Progress, Mistakes, Sessions; `aria-current="page"` on current | `AppHeader` | click `[aria-label="Navigate"]` -> 4 menu items; click Progress -> `/progress` |
| F022 | Reader title button: surah name glyph (surah-names font), "Juz N", plus " · Page N" only in verses layout; opens jump palette | `AppHeader ReaderTitle` | on `/?p=50` -> text "Juz 3", no "Page"; switch to verses -> "Juz 3 · Page 50"; click -> `[data-jump-palette]` |
| F023 | Layout toggle: two icon buttons from `sm` (`aria-pressed`), one cycling button on phones; reader route only | `AppHeader` | 1440: click "Verse by verse layout" -> `main[data-layout="verses"]`; 390: click "Switch to verse by verse" -> same; absent on `/progress` |
| F024 | "Aa" reading-settings button; search button with `⌘K` hint from `lg` | `AppHeader` | click `[aria-label="Reading settings"]` -> `[data-settings-sheet]`; `kbd` ⌘K visible at 1440 only |
| F025 | "Continue recitation" pill in the header centre on non-reader routes while a session is active; links to `/` | `AppHeader LiveSessionLink` | start a session, `goto('/progress')` -> `[data-live-session-link]` visible, click -> `/` |
| F026 | Providers: ClientOnly mount gate, `reconcileActiveSession()` runs before any child renders, next-themes (`class`, default system), theme-color meta follows resolved theme, sonner Toaster bottom-centre (1 visible) | `Providers.tsx`, `ClientOnly.tsx` | on load no hydration warnings (console clean); set theme dark -> `html.dark`, `meta[name=theme-color]` = `#0b0b0c` (light `#f7f3ea`) |
| F027 | Document metadata: title "Hifz Reader", manifest link, apple-touch-icon, viewport-fit cover | `src/app/layout.tsx` | `page.title()` = "Hifz Reader"; `link[rel=manifest]` href `/manifest.webmanifest` |

## 3. Reader: mushaf layout

| ID | Feature | Where | Verify -> expect |
|---|---|---|---|
| F030 | Mushaf page N: exact Madani line slots (15 rows; pages 1-2 have 8), glyph fonts QPC V2 (`p{N}-v2`) | `MushafView`, `GlyphPage` | `/?p=50` -> 15 rows, row1 `[data-slot="surah"][data-surah="3"]`, row2 `[data-slot="basmala"]`; `/?p=1`, `?p=2` -> 8 rows; `[data-word-key]` count equals page word count |
| F031 | Line justification: one flex row per line, `rtl`, no wrapping, widest line = column; centred lines centred; refits on resize (ResizeObserver) | `GlyphPage`, `MushafView` | (mushaf.cjs) every text row `scrollWidth<=clientWidth+1`; resize 1440->390 re-fits with no overflow |
| F032 | Glyph column fits screen height on laptop (floor 22 rem, cap 34 rem x fontScale); phones are width-limited | `MushafView GLYPH_COLUMN` | 1440x900 p50: whole page visible with `scrollHeight` of main near viewport (no scroll needed) |
| F033 | Folio: Arabic-Indic page number under the page, `aria-label="Page N"` | `MushafView` | `[aria-label="Page 50"]` text `٥٠` |
| F034 | Page font loading: glyph text hidden (`visibility:hidden`) and `PageSkeleton` shown until the font is ready; `data-reader-ready` false meanwhile; never a fallback font | `MushafView`, `page-fonts.ts`, `PageSkeleton` | delay `**/fonts/qpc-v2/p77.woff2` 2 s -> skeleton `[data-skeleton]` visible, no glyph text visible, then ready |
| F035 | Neighbour prefetch: pages N-1 and N+1 data and fonts preloaded | `MushafView`, `page-fonts.ts` | after ready on p50, requests for `/data/page/49.json` and `/51.json` seen |
| F036 | Script Uthmani (QPC V2 glyph) | settings `script` | default; `[data-render-mode="qpc"]` |
| F037 | Script Tajweed: QPC V4 COLRv1 colour font where supported (`tajweed-colr`), otherwise coloured flowing Uthmanic Hafs text (`tajweed-css`) with a note in settings | `useRenderMode`, `GlyphPage`, `FlowPage`, `TajweedText`, `tajweed.ts` | set script tajweed -> `[data-render-mode]` is `tajweed-colr` (Chromium) ; coloured spans in css mode; settings shows `[data-tajweed-note]` only when COLR unsupported |
| F038 | Script IndoPak: Nastaleeq flowing text, justified, every word once, no overflow | `FlowPage`, `indopak.ts` | set script indopak -> `[data-render-mode="text"]`, each word key once, no horizontal overflow |
| F039 | Arabic containers `dir="rtl" lang="ar" translate="no"`; chrome stays LTR | everywhere | `evaluate` all `[data-word-key]` parents have `dir=rtl` |
| F040 | Page prev/next buttons under the page (Next = left chevron, Prev = right chevron), disabled at 604 / 1; sr-only live "Page N of 604" | `PageNav.tsx` | `/?p=604` -> "Next page" disabled; `/?p=1` -> "Previous page" disabled; click Next on p50 -> p51 |
| F041 | Keyboard: ArrowLeft = next page, ArrowRight = previous (RTL); ignored with modifiers, in inputs/menus/listboxes, or while a dialog is open | `PageNav` | press ArrowLeft on p50 -> p51 ready; with settings sheet open -> no change |
| F042 | Swipe: horizontal swipe right = next, left = previous (dx>=70, mostly horizontal, <700 ms), single finger, inside `main[data-layout]`, not inside a dialog | `PageNav` | touch emulation: dispatch touchstart/touchend with dx=+120 -> p51; dx=-120 -> p49; dy dominant -> no change |
| F043 | Rapid next/prev steps from the pending page (key repeat safe) | `nav.ts pending` | press ArrowLeft 3x quickly -> p53 |
| F044 | Page error state: "This page could not be loaded. Check your connection." with a retry button; no word tokens; Retry recovers | `ReaderError.tsx`, `MushafView onRetry` | route-abort `**/data/page/77.json`, `goto('/?p=77')` -> `[role=alert]` and 0 `[data-word-key]`; unroute, click the button -> ready |
| F045 | Page font failure -> same error state; retry reloads the font | `MushafView`, `retryPageFont` | abort `**/fonts/qpc-v2/p51.woff2`, ArrowLeft -> `[role=alert]`; unroute + "Try again" -> ready |
| F046 | Loading state: skeleton lines (page height reserved, 8 rows for p1-2) | `PageSkeleton.tsx` | delay `p88.json` 6 s -> `[role=status][aria-label="Loading page"]` |
| F047 | Font scale (0.8-1.6) multiplies mushaf column (`--mushaf-scale`); capped by width on phones | `MushafView`, settings | set fontScale 1.6 at 1440 -> column wider; at 390 -> same width as 1.0 (width-limited) |
| F048 | Surah header slot (decorated surah-name frame) and basmala slot are explicit data lines, not inferred | `SlotHeaders.tsx` | p50 row 1/2 as F030; p1 has no basmala slot |

## 4. Reader: verse-by-verse layout

| ID | Feature | Where | Verify -> expect |
|---|---|---|---|
| F060 | Verse view lists the verses that begin on page N; `[data-verse-view]`, blocks `[data-verse-block="S:A"]`, `aria-label="Verse S:A"` | `VerseView.tsx`, `VerseBlock.tsx` | settings layout verses, `/?p=50` -> blocks 3:1.. in order; count matches page JSON |
| F061 | Surah heading before ayah 1 verses (`[data-surah-heading]`) | `SurahHeading.tsx` | p50 first block preceded by heading for surah 3 |
| F062 | Verse key button on each block (opens ayah sheet) | `VerseBlock` `[data-verse-key-button]` | click -> `[data-ayah-sheet]` for that verse (F090) |
| F063 | Translation (Saheeh International) per verse, toggled by `showTranslation` | `VerseBlock`, settings | default shows `[data-translation]`; toggle off -> none |
| F064 | Word-by-word glosses under each Arabic word (`[data-gloss]`, none for ayah markers), toggled by `showWordByWord` | `VerseBlock` | toggle on -> `[data-gloss]` count > 0 |
| F065 | Verse view uses same script modes (uthmani/tajweed/indopak) and same word tokens (tap/mark work identically) | `VerseBlock`, `WordToken` | verses layout + indopak: `[data-word-key]` present; tap behaves as F110/F120 |
| F066 | Verse view skeleton, error + retry (verses, page data, fonts incl. neighbour) | `VerseSkeleton.tsx`, `VerseView` | delay -> `[aria-label="Loading verses"]`; abort data -> `[role=alert]` + retry |
| F067 | Reader ready signalling `[data-reader-ready]` in verse view | `VerseView` | present, flips to "true" |
| F068 | Layout / script switch keeps position (same Madani page) | `nav.ts`, stores | on p77 switch layout and script -> URL and data-page unchanged |

## 5. Memorise layer: sessions, marking, range, undo

| ID | Feature | Where | Verify -> expect |
|---|---|---|---|
| F100 | Idle session bar (bottom pill): "Start recitation" + chevron "Start a recitation of a surah, pages or juz"; phones full-width, tablets floating pill, `lg+` docked bottom-right | `SessionBar.tsx IdleBar` | `[data-session-bar="idle"]` visible both widths; at 1440 its right edge near viewport right (`lg:right-6`) |
| F101 | Start recitation (free): creates the single active session, requests persistent storage | `IdleBar`, `startSession`, `requestPersistence` | click Start -> `[data-session-bar="active"]`; `__hifz.db.sessions` has one with `endedAt===null`, `range===null` |
| F102 | Active bar: running clock `m:ss`/`h:mm:ss`, mistake count (accent when >0, `data-session-count`), scope title (label, range or "Free recitation"), Finish | `SessionBar ActiveBar`, `session-utils` | after 3 marks -> `[data-session-count="3"]`; clock text advances each second |
| F103 | Start-session dialog: tabs Surah (searchable cmdk list, shows verses and pages) / Pages (from-to numeric, 1-604 validation, `aria-invalid`) / Juz (select, shows pages) + optional label (80 chars); submit disabled when invalid; starting finishes a current session first (hint shown); navigates to the range's first page | `StartSessionDialog.tsx` | click chevron -> `[data-start-session-dialog]`; Pages from 0 -> Start disabled; choose Surah 36 Start -> URL `/?p=` first page of Ya-Sin, bar title "Ya-Sin" |
| F104 | Tap on a word during a session adds one mark (x2, x3 for repeated taps) and shows an "Undo" toast ("Marked", "Marked ×2") | `WordInteractionLayer markInSession`, `session-utils undoToast` | active session; tap a word twice -> toast "Marked ×2", `__hifz.db.mistakes` +2 for that wordKey, `[data-s]` on word |
| F105 | Undo (toast action) removes that mark; toast lasts 2.5 s; new marks replace the previous toast | `undoToast`, `undoMistake` | tap word -> click Undo within 2.5 s -> mistake count back; `[data-s]` gone |
| F106 | Haptic tick (`navigator.vibrate`) on mark/range start where supported | `vibrate()` | stub `navigator.vibrate`; tap word -> called with 8 |
| F107 | Tap movement tolerance: pointer that moved >8 px (scroll/swipe), second finger (pinch) never marks | `WordInteractionLayer` gesture | touch drag 20 px on a word -> no mark; |
| F108 | Ayah marker (`[data-end]`) tap opens the ayah sheet, never marks | `tap()` | tap `[data-end]` -> `[data-ayah-sheet]`; mistakes count unchanged |
| F109 | Session state still loading: tap does nothing rather than guess | `tap()` `s===undefined` | not practically checkable; covered by memorise.cjs ordering |
| F110 | Range: long-press a word (450 ms) on touch, or Shift+click on mouse, or Shift+Enter/Space on a focused word, sets range start (dashed `[data-anchor]`, haptic 15) | `rangeGesture`, `LONG_PRESS_MS` | 1440: shift-click word A -> `[data-anchor]` on A and `[data-range-hint]` "Tap the last word / Cancel" visible; 390: hold 500 ms -> same |
| F111 | Range completion: next tap (or shift-click) on another word marks every word between (ayah markers skipped), one Undo toast "Marked N words" removing all of them | `completeRange`, `markRange`, `deleteMistakes` | after F110 tap word 5 later -> N mistakes added, toast; Undo -> removed |
| F112 | Range cancel: long-press/shift-click the same word again, press Esc, or tap the "Cancel" chip; range cleared on page turn; start word off-page -> info toast "The first word of the range is no longer on this page." | `rangeGesture`, `RangeHint`, `ReaderScreen` | Esc -> no `[data-anchor]`, hint gone; turn page -> cleared |
| F113 | Range chip sits above the session bar, never over text; hides routine toast; a stray release of the long-press cannot cancel it | `RangeHint.tsx` | chip `bottom` > bar top; |
| F114 | Range outside a session also works (marks with `sessionId=null`) | `completeRange` | no session, shift-click A and B -> mistakes with `sessionId:null` |
| F115 | Long-press suppresses the OS context menu on touch words | `onContextMenu` | contextmenu on a touch long-press defaultPrevented |
| F116 | Keyboard marking: Tab to a word (tabIndex 0), Enter/Space = tap, Shift+Enter/Space = range; focus ring visible | `onKeyDown`, `WordToken` | focus a word, press Enter in a session -> mark; outside a session -> popover |
| F117 | Live marks panel: tap the session bar toggle to list this session's marks per word (Arabic, verse key, xN); "−" removes the latest mark of that word with an Undo toast (top); tapping a row jumps to the word and closes; Esc closes; opening dismisses the "Marked" toast | `SessionBar`, `LiveMarks.tsx` | click `[data-session-toggle]` -> `[data-live-panel]`, rows `[data-live-mark]`; click `[data-remove-mark]` -> count decreases; empty -> "No marks yet. Tap a word you got wrong." |
| F118 | Finish: ends the session, clears any range, opens the summary dialog | `ActiveBar.finish` | click Finish -> `[data-session-summary]`, bar returns to idle |
| F119 | Summary dialog: "Session finished", title and start time, Duration / Mistakes / Pages, "View session" (-> `/sessions?id=`), "Done" | `SessionSummaryDialog.tsx` | session with >=1 mark -> three stats; View session -> `/sessions?id=` |
| F120 | Trivial session (no marks and <30 s): "Nothing was recorded" with Keep / Discard (discard deletes the session, no mistakes) | `SessionSummaryDialog`, `isTrivialSession`, `deleteSession` | Start, Finish immediately -> `[data-discard-session]`; click -> session gone from `db.sessions` |
| F121 | Page tracking: each page viewed during a session is added to `session.pages` and touches `lastActiveAt` | `ReaderScreen touchSession` | in a session turn to p51 -> session `pages` includes 50 and 51 |
| F122 | Keep-alive: while interacting, session touched about once a minute; tab return/first interaction/30 s tick closes a session stale >30 min with toast "Your session ended after 30 idle minutes." | `useSessionKeepAlive.ts` | `db.sessions.update(id,{lastActiveAt: now-31min})` then pointerdown -> toast text, session ended at lastActiveAt |
| F123 | Idle-closed session + tap: the tap goes to a fresh replacement session with the same scope; toast "Marked · new session (the earlier one ended after 30 idle min)" | `liveSession`, `replaceStaleSession` | set lastActiveAt 31 min ago, tap word -> two sessions (old ended at lastActiveAt, new active), toast text |
| F124 | App start reconcile: an active session idle >30 min is finished at its last activity before the reader renders | `reconcileActiveSession`, `Providers AfterStartup` | set stale active session, reload -> `endedAt===lastActiveAt`, bar idle |
| F125 | Tap on a closed session -> info toast "That session has ended. Start a new one to keep marking." | `SessionClosedError` | race: finish session in another call then tap |
| F126 | Save failure toast "Could not save that change. Please try again." | `saveFailed` | stub `db.mistakes.add` to reject, tap -> toast |
| F127 | Storage-blocked notice: "This browser is not letting Hifz Reader save. Mistakes cannot be recorded here." (12 s, id `storage-unavailable`) | `Providers AfterStartup` | override `indexedDB.open` to throw before load -> toast appears once |
| F128 | In-session mark overlay: words marked this session get `[data-s]` outline (always visible, even with overlay Off) | `WordToken`, `globals.css` | overlay off + session mark -> `[data-s]` outlined |

## 6. Outside a session: word popover and clear marks

| ID | Feature | Where | Verify -> expect |
|---|---|---|---|
| F140 | Tap a word with no active session opens a popover anchored to the word: key, English gloss, Arabic word, mistake count and "last N ago" (or "just now"), actions | `WordPopover.tsx` | `[data-word-popover]` visible after tap, contains key text `3:7:9` style |
| F141 | "Mark mistake" adds a mark (`sessionId:null`), closes, shows Undo toast "Marked" | `markFromPopover` | click -> mistake row with null session; Undo removes |
| F142 | "Meaning of verse" opens the ayah sheet for that verse | `onMeaning` | click -> `[data-ayah-sheet]` |
| F143 | "Clear marks" (only when count>0) opens a confirm dialog -> removes all marks for that word; 8 s top-centre Undo "Cleared N marks" that restores them | system `ConfirmDialog` in `WordInteractionLayer.tsx`, `destructiveUndoToast`, `removeWordMistakes`, `restoreMistakes` | seeded word: popover -> Clear marks -> confirm -> count 0; Undo -> restored |
| F144 | Popover closes on Esc / outside click / when a session starts or ends; does not steal focus | `WordPopover`, `WordInteractionLayer` | Esc closes; start session while open -> closed |
| F145 | Past-mistake tint: `[data-m]` level 1-4 (count 1,2,3-4,>=5; minus 1 when last mistake >60 days old) | `WordToken`, `derive.intensityLevel` | seeded p50 -> `[data-m]` values within 1-4; word with count>=5 -> 4 |
| F146 | Overlay modes Full (tint), Subtle (dotted underline), Off (hidden) set `main[data-overlay]` | `ReaderScreen`, `globals.css` | set each in settings -> attribute and computed background/underline change |

## 7. Ayah sheet

| ID | Feature | Where | Verify -> expect |
|---|---|---|---|
| F090 | Ayah sheet: bottom drawer (vaul, grabber) on <768 px, right sheet >=768; opened by ayah markers, verse key buttons, "Meaning of verse" | `AyahSheet.tsx` | 390 -> drawer; 1440 -> right side sheet; `[data-ayah="3:7"]` inside |
| F091 | Header: surah name, verse key, meaning, Juz and Page, surah-name glyph | `AyahSheetBody` | text contains "Juz 3" and "Page 50" |
| F092 | Body: Arabic ayah (Uthmanic Hafs, `[data-ayah-arabic]`), Saheeh translation `[data-ayah-translation]`, "Word by word" table `[data-ayah-words]` (gloss, mistake count badge `N×`, Arabic) | `AyahSheetBody` | arabic non-empty; table rows > 0; a seeded word shows `N×` |
| F093 | Skeleton bars while loading; error + retry if page data or font fails; verse continuing onto next page stitched | `AyahSheetBody useAyah` | delay data -> skeleton bars; abort -> `[role=alert]` |
| F094 | Footer: "Go to verse" (router push `/?v=S:A`, closes) and "Copy translation" (clipboard "tr\n(Saheeh International, Quran S:A)"; toast "Translation copied" or fallback toast) | `AyahSheetBody` | grant clipboard, click Copy -> `navigator.clipboard.readText()` matches; toast text; Go to verse -> URL `?v=` |
| F095 | Esc / outside / drag closes; last verse stays rendered during close animation | `AyahSheet` | Esc -> `[data-ayah-sheet]` gone |

## 8. Jump palette (command menu)

| ID | Feature | Where | Verify -> expect |
|---|---|---|---|
| F160 | Ctrl+K / Cmd+K toggles the palette anywhere (also from inputs; vim bindings off so Ctrl+K is not eaten) | `JumpPalette.tsx` | press Control+K -> `[data-jump-palette]`; again -> closed |
| F161 | "/" opens it unless typing in input/textarea/select/contentEditable or another dialog is open; with modifiers ignored | `JumpPalette` | press `/` on reader -> opens; focus Label input in start dialog and press `/` -> types a slash |
| F162 | Header search button and title button open it | `AppHeader` | click -> opens |
| F163 | Empty query lists: Actions (Start recitation, Toggle theme, Switch layout), Pages (Progress, Mistakes, Sessions), 114 Surahs with meaning and page and Arabic name | `jump-query.searchJump` | open -> groups headings "Actions", "Pages", "Surahs"; `[data-jump-item]` count 117+ |
| F164 | Query grammar: `2:255` verse, `p50`/`page 50`/`pg 50` page, `j30`/`juz 30`/`para 30` juz, bare number -> page then surah, text -> ranked surahs (names, articles, aliases like `yaseen`, Arabic names with diacritics), `amma` -> juz 30 | `jump-query.ts` | type `2:255` -> first item "Go to verse 2:255", Enter -> `/?v=2:255`; `p 50` -> `/?p=50`; `yas` -> Ya-Sin first; `amma` -> Juz 30; `999` -> no results (not a page or surah), `[data-jump-empty]` |
| F165 | No match shows "Nothing matches “q”." `[data-jump-empty]` | `PaletteBody` | type `zzzz` -> message |
| F166 | Arrow keys move selection (loop), Enter runs, Esc closes; Enter always runs the first drawn item by default; query resets on every close | `PaletteBody` | type `p 12`, Enter -> p12 and palette closed; reopen -> empty input |
| F167 | Actions: Start recitation opens F103 dialog; Toggle theme flips light/dark; Switch layout toggles layout (and navigates to reader if elsewhere) | `JumpPalette run` | choose "Toggle theme" -> `html.dark` toggles; "Switch layout" from `/progress` -> `/?p=<lastPage>` verses |
| F168 | Surah jumps go to the surah's first verse (`/?v=N:1`), not its first page | `surahResult` | choose "36. Ya-Sin" -> URL `/?v=36:1` and verse pulses |
| F169 | Palette placement: top 12vh phone / 18vh desktop dialog, `max-w-lg` | `JumpPalette` | screenshot |

## 9. Settings sheet ("Aa")

| ID | Feature | Where | Verify -> expect |
|---|---|---|---|
| F180 | Sheet: bottom Drawer <768 px (max 88 dvh), right Sheet >=768; title "Reading settings", "Changes apply as you make them." | `SettingsSheet.tsx` | 390 -> drawer; 1440 -> side sheet `[data-settings-sheet]`; Esc closes |
| F181 | Script segmented: Uthmani / Tajweed / IndoPak (`name=script`); tajweed note when COLRv1 unsupported | `SettingsPanel`, `Segmented.tsx` | click IndoPak -> `localStorage` script `indopak`, reader re-renders |
| F182 | Layout segmented: Mushaf / Verse by verse | same | click -> `main[data-layout]` changes |
| F183 | Text size slider 0.8-1.6 step 0.1, A/A labels, live `N.N×`, Arabic preview (`[data-size-preview]`), note on phones for glyph mushaf (`[data-size-note]`) | `SettingsPanel` | keyboard Right on `[data-setting="fontScale"]` -> value +0.1; preview font-size grows; at 390 + mushaf + uthmani note visible |
| F184 | Translation switch (`data-setting="showTranslation"`) and Word by word switch (`showWordByWord`) | `SwitchRow` | toggle -> verses layout shows/hides `[data-translation]` / `[data-gloss]` |
| F185 | Past mistakes segmented Off/Subtle/Full with explanatory text per mode | `SettingsPanel` | toggles `main[data-overlay]`; helper text changes |
| F186 | Theme segmented Light/Dark/System (next-themes) | `SettingsPanel` | click Dark -> `html.dark`; System follows `colorScheme` emulation |
| F187 | Settings persist across reload (`hifz-settings`); invalid stored values are sanitised to defaults; unknown keys dropped; fontScale clamped/rounded; lastPage 1..604 | `store/settings.ts` | write garbage `{script:'x',fontScale:9}` -> reload -> script uthmani, scale 1.6 |
| F188 | Defaults: uthmani, mushaf, fontScale 1, translation on, word-by-word off, overlay full, lastPage 1 | `DEFAULT_SETTINGS` | clean context -> values |
| F189 | Drag handle region does not hijack the slider (`data-vaul-no-drag`) | `SettingsPanel` | at 390 drag slider thumb -> sheet stays open, value changes |

## 10. Data operations: backup, import, delete, clear

| ID | Feature | Where | Verify -> expect |
|---|---|---|---|
| F200 | Backup section in settings: counts "N sessions · M mistakes stored" (live) | `BackupSection.tsx` `[data-backup-counts]` | seeded -> "46 sessions · 404 mistakes" style text, updates live after a mark |
| F201 | Export backup: downloads `hifz-backup-YYYY-MM-DD.json` `{app:'hifz-reader', version:1, exportedAt, sessions, mistakes}`; toast "Backup downloaded" | `backup.downloadBackup` | `page.waitForEvent('download')` -> filename pattern, JSON parses, counts equal DB |
| F202 | Import backup: file picker `[data-backup-input]` (accepts .json, 50 MB cap -> error "too large"); parses, validates, shows confirm `[data-import-confirm]` "Merge X sessions and Y mistakes?" with skipped / date-adjusted / damaged counts | `BackupSection`, `parseBackupReport`, `previewImport` | `setInputFiles` with an export from another profile -> dialog title with counts; with `{}` -> `[data-backup-error]` "Nothing was imported." |
| F203 | Merge is additive and idempotent (never overwrites, skips existing ids); one transaction; result toast "Backup merged" + description; `[data-backup-result]`; re-import -> "Nothing new to import" | `importBackup` | click `[data-import-merge]` -> counts increase by expected; repeat -> 0 added |
| F204 | Import failure leaves DB untouched with message "Import failed, nothing was changed: ..." | `BackupSection` | corrupt file / stub tx failure -> error, counts same |
| F205 | Persistence status: persistent / not persistent / not reported (`[data-persist]`), "Keep my data safe" requests `navigator.storage.persist`, declined message | `BackupSection usePersisted` | stub `navigator.storage.persisted` -> shows each of 3 texts; click button -> `persist` called |
| F206 | Session label rename inline (Enter saves via blur, Esc reverts, blank clears); error toast "Could not rename the session" | `SessionDetail LabelEditor` | edit `[data-session-label]`, Enter -> `db.sessions` label updated |
| F207 | Delete session: dialog with checkbox "also delete its mistakes" (`[data-delete-mistakes-box]`) -> `[data-confirm-delete]`; toasts "Session and its mistakes deleted" / "Session deleted · mistakes kept"; returns to list | `DeleteSessionDialog.tsx`, `deleteSession` | delete one with/without box -> mistake counts differ; kept marks have `sessionId:null` |
| F208 | Recite again (finished session): starts new session with same range and label, opens first page of range; Continue recitation when live or another session active | `SessionDetail SessionActions` | `[data-recite-again]` -> new active session, URL `/?p=`; live -> `[data-continue-session]` links `/` |
| F209 | Clear marks per word (F143) | `ConfirmDialog` (`data-clear-marks-dialog`) | see F143 |
| F210 | Devtools: `window.__hifz` {db, actions, derive, backup, stores, seedDemo, clearAll}; not gated on NODE_ENV | `lib/db/devtools.ts` | `await page.evaluate(() => typeof window.__hifz.seedDemo)` -> 'function' on the production preview |
| F211 | Dexie schema v1: `mistakes(id, wordKey, verseKey, sessionId, at, day, page, surah)`, `sessions(id, startedAt, endedAt, day)`, `kv(key)`; database name `hifz-reader`; mistake identity `surah:ayah:word`; day buckets local `yyyy-MM-dd` | `lib/db/schema.ts` | `db.verno === 1`, `db.name === 'hifz-reader'`; indexes via `db.mistakes.schema.indexes` |

## 11. Progress screen (`/progress`)

| ID | Feature | Where | Verify -> expect |
|---|---|---|---|
| F220 | Loading skeletons, then content; `data-screen-ready` | `ProgressScreen.tsx`, `useScreenReady` | initial `[aria-busy]` skeleton, then ready |
| F221 | Empty state "No sessions yet. Start a recitation from the reader..." with link | `ProgressScreen` `[data-empty]` | clearAll -> text and link to `/` |
| F222 | Totals row: Sessions, Active days, Current streak, Longest streak, Mistakes (`[data-stat=key][data-value]`) | `StatsRow.tsx` | seeded -> sessions 45 (or 46 incl. extras), values numeric, locale-formatted |
| F223 | Activity calendar: 53 weeks (20 on phones), cell per day, intensity by minutes recited (`data-level`), month and weekday labels, legend Less/More | `ActivityCalendar.tsx` | `[data-day]` count ~371 at 1440; fewer at 390; seeded -> some `data-level>0` |
| F224 | Calendar keyboard: roving focus, Arrow Up/Down = +-1 day, Left/Right = +-7, Home/End; focus ring | `ActivityCalendar onKeyDown` | focus a cell, ArrowLeft -> `data-index` -7 |
| F225 | Cell tooltips on hover/focus (single fixed bubble `role=tooltip`, `data-tip`), no activity -> "<date> · No activity" | `useCellTip.tsx` | hover `[data-day]` -> `[role=tooltip]` text |
| F226 | Quran heatmap with unit toggle Pages (604) / Juz (30) / Surahs (114) (`aria-label="Heatmap unit"`), colour by mistake counts, legend Fewer/More; cells link to reader | `QuranHeatmap.tsx`, `heat.ts` | click "Juz" -> 30 `[data-juz-cell]`; 604 `[data-page-cell]` by default; `data-count` present; click -> reader |
| F227 | "By surah" breakdown: top surahs with mistakes, show-all toggle, empty line "No mistakes marked in any surah yet." | `SurahBreakdown.tsx` | seeded -> `[data-surah-list]` rows; click Show all -> more rows |
| F228 | Section order: Totals, Recitation, Mistakes across the Quran, By surah | `ProgressScreen` | headings order |

## 12. Mistakes screen (`/mistakes`)

| ID | Feature | Where | Verify -> expect |
|---|---|---|---|
| F240 | Loading skeleton (`aria-busy`), ready flag after first group's text settles | `MistakesScreen`, `useScreenReady` | |
| F241 | Empty state "No mistakes yet. Start a recitation from the reader..." `[data-empty]` | `MistakesScreen` | clearAll -> text |
| F242 | Groups by surah (`[data-surah-group]`, `data-group-count`), rows `[data-mistake-row][data-count]` with Arabic word in context (surah JSON lazy loaded when near viewport), count badge tinted `data-m`, last marked relative time | `SurahGroup`, `MistakeRow`, `model.ts` | seeded -> groups listed; row Arabic visible; "Text unavailable" only on failure |
| F243 | Filter chips (single-select toggle group): All / Recurring (count>=2) / Last 7 days | `MistakesScreen` `[data-chip]` | click Recurring -> all rows `data-count>=2` |
| F244 | Sort select: Most repeated / Most recent; Surah select (only surahs with marks); Juz select (exact juz of verse) | `MistakesScreen`, `model.ts` | change sort -> first row order changes; choose a surah -> one group |
| F245 | Summary line `[data-summary][data-words][data-events]` "N words · M mistakes"; "Clear filters" appears when filtered; "Nothing matches these filters." when empty | `MistakesScreen` | apply Last 7 days with old data -> empty message; Clear filters resets |
| F246 | Row click jumps to the word in the reader (F004) | `MistakeRow` | click -> `/?v=&w=`, `[data-focus]` |
| F247 | Surah text load failure shows "Could not load the text of this surah. Retry" | `SurahGroup` | abort `**/data/surah/2.json` -> button; unroute + click -> text |

## 13. Sessions screen (`/sessions`)

| ID | Feature | Where | Verify -> expect |
|---|---|---|---|
| F260 | List newest first, grouped by month with counts; active session pinned in "In progress" with live dot and minutes | `SessionList.tsx` | seeded -> month headings; `[data-live]` row when active |
| F261 | Row: title (label or range or "Free recitation"), date/time, mistakes count, duration; link to detail | `SessionRow` | `[data-session-row][data-count]` |
| F262 | Loading skeleton and empty "No sessions yet..." `[data-empty]` | `SessionsScreen` | clearAll -> empty |
| F263 | Detail: back link "Sessions", editable label (F206), stats `[data-stat]` (duration, mistakes, pages, started etc.), mistakes grouped by surah with Arabic word rows (`data-m`, counts in session vs all time), empty "No mistakes in this session." with link to reader page | `SessionDetail.tsx`, `SessionMistakeRow.tsx` | open seeded session -> stats and groups; zero-mark session -> empty line |
| F264 | Detail actions: Continue / Recite again (F208), Delete (F207) | `SessionDetail` | see F207/F208 |
| F265 | Detail not found `[data-not-found]`; surah text retry button | `SessionDetail` | `?id=nope` |
| F266 | Row click jumps to the word (F246) | `SessionMistakeRow` | `[data-mistake-row]` -> reader focus |

## 14. Theme, visuals, accessibility baselines

| ID | Feature | Where | Verify -> expect |
|---|---|---|---|
| F280 | Light "warm paper" and dark near-black themes; one accent `--mistake` used only for mistakes; CSS variables in globals.css (`bg-paper`, `text-mistake`) | `globals.css` | computed `--mistake` defined in both themes; contrast of word text vs paper >=7:1 |
| F281 | Mistake tint levels `[data-m]` 14/24/32/40 % alpha; subtle mode = dotted underline; `[data-s]` session outline; `[data-anchor]` dashed; `[data-focus]` pulse | `globals.css` L242-310 | computed style per attribute |
| F282 | Fonts: Uthmanic Hafs (`font-uthmani`), IndoPak, surah-names, per-page QPC V2/V4 loaded with FontFace API (never in CSS), never fall back | `page-fonts.ts`, `NOTES.md` | after ready: `document.fonts.check('1em p50-v2')` true; fonts status "loaded" |
| F283 | `prefers-reduced-motion` respected (animations off) | `globals.css`, `motion-reduce:` classes | emulate reduced motion -> toast/hint animations disabled |
| F284 | Focus-visible rings on header buttons, words, rows, session bar | components | Tab through header -> ring visible |
| F285 | Touch targets >=40 px (header, nav, session bar 44 px) | components | bounding boxes |

## 15. PWA and offline

| ID | Feature | Where | Verify -> expect |
|---|---|---|---|
| F300 | Web manifest: name, icons (192/512/maskable, apple-touch 180), `display: standalone`, theme colours | `public/manifest.webmanifest`, `public/icons` | fetch manifest -> JSON valid; icons 200 |
| F301 | Service worker `/sw.js` registered in production only, scope `/`, `updateViaCache:none` | `PwaRegister.tsx` | `navigator.serviceWorker.ready` resolves on preview; none on `next dev` |
| F302 | Install precaches 4 shell routes and their `_next/static` chunks; after one visit `/`, `/progress`, `/mistakes`, `/sessions` open offline | `public/sw.js` install | context `serviceWorkers:'allow'`, visit all, `context.setOffline(true)`, reload each -> content renders |
| F303 | Caching strategies: `/fonts/**`, `/data/**` cache-first (`hifz-assets-v2`); HTML network-first with cache fallback (`hifz-pages-v2`); `/_next/static` stale-while-revalidate; other GET network-first; CDN page fonts cache-first | `sw.js` | after visiting p50 offline, `/?p=50` renders with glyphs; `caches.keys()` lists 3 `hifz-*-v2` |
| F304 | First visit warm: page posts the URLs it already loaded so an offline reload works after one visit | `PwaRegister loadedResources` | first load, wait, go offline, reload -> works |
| F305 | Offline for an unvisited page: reader shows error + retry (F044) once back online retry works | `ReaderError`, sw | offline, `/?p=300` (not cached) -> `[role=alert]`; online + retry -> ready |
| F306 | Offline fallback page (503 "You are offline and this screen has not been saved yet...") for an uncached HTML route | `sw.js offlinePage` | fresh context, install SW, offline, navigate to `/unknown` -> that text |
| F307 | Old caches deleted on activate (VERSION bump) | `sw.js activate` | |
| F308 | Optional CDN fonts: `NEXT_PUBLIC_FONT_BASE` build loads page fonts cross-origin | `page-fonts.ts`, `next.config.ts` | only in that build variant |
| F309 | Storage persistence request after first write / start | `requestPersistence` | `navigator.storage.persisted()` true/false reflected in F205 |

---

## Existing check scripts (`__checks__` and smoke)

All are Node CJS using the preinstalled Playwright (`NODE_PATH=$(npm root -g)` if `require('playwright')` does not resolve). Each exits 1 on a failed assertion, `pageerror` or `console.error`. They need a running server (`--base`).

| Script | Run | Covers |
|---|---|---|
| `scripts/smoke.cjs` | `npm run smoke -- --base http://localhost:4173 --matrix --seed` (flags: `--route --script --layout --theme --width --session --name --out`) | Screenshot matrix (script x layout x theme x width), waits for ready flags, asserts `document.fonts.status==='loaded'`, no console errors. F001, F030, F036-F038, F060, F280, F282 |
| `src/features/mushaf/__checks__/mushaf.cjs` | `node ... --base http://localhost:3101` (30 assertions) | Page 50 15 rows with surah and basmala slots; word count = tokens; glyph modes x 390/1440 row fit and centring; pages 1, 2, 77, 604 row counts; live resize refit; ArrowLeft page turn; seeded `[data-m]`; delayed font hides glyphs; IndoPak and CSS tajweed flow; font failure shows retry and "Try again" recovers. F030-F034, F037, F038, F041, F044, F045, F145 |
| `src/features/verses/__checks__/verses.cjs` | `node ... --base http://localhost:3102` (33 assertions) | Verse view blocks, translation and word-by-word, ayah sheet drawer/sheet content, copy translation, go to verse, error and skeleton states. F060-F068, F090-F095 |
| `src/features/memorise/__checks__/memorise.cjs` | `node ... [--layout --only desktop|mobile --theme --out]` (26 assertions) | Desktop (1440 mouse) and mobile (390 touch) passes, light and dark: start/finish session, tap marks x N, Undo, long-press and shift-click range, range cancel, popover, clear marks, live panel, summary and trivial discard. F100-F128, F140-F146 |
| `src/features/progress/__checks__/insights.cjs` | `node ... --base http://localhost:3104` (22 assertions) | Progress, Mistakes and Sessions with seeded data: totals, calendar, heatmap units, filters and sorts, session list/detail, delete, empty states. F220-F228, F240-F247, F260-F266, F206-F208 |
| `src/features/settings/__checks__/settings.cjs` | `node ... --base http://localhost:3105 [--no-shots]` (51 assertions) | Settings drawer (390) and sheet (1440) controls and persistence, jump palette grammar and shortcuts (Ctrl+K, "/"), backup export/import round trip, PWA manifest. F160-F168, F180-F189, F200-F205, F300 |
| `src/lib/**/*.test.ts` (Vitest, `npm test`) | `npm test` | Dexie actions and migrations (`db.test.ts`), derive/stat maths (`derive.test.ts`), Quran data helpers (`quran.test.ts`). F145, F211, F122-F124 logic |

Not covered by any existing script (the redesign validation should add): F042 swipe, F106 haptic, F122 keep-alive toast timing in the browser, F127 storage-blocked toast, F224-F225 calendar keyboard and tooltip, F283 reduced motion, F302-F306 offline behaviour, F187 sanitising.
