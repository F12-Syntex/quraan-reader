# Layout audit (Phase 1)

Scope: structure only (navigation, information architecture, regions, hierarchy, placement,
reflow). Visual styling is out of scope here. Evidence comes from the baseline screenshots in
`redesign-screens/baseline/` (390x844 and 1440x900, light and dark), the code in `src/components/shell`
and `src/features`, and FEATURE_INVENTORY.md. Coordinates quoted below are measured on the
1440 and 390 light screenshots.

Measured facts that drive the plan:
- Mushaf p50 at 1440: the text block runs x 511-928 and y 91-817, so the column is 417 px wide in a
  1440 px window. That leaves 511 px of empty paper on each side. The folio sits at y 846. The
  previous/next chevrons sit at y ~895, cut off by the bottom edge of the window.
- Mushaf p50 at 390: the text block runs x 20-369 and y 72-682. Below it are the folio (y ~710), a
  chevron row (y ~765) and the session bar (y 784-828). Only about 154 px remain under the text.
- The header is centred in a `max-w-5xl` (1024 px) container, so its right edge is at x ~1205. The
  session bar is pinned to the viewport (`lg:right-6`), so its right edge is at x ~1415. The two
  chrome elements share no edge.

---

## 1. App level

### 1.1 Navigation model (hamburger plus 48 px top bar)

| Fault | Evidence | Consequence |
|---|---|---|
| Primary destinations hidden | Progress, Mistakes and Sessions sit only in the "Navigate" dropdown (F021). On phone it is an unlabelled ☰ at top left. | It takes two taps, at the hardest-to-reach spot on a phone, to reach the screens that make the app more than a reader. Nothing on screen says these screens exist. |
| Two route pickers, neither obvious | The jump palette also lists Progress, Mistakes and Sessions (F163, "Pages" group). | Navigation is duplicated, with no single visible model. |
| Every route gets the same header | Reader tools (title, layout, Aa) and list screens share one 48 px bar. List screens get only ☰, Aa and search. | List screens have no real title: a small caps eyebrow ("PROGRESS", "MISTAKES", "SESSIONS") stands in for one. Aa on a list screen opens *reading* settings, which is the wrong context. |
| Header density on phone | The 390 reader header holds ☰, the title, the layout toggle, Aa and search: 5 targets in 48 px, all grey at equal weight. | There is no hierarchy, and the title (which is also the jump button) does not read as a button. |
| The live session is a header link | "Continue recitation" replaces the header centre on other routes (F025). | A running recitation is shown as a navigation link rather than as an object you can control (timer, count, finish). |
| Chrome alignment broken at 1440 | Header right edge x 1205, session bar right edge x 1415, page column 511-928. | Three unrelated alignment systems on one screen. |

### 1.2 Information architecture

The current IA is "reader + 3 list screens of equal rank behind a menu". The data really answers
three questions: *read now* (reader), *when have I practised* (sessions, streaks, calendar) and
*where am I weak* (mistakes by word, by surah, across the mushaf). Today the "where" question is
split across two screens: the Quran heatmap and By surah sit on Progress, the word list sits on
Mistakes. The "when" question is also split across two screens: streaks and calendar on Progress,
the session log on Sessions.

Decisions (detailed in LAYOUT_PLAN.md):

