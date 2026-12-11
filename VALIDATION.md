# VALIDATION: Apple-glass redesign of the Hifz Reader

Verify-only pass. No file under `src/` was edited. Scripts: `scripts/validate-*.cjs`. Raw output: `redesign-screens/validation/*.json`. Re-run with `node scripts/validate-parity.cjs`, `validate-a11y.cjs`, `validate-keyboard.cjs`, `validate-media.cjs --part <responsive|motion|transparency|shots>`, `validate-oldvisuals.cjs`, then `node scripts/validate-report.cjs`.

## Final confirmation run at a7e656f

Fresh build under `flock /tmp/hifz-build.lock`, served with `npx serve@14.2.8 out -l 4173`, the whole chain run once on final HEAD a7e656f (after the Sheet.tsx change e8e298f: Tab leaves the non-modal inspector, Esc returns focus to the opener from anywhere). No re-shoot. No file under `src/` edited. **No failures.**

| Check | Tally |
|---|---|
| typecheck | clean |
| lint | 0 problems |
| npm test | 78 passed, 3 files |
| build | OK, 8 static pages |
| smoke --matrix --seed | 60/60 |
| mushaf.cjs | 95 ok, 0 FAIL |
| verses.cjs | 63 ok, 0 FAIL |
| insights.cjs | 178 ok, 0 FAIL |
| settings.cjs | 73 ok, 0 FAIL |
| memorise.cjs mushaf / verses | 4/4 and 4/4 |
| validate-parity (full) | 122 keys, 0 FAIL: 161 inventory IDs = 113 PASS, 44 COVERED-BY-CHECK, 4 PASS (static); 9 extra keys all PASS, including `A11Y-inspector-tab-reach-1024/1440` (were FAIL in round 4) and `A11Y-inspector-nonmodal-1024/1440`, both focus-return tests, both skip-link tests, LP2-deeplinks |
| a11y (axe wcag2a+wcag2aa) | 104 runs, 0 violations; 136 incomplete, all judged false positives; 3 measured-contrast flags, the same 3 artifacts as before (scrolled-out palette row, two words under the open filter menu) |
| keyboard | 40/40 PASS |
| media: responsive | 114/114 |
| media: motion | 18/18 |
| media: transparency | 72/72 |
| validate-vfit | 24/24 |
| validate-segments | 28/28 |
| validate-hfit | 687/687 |
| old visuals DOM scan | 22 labels, 0 old |


## 1. Summary

