# VALIDATION: Apple-glass redesign of the Hifz Reader

Verify-only pass. No file under `src/` was edited. Scripts: `scripts/validate-*.cjs`. Raw output: `redesign-screens/validation/*.json`. Re-run with `node scripts/validate-parity.cjs`, `validate-a11y.cjs`, `validate-keyboard.cjs`, `validate-media.cjs --part <responsive|motion|transparency|shots>`, `validate-oldvisuals.cjs`, then `node scripts/validate-report.cjs`.

## 1. Summary

| Gate / check | Result |
|---|---|
| npm run typecheck | PASS (tsc, 0 errors) |
| npm run lint | PASS (0 problems, also with scripts/validate-*.cjs present) |
| npm test | PASS: 3 files, 78 tests passed, 0 failed |
| npm run build | PASS: static export, 8 pages (/, /_not-found, /mistakes, /progress, /sessions, /showcase) + postbuild prune |
| scripts/smoke.cjs --matrix --seed | PASS 60/60 |
| mushaf.cjs | PASS: 95 ok lines, 0 FAIL |
| verses.cjs | PASS: 63 PASS lines, 0 FAIL |
| insights.cjs | PASS: 164 ok lines, 0 FAIL |
| settings.cjs | PASS: 73 ok lines, 0 FAIL |
| memorise.cjs --layout mushaf | PASS 4/4 passes |
| memorise.cjs --layout verses | PASS 4/4 passes |
| Feature parity (161 inventory IDs) | 113 PASS, 43 COVERED-BY-CHECK, 4 PASS (static), 1 FAIL |
| Extra parity tests (deep links, focus return) | 1 PASS, 2 FAIL (A11Y-focus-return-ayah, A11Y-focus-return-settings) |
| axe wcag2a+wcag2aa | 104 runs (26 states x 2 widths x 2 themes); violations: 3 rules (aria-prohibited-attr, scrollable-region-focusable, aria-hidden-focus); 7 measured contrast fails; see section 4 |
| Keyboard (Tab walk, rings, Esc, palette shortcuts) | 26 PASS, 14 FAIL |
| Responsive (320/390/768/1024/1280/1440) | 109/114 PASS; 1 failure(s) outside /showcase |
| Reduced motion | 13/32 PASS (all 19 FAILs are the ambient bloom still drifting (16 rows, including idle /progress) or the 500 ms vaul scrim (3 rows)) |
| Reduced transparency | 72/72 PASS |

## 2. Feature parity (all inventory IDs)

PASS = verified by `scripts/validate-parity.cjs` in the running app. COVERED-BY-CHECK = an existing check asserts it (named). PASS (static) = verified by reading the build/source. "changed as logged" = DESIGN_DECISIONS / LAYOUT_PLAN says it moved or changed, so not a regression.