| Action | What | Why |
|---|---|---|
| **Promote** | Progress and Mistakes become permanent tabs (Read, Progress, Mistakes). | Visible destinations replace the hamburger. |
| **Merge** | Sessions folds under Progress: Progress shows recent sessions, and "See all" pushes `/sessions` inside the Progress tab. `/sessions?id=` is the detail. | Sessions are the raw record of "when"; streaks and calendar summarise the same rows. Apple Fitness shows workouts inside Summary in the same way. Three tabs are calmer than four. |
| **Move** | The Quran heatmap (Pages/Juz/Surahs) and By surah move from Progress to Mistakes, as its "Map" view. | Both are mistake data. By surah rows already link to `/mistakes?surah=N` (F011), so the map is the overview of the list it links into. |
| **Move** | "Continue recitation" (F025) becomes the global session pill, shown above the tab bar on every tab while a session is live. | It is a mini player, not a link: you see the timer and count, and one tap returns you. |
| **Move** | All reader feedback (Marked/Undo, range hint, info and error toasts) moves into one *status line* under the page. | It is the only reserved region that is never over ayat and sits next to where the eye already is. |
| **Promote** | Page turn becomes margin arrows on desktop and folio-flanking chevrons on phone. | Today it sits below the fold on desktop. |
| **Promote** | "Recite again" becomes the pinned primary action on the session detail. | Today it is a small outlined button among the stats. |
| **Demote** | "Delete session" moves into the ⋯ menu of the session detail. | Destructive and rare. |
| **Demote** | The 5 equal stats on Progress become one hero (current streak) plus 3 small stats. | Today five numbers compete for the eye. |
| **Keep** | One settings sheet (reading, past mistakes, appearance, data). | Justification in LAYOUT_PLAN §2.6. |
| **Keep** | The jump palette as the single search surface. | It already does everything well. Only its placement changes (bottom on phone). |

---

## 2. The heart: reading and memorising

### 2.1 Session control (SessionBar, F100-F102, F117, F118)
- **Idle (390):** the black full-width "Start recitation" pill (y 784-828) is the heaviest object on
  the screen, heavier than the page. The ⌃ chevron beside it opens the *scoped* start dialog. It
  looks like "expand" and does not say "choose a surah, pages or juz". The page-turn chevrons sit in
  a separate row above it, so the bottom of the phone carries two rows of chrome.
- **Idle (1440):** the pill is pinned to the far bottom-right (x 1190-1415), 260 px from the page
  edge, which is fine for a margin. But the page-turn chevrons are under the fold, so the only
  visible bottom control is "start".
- **Live:** the bar packs a dot, the clock, a red "4 mistakes", the scope title, ⌃ and Finish. At 390
  the scope is truncated to "Free reci…", which is noise. The mistake count is the only colour on
  the screen apart from the tints, which is right. Finish is a secondary button and correctly not
  loud.
- **Verdict:** the bar is the right object in the wrong grammar. It should behave like the Music
  mini player, with fixed anatomy that never reflows while you mark. Today the toast, the range chip
  and the marks panel stack around it in three different shapes. On the phone, while live, it must
  own the whole bottom row so the scope is never truncated; a folded tab control beside it would
  only bring the "Free reci…" fault back.

### 2.2 Marking and Undo (F104, F105, F111, F141, F143)
- At 1440 the "Marked / Undo" toast (sonner, bottom-centre) sits over lines 14-15 of the mushaf
  (`session-active-marks-toast-1440`). **This breaks the "Quran text is never obscured" rule.** Every
  tap during recitation covers the last two lines for 2.5 s.
- At 390 the toast is a full-width card (y 712-766) between the page and the bar. It covers the
  folio and the page-turn chevrons, and pushes a third layer into the bottom stack.
- The 8 s "Cleared N marks / Undo" toast is top-centre, which puts it in a different place again.
- In `session-range-in-progress-390` the range anchor is set, but the visible feedback is the
  previous "Marked / Undo" toast. The range chip is not visible in the capture. Two feedback
  channels compete, and the one that matters loses.
- **Verdict:** one fixed place for all transient feedback, outside the text and stable across
  breakpoints, with Undo always in the same spot. That place must not cost page turn: a short
  message replaces only the folio and sits between the chevrons. The two long strings (F123, F127)
  may wrap to two lines, but only downward, away from the page.

### 2.3 Range marking (F110-F114)
- At 1440 the range chip "Tap the last word · Cancel" floats at x 1165-1400, about 500 px from the
  dashed anchor word. The instruction is far from the act.