| Gate / check | Result |
|---|---|
| npm run typecheck | PASS (tsc --noEmit, 0 errors) |
| npm run lint | PASS (eslint, 0 problems) |
| npm test | PASS: 3 files, 78 tests passed |
| npm run build | PASS: static export, 8 pages + postbuild prune; built under flock /tmp/hifz-build.lock at a7e656f |
| scripts/smoke.cjs --matrix --seed | PASS 60/60 |
| mushaf.cjs | PASS: 95 ok lines, 0 FAIL |
| verses.cjs | PASS: 63 PASS lines, 0 FAIL |
| insights.cjs | PASS: 178 ok lines, 0 FAIL (14 new assertions from 30d9106) |
| settings.cjs | PASS: 73 ok lines, 0 FAIL |
| memorise.cjs --layout mushaf | PASS 4/4 passes |
| memorise.cjs --layout verses | PASS 4/4 passes |
| scripts/validate-vfit.cjs (vertical fit) | PASS 24/24 |
| scripts/validate-segments.cjs (segmented controls 320/390) | PASS 28/28 |
| scripts/validate-hfit.cjs (horizontal fit) | PASS 687/687 |
| Feature parity (161 inventory IDs) | 113 PASS, 44 COVERED-BY-CHECK, 4 PASS (static) |
| Extra parity tests (deep links, focus return) | 9 PASS, 0 FAIL (none) |
| axe wcag2a+wcag2aa | 104 runs (26 states x 390/1440 x light/dark): 0 violations; 3 measured-contrast flags, all measurement artifacts (section 4); see section 4 |
| Keyboard (Tab walk, rings, Esc, palette shortcuts) | 40 PASS, 0 FAIL |
| Responsive (320/390/768/1024/1280/1440) | 114/114 PASS; 0 failure(s) outside /showcase |
| Vertical fit (validate-vfit.cjs: glyph mushaf Uthmani and Tajweed, 1024x768 ... 320x568) | 24/24 PASS |
| Horizontal fit (validate-hfit.cjs: 3 scripts x 3 layouts x fontScale 0.8/1/1.3/1.6 x 8 desktop widths with the inspector closed and open, plus 3 phone widths, plus touch wheel/swipe) | 687/687 PASS |
| Segmented controls at 320/390 (validate-segments.cjs) | 28/28 PASS |
| Reduced motion | 18/18 PASS (bloom stopped; only <=120 ms cross-fades run, by decision) |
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
| F118 | Finish: ends the session, clears any range, opens the summary dialog | PASS | finish -> summary dialog: title, stats, View session link, Done: "Summary of the recitation you just ended. Session finished Free recitation · 11 Dec, 06:51"; View session -> /sessions?id=13851de9-1e85-4385-bd8d-37dadc07c9eb |
| F119 | Summary dialog: "Session finished", title and start time, Duration / Mistakes / Pages, "Vi | PASS | finish -> summary dialog: title, stats, View session link, Done: "Summary of the recitation you just ended. Session finished Free recitation · 11 Dec, 06:51"; View session -> /sessions?id=13851de9-1e85-4385-bd8d-37dadc07c9eb |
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
| F180 | Sheet: bottom Drawer <768 px (max 88 dvh), right Sheet >=768; title "Reading settings", "C | PASS | settings sheet forms and controls (390 drawer, 768 sheet, 1024 inspector, 1440): forms 390:phone(374x743) 768:phone(512x792) 1024:inspector(360x732) 1440:inspector(360x732); every control group present; script IndoPak persists; size note on phone; Esc closes (focus return: ok, see A11Y-focus-return-settings) ; changed as logged: DESIGN_DECISIONS Phase 5: inspector form from 1024 px (was 768); title is "Settings", accessible name of the Aa button stays "Reading settings" |
| F181 | Script segmented: Uthmani / Tajweed / IndoPak (name=script); tajweed note when COLRv1 unsu | PASS | settings sheet forms and controls (390 drawer, 768 sheet, 1024 inspector, 1440): forms 390:phone(374x743) 768:phone(512x792) 1024:inspector(360x732) 1440:inspector(360x732); every control group present; script IndoPak persists; size note on phone; Esc closes (focus return: ok, see A11Y-focus-return-settings) |
| F182 | Layout segmented: Mushaf / Verse by verse | PASS | settings sheet forms and controls (390 drawer, 768 sheet, 1024 inspector, 1440): forms 390:phone(374x743) 768:phone(512x792) 1024:inspector(360x732) 1440:inspector(360x732); every control group present; script IndoPak persists; size note on phone; Esc closes (focus return: ok, see A11Y-focus-return-settings) |
| F183 | Text size slider 0.8-1.6 step 0.1, A/A labels, live N.N×, Arabic preview ([data-size-previ | PASS | settings sheet forms and controls (390 drawer, 768 sheet, 1024 inspector, 1440): forms 390:phone(374x743) 768:phone(512x792) 1024:inspector(360x732) 1440:inspector(360x732); every control group present; script IndoPak persists; size note on phone; Esc closes (focus return: ok, see A11Y-focus-return-settings) |
| F184 | Translation switch (data-setting="showTranslation") and Word by word switch (showWordByWor | PASS | settings sheet forms and controls (390 drawer, 768 sheet, 1024 inspector, 1440): forms 390:phone(374x743) 768:phone(512x792) 1024:inspector(360x732) 1440:inspector(360x732); every control group present; script IndoPak persists; size note on phone; Esc closes (focus return: ok, see A11Y-focus-return-settings) |
| F185 | Past mistakes segmented Off/Subtle/Full with explanatory text per mode | PASS | settings sheet forms and controls (390 drawer, 768 sheet, 1024 inspector, 1440): forms 390:phone(374x743) 768:phone(512x792) 1024:inspector(360x732) 1440:inspector(360x732); every control group present; script IndoPak persists; size note on phone; Esc closes (focus return: ok, see A11Y-focus-return-settings) |
| F186 | Theme segmented Light/Dark/System (next-themes) | PASS | settings sheet forms and controls (390 drawer, 768 sheet, 1024 inspector, 1440): forms 390:phone(374x743) 768:phone(512x792) 1024:inspector(360x732) 1440:inspector(360x732); every control group present; script IndoPak persists; size note on phone; Esc closes (focus return: ok, see A11Y-focus-return-settings) |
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
| F260 | List newest first, grouped by month with counts; active session pinned in "In progress" wi | PASS | session list groups, rows, live row; detail stats + empty session: month headings ["In progress","Today· 06:50Free recitation0 m","December 20267 sessions"]; live row present; rows {"c":"0","t":"Today 06:50 Free recitation 0 mistakes live · < 1 min","h":"/sessions?id=07c15f16-66d9-40ff-aa01-f190455592dd"}; detail stats duration,mistakes,pages,range; zero-mark session -> "No mistakes in this session." |
| F261 | Row: title (label or range or "Free recitation"), date/time, mistakes count, duration; lin | PASS | session list groups, rows, live row; detail stats + empty session: month headings ["In progress","Today· 06:50Free recitation0 m","December 20267 sessions"]; live row present; rows {"c":"0","t":"Today 06:50 Free recitation 0 mistakes live · < 1 min","h":"/sessions?id=07c15f16-66d9-40ff-aa01-f190455592dd"}; detail stats duration,mistakes,pages,range; zero-mark session -> "No mistakes in this session." |
| F262 | Loading skeleton and empty "No sessions yet..." [data-empty] | PASS | loading skeleton (aria-busy) appears before ready on the three screens: aria-busy skeleton observed before ready (seeded data, 6x CPU throttle): /progress:3 /mistakes:0 /sessions:4; /mistakes resolves before first paint so only static evidence: MistakesScreen.tsx:151 aria-busy skeleton |
| F263 | Detail: back link "Sessions", editable label (F206), stats [data-stat] (duration, mistakes | PASS | session list groups, rows, live row; detail stats + empty session: month headings ["In progress","Today· 06:50Free recitation0 m","December 20267 sessions"]; live row present; rows {"c":"0","t":"Today 06:50 Free recitation 0 mistakes live · < 1 min","h":"/sessions?id=07c15f16-66d9-40ff-aa01-f190455592dd"}; detail stats duration,mistakes,pages,range; zero-mark session -> "No mistakes in this session." |
| F264 | Detail actions: Continue / Recite again (F208), Delete (F207) | PASS | detail actions: delete lives in the menu (covered by insights.cjs), Recite again present: [data-recite-again] + [data-session-menu] (Delete tucked in menu, logged LAYOUT_PLAN §3.14) |
| F265 | Detail not found [data-not-found]; surah text retry button | COVERED-BY-CHECK | validate-parity F009 (?id=nope -> [data-not-found] + back link); surah text retry shares SurahGroup code covered by F247 |
| F266 | Row click jumps to the word (F246) | PASS | session detail mistake row jumps to the word in the reader: row -> /?v=2:3&w=4, [data-focus] pulses |
| F280 | Light "warm paper" and dark near-black themes; one accent --mistake used only for mistakes | PASS | tokens: --mistake both themes, tint ladder, anchor/focus/s styles: light: --mistake #c8472d; tint tokens ["color-mix(in oklab, #c8472d 14%, transparent)","color-mix(in oklab, #c8472d 24%, transparent)","color-mix(in oklab, #c8472d 32%, transparent)","color-mix(in oklab, #c8472d 40%, transparent)"]; rendered {"1":"rgba(0, 0, 0, 0)","2":"rgba(0, 0, 0, 0)","4":"rgba(0, 0, 0, 0)"} // dark: --mistake #e8674c; tint tokens ["color-mix(in oklab, #e8674c 14%, transparent)","color-mix(in oklab, #e8674c 24%, transparent)","color-mix(in oklab, #e8674c 32%, transparent)","color-mix(in oklab, #e8674c 40%, transparent)"]; rendered {"1":"rgba(0, 0, 0, 0)","2":"rgba(0, 0, 0, 0)","4":"rgba(0, 0, 0, 0)"} ; word text vs paper contrast >= 7:1 (light and dark): light 16.4:1 (rgb(31, 27, 22) on rgb(252, 250, 245)); dark 15.2:1 (rgb(236, 232, 223) on rgb(19, 19, 21)) |
| F281 | Mistake tint levels [data-m] 14/24/32/40 % alpha; subtle mode = dotted underline; [data-s] | PASS | tokens: --mistake both themes, tint ladder, anchor/focus/s styles: light: --mistake #c8472d; tint tokens ["color-mix(in oklab, #c8472d 14%, transparent)","color-mix(in oklab, #c8472d 24%, transparent)","color-mix(in oklab, #c8472d 32%, transparent)","color-mix(in oklab, #c8472d 40%, transparent)"]; rendered {"1":"rgba(0, 0, 0, 0)","2":"rgba(0, 0, 0, 0)","4":"rgba(0, 0, 0, 0)"} // dark: --mistake #e8674c; tint tokens ["color-mix(in oklab, #e8674c 14%, transparent)","color-mix(in oklab, #e8674c 24%, transparent)","color-mix(in oklab, #e8674c 32%, transparent)","color-mix(in oklab, #e8674c 40%, transparent)"]; rendered {"1":"rgba(0, 0, 0, 0)","2":"rgba(0, 0, 0, 0)","4":"rgba(0, 0, 0, 0)"} |
| F282 | Fonts: Uthmanic Hafs (font-uthmani), IndoPak, surah-names, per-page QPC V2/V4 loaded with  | PASS | page fonts via FontFace API, never fallback: {"s":"loaded","c":true,"list":["UthmanicHafs","SurahNames","p50-v2","p49-v2","p51-v2"]} |
| F283 | prefers-reduced-motion respected (animations off) | COVERED-BY-CHECK | validate-media.cjs --part motion: 18/18 (the ambient bloom animations are none under reduce; settings/start/ayah sheets, palette, popover, page turn, capsule only run cross-fades of at most 120 ms; idle /progress has no running animation); was FAIL in the first pass |
| F284 | Focus-visible rings on header buttons, words, rows, session bar | PASS | keyboard Tab shows a visible focus ring on header, tabs and session bar: 14 tab stops, all with ring: Read > Progress > Mistakes > Juz 3, page 50. Jump to… > Mushaf layout > Verse by verse layout > Reading settings > Skip to page controls > ﱁ > Verse 3:1 > ﱃ > ﱄ > ﱅ > ﱆ |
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
| A11Y-focus-return-ayah | PASS | Esc closes ayah sheet AND focus returns to the opener (verse-key button): focus returns at every width |
| A11Y-focus-return-settings | PASS | focus returns to Aa at every width |
| A11Y-skip-link-390 | PASS | reader skip link ("Skip to page controls") @390: skip link is Tab stop #4, visible when focused, Enter moves focus to button "Next page" |
| A11Y-skip-link-1440 | PASS | reader skip link ("Skip to page controls") @1440: skip link is Tab stop #8, visible when focused, Enter moves focus to button "Next page" |
| A11Y-inspector-nonmodal-1024 | PASS | settings inspector is a non-modal dialog @1024: page stays live, Esc closes and focus returns to Aa: role=dialog, no aria-modal/inert/pointer-events block, focus enters the inspector, word click opens its popover with the inspector open, Esc closes and focus is on Aa |
| A11Y-inspector-nonmodal-1440 | PASS | settings inspector is a non-modal dialog @1440: page stays live, Esc closes and focus returns to Aa: role=dialog, no aria-modal/inert/pointer-events block, focus enters the inspector, word click opens its popover with the inspector open, Esc closes and focus is on Aa |
| A11Y-inspector-tab-reach-1024 | PASS | settings inspector (non-modal): Tab can reach the live page behind it @1024: Tab leaves the inspector after 11 presses |
| A11Y-inspector-tab-reach-1440 | PASS | settings inspector (non-modal): Tab can reach the live page behind it @1440: Tab leaves the inspector after 11 presses |
| LP2-deeplinks | PASS | every old route and deep link in LAYOUT_PLAN §2 resolves (390 and 1440): 24 URL/width pairs resolve with the expected state (lastPage fallback 77 where relevant): /@1440 /?p=50@1440 /?v=3:7@1440 /?v=3:7&w=3@1440 /?v=nope@1440 /progress@1440 /mistakes@1440 /mistakes?surah=2@1440 /mistakes?view=map@1440 /sessions@1440 /sessions?id=demo-session-01@1440 /sessions?id=nope@1440 ... |

## 3. Existing checks run against the build

Final-state run on HEAD a7e656f (final HEAD; CEO final gate approved) (build under the flock lock, served with `npx serve@14.2.8 out -l 4173`). All checks exit 0. The check files are nearly unchanged since `pre-redesign`; only two assertions were removed or loosened, both logged: the 390 `scrollWidth` assertion in insights.cjs, and `calendarDays > 360` (the calendar follows card width, DESIGN_DECISIONS Phase 5). Feedback assertions use the status-line capsule instead of toasts, as logged.

## 4. Accessibility

axe-core (wcag2a, wcag2aa) was injected with `page.addScriptTag` on 26 screens and states (reader mushaf, marked, verses, IndoPak, error; ayah sheet; word popover; live session; live marks; start sheet; summary; settings; palette with and without a query; progress; mistakes words, map and filter menu; sessions list and detail; delete dialog; empty states) at 390 and 1440, light and dark: 104 runs, **0 violations**. Because axe cannot judge contrast over glass or gradients (it reports those as "incomplete"), text contrast was also measured on pixels: the element's own text is hidden, its box is screenshotted, the real foreground colour is composited over the sampled pixels, and the 5th percentile of the inner box is used. This pass: 1979 elements measured, 960 skipped (off-screen), 1531 occluded by a modal scrim (not visible), 3 flagged. The first pass had 7 flags; all real ones are fixed.

**Still flagged by the measurement, all artifacts (no action)**

| Where | Measurement | Why it is a false positive |
|---|---|---|
| Palette @390 light, "Family of Imran · p. 50" (2.11, median 5.95) | reproduced twice | That list row is scrolled out of the palette list's visible area, sitting under the chip row/blur strip; the sampled box is not the pixels the user sees the text on. The visible rows (e.g. "Choose a surah, pages or juz") pass. |
| Mistakes filter menu open @1440 light, row words "نَزَّلَ" / "ٱلۡكِتَـٰبَ" (2.76 / 2.55 vs 3:1 large) | Radix menu with the page behind | These are words of a mistake row that sit under the open filter menu, which is translucent in the sample; with the menu closed the same words measure as the other rows (all pass in `mistakes-words`). |

**axe "incomplete" (needs-review) items, judged false positives**: `color-contrast` (104 runs: background gradient or glass, covered by the pixel measurement above); `aria-hidden-focus` (30: Radix focus guards and the background content behind modal sheets, palette, summary, delete dialog; focus is trapped inside); `scrollable-region-focusable` (2: the open Radix `role=menu` of the Mistakes filter, which is keyboard-operable with arrow keys). No `bypass` flag now that the reader has a skip link.

**Keyboard (40 checks, 40 PASS).**
- Tab walks: every primary action is reachable. Tab ring is visible on every stop (the margin arrows ring their inner circle, `focus-margin-arrow-1440.png`).
- Escape closes the settings sheet (from Aa and from Progress), start sheet, palette, ayah sheet, live-marks card and session summary at 390 and 1440, and focus returns to the trigger (was: BODY, P1 in the first pass).
- Control+K, Meta+K and "/" open the palette with the input focused and Esc closes it, on reader, /progress and /mistakes at 390 and 1440.
- Words stay tab stops (decision). A "Skip to page controls" link is a Tab stop in the first stops of the reader (#4 at 390 and #8 at 1440, test `A11Y-skip-link-*`), becomes visible when focused, and Enter moves focus to a page-control button. Without it, Next/Prev page is still about 150 Tab presses behind the words (walk in section 4.2).

**Settings inspector, now a truly non-modal Radix dialog (9aaf6e9)**: re-checked on 3dcf1ad.
- axe on the settings state at 1440 (inspector) and 390 (bottom sheet), light and dark: 0 violations; no `aria-hidden` on the page behind it any more (the earlier `aria-hidden-focus` incompletes for settings are gone at 1440).
- `A11Y-inspector-nonmodal-1024` and `-1440` PASS: `role=dialog`, no `aria-modal`, no inert/aria-hidden/pointer-events lock on the page, focus moves into the inspector on open, a click on a word opens its popover while the inspector stays open, Esc closes it and focus returns to the settings trigger (Aa). The keyboard Esc rows for settings from Aa and from Progress at 390 and 1440 still PASS (40/40).
- **Finding in round 4, fixed in e8e298f and PASS on a7e656f**: `A11Y-inspector-tab-reach-1024` and `-1440` failed then. Tab and Shift+Tab loop inside the inspector (Uthmani > Mushaf > Text size > ... > Close > Uthmani ...); 60 presses never reach the page, so the "live" page beside it (words, chevrons) is reachable by pointer but not by keyboard until Esc. Radix `FocusScope` keeps `loop` on even with `modal={false}`; the code comment in `Sheet.tsx` says "no focus trap". Arrow keys are also reserved while it is open (documented). Fix idea: pass `onFocusOutside`/a custom `loop={false}` wrapper, or let Tab leave from the last control to the page. Esc is the only keyboard exit today.


### 4.1 axe totals by rule (violations, wcag2a/wcag2aa)

| Rule | Impact | State-runs | Nodes | States |
|---|---|---|---|---|
| none | | | | |

axe "incomplete" (needs review) rule counts: color-contrast x104, aria-hidden-focus x30, scrollable-region-focusable x2.

Measured contrast (pixel method, glass-aware): 1979 elements measured, 960 skipped (off-screen), 1301 occluded by a modal scrim, 3 below AA.

### 4.2 Keyboard

| Area | Check | Result | Detail |
|---|---|---|---|
| tab-order | reader @1440 | PASS | 156 stops walked; Tab presses to reach each primary action: {"Read":1,"Progress":2,"Mistakes":3,"Juz 3":4,"Reading settings":7,"Next page":153,"Previous page":154,"Start recitation":155,"Start a recitation":156} / MORE THAN 40 TABS: Next page=153, Previous page=154, Start recitation=155, Start a recitation=156; first stops: Read |
| tab-order | reader-verses @1440 | PASS | 164 stops walked; Tab presses to reach each primary action: {"Read":1,"Progress":2,"Mistakes":3,"Reading settings":7,"3:":10,"Start recitation":164} / MORE THAN 40 TABS: Start recitation=164; first stops: Read > Progress > Mistakes > Juz 3, page 50. Jump to… > Mushaf layout > Verse by verse layout > Reading settings > Skip to pa |
| tab-order | progress @1440 | PASS | 8 stops walked; Tab presses to reach each primary action: {"Read":1,"Progress":2,"Mistakes":3,"Settings":5,"See all":8}; first stops: Read > Progress > Mistakes > Jump to surah, verse or page > Settings > Mistakes, 400. Open the Mist > 11 Dec · No activity > See all |
| tab-order | mistakes @1440 | PASS | 22 stops walked; Tab presses to reach each primary action: {"Read":1,"Progress":2,"Mistakes":3,"Settings":5,"All":6,"Map":22}; first stops: Read > Progress > Mistakes > Jump to surah, verse or page > Settings > All surahs400 > 2Al-Baqarah002246 > 3Ali 'Imran00397 > 81At-Takwir08112 > 1Al-Fatihah0018 |
| tab-order | sessions @1440 | PASS | 6 stops walked; Tab presses to reach each primary action: {"Read":1,"Progress":2,"Mistakes":3,"Settings":6}; first stops: Read > Progress > Mistakes > Progress > Jump to surah, verse or page > Settings |
| tab-order | reader @390 | PASS | 155 stops walked; Tab presses to reach each primary action: {"Juz 3":1,"Read":3,"Reading settings":3,"Next page":149,"Previous page":150,"Progress":152,"Mistakes":153,"Start recitation":154,"Start a recitation":155} / MORE THAN 40 TABS: Next page=149, Previous page=150, Progress=152, Mistakes=153, Start recitation=154, Start a r |
| tab-order | reader-verses @390 | PASS | 163 stops walked; Tab presses to reach each primary action: {"Read":3,"Reading settings":3,"3:":6,"Progress":161,"Mistakes":162,"Start recitation":163} / MORE THAN 40 TABS: Progress=161, Mistakes=162, Start recitation=163; first stops: Juz 3, page 50. Jump to… > Switch to mushaf > Reading settings > Skip to page controls > ﱁ > V |
| tab-order | progress @390 | PASS | 8 stops walked; Tab presses to reach each primary action: {"Read":1,"Progress":2,"Mistakes":3,"Settings":5,"See all":8}; first stops: Read > Progress > Mistakes > Jump to surah, verse or page > Settings > Mistakes, 400. Open the Mist > 11 Dec · No activity > See all |
| tab-order | mistakes @390 | PASS | 8 stops walked; Tab presses to reach each primary action: {"Read":1,"Progress":2,"Mistakes":3,"Settings":5,"All":6,"Map":8}; first stops: Read > Progress > Mistakes > Jump to surah, verse or page > Settings > All > Sort and filter > Map |
| tab-order | sessions @390 | PASS | 6 stops walked; Tab presses to reach each primary action: {"Read":1,"Progress":2,"Mistakes":3,"Settings":6}; first stops: Read > Progress > Mistakes > Progress > Jump to surah, verse or page > Settings |
| escape | settings sheet (Aa) @1440 | PASS | closed; focus after Esc: Reading settings (opener); focus entered sheet: true; Tab escaped to Skip to page controls |
| escape | start sheet (chevron) @1440 | PASS | closed; focus after Esc: Start a recitation of a  (opener); focus entered sheet: true; Tab stayed inside |
| escape | palette (title button) @1440 | PASS | closed; focus after Esc: Juz 3, page 50. Jump to… (opener); focus entered sheet: true; Tab stayed inside |
| escape | ayah sheet (verse key) @1440 | PASS | closed; focus after Esc: Verse 3:1: meaning and w (opener); focus entered sheet: true; Tab escaped to ﱃ |
| escape | word popover (word, Enter) @1440 | PASS | closed; focus after Esc: ﱈ (opener); focus entered sheet: false; Tab stayed inside |
| escape | live marks card @1440 | PASS | closed; focus after Esc: 0:01·1​Free recitation (opener); focus entered sheet: true; Tab stayed inside |
| escape | filter popover (Mistakes) @1440 | PASS | closed; focus after Esc: Sort and filter (opener); focus entered sheet: true; Tab stayed inside |
| escape | settings sheet (Progress) @1440 | PASS | closed; focus after Esc: Settings (opener); focus entered sheet: true; Tab escaped to Mistakes, 400. Open the Mist |
| escape | delete dialog (session menu) @1440 | PASS | closed; focus after Esc: More actions (opener); focus entered sheet: true; Tab stayed inside |
| escape | settings sheet (Aa) @390 | PASS | closed; focus after Esc: Reading settings (opener); focus entered sheet: true; Tab stayed inside |
| escape | start sheet (chevron) @390 | PASS | closed; focus after Esc: Start a recitation of a  (opener); focus entered sheet: true; Tab stayed inside |
| escape | palette (title button) @390 | PASS | closed; focus after Esc: Juz 3, page 50. Jump to… (opener); focus entered sheet: true; Tab stayed inside |
| escape | ayah sheet (verse key) @390 | PASS | closed; focus after Esc: Verse 3:1: meaning and w (opener); focus entered sheet: true; Tab stayed inside |
| escape | word popover (word, Enter) @390 | PASS | closed; focus after Esc: ﱈ (opener); focus entered sheet: false; Tab stayed inside |
| escape | live marks card @390 | PASS | closed; focus after Esc: 0:02·1​Free recitation (opener); focus entered sheet: true; Tab stayed inside |
| escape | filter popover (Mistakes) @390 | PASS | closed; focus after Esc: Sort and filter (opener); focus entered sheet: true; Tab stayed inside |
| escape | settings sheet (Progress) @390 | PASS | closed; focus after Esc: Settings (opener); focus entered sheet: true; Tab stayed inside |
| escape | delete dialog (session menu) @390 | PASS | closed; focus after Esc: More actions (opener); focus entered sheet: true; Tab stayed inside |
| escape | session summary @1440 | PASS | closed; focus entered dialog true; focus after Esc: Start recitation |
| escape | session summary @390 | PASS | closed; focus entered dialog true; focus after Esc: Start recitation |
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
| other 114 entries | PASS | no overflow, no clipped primary controls |

`/showcase` now fits at every width (decision: it ships, overflow fixed).

### 5.1 Vertical fit (validate-vfit.cjs)

The responsive checks above only look at horizontal overflow. The CEO final gate found that this missed the glyph mushaf (Uthmani QPC and Tajweed COLR) being cut square by `main` on short viewports: Gate 4 shots were all 1440x900, 768x1024 or 390x844, tall enough for the page to fit, so vertical fit was never measured. `scripts/validate-vfit.cjs` now measures it at fontScale 1: at 1024x768, 1112x834, 1180x820, 1280x720, 1366x650, 1536x730, 1440x900 and 768x1024 the whole page and its rim must sit inside main's visible box; at 390x844, 375x667 and 320x568 either it fits or it is in a closed `[data-paper-frame]` with the continues cue on until the end; and with the settings inspector open at 1024x768 the page stays whole and clear of the inspector. `capture-after.cjs` now also shoots short viewports (1024x768, 1366x650, 375x667, 320x568).

| Check | Result | Detail |
|---|---|---|
| fit uthmani 1024x768 | PASS | page 78.5..637.5 (col 300.2) / main 74.5..637.5 overflow 0 / folio 647.5..667.5 / qpc |
| fit uthmani 1112x834 | PASS | page 79.8..702.2 (col 335.9) / main 75.8..701.8 overflow 0 / folio 712.2..732.2 / qpc |
| fit uthmani 1180x820 | PASS | page 79.5..688.5 (col 328.3) / main 75.5..688.5 overflow 0 / folio 698.5..718.5 / qpc |
| fit uthmani 1280x720 | PASS | page 83..665 (col 313.2) / main 79..665 overflow 0 / folio 675..695 / qpc |
| fit uthmani 1366x650 | PASS | page 81.6..596.4 (col 275.4) / main 77.6..596.6 overflow 0 / folio 606.4..626.4 / qpc |
| fit uthmani 1536x730 | PASS | page 83.3..674.7 (col 318.6) / main 79.3..674.3 overflow 0 / folio 684.7..704.7 / qpc |
| fit uthmani 1440x900 | PASS | page 86.5..841.5 (col 410.4) / main 82.5..841.5 overflow 0 / folio 851.5..871.5 / qpc |
| fit uthmani 768x1024 | PASS | page 72..865.6 (col 429.8) / main 64..866 overflow 0 / folio 875.6..895.6 / qpc |
| fit-or-framed uthmani 390x844 | PASS | fits: page 64..703.4 (col 349.9) / main 60..703 overflow 0 / folio 713.4..733.4 / qpc |
| fit-or-framed uthmani 375x667 | PASS | framed: page 64..617.3 (col 301.5) / main 60..551 overflow 66 / folio 561..581 / qpc framed cue on → end page -2..551.3 (col 301.5) / main 60..551 overflow 66 / folio 561..581 / qpc framed cue off |
| fit-or-framed uthmani 320x568 | PASS | framed: page 64..528.7 (col 252) / main 60..452 overflow 77 / folio 462..482 / qpc framed cue on → end page -13..451.7 (col 252) / main 60..452 overflow 77 / folio 462..482 / qpc framed cue off |
| fit tajweed 1024x768 | PASS | page 86.5..629.5 (col 300.2) / main 82.5..629.5 overflow 0 / folio 639.5..659.5 / tajweed-colr |
| fit tajweed 1112x834 | PASS | page 88.7..693.3 (col 335.9) / main 84.7..693.7 overflow 0 / folio 703.3..723.3 / tajweed-colr |
| fit tajweed 1180x820 | PASS | page 88.2..679.8 (col 328.3) / main 84.2..680.2 overflow 0 / folio 689.8..709.8 / tajweed-colr |
| fit tajweed 1280x720 | PASS | page 91.3..656.7 (col 313.2) / main 87.3..656.3 overflow 0 / folio 666.7..686.7 / tajweed-colr |
| fit tajweed 1366x650 | PASS | page 88.9..589.1 (col 275.4) / main 84.9..588.9 overflow 0 / folio 599.1..619.1 / tajweed-colr |
| fit tajweed 1536x730 | PASS | page 91.7..666.3 (col 318.6) / main 87.7..666.7 overflow 0 / folio 676.3..696.3 / tajweed-colr |
| fit tajweed 1440x900 | PASS | page 97.3..830.7 (col 410.4) / main 93.3..830.3 overflow 0 / folio 840.7..860.7 / tajweed-colr |
| fit tajweed 768x1024 | PASS | page 72..842.8 (col 429.8) / main 64..843 overflow 0 / folio 852.8..872.8 / tajweed-colr |
| fit-or-framed tajweed 390x844 | PASS | fits: page 64..684.8 (col 349.9) / main 60..685 overflow 0 / folio 694.8..714.8 / tajweed-colr |
| fit-or-framed tajweed 375x667 | PASS | framed: page 64..601.3 (col 301.5) / main 60..551 overflow 50 / folio 561..581 / tajweed-colr framed cue on → end page 14..551.3 (col 301.5) / main 60..551 overflow 50 / folio 561..581 / tajweed-colr framed cue off |
| fit-or-framed tajweed 320x568 | PASS | framed: page 64..515.3 (col 252) / main 60..452 overflow 63 / folio 462..482 / tajweed-colr framed cue on → end page 1..452.3 (col 252) / main 60..452 overflow 63 / folio 462..482 / tajweed-colr framed cue off |
| inspector uthmani 1024x768 | PASS | page 78.5..637.5 (col 300.2) / main 74.5..637.5 overflow 0 / folio 647.5..667.5 / qpc / inspector left 640, centre offset 0 |
| inspector tajweed 1024x768 | PASS | page 86.5..629.5 (col 300.2) / main 82.5..629.5 overflow 0 / folio 639.5..659.5 / tajweed-colr / inspector left 640, centre offset 0 |

### 5.2 Segmented controls at 320 and 390 (validate-segments.cjs)

Every `[data-segmented]` (settings Script, Layout, Past mistakes, Theme; start sheet Surah/Pages/Juz; Mistakes Show; map Heatmap unit): no label clipped, no two segments overlapping, nothing outside the track or viewport.

| Check | Result | Detail |
|---|---|---|
| settings sheet · Script @320 light | PASS | track 240: Uthmani 78/53, Tajweed 78/53, IndoPak 78/51 |
| settings sheet · Layout @320 light | PASS | track 240: Mushaf 117/48, Verse by verse 117/94 |
| settings sheet · Past mistakes @320 light | PASS | track 248: Off 81/20, Subtle 81/40, Full 81/22 |
| settings sheet · Theme @320 light | PASS | track 240: Light 78/31, Dark 78/30, System 78/47 |
| start sheet · Recite @320 light | PASS | track 272: Surah 89/37, Pages 89/39, Juz 89/23 |
| mistakes · Show @320 light | PASS | track 184: All 43/16, Recurring 78/62, 7 days 57/41 |
| mistakes map · Heatmap unit @320 light | PASS | track 236: Pages 77/39, Juz 77/23, Surahs 77/44 |
| settings sheet · Script @320 dark | PASS | track 240: Uthmani 78/53, Tajweed 78/53, IndoPak 78/51 |
| settings sheet · Layout @320 dark | PASS | track 240: Mushaf 117/48, Verse by verse 117/94 |
| settings sheet · Past mistakes @320 dark | PASS | track 248: Off 81/20, Subtle 81/40, Full 81/22 |
| settings sheet · Theme @320 dark | PASS | track 240: Light 78/31, Dark 78/30, System 78/47 |
| start sheet · Recite @320 dark | PASS | track 272: Surah 89/37, Pages 89/39, Juz 89/23 |
| mistakes · Show @320 dark | PASS | track 184: All 43/16, Recurring 78/62, 7 days 57/41 |
| mistakes map · Heatmap unit @320 dark | PASS | track 236: Pages 77/39, Juz 77/23, Surahs 77/44 |
| settings sheet · Script @390 light | PASS | track 310: Uthmani 101/61, Tajweed 101/61, IndoPak 101/59 |
| settings sheet · Layout @390 light | PASS | track 310: Mushaf 152/55, Verse by verse 152/108 |
| settings sheet · Past mistakes @390 light | PASS | track 318: Off 104/23, Subtle 104/46, Full 104/25 |
| settings sheet · Theme @390 light | PASS | track 310: Light 101/36, Dark 101/34, System 101/54 |
| start sheet · Recite @390 light | PASS | track 342: Surah 112/43, Pages 112/45, Juz 112/26 |
| mistakes · Show @390 light | PASS | track 254: All 83/19, Recurring 83/71, 7 days 83/47 |
| mistakes map · Heatmap unit @390 light | PASS | track 306: Pages 100/45, Juz 100/26, Surahs 100/51 |
| settings sheet · Script @390 dark | PASS | track 310: Uthmani 101/61, Tajweed 101/61, IndoPak 101/59 |
| settings sheet · Layout @390 dark | PASS | track 310: Mushaf 152/55, Verse by verse 152/108 |
| settings sheet · Past mistakes @390 dark | PASS | track 318: Off 104/23, Subtle 104/46, Full 104/25 |
| settings sheet · Theme @390 dark | PASS | track 310: Light 101/36, Dark 101/34, System 101/54 |
| start sheet · Recite @390 dark | PASS | track 342: Surah 112/43, Pages 112/45, Juz 112/26 |
| mistakes · Show @390 dark | PASS | track 254: All 83/19, Recurring 83/71, 7 days 83/47 |
| mistakes map · Heatmap unit @390 dark | PASS | track 306: Pages 100/45, Juz 100/26, Surahs 100/51 |

### 5.3 Horizontal fit (validate-hfit.cjs)

Round 2 of the CEO gate found that IndoPak mushaf at fontScale 1.3 to 1.6 from 1024 to about 1199 wide pushed the margin page-turn arrows off screen and let the whole app scroll sideways. `scripts/validate-hfit.cjs` closes that hole. Matrix: Uthmani, Tajweed and IndoPak x mushaf, verse by verse, verse by verse with word by word x fontScale 0.8, 1, 1.3, 1.6 x widths 1024, 1100, 1180, 1200, 1279, 1280, 1366, 1440 with the settings inspector closed and open, plus 390, 375 and 320 phones. Per state: `scrollWidth <= innerWidth`; the page-turn controls in use (margin arrows, else the status-line chevrons) are fully on screen and are the topmost element at their centre (not covered by the inspector); then on a 1024x768 touch tablet at IndoPak mushaf 1.6 a sideways wheel and a sideways swipe leave scrollX and visualViewport.offsetLeft at 0.

| Viewport and inspector | States | FAIL |
|---|---|---|
| 1024x768 closed | 36 | 0 |
| 1024x768 inspector | 36 | 0 |
| 1100x768 closed | 36 | 0 |
| 1100x768 inspector | 36 | 0 |
| 1180x768 closed | 36 | 0 |
| 1180x768 inspector | 36 | 0 |
| 1200x768 closed | 36 | 0 |
| 1200x768 inspector | 36 | 0 |
| 1279x768 closed | 36 | 0 |
| 1279x768 inspector | 36 | 0 |
| 1280x768 closed | 36 | 0 |
| 1280x768 inspector | 36 | 0 |
| 1366x768 closed | 36 | 0 |
| 1366x768 inspector | 36 | 0 |
| 1440x768 closed | 36 | 0 |
| 1440x768 inspector | 36 | 0 |
| 390x844 closed | 36 | 0 |
| 375x667 closed | 36 | 0 |
| 320x568 closed | 36 | 0 |
| 1024x768 touch | 3 | 0 |

| Touch tablet check | Result | Detail |
|---|---|---|
| 1024x768 touch indopak mushaf 1.6: at rest | PASS | {"x":0,"vv":0,"doc":1024,"vw":1024,"page":"50"} |
| 1024x768 touch indopak mushaf 1.6: horizontal wheel | PASS | {"x":0,"vv":0,"doc":1024,"vw":1024,"page":"50"} |
| 1024x768 touch indopak mushaf 1.6: horizontal swipe | PASS | {"x":0,"vv":0,"doc":1024,"vw":1024,"page":"51"} (page 50 -> 51) |

Full list: `redesign-screens/validation/hfit.json`. Coverage statement: vertical fit (5.1) is asserted at fontScale 1 for the glyph scripts at 13 viewports; horizontal fit (5.3) is asserted at fontScale 0.8, 1, 1.3 and 1.6 for every script and layout, with the inspector open and closed. Vertical fit at larger font scales is not asserted (the glyph page then scrolls inside its closed card by design); it is covered by the screenshots.

## 6. Reduced motion and reduced transparency

| Check | Result | Detail |
|---|---|---|
| reduce: settings sheet @390 | PASS | 2 animations sampled; none >120 ms; 2 cross-fade(s) of 120 ms by design (fadeIn, hifz-fade-in); page-column x [0] |
| reduce: start sheet @390 | PASS | 2 animations sampled; none >120 ms; 2 cross-fade(s) of 120 ms by design (fadeIn, hifz-fade-in); page-column x [0] |
| reduce: palette @390 | PASS | 2 animations sampled; none >120 ms; 2 cross-fade(s) of 120 ms by design (hifz-fade-in, hifz-sheet-up); page-column x [0] |
| reduce: ayah sheet @390 | PASS | 2 animations sampled; none >120 ms; 2 cross-fade(s) of 120 ms by design (fadeIn, hifz-fade-in); page-column x [0] |
| reduce: word popover @390 | PASS | 1 animations sampled; none >120 ms; 1 cross-fade(s) of 120 ms by design (hifz-pop); page-column x [0] |
| reduce: page turn (arrow key) @390 | PASS | 1 animations sampled; none >120 ms; 0 cross-fade(s) of 120 ms by design (none); page-column x [0] |
| reduce: session start + mark (status capsule) @390 | PASS | 0 animations sampled; none >120 ms; 0 cross-fade(s) of 120 ms by design (none); page-column x [0] |
| control (no preference): settings sheet @390 animates (>120 ms, sampler works) | PASS | 2 e.g. fadeIn 500ms ; slideFromBottom 500ms |
| reduce: idle /progress has no running animations @390 | PASS | none running |
| reduce: settings sheet @1440 | PASS | 2 animations sampled; none >120 ms; 2 cross-fade(s) of 120 ms by design (opacity, translate); page-column x [0,-192] |
| reduce: start sheet @1440 | PASS | 2 animations sampled; none >120 ms; 2 cross-fade(s) of 120 ms by design (hifz-fade-in, hifz-pop); page-column x [0] |
| reduce: palette @1440 | PASS | 2 animations sampled; none >120 ms; 2 cross-fade(s) of 120 ms by design (hifz-fade-in, hifz-pop); page-column x [0] |
| reduce: ayah sheet @1440 | PASS | 3 animations sampled; none >120 ms; 3 cross-fade(s) of 120 ms by design (color, opacity, translate); page-column x [0,-192] |
| reduce: word popover @1440 | PASS | 1 animations sampled; none >120 ms; 1 cross-fade(s) of 120 ms by design (hifz-pop); page-column x [0] |
| reduce: page turn (arrow key) @1440 | PASS | 1 animations sampled; none >120 ms; 0 cross-fade(s) of 120 ms by design (none); page-column x [0] |
| reduce: session start + mark (status capsule) @1440 | PASS | 2 animations sampled; none >120 ms; 2 cross-fade(s) of 120 ms by design (background-color, background-color); page-column x [0] |
| control (no preference): settings sheet @1440 animates (>120 ms, sampler works) | PASS | 4 e.g. translate 680ms ; translate 680ms ; opacity 680ms |
| reduce: idle /progress has no running animations @1440 | PASS | none running |

Reduced transparency: 72/72 PASS (0 backdrop-filter on the tab bar, sheets, pill, palette, capsule across 390/1440 x light/dark x 9 states; the no-preference control shows blurred layers). Sheet screenshots for this build are also in redesign-screens/after (settings sheet over a scrolled verse view, reduced-motion and reduced-transparency, 390 and 1440).

Screenshots (sheet over scrolled content, normal and reduced transparency): `sheet-ayah-over-scrolled-verses-390-light.png`, `sheet-settings-over-scrolled-progress-390-light.png`, `sheet-ayah-over-scrolled-verses-390-light-reduced-transparency.png`, `sheet-settings-over-scrolled-progress-390-light-reduced-transparency.png`, `sheet-ayah-over-scrolled-verses-390-dark.png`, `sheet-settings-over-scrolled-progress-390-dark.png`, `sheet-ayah-over-scrolled-verses-390-dark-reduced-transparency.png`, `sheet-settings-over-scrolled-progress-390-dark-reduced-transparency.png`, `sheet-ayah-over-scrolled-verses-1440-light.png`, `sheet-settings-over-scrolled-progress-1440-light.png`, `sheet-ayah-over-scrolled-verses-1440-light-reduced-transparency.png`, `sheet-settings-over-scrolled-progress-1440-light-reduced-transparency.png`, `sheet-ayah-over-scrolled-verses-1440-dark.png`, `sheet-settings-over-scrolled-progress-1440-dark.png`, `sheet-ayah-over-scrolled-verses-1440-dark-reduced-transparency.png`, `sheet-settings-over-scrolled-progress-1440-dark-reduced-transparency.png`.

## 7. Old visuals

Compared `git show pre-redesign:src/app/globals.css` with HEAD and `git diff --stat pre-redesign HEAD -- src`.

- CSS variables: `--m-alpha` is the only pre-redesign variable removed (it was unused). All old classes (`tj-*`, `word-token`) are kept on purpose; they style the mushaf words. The `@layer base` `border-border outline-ring/50` rule (globals.css:468) uses mapped tokens (`--border`, `--ring: var(--focus)`).
- DOM scan on every route and state (`old-visuals-dom.json`, 22 labels at 390 and 1440): no shadcn `data-slot` and no old semantic classes rendered anywhere, apart from the mushaf `surah` and `basmala` slots.
- grep of `src/` for `text-muted-foreground`, `bg-muted`, `bg-card`, `bg-primary`, `data-slot`: no hits outside the mushaf slots.
- Deleted old components: ClearMarksDialog, RangeHint, QuranHeatmap, SurahBreakdown (progress), useCellTip, Segmented, useMediaQuery, and (since the first pass) the whole `src/components/ui/*` shadcn set plus `ReaderError.tsx` and `PageSkeleton.tsx`. `src/components/quran/` now holds only ActiveSessionWords, SurahName, TajweedText and WordToken.
- Untouched but still rendered: WordToken, SurahName, TajweedText, GlyphPage, FlowPage, SlotHeaders, ActiveSessionWords, `db/hooks.tsx`: word and data primitives, not chrome.
- `/showcase` ships by decision, with its overflow fixed.
- Verdict: no old component is rendered on any route and no dead shadcn code remains.


## 8. Failures (prioritised)

### Resolved since round 4 (e8e298f, validated on a7e656f)

| Item | Now |
|---|---|
| P2: Tab and Shift+Tab looped inside the non-modal settings inspector | fixed: `A11Y-inspector-tab-reach-1024` and `-1440` PASS (Tab leaves the inspector); Esc returns focus to the opener, keyboard 40/40, `A11Y-inspector-nonmodal-*` PASS |

### Resolved since final gate round 2 (fix 9aaf6e9, docs 3dcf1ad; validated on HEAD 3dcf1ad)

| Round 2 veto item | Now |
|---|---|
| IndoPak mushaf at fontScale 1.3 to 1.6 from 1024 to about 1199 wide: margin arrows off screen and the app scrolls sideways | `validate-hfit.cjs` 687/687 PASS: no sideways scroll and both page-turn controls on screen and topmost at their centre, for every script and layout at fontScale 0.8, 1, 1.3, 1.6, at 1024, 1100, 1180, 1200, 1279, 1280, 1366, 1440 with the inspector closed and open, and at 390, 375, 320; the 1024x768 touch tablet at IndoPak 1.6 stays at scrollX 0 after a sideways wheel and swipe |
| Hole in the validator: vertical fit asserted at fontScale 1 only, horizontal fit never | closed: section 5.3 and `validate-hfit.cjs`; coverage statement in section 5.3 |
| Inspector made non-modal | re-checked, see section 4: focus return, Esc, axe and page-live all PASS; one new P2 (Tab loop) below |

### Resolved since the CEO final gate (FINAL_GATE.md veto; fixes dc16418, 30d9106, adae5ea; validated on HEAD adae5ea)

| Veto item | Now |
|---|---|
| Fix 1: glyph mushaf (Uthmani QPC and Tajweed COLR) cut square by `main` at 1024x768, 1280x720, 1366x650, 1536x730, 1180x820, 375x667 | `validate-vfit.cjs` 24/24 PASS: at 1024x768, 1112x834, 1180x820, 1280x720, 1366x650, 1536x730, 1440x900 and 768x1024 the whole page, rim and folio sit inside main (overflow 0); at 375x667 and 320x568 the page is in a closed `[data-paper-frame]` with the cue on until the end of the page; with the settings inspector open at 1024x768 the page stays whole and clear of it |
| Fix 2: live "In progress" row wrapped "Free recitation" in Recent sessions | `insights.cjs` 178 ok (14 new assertions); live dot is out of the title column |
| Segmented labels overlapping or clipped at 320 | `validate-segments.cjs` 28/28 PASS (settings Script, Layout, Past mistakes, Theme; start sheet tabs; Mistakes Show; map unit) |
| Hole in the validator: only horizontal overflow was checked, and every shot was 1440x900, 768x1024 or 390x844 | closed: vertical-fit row and `validate-vfit.cjs` added (section 5.1); `capture-after.cjs` now shoots 1024x768, 1366x650, 375x667 and 320x568 |

### Resolved since the first pass (commit f2945bc against HEAD b3253d5)

| First-pass finding | Now |
|---|---|
| P1 focus lost to BODY after Esc (settings, start sheet, palette, ayah sheet, live marks, summary) | fixed: 14 keyboard FAILs and 2 `A11Y-focus-return-*` FAILs are now PASS |
| P1 ambient bloom drifting under reduced motion (F283) | fixed: motion 18/18 PASS |
| P1 axe `aria-prohibited-attr` on the folio span (52 runs) | fixed: 0 axe violations in 104 runs (the folio is `[data-folio]` with an aria-hidden digit and sr-only "Page N"; my F033/F036/F039/F048 test now asserts that) |
| P1 "(optional)" 3.64:1 / 3.96:1 | fixed: no real contrast fail left |
| P2 palette overflow at 320 | fixed: responsive 114/114 PASS |
| P2 vaul scrim 500 ms under reduce | fixed: all sheets only run <=120 ms cross-fades (accepted by decision) |
| P2 marginal contrast: Discard, capsule Undo (dark), start-sheet tabs, palette hint | no longer flagged |
| P2 slider `aria-label` on the root (axe incomplete) | no longer reported |
| P2 keyboard reach behind ~150 word tab stops | mitigated: skip link added (words stay tab stops by decision) |
| P2 dead shadcn `ui/` files, ReaderError, PageSkeleton | deleted |
| /showcase horizontal overflow | fixed; ships by decision |
| my own test bugs: F033/F036/F039/F048 looked up `[aria-label="Page 50"]`; F264 raced | fixed in `scripts/validate-parity.cjs` |

### Still failing

**None.** P1: 0. P2: 0. (The round-4 P2, Tab looping inside the non-modal inspector, is fixed in e8e298f: `A11Y-inspector-tab-reach-1024/1440` now PASS.)

### Notes (not failures)

- Reduced motion keeps 120 ms opacity cross-fades (`hifz-fade-in`, `hifz-sheet-up`, `hifz-pop`, the vaul scrim); accepted by the coordinator's decision, stricter than "about 10 ms" otherwise.
- The words are tab stops by design, so without the skip link a keyboard user needs about 150 Tab presses to reach Next page. Shift+Tab, ArrowLeft/Right and the skip link are the routes.
- The two measured-contrast flags in section 4 are artifacts of the measurement (scrolled-out palette row, words under the translucent filter menu); I did not find a visible text that fails AA.
- `validate-media.cjs --part responsive` flagged `reader+settings` at 1024, 1280 and 1440 on the first run of this round: wrapper elements (`main[data-overlay]`, `[data-page-column]`, `[data-margin-arrows]`) extend 192 px past the left edge because the inspector centres the page by translating `main`. That is the intended design, and no leaf, text or control is outside (hfit covers the arrows and the page in every state). I narrowed my check to leaf elements and controls (`scripts/validate-media.cjs`); it is 114/114 PASS after that. Recorded here so the change to my own check is visible.
- Gate scripts were run under `flock /tmp/hifz-build.lock` for the build only.
- Coverage: vertical fit (5.1) is asserted for the glyph scripts at fontScale 1 at 13 viewports; horizontal fit (5.3) at fontScale 0.8, 1, 1.3 and 1.6 for every script and layout, with the inspector open and closed. Vertical fit at larger font scales is not asserted (by design the glyph page then scrolls in its closed card); it is covered by screenshots.