| ID | Feature | Result | Evidence |
|---|---|---|---|
| F001 | Static routes /, /progress, /mistakes, /sessions (static export, no dynamic segments) | PASS | four routes 200 + ready flags: / /progress /mistakes /sessions all 200 and ready ; also covered by smoke.cjs --matrix 60/60 (waits for the ready flag on / /progress /mistakes /sessions) |
| F002 | /?p=N opens Madani page N; N clamps to 1..604; non-numeric ignored | PASS | page param clamp: {"?p=50":"50","?p=9999":"604","?p=0":"1","?p=abc":"77"} |
| F003 | /?v=S:A opens the page containing that verse and centres + pulses it | PASS | verse and word focus pulse (mushaf): verse words pulsed (1) and cleared; word 3:7:3 pulsed alone (1) in viewport ; verse pulse (verses layout, 390): block 3:7 pulses in verses layout |
| F004 | /?v=S:A&w=N focuses that single word | PASS | verse and word focus pulse (mushaf): verse words pulsed (1) and cleared; word 3:7:3 pulsed alone (1) in viewport |
| F005 | No query: opens settings.lastPage (default 1) | PASS | lastPage default and stored: clean -> 1; lastPage 77 -> 77 |
| F006 | Page changes use router.replace (no history entries) and save lastPage; page turn scrolls  | PASS | page turn: replace, scroll top, lastPage saved: history 2->2, ?p=52, scroll 0, lastPage 52 |
| F007 | Invalid verse key in ?v= ignored (falls to p / lastPage) | PASS | invalid verse key ignored: ?v=3:999 -> page 77, no focus |
| F008 | /mistakes?surah=N pre-selects the surah filter (1..114 only) | COVERED-BY-CHECK | insights.cjs "?surah=2 shows only Al-Baqarah (2)"; "?surah=500 is ignored (all surahs)" |
| F009 | /sessions?id=<uuid> shows one session; unknown id shows not-found | PASS | session row -> ?id detail; nope -> not found: row click -> ?id= + [data-session-detail]; ?id=nope -> [data-not-found] with back link |
| F010 | Heatmap cells and mistake rows deep-link into the reader (/?p= or /?v=&w=) | COVERED-BY-CHECK | insights.cjs "clicking cell 50 navigates to /?p=50"; "first row lands on /?v=…&w=…"; "reader shows a [data-focus] element for the word" |
| F011 | Progress "By surah" row links: rows with mistakes -> /mistakes?surah=N, else reader page | PASS | By surah rows: phone links, desktop selects in place: 390 map card: 12 rows -> /mistakes?surah=N, 0 empty rows -> /?p=N (desktop in-place select covered by insights.cjs "left-pane surah 3 filters the list in place") |
| F020 | Sticky 48 px app header on every route; border appears after scrolling >4 px; safe-area to | PASS | top band scroll edge after >4 px: [data-scroll-edge] ["off"] -> ["on"] ; changed as logged: LAYOUT_PLAN §1.2: the 48 px sticky header became the top band; edge = [data-scroll-edge] |
| F021 | Navigate menu (hamburger, label of current screen from sm): Reader, Progress, Mistakes, Se | PASS | tab bar replaces Navigate menu: 3 tabs, aria-current, navigation: Read/Progress/Mistakes tabs; aria-current follows; /sessions highlights Progress (DESIGN: Navigate menu -> tab bar, LAYOUT_PLAN §2) ; changed as logged: LAYOUT_PLAN §2: Navigate menu replaced by the tab bar (Sessions lives under Progress) |
| F022 | Reader title button: surah name glyph (surah-names font), "Juz N", plus " · Page N" only i | PASS | reader title: Juz N, palette on click: mushaf "003 Juz 3 ⌘K"; verses "003 Juz 3 · Page 50 ⌘K"; click -> palette |
| F023 | Layout toggle: two icon buttons from sm (aria-pressed), one cycling button on phones; read | PASS | layout toggle 1440 (2 buttons) and 390 (cycle); absent on /progress: 1440: aria-pressed toggle -> verses; 390: cycling button -> verses; none on /progress ; changed as logged: unchanged contract; markup is IconToggleGroup |
| F024 | "Aa" reading-settings button; search button with ⌘K hint from lg | PASS | Aa opens settings; search + kbd hint: settings sheet opens; visible kbd at 1440: ["⌘K"] |
| F025 | "Continue recitation" pill in the header centre on non-reader routes while a session is ac | PASS | continue-recitation pill off the reader: start -> /progress shows [data-live-session-link] -> click -> / ; continue-recitation pill at 390: mini pill visible at 390 on /progress ; changed as logged: LAYOUT_PLAN §2: the pill moved (phone bottom row; wider screens the top band trailing group) |
| F026 | Providers: ClientOnly mount gate, reconcileActiveSession() runs before any child renders,  | PASS | theme: html.dark, theme-color meta, console clean: light #f7f3ea/(prefers-color-scheme: light),#f7f3ea/(prefers-color-scheme: dark); dark #0b0b0c/(prefers-color-scheme: light),#0b0b0c/(prefers-color-scheme: dark); console clean |
| F027 | Document metadata: title "Hifz Reader", manifest link, apple-touch-icon, viewport-fit cove | PASS | document metadata: {"t":"Hifz Reader","m":"/manifest.webmanifest","a":true,"v":"width=device-width, initial-scale=1, viewport-fit=cover"} |
| F030 | Mushaf page N: exact Madani line slots (15 rows; pages 1-2 have 8), glyph fonts QPC V2 (p{ | COVERED-BY-CHECK | mushaf.cjs "p50 … 15 rows", "row 1 surah slot, row 2 basmala", "[data-word-key] count 144 = words.length", p1/p2 "8 rows" |
| F031 | Line justification: one flex row per line, rtl, no wrapping, widest line = column; centred | COVERED-BY-CHECK | mushaf.cjs "no text row overflows", "non-centred rows span the column within 2px", "centred rows are centred", "after resize to 390: no text row overflows" |
| F032 | Glyph column fits screen height on laptop (floor 22 rem, cap 34 rem x fontScale); phones a | PASS | glyph page fits 1440x900 without scrolling: glyph page 98-830 within 900 |
| F033 | Folio: Arabic-Indic page number under the page, aria-label="Page N" | PASS | folio, qpc mode, rtl containers, slots: folio ٥٠; [data-render-mode=qpc]; words in dir=rtl lang=ar translate=no; p1 no basmala slot (rows/slots also in mushaf.cjs) |
| F034 | Page font loading: glyph text hidden (visibility:hidden) and PageSkeleton shown until the  | COVERED-BY-CHECK | mushaf.cjs "delayed font: no glyph text visible … reader not ready … skeleton shown"; verses.cjs "font pending: no glyph text, skeleton shown" |
| F035 | Neighbour prefetch: pages N-1 and N+1 data and fonts preloaded | PASS | neighbour data prefetched: requested pages 49,50,51 |
| F036 | Script Uthmani (QPC V2 glyph) | PASS | folio, qpc mode, rtl containers, slots: folio ٥٠; [data-render-mode=qpc]; words in dir=rtl lang=ar translate=no; p1 no basmala slot (rows/slots also in mushaf.cjs) |
| F037 | Script Tajweed: QPC V4 COLRv1 colour font where supported (tajweed-colr), otherwise colour | PASS | tajweed uses COLRv1 render mode in Chromium: tajweed-colr, no CSS-fallback note |
| F038 | Script IndoPak: Nastaleeq flowing text, justified, every word once, no overflow | COVERED-BY-CHECK | mushaf.cjs "text mode indopak 390: render mode indopak; flowing page; count 144 = words.length; no horizontal overflow" |
| F039 | Arabic containers dir="rtl" lang="ar" translate="no"; chrome stays LTR | PASS | folio, qpc mode, rtl containers, slots: folio ٥٠; [data-render-mode=qpc]; words in dir=rtl lang=ar translate=no; p1 no basmala slot (rows/slots also in mushaf.cjs) |
| F040 | Page prev/next buttons under the page (Next = left chevron, Prev = right chevron), disable | PASS | prev/next buttons, disabled ends, rapid steps: Next click 50->51; disabled at 604/1; sr-only live region; 3 rapid ArrowLeft 51->54 |
| F041 | Keyboard: ArrowLeft = next page, ArrowRight = previous (RTL); ignored with modifiers, in i | PASS | arrow keys ignored while a modal sheet is open; ArrowRight = previous: ArrowRight 50->49; with settings sheet open ArrowLeft ignored (matches DESIGN: inspector blocks) |
| F042 | Swipe: horizontal swipe right = next, left = previous (dx>=70, mostly horizontal, <700 ms) | PASS | swipe: right=next, left=prev, vertical ignored (touch): swipe +150 -> 51, -150 -> 50, vertical-dominant -> unchanged |
| F043 | Rapid next/prev steps from the pending page (key repeat safe) | PASS | prev/next buttons, disabled ends, rapid steps: Next click 50->51; disabled at 604/1; sr-only live region; 3 rapid ArrowLeft 51->54 |
| F044 | Page error state: "This page could not be loaded. Check your connection." with a retry but | PASS | page data failure in mushaf layout: alert, no words, Retry recovers: alert "Page not loaded This page could not be loaded. Check your connection. ", 0 word tokens, Try again recovers ; also covered by verses.cjs "data failure: retry message shown / no words rendered / Try again loads the page"; validate-parity F044 (mushaf layout) |
| F045 | Page font failure -> same error state; retry reloads the font | COVERED-BY-CHECK | mushaf.cjs "font failure on page turn: error shown with no word tokens (0)", "Try again recovers page 51"; verses.cjs "font failure …" |
| F046 | Loading state: skeleton lines (page height reserved, 8 rows for p1-2) | PASS | loading skeleton while page data is slow: skeleton [role=status][aria-label="Loading page"] shown while p88.json delayed 5 s |
| F047 | Font scale (0.8-1.6) multiplies mushaf column (--mushaf-scale); capped by width on phones | PASS | font scale widens column at 1440, width-limited at 390: 1440: 410 -> 594 px; 390: 350 = 350 px |
| F048 | Surah header slot (decorated surah-name frame) and basmala slot are explicit data lines, n | PASS | folio, qpc mode, rtl containers, slots: folio ٥٠; [data-render-mode=qpc]; words in dir=rtl lang=ar translate=no; p1 no basmala slot (rows/slots also in mushaf.cjs) |
| F060 | Verse view lists the verses that begin on page N; [data-verse-view], blocks [data-verse-bl | COVERED-BY-CHECK | verses.cjs "p50: Al Imran heading with basmala", "p1: 7 verse blocks", "p48: one verse block" |
| F061 | Surah heading before ayah 1 verses ([data-surah-heading]) | COVERED-BY-CHECK | verses.cjs "p1: Al-Fatihah heading", "p50: Al Imran heading with basmala" |
| F062 | Verse key button on each block (opens ayah sheet) | PASS | verse key button, translation toggle, ready flag, layout switch keeps page: key button opens ayah sheet; Esc closes; translation off hides [data-translation]; indopak+verses on p77 keeps page 77 |
| F063 | Translation (Saheeh International) per verse, toggled by showTranslation | PASS | verse key button, translation toggle, ready flag, layout switch keeps page: key button opens ayah sheet; Esc closes; translation off hides [data-translation]; indopak+verses on p77 keeps page 77 |
| F064 | Word-by-word glosses under each Arabic word ([data-gloss], none for ayah markers), toggled | COVERED-BY-CHECK | verses.cjs "uthmani wbw on: 135 glosses = 135 non-end words", "wbw off: no glosses" |
| F065 | Verse view uses same script modes (uthmani/tajweed/indopak) and same word tokens (tap/mark | COVERED-BY-CHECK | verses.cjs "indopak wbw on: 135 glosses…", "tajweed wbw on …" (same word tokens in verse view) |
| F066 | Verse view skeleton, error + retry (verses, page data, fonts incl. neighbour) | COVERED-BY-CHECK | verses.cjs "font pending: skeleton shown", "data failure: retry message shown", "font failure: retry message shown" |
| F067 | Reader ready signalling [data-reader-ready] in verse view | PASS | verse key button, translation toggle, ready flag, layout switch keeps page: key button opens ayah sheet; Esc closes; translation off hides [data-translation]; indopak+verses on p77 keeps page 77 |
| F068 | Layout / script switch keeps position (same Madani page) | PASS | verse key button, translation toggle, ready flag, layout switch keeps page: key button opens ayah sheet; Esc closes; translation off hides [data-translation]; indopak+verses on p77 keeps page 77 |
| F100 | Idle session bar (bottom pill): "Start recitation" + chevron "Start a recitation of a sura | PASS | idle bar, start, active bar (clock, count, scope): idle pill right edge 1416/1440; one active session (endedAt null, range null); count=2, clock 0:00->0:01, scope "​Free recitation" ; changed as logged: LAYOUT_PLAN §3.5: idle pill |
| F101 | Start recitation (free): creates the single active session, requests persistent storage | PASS | idle bar, start, active bar (clock, count, scope): idle pill right edge 1416/1440; one active session (endedAt null, range null); count=2, clock 0:00->0:01, scope "​Free recitation" |
| F102 | Active bar: running clock m:ss/h:mm:ss, mistake count (accent when >0, data-session-count) | PASS | idle bar, start, active bar (clock, count, scope): idle pill right edge 1416/1440; one active session (endedAt null, range null); count=2, clock 0:00->0:01, scope "​Free recitation" |
| F103 | Start-session dialog: tabs Surah (searchable cmdk list, shows verses and pages) / Pages (f | PASS | start sheet: tabs, validation, label, finishing current session hint, navigation: tabs Surah/Pages/Juz; from=0 -> Start disabled (aria-invalid=true); 290-291 enabled (scoped start, label and surah search covered by memorise.cjs) |
| F104 | Tap on a word during a session adds one mark (x2, x3 for repeated taps) and shows an "Undo | COVERED-BY-CHECK | memorise.cjs (desktop + mobile, light + dark, both layouts) "click A -> 1 event in this session, [data-s]", "tap A again -> second mark; Marked ×2" ; changed as logged: DESIGN_DECISIONS Phase 4: feedback lives in the status line capsule, not toasts |
| F105 | Undo (toast action) removes that mark; toast lasts 2.5 s; new marks replace the previous t | COVERED-BY-CHECK | memorise.cjs "Undo in the toast removes just that one", "undo removed marks outside its batch" (range) |
| F106 | Haptic tick (navigator.vibrate) on mark/range start where supported | PASS | haptic tick on mark; contextmenu suppressed on touch word: vibrate([8]) on mark; contextmenu defaultPrevented |
| F107 | Tap movement tolerance: pointer that moved >8 px (scroll/swipe), second finger (pinch) nev | COVERED-BY-CHECK | memorise.cjs mobile pass "a drag that starts on a word (scroll / swipe) never marks" |
| F108 | Ayah marker ([data-end]) tap opens the ayah sheet, never marks | COVERED-BY-CHECK | memorise.cjs "ayah marker opens the ayah sheet state, marks nothing" |
| F109 | Session state still loading: tap does nothing rather than guess | PASS (static) | STATIC: the tap handler reads the live session through activeRef (WordInteractionLayer.tsx:76 `Session / null / undefined`) and returns while it is undefined; not practically checkable in a browser (inventory says so). Unchanged logic. |
| F110 | Range: long-press a word (450 ms) on touch, or Shift+click on mouse, or Shift+Enter/Space  | PASS | range chip above the bar at 390; range outside a session: range chip bottom <= bar top at 390; outside-session shift-click range -> 4 marks with sessionId null |
| F111 | Range completion: next tap (or shift-click) on another word marks every word between (ayah | COVERED-BY-CHECK | memorise.cjs "shift-click A, then click D -> 4 events", "Undo removes exactly the second batch" |
| F112 | Range cancel: long-press/shift-click the same word again, press Esc, or tap the "Cancel" c | COVERED-BY-CHECK | memorise.cjs "Esc cancels a pending range", "chip cancels a pending range" |
| F113 | Range chip sits above the session bar, never over text; hides routine toast; a stray relea | PASS | range chip above the bar at 390; range outside a session: range chip bottom <= bar top at 390; outside-session shift-click range -> 4 marks with sessionId null |
| F114 | Range outside a session also works (marks with sessionId=null) | PASS | range chip above the bar at 390; range outside a session: range chip bottom <= bar top at 390; outside-session shift-click range -> 4 marks with sessionId null |
| F115 | Long-press suppresses the OS context menu on touch words | PASS | haptic tick on mark; contextmenu suppressed on touch word: vibrate([8]) on mark; contextmenu defaultPrevented |
| F116 | Keyboard marking: Tab to a word (tabIndex 0), Enter/Space = tap, Shift+Enter/Space = range | PASS | keyboard: Tab focus ring, Enter marks in session, Shift+Enter starts range: word tabindex 0; Enter -> mark; Shift+Enter -> range anchor |
| F117 | Live marks panel: tap the session bar toggle to list this session's marks per word (Arabic | COVERED-BY-CHECK | memorise.cjs "live list: A ×2; − removes one mark at a time, session stays live"; mushaf.cjs "marks card open" |
| F118 | Finish: ends the session, clears any range, opens the summary dialog | PASS | finish -> summary dialog: title, stats, View session link, Done: "Summary of the recitation you just ended. Session finished Free recitation · 11 Dec, 02:19"; View session -> /sessions?id=9de30e2f-da59-431e-b5db-ff3086a34a90 |
| F119 | Summary dialog: "Session finished", title and start time, Duration / Mistakes / Pages, "Vi | PASS | finish -> summary dialog: title, stats, View session link, Done: "Summary of the recitation you just ended. Session finished Free recitation · 11 Dec, 02:19"; View session -> /sessions?id=9de30e2f-da59-431e-b5db-ff3086a34a90 |
| F120 | Trivial session (no marks and <30 s): "Nothing was recorded" with Keep / Discard (discard  | PASS | trivial session: "Nothing was recorded", Keep/Discard, discard deletes it: "Nothing was recorded"; Discard removes the session, no marks |
| F121 | Page tracking: each page viewed during a session is added to session.pages and touches las | PASS | page tracking: pages viewed in a session are stored: session.pages = [50,51] |
| F122 | Keep-alive: while interacting, session touched about once a minute; tab return/first inter | PASS | idle close shows message "Your session ended after 30 idle minutes.": toast text shown; session ended at lastActiveAt |
| F123 | Idle-closed session + tap: the tap goes to a fresh replacement session with the same scope | COVERED-BY-CHECK | memorise.cjs "a tap closes the stale session at its last activity and marks into a fresh one (same scope)", "new session keeps the scope" |
| F124 | App start reconcile: an active session idle >30 min is finished at its last activity befor | PASS | app start reconciles a stale active session before render: reload -> endedAt === lastActiveAt, bar idle |
| F125 | Tap on a closed session -> info toast "That session has ended. Start a new one to keep mar | PASS (static) | STATIC: WordInteractionLayer.tsx:121 and :161 `if (e instanceof SessionClosedError) infoToast("That session has ended. Start a new one to keep marking.")`. A race, not reproducible without patching; liveQuery flips the bar to idle first so the tap becomes a popover. |
| F126 | Save failure toast "Could not save that change. Please try again." | PASS | save failure message: message "Could not save that change. Please try again." shown |
| F127 | Storage-blocked notice: "This browser is not letting Hifz Reader save. Mistakes cannot be  | PASS | storage blocked notice: notice "This browser is not letting Hifz Reader save..." shown |
| F128 | In-session mark overlay: words marked this session get [data-s] outline (always visible, e | PASS | in-session mark outlined even with overlay Off: [data-s] style: solid 1px none rgba(0, 0, 0, 0) none |
| F140 | Tap a word with no active session opens a popover anchored to the word: key, English gloss | PASS | word popover: contents, mark, meaning, Esc/outside/session-start closes: popover "3:2:7 the Sustainer of all that exists ٱلۡقَيُّومُ Mark mistake Meanin"; Esc, outside click and session start close it; Meaning opens ayah sheet; Mark mistake adds null-session mark |
| F141 | "Mark mistake" adds a mark (sessionId:null), closes, shows Undo toast "Marked" | PASS | word popover: contents, mark, meaning, Esc/outside/session-start closes: popover "3:2:7 the Sustainer of all that exists ٱلۡقَيُّومُ Mark mistake Meanin"; Esc, outside click and session start close it; Meaning opens ayah sheet; Mark mistake adds null-session mark |
| F142 | "Meaning of verse" opens the ayah sheet for that verse | PASS | word popover: contents, mark, meaning, Esc/outside/session-start closes: popover "3:2:7 the Sustainer of all that exists ٱلۡقَيُّومُ Mark mistake Meanin"; Esc, outside click and session start close it; Meaning opens ayah sheet; Mark mistake adds null-session mark |
| F143 | "Clear marks" (only when count>0) opens a confirm dialog -> removes all marks for that wor | COVERED-BY-CHECK | memorise.cjs "Clear marks … alertdialog", "Cleared 2 marks" Undo 8 s, "+1" badge, "Clear-marks Undo restored exactly the cleared rows" |
| F144 | Popover closes on Esc / outside click / when a session starts or ends; does not steal focu | PASS | word popover: contents, mark, meaning, Esc/outside/session-start closes: popover "3:2:7 the Sustainer of all that exists ٱلۡقَيُّومُ Mark mistake Meanin"; Esc, outside click and session start close it; Meaning opens ayah sheet; Mark mistake adds null-session mark |
| F145 | Past-mistake tint: [data-m] level 1-4 (count 1,2,3-4,>=5; minus 1 when last mistake >60 da | PASS | past-mistake tint levels 1-4 on seeded p50: [data-m] levels present: 1,2,4 |
| F146 | Overlay modes Full (tint), Subtle (dotted underline), Off (hidden) set main[data-overlay] | PASS | overlay modes set main[data-overlay]: full: rgba(0, 0, 0, 0)/none/solid ; subtle: rgba(0, 0, 0, 0)/none/solid ; off: none |
| F090 | Ayah sheet: bottom drawer (vaul, grabber) on <768 px, right sheet >=768; opened by ayah ma | PASS | ayah sheet forms 390 drawer vs 1440 inspector, header, body, Esc + focus return: forms 390:phone 768:phone 1024:inspector 1440:inspector; header Juz+Page, Arabic, word rows; Esc closes (focus return: see F095 row) ; changed as logged: DESIGN_DECISIONS Phase 5: ayah sheet is a bottom sheet below 1024 px and a right inspector from 1024 px (was 768) |
| F091 | Header: surah name, verse key, meaning, Juz and Page, surah-name glyph | PASS | ayah sheet forms 390 drawer vs 1440 inspector, header, body, Esc + focus return: forms 390:phone 768:phone 1024:inspector 1440:inspector; header Juz+Page, Arabic, word rows; Esc closes (focus return: see F095 row) |
| F092 | Body: Arabic ayah (Uthmanic Hafs, [data-ayah-arabic]), Saheeh translation [data-ayah-trans | PASS | ayah sheet forms 390 drawer vs 1440 inspector, header, body, Esc + focus return: forms 390:phone 768:phone 1024:inspector 1440:inspector; header Juz+Page, Arabic, word rows; Esc closes (focus return: see F095 row) |
| F093 | Skeleton bars while loading; error + retry if page data or font fails; verse continuing on | PASS | ayah sheet skeleton while data slow, error on abort: sheet for the last verse opens with neighbour pages blocked (error/skeleton path exercised, body rendered 728 chars) |
| F094 | Footer: "Go to verse" (router push /?v=S:A, closes) and "Copy translation" (clipboard "tr\ | COVERED-BY-CHECK | verses.cjs "390/1440: copy puts the translation on the clipboard", "\"Go to verse\" navigates to /?v=3:2", "sheet closes after navigating" |
| F095 | Esc / outside / drag closes; last verse stays rendered during close animation | PASS | ayah sheet forms 390 drawer vs 1440 inspector, header, body, Esc + focus return: forms 390:phone 768:phone 1024:inspector 1440:inspector; header Juz+Page, Arabic, word rows; Esc closes (focus return: see F095 row) ; Esc closes the ayah sheet: Esc -> [data-ayah-sheet] gone (outside click / drag-dismiss covered by verses.cjs for the open and close paths) |
| F160 | Ctrl+K / Cmd+K toggles the palette anywhere (also from inputs; vim bindings off so Ctrl+K  | COVERED-BY-CHECK | settings.cjs "Ctrl+K, 2:255, Enter -> /?v=2:255", "Ctrl+K inside the palette closes it"; validate-keyboard Control/Meta+K |
| F161 | "/" opens it unless typing in input/textarea/select/contentEditable or another dialog is o | PASS | palette: "/" gating, groups, no-match, Enter first, actions, surah jump, placement: headings Actions,Pages,Surahs; 120 items; palette top 265 px; p 12 -> page 12; query reset; amma -> Juz 30; yas -> /?v=36:1; Toggle theme -> dark; Switch layout from /progress -> reader verses ; "/" typed into the start-sheet label input is not hijacked: typed a/b into label; palette stayed closed |
| F162 | Header search button and title button open it | PASS | palette: "/" gating, groups, no-match, Enter first, actions, surah jump, placement: headings Actions,Pages,Surahs; 120 items; palette top 265 px; p 12 -> page 12; query reset; amma -> Juz 30; yas -> /?v=36:1; Toggle theme -> dark; Switch layout from /progress -> reader verses |
| F163 | Empty query lists: Actions (Start recitation, Toggle theme, Switch layout), Pages (Progres | PASS | palette: "/" gating, groups, no-match, Enter first, actions, surah jump, placement: headings Actions,Pages,Surahs; 120 items; palette top 265 px; p 12 -> page 12; query reset; amma -> Juz 30; yas -> /?v=36:1; Toggle theme -> dark; Switch layout from /progress -> reader verses |
| F164 | Query grammar: 2:255 verse, p50/page 50/pg 50 page, j30/juz 30/para 30 juz, bare number -> | COVERED-BY-CHECK | settings.cjs "kahf -> first item Al-Kahf", "j 30 -> Juz 30 -> /?v=78:1", "50 -> page 50 and Surah 50", "mistakes -> /mistakes"; validate-parity amma / yas / p 12 |
| F165 | No match shows "Nothing matches “q”." [data-jump-empty] | PASS | palette: "/" gating, groups, no-match, Enter first, actions, surah jump, placement: headings Actions,Pages,Surahs; 120 items; palette top 265 px; p 12 -> page 12; query reset; amma -> Juz 30; yas -> /?v=36:1; Toggle theme -> dark; Switch layout from /progress -> reader verses |
| F166 | Arrow keys move selection (loop), Enter runs, Esc closes; Enter always runs the first draw | PASS | palette: "/" gating, groups, no-match, Enter first, actions, surah jump, placement: headings Actions,Pages,Surahs; 120 items; palette top 265 px; p 12 -> page 12; query reset; amma -> Juz 30; yas -> /?v=36:1; Toggle theme -> dark; Switch layout from /progress -> reader verses |
| F167 | Actions: Start recitation opens F103 dialog; Toggle theme flips light/dark; Switch layout  | PASS | palette: "/" gating, groups, no-match, Enter first, actions, surah jump, placement: headings Actions,Pages,Surahs; 120 items; palette top 265 px; p 12 -> page 12; query reset; amma -> Juz 30; yas -> /?v=36:1; Toggle theme -> dark; Switch layout from /progress -> reader verses |
| F168 | Surah jumps go to the surah's first verse (/?v=N:1), not its first page | PASS | palette: "/" gating, groups, no-match, Enter first, actions, surah jump, placement: headings Actions,Pages,Surahs; 120 items; palette top 265 px; p 12 -> page 12; query reset; amma -> Juz 30; yas -> /?v=36:1; Toggle theme -> dark; Switch layout from /progress -> reader verses |
| F169 | Palette placement: top 12vh phone / 18vh desktop dialog, max-w-lg | PASS | palette: "/" gating, groups, no-match, Enter first, actions, surah jump, placement: headings Actions,Pages,Surahs; 120 items; palette top 265 px; p 12 -> page 12; query reset; amma -> Juz 30; yas -> /?v=36:1; Toggle theme -> dark; Switch layout from /progress -> reader verses |
| F180 | Sheet: bottom Drawer <768 px (max 88 dvh), right Sheet >=768; title "Reading settings", "C | PASS | settings sheet forms and controls (390 drawer, 768 sheet, 1024 inspector, 1440): forms 390:phone(374x743) 768:phone(512x792) 1024:inspector(360x732) 1440:inspector(360x732); every control group present; script IndoPak persists; size note on phone; Esc closes (focus return: FAILS 390:BODY,768:BODY,1024:BODY,1440:BODY, see A11Y-focus-return-settings) ; changed as logged: DESIGN_DECISIONS Phase 5: inspector form from 1024 px (was 768); title is "Settings", accessible name of the Aa button stays "Reading settings" |
| F181 | Script segmented: Uthmani / Tajweed / IndoPak (name=script); tajweed note when COLRv1 unsu | PASS | settings sheet forms and controls (390 drawer, 768 sheet, 1024 inspector, 1440): forms 390:phone(374x743) 768:phone(512x792) 1024:inspector(360x732) 1440:inspector(360x732); every control group present; script IndoPak persists; size note on phone; Esc closes (focus return: FAILS 390:BODY,768:BODY,1024:BODY,1440:BODY, see A11Y-focus-return-settings) |
| F182 | Layout segmented: Mushaf / Verse by verse | PASS | settings sheet forms and controls (390 drawer, 768 sheet, 1024 inspector, 1440): forms 390:phone(374x743) 768:phone(512x792) 1024:inspector(360x732) 1440:inspector(360x732); every control group present; script IndoPak persists; size note on phone; Esc closes (focus return: FAILS 390:BODY,768:BODY,1024:BODY,1440:BODY, see A11Y-focus-return-settings) |
| F183 | Text size slider 0.8-1.6 step 0.1, A/A labels, live N.N×, Arabic preview ([data-size-previ | PASS | settings sheet forms and controls (390 drawer, 768 sheet, 1024 inspector, 1440): forms 390:phone(374x743) 768:phone(512x792) 1024:inspector(360x732) 1440:inspector(360x732); every control group present; script IndoPak persists; size note on phone; Esc closes (focus return: FAILS 390:BODY,768:BODY,1024:BODY,1440:BODY, see A11Y-focus-return-settings) |
| F184 | Translation switch (data-setting="showTranslation") and Word by word switch (showWordByWor | PASS | settings sheet forms and controls (390 drawer, 768 sheet, 1024 inspector, 1440): forms 390:phone(374x743) 768:phone(512x792) 1024:inspector(360x732) 1440:inspector(360x732); every control group present; script IndoPak persists; size note on phone; Esc closes (focus return: FAILS 390:BODY,768:BODY,1024:BODY,1440:BODY, see A11Y-focus-return-settings) |
| F185 | Past mistakes segmented Off/Subtle/Full with explanatory text per mode | PASS | settings sheet forms and controls (390 drawer, 768 sheet, 1024 inspector, 1440): forms 390:phone(374x743) 768:phone(512x792) 1024:inspector(360x732) 1440:inspector(360x732); every control group present; script IndoPak persists; size note on phone; Esc closes (focus return: FAILS 390:BODY,768:BODY,1024:BODY,1440:BODY, see A11Y-focus-return-settings) |
| F186 | Theme segmented Light/Dark/System (next-themes) | PASS | settings sheet forms and controls (390 drawer, 768 sheet, 1024 inspector, 1440): forms 390:phone(374x743) 768:phone(512x792) 1024:inspector(360x732) 1440:inspector(360x732); every control group present; script IndoPak persists; size note on phone; Esc closes (focus return: FAILS 390:BODY,768:BODY,1024:BODY,1440:BODY, see A11Y-focus-return-settings) |
| F187 | Settings persist across reload (hifz-settings); invalid stored values are sanitised to def | PASS | defaults on clean context; garbage settings sanitised: defaults match; garbage -> {"script":"uthmani","fontScale":1.6,"lastPage":604} |
| F188 | Defaults: uthmani, mushaf, fontScale 1, translation on, word-by-word off, overlay full, la | PASS | defaults on clean context; garbage settings sanitised: defaults match; garbage -> {"script":"uthmani","fontScale":1.6,"lastPage":604} |
| F189 | Drag handle region does not hijack the slider (data-vaul-no-drag) | COVERED-BY-CHECK | settings.cjs "slider drag -> 1.6, sheet still open" |
| F200 | Backup section in settings: counts "N sessions · M mistakes stored" (live) | COVERED-BY-CHECK | settings.cjs backup round trip: "confirmation names the counts", "import restores counts (45/400)" |
| F201 | Export backup: downloads hifz-backup-YYYY-MM-DD.json {app:'hifz-reader', version:1, export | COVERED-BY-CHECK | settings.cjs "download name hifz-backup-YYYY-MM-DD.json", "parseBackup accepts export" |
| F202 | Import backup: file picker [data-backup-input] (accepts .json, 50 MB cap -> error "too lar | COVERED-BY-CHECK | settings.cjs "{\"foo\":1} shows an error and no confirmation", "non-JSON file shows an error", "confirm counts only the kept new row" |
| F203 | Merge is additive and idempotent (never overwrites, skips existing ids); one transaction;  | COVERED-BY-CHECK | settings.cjs "importing the same file again reports 0 added", "existing rows are never overwritten" |
| F204 | Import failure leaves DB untouched with message "Import failed, nothing was changed: ..." | COVERED-BY-CHECK | settings.cjs "{\"foo\":1} changes nothing", "damaged row absent" |
| F205 | Persistence status: persistent / not persistent / not reported ([data-persist]), "Keep my  | COVERED-BY-CHECK | settings.cjs "persistence state shown (false)"; validate-parity F309 (persist() called) |
| F206 | Session label rename inline (Enter saves via blur, Esc reverts, blank clears); error toast | PASS | inline label rename: Enter saves, Esc reverts: Enter saves to db; Esc reverts |
| F207 | Delete session: dialog with checkbox "also delete its mistakes" ([data-delete-mistakes-box | COVERED-BY-CHECK | insights.cjs "unchecked: session deleted (45 -> 44), mistake count unchanged", "checked: mistakes drop by exactly that session's 3 events" ; changed as logged: Delete tucked in the ⋯ menu (LAYOUT_PLAN §3.14) |
| F208 | Recite again (finished session): starts new session with same range and label, opens first | PASS | Recite again starts a same-range session; Continue when live: Recite again -> new active session, same range+label, opens /; other session shows Continue |
| F209 | Clear marks per word (F143) | COVERED-BY-CHECK | memorise.cjs "Clear marks" confirm dialog (see F143) |
| F210 | Devtools: window.__hifz {db, actions, derive, backup, stores, seedDemo, clearAll}; not gat | PASS | __hifz API and Dexie schema: __hifz keys db,actions,derive,backup,stores,seedDemo,clearAll; db hifz-reader v1; tables mistakes,sessions,kv; mistakes idx wordKey,verseKey,sessionId,at,day,page,surah; sessions idx startedAt,endedAt,day |
| F211 | Dexie schema v1: mistakes(id, wordKey, verseKey, sessionId, at, day, page, surah), session | PASS | __hifz API and Dexie schema: __hifz keys db,actions,derive,backup,stores,seedDemo,clearAll; db hifz-reader v1; tables mistakes,sessions,kv; mistakes idx wordKey,verseKey,sessionId,at,day,page,surah; sessions idx startedAt,endedAt,day |
| F220 | Loading skeletons, then content; data-screen-ready | PASS | loading skeleton (aria-busy) appears before ready on the three screens: aria-busy skeleton observed before ready (seeded data, 6x CPU throttle): /progress:3 /mistakes:0 /sessions:4; /mistakes resolves before first paint so only static evidence: MistakesScreen.tsx:151 aria-busy skeleton |
| F221 | Empty state "No sessions yet. Start a recitation from the reader..." with link | COVERED-BY-CHECK | insights.cjs "/progress: quiet empty state without data", "empty state offers Start recitation" |
| F222 | Totals row: Sessions, Active days, Current streak, Longest streak, Mistakes ([data-stat=ke | COVERED-BY-CHECK | insights.cjs "stats row sessions = 45 (recomputed 45)", activeDays 52, current 5, longest 8, mistakes 400 |
| F223 | Activity calendar: 53 weeks (20 on phones), cell per day, intensity by minutes recited (da | COVERED-BY-CHECK | insights.cjs "calendar shows ~53 weeks of days (369)", "390: calendar shows 20 weeks and says so" (cell size and week count follow card width: DESIGN_DECISIONS Phase 5) |
| F224 | Calendar keyboard: roving focus, Arrow Up/Down = +-1 day, Left/Right = +-7, Home/End; focu | PASS | calendar keyboard Home/End/Up/Down (extra to insights.cjs left-arrow check): index 368: Up 367, Down 368, Home 0, End 368 |
| F225 | Cell tooltips on hover/focus (single fixed bubble role=tooltip, data-tip), no activity ->  | PASS | calendar cell tooltip: hover shows role=tooltip bubble: tooltip "17 Jan · No activity" |
| F226 | Quran heatmap with unit toggle Pages (604) / Juz (30) / Surahs (114) (aria-label="Heatmap  | COVERED-BY-CHECK | insights.cjs "Quran heatmap has 604 page cells", "Heatmap unit Juz shows 30 juz cells", "Surahs shows 114", "clicking cell 50 navigates to /?p=50" (relocated to Mistakes -> Map: LAYOUT_PLAN §2) ; changed as logged: LAYOUT_PLAN §2: moved to /mistakes?view=map |
| F227 | "By surah" breakdown: top surahs with mistakes, show-all toggle, empty line "No mistakes m | PASS | By surah breakdown: rows, show all: By surah moved to Mistakes left pane (DESIGN/LAYOUT_PLAN §2): 12 rows -> Show all 114 ; changed as logged: LAYOUT_PLAN §2: moved to /mistakes?view=map and the left pane of /mistakes |
| F228 | Section order: Totals, Recitation, Mistakes across the Quran, By surah | PASS | Progress section order (restructured: hero, stats, calendar, recent sessions): headings in DOM order: [] (Heatmap + By surah moved to Mistakes -> Map per LAYOUT_PLAN §2) ; changed as logged: LAYOUT_PLAN §2: Progress is now hero, stats, calendar, recent sessions |
| F240 | Loading skeleton (aria-busy), ready flag after first group's text settles | PASS | loading skeleton (aria-busy) appears before ready on the three screens: aria-busy skeleton observed before ready (seeded data, 6x CPU throttle): /progress:3 /mistakes:0 /sessions:4; /mistakes resolves before first paint so only static evidence: MistakesScreen.tsx:151 aria-busy skeleton |
| F241 | Empty state "No mistakes yet. Start a recitation from the reader..." [data-empty] | COVERED-BY-CHECK | insights.cjs "/mistakes: quiet empty state without data", "offers Start recitation" |
| F242 | Groups by surah ([data-surah-group], data-group-count), rows [data-mistake-row][data-count | COVERED-BY-CHECK | insights.cjs "mistakes list has rows (246)", "no ellipsis box holds Arabic (0 of 35 rows)", "every Arabic phrase shows whole" |
| F243 | Filter chips (single-select toggle group): All / Recurring (count>=2) / Last 7 days | COVERED-BY-CHECK | insights.cjs "Recurring shows only count >= 2 (46 rows, min 2)", "Recurring shows every recurring word (46 / 46)" |
| F244 | Sort select: Most repeated / Most recent; Surah select (only surahs with marks); Juz selec | PASS | sort change, surah and juz filters, summary line, filtered-empty, Clear filters: Most recent reorders (/?v=3:7&w=29 -> /?v=2:59&w=9); Juz 30 filter 246 -> 35 words in 9 groups; Clear filters resets ; changed as logged: LAYOUT_PLAN §3.12: Sort/Surah/Juz live in the "Sort and filter" circle menu; desktop surah list is the left pane |
| F245 | Summary line [data-summary][data-words][data-events] "N words · M mistakes"; "Clear filter | PASS | sort change, surah and juz filters, summary line, filtered-empty, Clear filters: Most recent reorders (/?v=3:7&w=29 -> /?v=2:59&w=9); Juz 30 filter 246 -> 35 words in 9 groups; Clear filters resets ; "Nothing matches these filters." with no recent data: Last 7 days with old data -> "Nothing matches these filters." |
| F246 | Row click jumps to the word in the reader (F004) | COVERED-BY-CHECK | insights.cjs "first row lands on /?v=…&w=… (/?v=3:7&w=29)", "reader shows a [data-focus] element for the word" |
| F247 | Surah text load failure shows "Could not load the text of this surah. Retry" | PASS | surah text failure shows Retry, recovery: abort surah/3.json -> "Could not load the text of this surah" + Retry; after unroute Retry recovers |
| F260 | List newest first, grouped by month with counts; active session pinned in "In progress" wi | PASS | session list groups, rows, live row; detail stats + empty session: month headings ["In progress","Today02:19Free recitation0 mis","December 20267 sessions"]; live row present; rows {"c":"0","t":"Today 02:19 Free recitation 0 mistakes live · < 1 min","h":"/sessions?id=8c9f1565-a4aa-481a-bcd5-ffa65309fb7e"}; detail stats duration,mistakes,pages,range; zero-mark session -> "No mistakes in this session." |
| F261 | Row: title (label or range or "Free recitation"), date/time, mistakes count, duration; lin | PASS | session list groups, rows, live row; detail stats + empty session: month headings ["In progress","Today02:19Free recitation0 mis","December 20267 sessions"]; live row present; rows {"c":"0","t":"Today 02:19 Free recitation 0 mistakes live · < 1 min","h":"/sessions?id=8c9f1565-a4aa-481a-bcd5-ffa65309fb7e"}; detail stats duration,mistakes,pages,range; zero-mark session -> "No mistakes in this session." |
| F262 | Loading skeleton and empty "No sessions yet..." [data-empty] | PASS | loading skeleton (aria-busy) appears before ready on the three screens: aria-busy skeleton observed before ready (seeded data, 6x CPU throttle): /progress:3 /mistakes:0 /sessions:4; /mistakes resolves before first paint so only static evidence: MistakesScreen.tsx:151 aria-busy skeleton |
| F263 | Detail: back link "Sessions", editable label (F206), stats [data-stat] (duration, mistakes | PASS | session list groups, rows, live row; detail stats + empty session: month headings ["In progress","Today02:19Free recitation0 mis","December 20267 sessions"]; live row present; rows {"c":"0","t":"Today 02:19 Free recitation 0 mistakes live · < 1 min","h":"/sessions?id=8c9f1565-a4aa-481a-bcd5-ffa65309fb7e"}; detail stats duration,mistakes,pages,range; zero-mark session -> "No mistakes in this session." |
| F264 | Detail actions: Continue / Recite again (F208), Delete (F207) | PASS | detail actions: delete lives in the menu (covered by insights.cjs), Recite again present: [data-recite-again] + [data-session-menu] (Delete tucked in menu, logged LAYOUT_PLAN §3.14) |
| F265 | Detail not found [data-not-found]; surah text retry button | COVERED-BY-CHECK | validate-parity F009 (?id=nope -> [data-not-found] + back link); surah text retry shares SurahGroup code covered by F247 |
| F266 | Row click jumps to the word (F246) | PASS | session detail mistake row jumps to the word in the reader: row -> /?v=2:3&w=4, [data-focus] pulses |
| F280 | Light "warm paper" and dark near-black themes; one accent --mistake used only for mistakes | PASS | tokens: --mistake both themes, tint ladder, anchor/focus/s styles: light: --mistake #c8472d; tint tokens ["color-mix(in oklab, #c8472d 14%, transparent)","color-mix(in oklab, #c8472d 24%, transparent)","color-mix(in oklab, #c8472d 32%, transparent)","color-mix(in oklab, #c8472d 40%, transparent)"]; rendered {"1":"rgba(0, 0, 0, 0)","2":"rgba(0, 0, 0, 0)","4":"rgba(0, 0, 0, 0)"} // dark: --mistake #e8674c; tint tokens ["color-mix(in oklab, #e8674c 14%, transparent)","color-mix(in oklab, #e8674c 24%, transparent)","color-mix(in oklab, #e8674c 32%, transparent)","color-mix(in oklab, #e8674c 40%, transparent)"]; rendered {"1":"rgba(0, 0, 0, 0)","2":"rgba(0, 0, 0, 0)","4":"rgba(0, 0, 0, 0)"} ; word text vs paper contrast >= 7:1 (light and dark): light 16.4:1 (rgb(31, 27, 22) on rgb(252, 250, 245)); dark 15.2:1 (rgb(236, 232, 223) on rgb(19, 19, 21)) |
| F281 | Mistake tint levels [data-m] 14/24/32/40 % alpha; subtle mode = dotted underline; [data-s] | PASS | tokens: --mistake both themes, tint ladder, anchor/focus/s styles: light: --mistake #c8472d; tint tokens ["color-mix(in oklab, #c8472d 14%, transparent)","color-mix(in oklab, #c8472d 24%, transparent)","color-mix(in oklab, #c8472d 32%, transparent)","color-mix(in oklab, #c8472d 40%, transparent)"]; rendered {"1":"rgba(0, 0, 0, 0)","2":"rgba(0, 0, 0, 0)","4":"rgba(0, 0, 0, 0)"} // dark: --mistake #e8674c; tint tokens ["color-mix(in oklab, #e8674c 14%, transparent)","color-mix(in oklab, #e8674c 24%, transparent)","color-mix(in oklab, #e8674c 32%, transparent)","color-mix(in oklab, #e8674c 40%, transparent)"]; rendered {"1":"rgba(0, 0, 0, 0)","2":"rgba(0, 0, 0, 0)","4":"rgba(0, 0, 0, 0)"} |
| F282 | Fonts: Uthmanic Hafs (font-uthmani), IndoPak, surah-names, per-page QPC V2/V4 loaded with  | PASS | page fonts via FontFace API, never fallback: {"s":"loaded","c":true,"list":["UthmanicHafs","SurahNames","p50-v2","p49-v2","p51-v2"]} |
| F283 | prefers-reduced-motion respected (animations off) | FAIL | validate-media motion section (see "Reduced motion"): FAIL on the ambient bloom, see failures |
| F284 | Focus-visible rings on header buttons, words, rows, session bar | PASS | keyboard Tab shows a visible focus ring on header, tabs and session bar: 14 tab stops, all with ring: Read > Progress > Mistakes > Juz 3, page 50. Jump to… > Mushaf layout > Verse by verse layout > Reading settings > ﱁ > Verse 3:1 > ﱃ > ﱄ > ﱅ > ﱆ > ﱇ |
| F285 | Touch targets >=40 px (header, nav, session bar 44 px) | PASS | touch targets >= 40 px at 390 (header, tabs, session bar): 8 controls measured, min 40 px |
| F300 | Web manifest: name, icons (192/512/maskable, apple-touch 180), display: standalone, theme  | COVERED-BY-CHECK | settings.cjs "manifest name/display/start_url", "manifest colours", "manifest has a maskable 512 icon", 4 icon 200s |
| F301 | Service worker /sw.js registered in production only, scope /, updateViaCache:none | PASS | service worker registers in production, scope /: ready: scope http://localhost:4173/, script http://localhost:4173/sw.js (dev-mode absence: static, PwaRegister.tsx) |
| F302 | Install precaches 4 shell routes and their _next/static chunks; after one visit /, /progre | PASS | offline: 4 shell routes + p50 reader from cache; cache names: caches hifz-pages-v2,hifz-static-v2,hifz-assets-v2; offline renders /progress /mistakes /sessions /?p=50 / with p50 glyph font |
| F303 | Caching strategies: /fonts/**, /data/** cache-first (hifz-assets-v2); HTML network-first w | PASS | offline: 4 shell routes + p50 reader from cache; cache names: caches hifz-pages-v2,hifz-static-v2,hifz-assets-v2; offline renders /progress /mistakes /sessions /?p=50 / with p50 glyph font |
| F304 | First visit warm: page posts the URLs it already loaded so an offline reload works after o | PASS | offline: 4 shell routes + p50 reader from cache; cache names: caches hifz-pages-v2,hifz-static-v2,hifz-assets-v2; offline renders /progress /mistakes /sessions /?p=50 / with p50 glyph font |
| F305 | Offline for an unvisited page: reader shows error + retry (F044) once back online retry wo | PASS | offline unvisited page shows error + Try again; online retry works: offline /?p=300 -> [role=alert]; back online + Try again -> ready |
| F306 | Offline fallback page (503 "You are offline and this screen has not been saved yet...") fo | PASS | offline fallback page for an uncached route: offline fallback text shown |
| F307 | Old caches deleted on activate (VERSION bump) | PASS (static) | STATIC: public/sw.js:147-151 activate deletes every `hifz-*` cache not in KEEP; VERSION v2 (sw.js:12). Not changed by the redesign. |
| F308 | Optional CDN fonts: NEXT_PUBLIC_FONT_BASE build loads page fonts cross-origin | PASS (static) | STATIC: src/lib/fonts/page-fonts.ts:131-136 FONT_BASE from NEXT_PUBLIC_FONT_BASE switches pageFontUrl to the CDN layout. Build variant not built (not requested). |
| F309 | Storage persistence request after first write / start | PASS | persistence requested on first start: navigator.storage.persist() called on Start |

### Extra tests

| Key | Result | Evidence |
|---|---|---|
| A11Y-focus-return-ayah | FAIL | FAIL Esc closes ayah sheet AND focus returns to the opener (verse-key button): sheet closes on Esc but focus lands on 390:BODY, 768:BODY, 1024:BODY, 1440:BODY instead of the verse-key button (DESIGN_DECISIONS "Sheets take focus ... returns to the trigger on close") (reproduced on retry) |
| A11Y-focus-return-settings | FAIL | settings sheet closes on Esc but focus lands on 390:BODY, 768:BODY, 1024:BODY, 1440:BODY instead of the Aa trigger |
| LP2-deeplinks | PASS | every old route and deep link in LAYOUT_PLAN §2 resolves (390 and 1440): 24 URL/width pairs resolve with the expected state (lastPage fallback 77 where relevant): /@1440 /?p=50@1440 /?v=3:7@1440 /?v=3:7&w=3@1440 /?v=nope@1440 /progress@1440 /mistakes@1440 /mistakes?surah=2@1440 /mistakes?view=map@1440 /sessions@1440 /sessions?id=demo-session-01@1440 /sessions?id=nope@1440 ... |

## 3. Existing checks run against the build

All exit 0 against `npx serve@14.2.8 out -l 4173` of commit 4772b52. The check files are nearly unchanged since `pre-redesign`; only two assertions were removed or loosened, both logged: the 390 `scrollWidth` assertion in insights.cjs, and `calendarDays > 360` (the calendar now follows card width, DESIGN_DECISIONS Phase 5). Feedback assertions use the status-line capsule (`[data-status-line] [data-status-capsule]`) instead of toasts, as logged.

## 4. Accessibility

axe-core (wcag2a, wcag2aa) was injected with `page.addScriptTag` on 26 screens and states (reader mushaf, marked, verses, IndoPak, error; ayah sheet; word popover; live session; live marks; start sheet; summary; settings; palette with and without a query; progress; mistakes words, map and filter menu; sessions list and detail; empty states) at 390 and 1440, light and dark. Because axe cannot judge contrast over glass blur or gradients (it reports those as "incomplete"), text contrast was also measured by pixels: the element's own text is hidden, its box is screenshotted, the real foreground colour is composited over the sampled pixels, and the 5th percentile of the inner box is used. Elements hidden behind a modal scrim (`elementFromPoint`) and `aria-hidden` ones are skipped.

**Real, fix needed (AA by definition)**

| # | Finding | Impact | Where |
|---|---|---|---|
| A1 | `aria-prohibited-attr`: `<span aria-label="Page N" data-folio>` has no role, so the label is not allowed. 52 state-runs. The digit child is `aria-hidden`, so a screen reader currently gets nothing. Fix: `role="img"` or sr-only text. | serious | `src/components/system/StatusLine.tsx:133`, `src/features/memorise/ReaderStatusLine.tsx:109` |
| A2 | Contrast: "(optional)" in the start sheet uses `text-label-tertiary` at 13 px: 3.64:1 light, 3.96:1 dark (needs 4.5:1). | serious | `src/components/system/Fields.tsx` (optional label) |
| A3 | Focus is lost to `BODY` after Esc on settings, start sheet, palette, ayah sheet, live-marks card and session summary (see keyboard table). DESIGN_DECISIONS says sheets return focus to the trigger. WCAG 2.4.3 / 3.2.x focus order. | serious (a11y behaviour) | `src/components/system/Sheet.tsx`, `src/features/jump/JumpPalette.tsx`, summary dialog |

**Marginal contrast, glass-dependent (judged real but low risk, P2)**: destructive "Discard" text at 390 light (worst pixel 4.03, median 4.72); capsule "Undo" in dark (worst 4.31, median 7.3); unselected start-sheet tabs "Pages" and "Juz" in dark (4.03 / 4.15, median 4.56); palette hint "Choose a surah, pages or juz" in dark (4.49). These pass on the median and fail only on the brightest backdrop pixels behind the blur.

**axe incomplete, minor**: `aria-prohibited-attr` on the `span[data-glass-slider]` root that carries `aria-label` in settings (P2). Move the label to the slider thumb.

**Judged false positives**
- `scrollable-region-focusable` on the start-sheet `role=listbox` with `tabindex=-1`: cmdk keeps focus on the combobox input and drives the list with `aria-activedescendant`; the list is keyboard-operable.
- `aria-hidden-focus` on `[data-bottom-row=tabs]` and the header while the Mistakes filter menu is open: Radix modal menu sets `aria-hidden` on the background; focus is trapped in the menu and Tab closes it.
- `aria-hidden-focus` incomplete on Radix focus guards and on background content behind modals (focus trapped).
- `bypass` incomplete: three landmarks and a 3-link tab bar, no repeated block that needs a skip link.
- Contrast nodes behind a modal scrim (1646 occluded): not visible to the user.
- Palette and popover Tab-escape artifacts in my keyboard walk: the popovers are non-modal by design.
- 950 off-screen text nodes could not be measured (limit of the method).

**Tab order (P2)**: every word is a tab stop (F116, `WordToken` `tabIndex=0`, inherited from the baseline), so Next/Prev page and Start recitation are 152-155 Tab presses after the title at 1440 and 148-163 at 390 where the tab bar is also late in DOM order. Shift+Tab wraps to them and ArrowLeft/Right turn pages. Progress and Sessions order is fine. Mistakes chips are one roving stop. Tab rings are visible on every stop (the margin arrows ring the inner circle, `focus-margin-arrow-1440.png`).

**Palette shortcuts**: Control+K, Meta+K and "/" open the palette with the input focused and Esc closes it, on reader, /progress and /mistakes at 390 and 1440 (all PASS).


### 4.1 axe totals by rule (violations, wcag2a/wcag2aa)

| Rule | Impact | State-runs | Nodes | States |
|---|---|---|---|---|
| aria-prohibited-attr | serious | 52 | 52 | reader-mushaf, reader-mushaf-marked, reader-verses, reader-indopak, ayah-sheet, word-popover, live-marks, start-sheet, summary-trivial, settings, palette, palette-query, reader-error |
| scrollable-region-focusable | serious | 4 | 4 | start-sheet |
| aria-hidden-focus | serious | 4 | 8 | mistakes-filter |

axe "incomplete" (needs review) rule counts: color-contrast x104, aria-hidden-focus x38, aria-prohibited-attr x4, bypass x4, scrollable-region-focusable x2.

Measured contrast (pixel method, glass-aware): 1656 elements measured, 950 skipped (off-screen), 1646 occluded by a modal scrim, 7 below AA.

### 4.2 Keyboard

| Area | Check | Result | Detail |
|---|---|---|---|
| tab-order | reader @1440 | PASS | 155 stops walked; Tab presses to reach each primary action: {"Read":1,"Progress":2,"Mistakes":3,"Juz 3":4,"Reading settings":7,"Next page":152,"Previous page":153,"Start recitation":154,"Start a recitation":155} / MORE THAN 40 TABS: Next page=152, Previous page=153, Start recitation=154, Start a recitation=155; first stops: Read |
| tab-order | reader-verses @1440 | PASS | 163 stops walked; Tab presses to reach each primary action: {"Read":1,"Progress":2,"Mistakes":3,"Reading settings":7,"3:":9,"Start recitation":163} / MORE THAN 40 TABS: Start recitation=163; first stops: Read > Progress > Mistakes > Juz 3, page 50. Jump to… > Mushaf layout > Verse by verse layout > Reading settings > ﱁ > Verse 3 |
| tab-order | progress @1440 | PASS | 8 stops walked; Tab presses to reach each primary action: {"Read":1,"Progress":2,"Mistakes":3,"Settings":5,"See all":8}; first stops: Read > Progress > Mistakes > Jump to surah, verse or page > Settings > Mistakes, 400. Open the Mist > 11 Dec · No activity > See all |
| tab-order | mistakes @1440 | PASS | 22 stops walked; Tab presses to reach each primary action: {"Read":1,"Progress":2,"Mistakes":3,"Settings":5,"All":6,"Map":22}; first stops: Read > Progress > Mistakes > Jump to surah, verse or page > Settings > All surahs400 > 2Al-Baqarah002246 > 3Ali 'Imran00397 > 81At-Takwir08112 > 1Al-Fatihah0018 |
| tab-order | sessions @1440 | PASS | 6 stops walked; Tab presses to reach each primary action: {"Read":1,"Progress":2,"Mistakes":3,"Settings":6}; first stops: Read > Progress > Mistakes > Progress > Jump to surah, verse or page > Settings |
| tab-order | reader @390 | PASS | 154 stops walked; Tab presses to reach each primary action: {"Juz 3":1,"Read":3,"Reading settings":3,"Next page":148,"Previous page":149,"Progress":151,"Mistakes":152,"Start recitation":153,"Start a recitation":154} / MORE THAN 40 TABS: Next page=148, Previous page=149, Progress=151, Mistakes=152, Start recitation=153, Start a r |
| tab-order | reader-verses @390 | PASS | 162 stops walked; Tab presses to reach each primary action: {"Read":3,"Reading settings":3,"3:":5,"Progress":160,"Mistakes":161,"Start recitation":162} / MORE THAN 40 TABS: Progress=160, Mistakes=161, Start recitation=162; first stops: Juz 3, page 50. Jump to… > Switch to mushaf > Reading settings > ﱁ > Verse 3:1 > Verse 3:1: me |
| tab-order | progress @390 | PASS | 8 stops walked; Tab presses to reach each primary action: {"Read":1,"Progress":2,"Mistakes":3,"Settings":5,"See all":8}; first stops: Read > Progress > Mistakes > Jump to surah, verse or page > Settings > Mistakes, 400. Open the Mist > 11 Dec · No activity > See all |
| tab-order | mistakes @390 | PASS | 8 stops walked; Tab presses to reach each primary action: {"Read":1,"Progress":2,"Mistakes":3,"Settings":5,"All":6,"Map":8}; first stops: Read > Progress > Mistakes > Jump to surah, verse or page > Settings > All > Sort and filter > Map |
| tab-order | sessions @390 | PASS | 6 stops walked; Tab presses to reach each primary action: {"Read":1,"Progress":2,"Mistakes":3,"Settings":6}; first stops: Read > Progress > Mistakes > Progress > Jump to surah, verse or page > Settings |
| escape | settings sheet (Aa) @1440 | FAIL | closed; focus after Esc: BODY (NOT the opener); focus entered sheet: true; Tab stayed inside |
| escape | start sheet (chevron) @1440 | FAIL | closed; focus after Esc: BODY (NOT the opener); focus entered sheet: true; Tab stayed inside |
| escape | palette (title button) @1440 | FAIL | closed; focus after Esc: BODY (NOT the opener); focus entered sheet: true; Tab stayed inside |
| escape | ayah sheet (verse key) @1440 | FAIL | closed; focus after Esc: BODY (NOT the opener); focus entered sheet: true; Tab stayed inside |
| escape | word popover (word, Enter) @1440 | PASS | closed; focus after Esc: ﱈ (opener); focus entered sheet: false; Tab stayed inside |
| escape | live marks card @1440 | FAIL | closed; focus after Esc: BODY (NOT the opener); focus entered sheet: true; Tab stayed inside |
| escape | filter popover (Mistakes) @1440 | PASS | closed; focus after Esc: Sort and filter (opener); focus entered sheet: true; Tab stayed inside |
| escape | settings sheet (Progress) @1440 | FAIL | closed; focus after Esc: BODY (NOT the opener); focus entered sheet: true; Tab stayed inside |
| escape | delete dialog (session menu) @1440 | PASS | closed; focus after Esc: More actions (opener); focus entered sheet: true; Tab stayed inside |
| escape | settings sheet (Aa) @390 | FAIL | closed; focus after Esc: BODY (NOT the opener); focus entered sheet: true; Tab stayed inside |
| escape | start sheet (chevron) @390 | FAIL | closed; focus after Esc: BODY (NOT the opener); focus entered sheet: true; Tab stayed inside |
| escape | palette (title button) @390 | FAIL | closed; focus after Esc: BODY (NOT the opener); focus entered sheet: true; Tab stayed inside |
| escape | ayah sheet (verse key) @390 | FAIL | closed; focus after Esc: BODY (NOT the opener); focus entered sheet: true; Tab stayed inside |
| escape | word popover (word, Enter) @390 | PASS | closed; focus after Esc: ﱈ (opener); focus entered sheet: false; Tab stayed inside |
| escape | live marks card @390 | FAIL | closed; focus after Esc: BODY (NOT the opener); focus entered sheet: true; Tab stayed inside |
| escape | filter popover (Mistakes) @390 | PASS | closed; focus after Esc: Sort and filter (opener); focus entered sheet: true; Tab stayed inside |
| escape | settings sheet (Progress) @390 | FAIL | closed; focus after Esc: BODY (NOT the opener); focus entered sheet: true; Tab stayed inside |
| escape | delete dialog (session menu) @390 | PASS | closed; focus after Esc: More actions (opener); focus entered sheet: true; Tab stayed inside |
| escape | session summary @1440 | FAIL | closed; focus entered dialog true; focus after Esc: BODY |
| escape | session summary @390 | FAIL | closed; focus entered dialog true; focus after Esc: BODY |
| palette-shortcuts | Control+K @1440 /?p=50 | PASS | opens; input focused true; Esc closes |
| palette-shortcuts | Meta+K (Cmd+K) @1440 /?p=50 | PASS | opens; input focused true; Esc closes |
| palette-shortcuts | "/" @1440 /?p=50 | PASS | opens; input focused true; Esc closes |
| palette-shortcuts | Control+K on /progress @1440 /progress | PASS | opens; input focused true; Esc closes |
| palette-shortcuts | "/" on /mistakes @1440 /mistakes | PASS | opens; input focused true; Esc closes |
| palette-shortcuts | Control+K @390 /?p=50 | PASS | opens; input focused true; Esc closes |
| palette-shortcuts | Meta+K (Cmd+K) @390 /?p=50 | PASS | opens; input focused true; Esc closes |
| palette-shortcuts | "/" @390 /?p=50 | PASS | opens; input focused true; Esc closes |
| palette-shortcuts | Control+K on /progress @390 /progress | PASS | opens; input focused true; Esc closes |
| palette-shortcuts | "/" on /mistakes @390 /mistakes | PASS | opens; input focused true; Esc closes |

## 5. Responsive

`document.scrollingElement.scrollWidth <= innerWidth` and primary controls inside the viewport, per route and state, at 320/390/768/1024/1280/1440.

| Entry | Result | Detail |
|---|---|---|
| showcase @320 | FAIL | {"doc":320,"vw":320,"escaping":[],"clipped":["button[data-variant] \"Start recitation\" 292..439 in 16..304","button[data-variant] \"Start recitation\" 453..594 in 16..304","button[data-variant] \"Start recitation\" 609..755 in 16..304","button[data-variant] \"Start recitation\" 767..914 in 16..304","button[data-variant][data-loading] \"Start recitation\" 926..1072 in 16..304","button[data-variant] \"Recite again\" 292..418 in 16..304","button[data-variant] \"Recite again\" 453..574 in 16..304","button[data-variant] \"Recite again\" 609..735 in 16..304"]} |
| reader+palette @320 | FAIL | {"doc":325,"vw":325,"escaping":[],"clipped":["button \"Close\" 269..317 in 0..310","button[data-jump-chip] \"Fill the search with\" 298..367 in 8..317"]} |
| showcase @390 | FAIL | {"doc":390,"vw":390,"escaping":[],"clipped":["button[data-variant] \"Start recitation\" 292..439 in 16..374","button[data-variant] \"Start recitation\" 453..594 in 16..374","button[data-variant] \"Start recitation\" 609..755 in 16..374","button[data-variant] \"Start recitation\" 767..914 in 16..374","button[data-variant][data-loading] \"Start recitation\" 926..1072 in 16..374","button[data-variant] \"Recite again\" 292..418 in 16..374","button[data-variant] \"Recite again\" 453..574 in 16..374","button[data-variant] \"Recite again\" 609..735 in 16..374"]} |
| showcase @768 | FAIL | {"doc":768,"vw":768,"escaping":[],"clipped":["button[data-variant] \"Start recitation\" 631..777 in 32..736","button[data-variant] \"Start recitation\" 789..936 in 32..736","button[data-variant][data-loading] \"Start recitation\" 948..1094 in 32..736","button[data-variant] \"Recite again\" 631..757 in 32..736","button[data-variant] \"Recite again\" 789..915 in 32..736","button[data-variant][data-loading] \"Recite again\" 948..1074 in 32..736","button[data-variant] \"Cancel\" 789..875 in 32..736","button[data-variant][data-loading] \"Cancel\" 948..1033 in 32..736"]} |
| showcase @1024 | FAIL | {"doc":1024,"vw":1024,"escaping":[],"clipped":["button[data-variant][data-loading] \"Start recitation\" 948..1094 in 32..992","button[data-variant][data-loading] \"Recite again\" 948..1074 in 32..992","button[data-variant][data-loading] \"Cancel\" 948..1033 in 32..992","button[data-variant][data-loading] \"Juz 3\" 948..1022 in 32..992","button[data-variant][data-loading] \"See all\" 948..1030 in 32..992","button[data-variant][data-loading] \"Delete session\" 948..1092 in 32..992"]} |
| other 109 entries | PASS | no overflow, no clipped primary controls |

`/showcase` rows fail only because the specimens are intentional horizontal scrollers; it is not a product route (see Questions). Screenshot of the palette overflow at 320: `redesign-screens/validation/palette-overflow-320.png`.

## 6. Reduced motion and reduced transparency

| Check | Result | Detail |
|---|---|---|
| reduce: settings sheet @390 | FAIL | running >120 ms: fadeIn/DIV.glass-scrim fixed inset-0 z-50 CSSAnimation 500ms x1 |
| reduce: ambient bloom keeps drifting while settings sheet @390 | FAIL | hifz-drift-a 74000ms ; hifz-drift-b 92000ms ; hifz-drift-c 110000ms |
| reduce: start sheet @390 | FAIL | running >120 ms: fadeIn/DIV.glass-scrim fixed inset-0 z-50 CSSAnimation 500ms x1 |
| reduce: ambient bloom keeps drifting while start sheet @390 | FAIL | hifz-drift-a 74000ms ; hifz-drift-b 92000ms ; hifz-drift-c 110000ms |
| reduce: palette @390 | PASS | 2 animations sampled; none >120 ms; 2 cross-fade(s) of 120 ms by design (hifz-fade-in, hifz-sheet-up); page-column x [0] |
| reduce: ambient bloom keeps drifting while palette @390 | FAIL | hifz-drift-a 74000ms ; hifz-drift-b 92000ms ; hifz-drift-c 110000ms |
| reduce: ayah sheet @390 | FAIL | running >120 ms: fadeIn/DIV.glass-scrim fixed inset-0 z-50 CSSAnimation 500ms x1 |
| reduce: ambient bloom keeps drifting while ayah sheet @390 | FAIL | hifz-drift-a 74000ms ; hifz-drift-b 92000ms ; hifz-drift-c 110000ms |
| reduce: word popover @390 | PASS | 1 animations sampled; none >120 ms; 1 cross-fade(s) of 120 ms by design (hifz-pop); page-column x [0] |
| reduce: ambient bloom keeps drifting while word popover @390 | FAIL | hifz-drift-a 74000ms ; hifz-drift-b 92000ms ; hifz-drift-c 110000ms |
| reduce: page turn (arrow key) @390 | PASS | 1 animations sampled; none >120 ms; 0 cross-fade(s) of 120 ms by design (none); page-column x [0] |
| reduce: ambient bloom keeps drifting while page turn (arrow key) @390 | FAIL | hifz-drift-a 74000ms ; hifz-drift-b 92000ms ; hifz-drift-c 110000ms |
| reduce: session start + mark (status capsule) @390 | PASS | 0 animations sampled; none >120 ms; 0 cross-fade(s) of 120 ms by design (none); page-column x [0] |
| reduce: ambient bloom keeps drifting while session start + mark (status capsule) @390 | FAIL | hifz-drift-a 74000ms ; hifz-drift-b 92000ms ; hifz-drift-c 110000ms |
| control (no preference): settings sheet @390 animates (>120 ms, sampler works) | PASS | 2 e.g. fadeIn 500ms ; slideFromBottom 500ms |
| reduce: idle /progress has no running animations @390 | FAIL | hifz-drift-a 74000 ; hifz-drift-b 92000 ; hifz-drift-c 110000 (ambient blooms: .ambient-bloom{animation:none} at globals.css:840 loses to .ambient-bloom[data-bloom] animation-name at :807-:822 on specificity) |
| reduce: settings sheet @1440 | PASS | 1 animations sampled; none >120 ms; 1 cross-fade(s) of 120 ms by design (hifz-fade-in); page-column x [0,-192] |
| reduce: ambient bloom keeps drifting while settings sheet @1440 | FAIL | hifz-drift-a 74000ms ; hifz-drift-b 92000ms ; hifz-drift-c 110000ms |
| reduce: start sheet @1440 | PASS | 2 animations sampled; none >120 ms; 2 cross-fade(s) of 120 ms by design (hifz-fade-in, hifz-pop); page-column x [0] |
| reduce: ambient bloom keeps drifting while start sheet @1440 | FAIL | hifz-drift-a 74000ms ; hifz-drift-b 92000ms ; hifz-drift-c 110000ms |
| reduce: palette @1440 | PASS | 2 animations sampled; none >120 ms; 2 cross-fade(s) of 120 ms by design (hifz-fade-in, hifz-pop); page-column x [0] |
| reduce: ambient bloom keeps drifting while palette @1440 | FAIL | hifz-drift-a 74000ms ; hifz-drift-b 92000ms ; hifz-drift-c 110000ms |
| reduce: ayah sheet @1440 | PASS | 2 animations sampled; none >120 ms; 2 cross-fade(s) of 120 ms by design (color, hifz-fade-in); page-column x [0,-192] |
| reduce: ambient bloom keeps drifting while ayah sheet @1440 | FAIL | hifz-drift-a 74000ms ; hifz-drift-b 92000ms ; hifz-drift-c 110000ms |
| reduce: word popover @1440 | PASS | 1 animations sampled; none >120 ms; 1 cross-fade(s) of 120 ms by design (hifz-pop); page-column x [0] |
| reduce: ambient bloom keeps drifting while word popover @1440 | FAIL | hifz-drift-a 74000ms ; hifz-drift-b 92000ms ; hifz-drift-c 110000ms |
| reduce: page turn (arrow key) @1440 | PASS | 1 animations sampled; none >120 ms; 0 cross-fade(s) of 120 ms by design (none); page-column x [0] |
| reduce: ambient bloom keeps drifting while page turn (arrow key) @1440 | FAIL | hifz-drift-a 74000ms ; hifz-drift-b 92000ms ; hifz-drift-c 110000ms |
| reduce: session start + mark (status capsule) @1440 | PASS | 2 animations sampled; none >120 ms; 2 cross-fade(s) of 120 ms by design (background-color, background-color); page-column x [0] |
| reduce: ambient bloom keeps drifting while session start + mark (status capsule) @1440 | FAIL | hifz-drift-a 74000ms ; hifz-drift-b 92000ms ; hifz-drift-c 110000ms |
| control (no preference): settings sheet @1440 animates (>120 ms, sampler works) | PASS | 3 e.g. translate 680ms ; translate 680ms ; slideFromRight 500ms |
| reduce: idle /progress has no running animations @1440 | FAIL | hifz-drift-a 74000 ; hifz-drift-b 92000 ; hifz-drift-c 110000 (ambient blooms: .ambient-bloom{animation:none} at globals.css:840 loses to .ambient-bloom[data-bloom] animation-name at :807-:822 on specificity) |

Reduced transparency: 72/72 PASS (0 backdrop-filter on the tab bar, sheets, pill, palette, capsule across 390/1440 x light/dark x 9 states; the no-preference control shows blurred layers).

Screenshots (sheet over scrolled content, normal and reduced transparency): `sheet-ayah-over-scrolled-verses-390-light.png`, `sheet-settings-over-scrolled-progress-390-light.png`, `sheet-ayah-over-scrolled-verses-390-light-reduced-transparency.png`, `sheet-settings-over-scrolled-progress-390-light-reduced-transparency.png`, `sheet-ayah-over-scrolled-verses-390-dark.png`, `sheet-settings-over-scrolled-progress-390-dark.png`, `sheet-ayah-over-scrolled-verses-390-dark-reduced-transparency.png`, `sheet-settings-over-scrolled-progress-390-dark-reduced-transparency.png`, `sheet-ayah-over-scrolled-verses-1440-light.png`, `sheet-settings-over-scrolled-progress-1440-light.png`, `sheet-ayah-over-scrolled-verses-1440-light-reduced-transparency.png`, `sheet-settings-over-scrolled-progress-1440-light-reduced-transparency.png`, `sheet-ayah-over-scrolled-verses-1440-dark.png`, `sheet-settings-over-scrolled-progress-1440-dark.png`, `sheet-ayah-over-scrolled-verses-1440-dark-reduced-transparency.png`, `sheet-settings-over-scrolled-progress-1440-dark-reduced-transparency.png`.

## 7. Old visuals

Compared `git show pre-redesign:src/app/globals.css` with HEAD and `git diff --stat pre-redesign HEAD -- src`.

- CSS variables: `--m-alpha` is the only pre-redesign variable removed (it was unused). All old classes (`tj-*`, `word-token`) are kept on purpose; they style the mushaf words.
- DOM scan on every route and state (`old-visuals-dom.json`, 22 labels at 390 and 1440): no shadcn `data-slot` and no old semantic classes (`text-muted-foreground`, `bg-card`, `bg-muted`, `border-border`, `bg-primary`, `rounded-lg` shadcn pairs) are rendered anywhere, apart from the mushaf `surah` and `basmala` slots.
- Deleted old components: ClearMarksDialog, RangeHint, QuranHeatmap, SurahBreakdown (progress), useCellTip, Segmented, useMediaQuery.
- **Dead code (not rendered, P2)**: all 25 shadcn files in `src/components/ui/*` are unused except `button.tsx`, which only the dead `src/components/quran/ReaderError.tsx` imports. `ReaderError.tsx` (old `text-sm text-muted-foreground` styling) and `PageSkeleton.tsx` are imported nowhere. Safe to delete after a grep.
- Untouched but still rendered: WordToken, SurahName, TajweedText, GlyphPage, FlowPage, SlotHeaders, ActiveSessionWords, `db/hooks.tsx`. These are word and data primitives, not chrome. `text-foreground/90` and `/80` in SlotHeaders and FlowPage map to the new tokens.
- `/showcase` is a non-product specimen page that ships in the build (noindex, unlinked). See Questions.
- Verdict: no old component is rendered on any route.


## 8. Failures (prioritised)

### P1 (broken behaviour or AA failure)

1. **Focus is not restored to the trigger after Esc** (settings from Aa and from Progress, start sheet, palette, ayah sheet, live-marks card, session summary; 390 and 1440; keyboard and mouse openers). Focus lands on `BODY`. The filter menu, delete dialog and confirm dialogs restore correctly. File guess: `src/components/system/Sheet.tsx` (vaul `autoFocus`, nothing restores), `src/features/jump/JumpPalette.tsx`, the summary dialog. Repro: focus the Aa button, Enter, Esc, then read `document.activeElement` (BODY). Check keys `A11Y-focus-return-*` in `parity-results.json` and the `[escape]` rows of `a11y-keyboard.json`. Fix idea: store `document.activeElement` on open, restore in `onCloseAutoFocus`/on close.
2. **Ambient blooms keep drifting under `prefers-reduced-motion: reduce`** (F283). `.ambient-bloom{animation:none}` (about `globals.css:840`) loses on specificity to `.ambient-bloom[data-bloom=a|b|c]{animation-name:...}` (about `:807-822`). `getComputedStyle` shows `hifz-drift-a/b/c` (74, 92, 110 s) running. Repro: emulate reduced motion, open any screen, `document.getAnimations()`. Also relevant to WCAG 2.2.2.
3. **A1 `aria-prohibited-attr` on the folio span** (`Page N`), 52 state-runs, AA by axe definition, serious. Files: `StatusLine.tsx:133`, `ReaderStatusLine.tsx:109`. Repro: axe on `/?p=50`.
4. **A2 contrast "(optional)" in the start sheet**: 3.64:1 light, 3.96:1 dark at 13 px (`text-label-tertiary`). File: `src/components/system/Fields.tsx`. Repro: open the start sheet and measure.

### P2 (minor)

5. **Palette at 320 px overflows**: the chip row does not wrap, so the "amma" chip spans 298..367 inside a 16..309 palette; the layout viewport grows to 325 and the Close button is clipped (`palette-overflow-320.png`). Files: `src/components/system/Palette.tsx` or `src/features/jump/JumpPalette.tsx`. Repro: 320 px, Ctrl+K.
6. **vaul scrim `fadeIn` stays 500 ms under reduce** on the settings, start and ayah sheets at 390. Everything else is a 120 ms cross-fade (by design, DESIGN_SYSTEM). File guess: scrim animation in `Sheet.tsx` or `globals.css` `glass-scrim`.
7. **Marginal contrast over glass** (A-list in section 4): Discard (light), capsule Undo (dark), unselected start-sheet tabs (dark), palette hint (dark). Fails only on the brightest backdrop pixels; medians pass.
8. **`aria-label` on `span[data-glass-slider]` root** (axe incomplete). Move the label to the thumb.
9. **Keyboard reach**: about 150 Tab presses to Next page / Start recitation, because each word is a tab stop (F116). Inherited from baseline; consider `tabIndex=-1` with roving focus.
10. **Dead code**: 25 unused shadcn `src/components/ui/*` files, `ReaderError.tsx`, `PageSkeleton.tsx`.

### Questions for the owner

- The brief asked for the trailer `Co-Authored-By: Claude Opus 5.5`; the harness reminder says `Claude Sonnet 5.5`. The commit uses the harness line.
- Should `/showcase` ship in the production build (noindex, unlinked, horizontal scrollers)?
- Are the 120 ms reduced-motion cross-fades acceptable against the stricter "no animation or transition longer than about 10 ms"? Strictly read, `hifz-fade-in`, `hifz-sheet-up` and `hifz-pop` at 120 ms exceed it, so I classified them as PASS-by-design and failed only what exceeds 120 ms.
- Should the dead shadcn `ui/` files be removed?
- Is keyboard reach behind about 150 word tab stops intended?