- **Verdict:** feedback belongs directly under the page, in the same line as Undo.

### 2.4 Live marks panel (F117)
- It is a panel glued above the bar (390: it covers the lower half of the page; 1440: bottom-right).
  It has no grabber and no title, and starts with an instruction line ("Marked in this session · −
  removes one mark"). The "−" control has no label.
- **Verdict:** this is the "expanded mini player". Make it a real sheet with a title, a count and
  the session's Finish. Put the instruction in a footnote.

### 2.5 Script and layout switching (F023, F181, F182)
- The layout switch exists in three places: the header (two icons on desktop, one cycling icon on
  phone), the settings sheet and the palette. That is fine for reach, but on phone the cycling icon
  shows the *other* layout's glyph with no label.
- Script exists only in the settings sheet, at the top, which is right for a rare switch. The sheet
  is a flat stack, though, so script, layout, size, translation and overlay have equal weight.
- **Verdict:** keep a one-tap layout control in the reader chrome and keep script in settings. Give
  the sheet a live preview so a script or size change can be judged without closing it.

### 2.6 Page turn
- **Desktop:** the arrows are below the fold (y ~895 at 900 px), so mouse users must scroll a page
  that F032 promises fits the screen. Keyboard (F041) is invisible. The 511 px empty margins on both
  sides are unused.
- **Phone:** swipe (F042) is invisible. The chevron row costs a full row of height and sits at the
  page's outer edges (x 40 and x 350), so it reads as decoration.
- **Verdict:** desktop arrows go in the side margins at mid-height (next on the *left*, RTL), as
  bare circles without captions, so the margins stay quiet. On phone the chevrons flank the folio,
  so there is zero extra height, and they stay visible while a short message shows.

---

## 3. Per screen

Each screen lists: the user's job, the primary action, what the eye hits first versus what it
should hit, and the faults.

### 3.1 Reader, mushaf (`/`, `/?p=`, `/?v=`)
- **Job:** read or recite one page and see past weak words. **Primary:** start recitation, then
  tap words.
- **Eye first:** 390: the black Start pill. 1440: the page (good), then the black pill in the
  corner. **Should be:** the page, then the title (where am I), then the session control.
- **Faults:**
  - *Buried primary action:* page turn is under the fold on desktop, and the scoped start sits
    behind an unlabelled ⌃.
  - *Weak hierarchy:* header icons are all equal grey, and the title is 12 px grey text.
  - *Wasted space:* 2 x 511 px of empty margin at 1440.
  - *Cramped:* at 390, two chrome rows under the page.
  - *Broken alignment:* the header, page and bar use three different containers.
  - *Content in the wrong place:* the toast over ayat at 1440.
  - *Inconsistent navigation:* the hamburger.

### 3.2 Reader, verse by verse (`main[data-layout=verses]`)
- **Job:** read with meaning, or check a word's gloss. **Primary:** read, then tap a word or verse key.
- **Eye first:** the large surah frame and the basmala. **Should be:** the verse, its Arabic and
  then the translation.
- **Faults:**
  - *Wrong density:* at 1440 each verse takes about 250 px (key at y 398, Arabic at y 460,
    translation at y 529, rule at y 588), so only 2 verses fit on screen.
  - *Broken reading line:* the verse key "3:1" is top-left while the Arabic is right-aligned. The
    eye zig-zags across 600 px before reading each verse.
  - *Poor reflow:* at 390 the translation runs under the bottom bar.
  - *Duplicated title:* the header adds "· Page 50", which is fine, but the page number is
    otherwise absent from the body.

### 3.3 Word popover (F140-F144)
- **Job:** see what a word means, mark it or clear it outside a session. **Primary:** Mark mistake.
- **Eye first:** the black Mark mistake button. **Should be:** the Arabic word and its gloss, then
  the action.
- **Faults:**
  - The card covers about 4 lines at 1440 and 3.5 lines at 390. That is acceptable for a
    user-invoked popover but larger than it needs to be.
  - "Meaning of verse" is a faint link under a heavy button, and "Clear marks" (when shown) adds a
    third row.
  - There is no pointer to the word it belongs to.

### 3.4 Ayah sheet (F090-F095)
- **Job:** read the verse with translation and see per-word mistakes. **Primary:** Go to verse
  (from elsewhere) or just read.
- **Eye first:** the header row (name, key, glyph), then the Arabic.
- **Faults:**
  - At 1440 it is a full-height right sheet, so 60% of its body is empty under a short verse. The
    dim covers the reader header controls.
  - At 390 the drawer opens at a fixed height, with no detents.
  - The word-by-word table is a flat list with no grouping.
  - "Copy translation" is a ghost button that looks like a label.
  - This part is mostly sound, so its structure is kept, with inset detents.

### 3.5 Start recitation dialog (F103)
- **Job:** choose a scope. **Primary:** Start.
- **Faults:**
  - *Nested boxes:* the dialog contains a card, which contains a bordered list, which contains a
    search field.
  - The dialog is centred on phone, so the Start button lands mid-screen (y 690) and the top tabs at
    y 235 are out of thumb reach.
  - The "starting finishes the current session" hint is easy to miss.
  - This is a sheet task, not an alert.

### 3.6 Session summary (F119, F120)
- **Job:** acknowledge the session and optionally review it. **Primary:** Done.
- **Faults:**
  - It is a centred dialog over a blurred page. That is fine, but the stats are 3 equal-weight
    caps labels.
  - "View session" is visually a second button of near-equal weight.
  - On phone it should rise from the pill it came from (the mini player closing).

### 3.7 Settings sheet (F180-F189, F200-F205)
- **Job:** tune reading (script, layout, size, overlay) and manage data. **Primary:** none (live
  changes).
- **Eye first:** the "Reading settings" title, then the Script segmented control.
- **Faults:**
  - *Flat stack:* 7 caps headers at equal weight.
  - *Content in the wrong place:* Backup (export/import/persistence) is reached only by scrolling
    to the bottom of *reading* settings.
  - The preview card shows only size, not the tint level being chosen.
  - On 1440 it is the full window height with an empty bottom.
  - On list screens the same sheet opens from an "Aa" icon, which is the wrong metaphor away from
    text.

### 3.8 Jump palette (F160-F169)
- **Job:** go to a page, verse, surah or juz, or run an action. **Primary:** type, then Enter.
- **Faults:**
  - On phone the panel is top-anchored at 12vh, so results are reachable but the field is far from
    the thumb.
  - The empty state shows 3 actions, 3 pages and 114 surahs, but no grammar hints (`2:255`, `p50`).
  - There is no footer with key hints on desktop.
  - The structure is otherwise good.

### 3.9 Progress (`/progress`)
- **Job:** "am I keeping up?" **Primary:** none today. It should be a glance first, then a tap into
  a session or a day.
- **Eye first:** 1440: the 604-cell heatmap (a red block from y 560 down past the fold). 390: the
  five stat numbers. **Should be:** the current streak, then the calendar.
- **Faults:**
  - *No title:* a caps eyebrow stands in for one.
  - *Weak hierarchy:* 5 equal stats, and an orphan in the 3+2 grid at 390.
  - *Wrong content:* mistake geography (heatmap, By surah) sits on an activity screen.
  - *Wasted space:* at 1440 the calendar shows 53 weeks, but data starts in October, so 80% of it
    is empty cells.
  - *Long scroll:* the By surah list runs to 12+ rows at the bottom.
  - *Empty state:* one line of text and a blank screen.
- **Keep:** the calendar's month and weekday labels (F223). Without a time axis it is decoration.
  The range label must state the weeks actually shown at each width.

### 3.10 Mistakes (`/mistakes`)
- **Job:** review weak words. **Primary:** tap a row to go to the word.
- **Eye first:** the filter controls (three rows). **Should be:** the first weak word.
- **Faults:**
  - *Buried content:* the list starts at y 270 at 1440 and y ~300 at 390, after chips, selects and a
    summary line.
  - *Mixed control grammar:* a segmented chip group plus three native-looking selects, which wrap
    into 3 lines at 390.
  - *Wasted space:* at 1440 the list is 704 px wide in a 1440 window.
  - Group headers are tinted bands but not sticky.
  - The summary "248 words · 404 mistakes" is grey small text where a large-title subtitle belongs.
- **Target:** one control row, and the first group header by y 200 at 390. A view switch must not
  cost its own row. The page map needs its juz markers and a swatch legend to be readable.

### 3.11 Sessions list (`/sessions`)
- **Job:** find a past session. **Primary:** open one.
- **Faults:**
  - The caps eyebrow again.
  - At 1440 the three columns (date, title, counts) are spread across 704 px with a 400 px gap.
  - Rows have no disclosure affordance.
  - "Free recitation" in grey repeats on almost every row, so the most frequent value is the least
    informative.
  - It is an orphan destination: it is only reachable through the hamburger or palette, and Progress
    never links to it.

### 3.12 Session detail (`/sessions?id=`)
- **Job:** review what was missed in one session, then recite it again. **Primary:** Recite again
  (or Continue when live).
- **Eye first:** the date line and "Add a label" placeholder, which reads like a heading.
- **Faults:**
  - *Buried primary action:* "Recite again" is a small outlined pill among stats.
  - *Duplicate navigation:* the "SESSIONS" eyebrow plus "← Sessions".
  - The label editor looks like body text.
  - "Delete session" is a plain link at the bottom. That placement is fine, but it has no grouping.

### 3.13 Reader states: loading and error (F034, F044-F046, F066)
- **Error (390):** the message sits at the top, then the folio ٧٧, then the chevrons at y 353.
  Without the reserved page box the whole layout jumps up, and the bottom half is blank. The
  chevrons move between states.
- **Loading:** the skeleton reserves page height (good). The structure should match the error
  state, so both live inside the same page frame.

### 3.14 Empty states (F221, F241, F262)
- One line of grey text with an inline link, and the rest of the screen blank. Each should be one
  sentence plus one button, in the content area, with the tab bar and title still present.

---

## 4. Mobile reflow summary

| Screen | 390 today | Problem |
|---|---|---|
| Reader | Header 5 targets + page + folio + chevron row + bar | 3 chrome rows under the text, and the toast makes 4 |
| Verses | Translation runs under the bar | No reserved bottom band |
| Progress | 3+2 stat grid, 20-week calendar, 604-cell grid | Orphan stat, long scroll, wrong content |
| Mistakes | 3 lines of filters | List starts ~300 px down |
| Sessions | OK list | No affordance, orphan route |
| Dialogs | Centred | Primary buttons mid-screen, not sheets |

---

## 5. Gate 1 addendum

The CEO's Gate 1 review found faults that the first wireframes reproduced or introduced. They are
recorded here so the audit stays the reference, and fixed in LAYOUT_PLAN.md §7:
- F020's border-on-scroll was dropped on the false premise that nothing scrolls under chrome. Tab
  screens, the verse column and short-phone mushaf all scroll.
- The calendar lost its month and weekday labels (F223), and the 390 range label described 53
  weeks over a 20-week grid.
- Mistakes still started at y ~300 at 390, because a Words / Map segmented row cost a whole row.
- The phone live pill still truncated the scope beside a folded tab circle that looked dead.
- Each mark hid the phone page chevrons for 2.5 s, and an armed range hid them indefinitely.
- The desktop reader carried five chrome clusters (captions under the arrows, worded layout
  segments, a second search button).
- `/sessions` at 1440 showed an empty 670 x 720 "Select a session" pane, and Progress had two "See
  all" controls.

