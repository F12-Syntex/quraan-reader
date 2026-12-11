# Layout plan (Phase 1)

Structure for the "Apple glass" overhaul: navigation model, screen map, regions and grids per
screen, and a home for every feature in FEATURE_INVENTORY.md. Visual tokens (material, colour,
type scale) belong to Phase 2. This plan only says *where* things are and *how much room* they get.
The faults this answers are in LAYOUT_AUDIT.md. Grey-box wireframes are in `wireframes/` (index:
`wireframes/index.html`) and their screenshots are in `redesign-screens/wireframes/`.

## 0. Ground rules

1. **The page is sacred and reserved.** On the reader, chrome lives in *reserved bands*, which
   are real layout space: a top band, a status line under the page, and a bottom band on phones and
   tablets. The mushaf column is sized to fit between them. No glass, mask, fade or toast is ever
   drawn over ayat by the app on its own. Only surfaces the user opens on purpose may cover the
   page: popover, sheets, palette and dialogs. Each of these is modal or dismissable and uses thick
   material.
2. **One place per kind of thing.** Destinations are in the tab bar. The session is in the pill.
   Feedback goes in the status line. Search is in the palette. Settings are in one sheet.
3. **Breakpoints:** phone `< 768` (designed at 390), tablet `768-1023` (designed at 768), desktop
   `>= 1024` (designed at 1440). The tablet uses the desktop navigation (top pill) and the phone's
   bottom-centred session pill.
4. **Spacing unit 4 px.** Outer margins are 16 (phone), 32 (tablet) and 24 for chrome / auto for
   content (desktop). Touch targets are at least 44 px, which raises the current 40 px.

### 0.1 Pixel budgets (reader, fontScale 1)

| Width | Top band | Page (measured p50) | Status line | Bottom band | Total |
|---|---|---|---|---|---|
| 390x844 browser tab | 60 (44 px controls, 8 inset) | 610 (349 wide) | 40 | 76 (56 row + 12 inset + 8 gap) | 786. This fits 844. |
| 390x844 installed PWA (standalone, safe areas 47 top / 34 bottom) | 60 + 47 | about 586 (height-fit, 335 wide) | 40 | 76 + 34 | 843. The page is about 4% smaller, and it fits. |
| 768x1024 | 64 | height-limited, about 824 | 40 | 88 (pill row) | 1016 |
| 1440x900 | 64 (44 px pills at y 10-54) | 726 (417 wide), y 72-798 | 40 (y 806-846) | none: the pill sits in the right margin | 846 + 16 margin = 862 |

F032 (whole page visible on laptop) keeps its rule: the column height is `100dvh - top band - status
line - 16`, between the floor (22 rem; 17 rem from 1024 px wide, per the final-gate amendment) and the cap of 34 rem x fontScale. On phones the column is
`min(width fit, height fit)` with a floor of 90% of the width fit. In a browser tab the width fit wins
(F047 is unchanged). In the installed PWA, where the notch and home indicator take 81 px, the height
fit wins, so the whole page stays visible. Below the floor (small phones, large fontScale) the page
scrolls *inside its own container* between the bands. The bands never overlap it. Safe-area insets
(`env(safe-area-inset-*)`, F020/F027 `viewport-fit=cover`) are added to the top band and the bottom
row.

---

## 1. Navigation model

**One line:** three tabs (Read, Progress, Mistakes) in a floating glass tab bar. It sits at the
bottom on phones and as a top-centre pill on tablet and desktop (iPadOS 26 style). Search is a
detached circle, or the reader title. One session pill acts as the mini player. Settings is one
sheet behind Aa (reader) or gear (other tabs).

### 1.1 Tabs

| Tab | Icon (SF-like) | Route | Also highlighted on |
|---|---|---|---|
| Read | book | `/` | none |
| Progress | chart / activity rings | `/progress` | `/sessions`, `/sessions?id=` (pushed inside Progress) |
| Mistakes | exclamation in a speech bubble | `/mistakes` | `/mistakes?surah=N`, `/mistakes?view=map` |

- **Phone:** a floating capsule at the bottom-left, inset 12 px, 56 px tall, with icon plus 10 px
  label per tab. Its trailing slot is contextual (see 1.3). Off the reader, content scrolls under it
  with a bottom inset equal to the band. It does not minimise on scroll. It is hidden only while a
  session is live on the reader (the pill takes the row, 1.3) and returns on Finish.
- **Tablet and desktop:** a floating capsule at top centre, 44 px, icon plus label inline. It never
  minimises (there is room).
- `aria-current="page"` stays on the active tab (F021). The tab bar is a `nav` landmark labelled
  "Main". It is keyboard reachable in DOM order before main content.
- **Why not a sidebar on desktop:** the reader is the main screen, and its left margin is where
  *next page* lives (RTL). A sidebar would make the reader asymmetric and compete with that arrow. A
  top-centre pill costs no width and keeps the page centred.
- **References:**
  - Books floating tab pill plus a detached circle: https://mobbin.com/screens/68920dda-fcb5-42f4-8bdf-e7ae411c821b
  - Music tab bar with the mini player: https://mobbin.com/screens/f5f0bcaa-68ca-4e17-a463-5d840e90c1b5
  - Fitness three-item floating tab: https://mobbin.com/screens/efde5767-3eb5-492d-b6a1-427e93f0dfc9
  - Health two tabs plus detached search: https://mobbin.com/screens/f3fcb013-2d89-4968-8d17-96e1066f54bf
  - Photos top segmented control with circles: https://mobbin.com/screens/fa1edb47-4986-41b3-936e-b13f3281065d
- **Why 3 tabs, not 4:** Sessions is the record behind Progress (streaks and calendar are computed
  from it). It appears as "Recent sessions" on Progress, with "See all" pushing `/sessions`. Four
  equal tabs would put the log on a par with the reader.

### 1.2 Reader chrome (top band)

| Region | Phone 390 | Tablet 768 / Desktop 1440 |
|---|---|---|
| Leading | **Title capsule**: surah glyph, "Juz 3", "· Page 50" in verses layout (F022, copy unchanged), and a small ⌄. A tap opens the palette (F162). It is the reader's only search door. | Same title capsule, top-left, inset 24. From `lg` it carries the `⌘K` kbd inside (F024), so it is also the search button. |
| Centre | none | Tab pill |
| Trailing | Circles: **layout toggle** (one cycling button; `aria-label` names the target, F023 phone behaviour), **Aa** (settings) | Exactly `[layout][Aa]`: **two icon-only layout buttons** [book \| rows] with `aria-pressed` and the names "Mushaf layout" / "Verse by verse layout" (F023), then **Aa**. No words in the layout control and no separate Search button. |

The reader has one search door at every width: the title capsule (plus `/` and ⌘K). On the tabs
the search circle (phone) or Search ⌘K capsule (desktop) is in the header, because there is no
title capsule there.

**The top band is static.** It does not auto-hide. Its space is reserved, so hiding would gain no
pixels. On phones the page fills the width, so there is no margin to tap to bring it back, and a tap
on text during a session records a mistake. The band is sticky and padded by the top safe area.

**Scroll edge (F020, kept, moved to the scroll container).** Whatever container scrolls under or
against chrome gets a scroll-edge appearance (a hairline plus the band's material) once its
`scrollTop` passes 4 px, and loses it at the top. It is exposed as `data-scroll-edge="on|off"` on
the band, so the F020 check reads the attribute instead of a colour.
- Progress, Mistakes, Sessions, Session detail: the window scrolls under the top band (desktop) or
  the compact title bar (phone), and under the floating tab pill. The band gets the edge. Drawn in
  `progress-scrolled.html`.
- Verse by verse: the verse column scrolls inside its frame; the frame's top edge gets the hairline.
  Drawn in `reader-verses.html` (scrolled state).
- Mushaf on phones shorter than 740 px (the page cannot fit, so `main` scrolls): the top band gets
  the edge.
- Mushaf when the page fits: nothing scrolls, so the edge never appears. That is the only place it
  is absent.

### 1.3 The session pill (mini player)

One component, `[data-session-bar]`, with fixed anatomy. Nothing inside it reflows while you mark.

**Idle** (`data-session-bar="idle"`): `[ ▶ Start recitation | ⌄ ]`. On phones the visible label
is "▶ Start", because the idle pill shares a row with the tab bar (about 170 px). The accessible name
stays "Start recitation". The main segment starts a
free session in one tap (F101). The ⌄ segment opens the scoped Start sheet (F103) and has a visible
tooltip/label on desktop: "Surah, pages or juz…".

**Live** (`data-session-bar="active"`): `[ ● 12:34 · 5 · Ali 'Imran ⌃ | Finish ]`.
- The left segment is `data-session-toggle`. A tap opens the marks sheet (F117). It holds the live
  dot, the clock (F102), the count (`data-session-count`, mistake accent when above 0) and the
  scope title. The scope is **never truncated**: it shows in full or not at all. On the phone the
  live pill has the whole row (about 340 px of toggle), which fits "Free recitation" and short
  scopes such as "Ali 'Imran" or "Pages 50–52". A scope that would not fit is dropped from the
  pill (the marks sheet header carries it) rather than cut to "Free rec…".
- Finish is the trailing segment and never moves (F118).

**Placement:**

| Context | Phone | Tablet | Desktop |
|---|---|---|---|
| Reader, idle | Bottom row: `[tab bar][Start pill]` share one row (tabs 188 px, pill fills the rest) | Bottom band, centred, 360 px | Right margin, bottom-right, inset 24, 340 px. It never crosses the page column (page ends at x 928, pill starts at x 1076). |
| Reader, live | Bottom row: **the pill alone, full width** (366 px). The tab bar is not shown while you recite. Progress and Mistakes stay one tap away through the title capsule's palette (Pages group, F163), and the tab bar returns on Finish. | Bottom band, centred (tabs stay in the top pill) | Same place as idle |
| Other tabs and pushed views (`/sessions`, `/sessions?id=`), live | Bottom row: `[tab bar][mini pill ● 12:34 · 5 ›]`. A tap goes to `/` (F025). | Top band, **trailing group, first item** (before Search and the gear): `● Continue recitation 12:34`. The leading slot stays free for back capsules, so the two never collide. | Same as tablet |
| Other tabs, idle | Tab bar alone | none | none |

`data-live-session-link` moves onto the mini pill (F025 parity).

### 1.4 The status line (all reader feedback)

The folio row directly under the page (40 px, reserved) is the reader's **status line**.

- **Default content:**
  - Phone and tablet: `[‹ next] ٥٠ [prev ›]`. These are the page-turn chevrons (F040) and the
    folio (F033).
  - Desktop: the folio only, because the arrows are in the margins (1.5).
- **Transient content, short (every message except F123 and F127):** the capsule replaces **only
  the folio**: `‹ [Marked ×2 · Undo] ›`. The chevrons stay, so page turn never disappears while you
  mark. At 390 the capsule has 274 px between the chevrons; every short string fits on one line
  (the longest, "The first word of the range is no longer on this page.", uses the two-line rule
  below if the font is enlarged). Desktop: centred under the page, at most 420 px. Announced with
  `aria-live="polite"`.
- **Transient content, long (F123 with Undo, F127 at 80 characters):** the capsule spans the page
  column width, wraps to **at most two lines** (13/17, line-clamp 2), and is anchored to the top of
  the status row, so it **grows downward into the gap above the bottom band and never up into the
  page**. At 390 it occupies y 692-744; the page ends at 690 and the bottom row starts at 776.
  These two messages are rare (once after a 30-minute idle, once per load when storage is
  blocked), so the chevrons yield for their 4 s / 12 s; swipe and the arrow keys still work.
  Wireframed in `reader-session-newsession.html` and `reader-storage-blocked.html`.

| Message | Capsule | Duration | Source |
|---|---|---|---|
| Mark in session | `Marked ×2` `[◔ Undo]` | 2.5 s (countdown ring) | F104, F105 |
| Range mark | `Marked 8 words` `[◔ Undo]` | 2.5 s | F111 |
| Range armed | `● Tap the last word` `[✕ Cancel]` | until done or cancelled | F110, F112, F113, F114 |
| Range start off-page | `The first word of the range is no longer on this page.` | 4 s | F112 |
| Mark from popover | `Marked` `[◔ Undo]` | 2.5 s | F141 |
| Clear marks | `Cleared 3 marks` `[◔ Undo]` | 8 s | F143 |
| New session after idle | `Marked · new session (the earlier one ended after 30 idle min)` `[Undo]` | 4 s | F123 |
| Idle timeout | `Your session ended after 30 idle minutes.` | 4 s | F122 |
| Session closed | `That session has ended. Start a new one to keep marking.` | 4 s | F125 |
| Save failed | `Could not save that change. Please try again.` (error tone) | 4 s | F126 |
| Storage blocked | `This browser is not letting Hifz Reader save…` (error tone) | 12 s | F127 |

**Priority** (one message at a time; a newer message of the same or higher priority replaces the
current one):
1. range armed
2. error (F126, F127)
3. undo-bearing messages, newest wins (F105 "new marks replace the previous toast")
4. info

Turning a page clears range (F112). **Opening the marks sheet dismisses the "Marked" capsule**
(F117, unchanged behaviour).

**Compound states** (each one is wireframed):

| State | Pill | Status line | Wireframe |
|---|---|---|---|
| idle | `▶ Start recitation ⌄` | folio (+ chevrons) | `reader.html` |
| idle + popover mark undo (F141) | idle | `Marked · Undo` | `reader-idle-undo.html` |
| idle + range armed (F114) | idle | `‹ [Tap the last word · Cancel] ›` | `reader-idle-range.html` |
| idle + storage blocked (F127) | idle | long capsule, two lines, error tone | `reader-storage-blocked.html` |
| idle + clear-marks undo 8 s (F143) | idle | `Cleared 3 marks · Undo` | `reader-clear-undo.html` |
| live | live | folio | `reader-session.html` |
| live + mark undo | live (count +1) | `‹ [Marked ×2 · Undo] ›` | `reader-session-undo.html` |
| live + new session after idle (F123) | live | long capsule with Undo, two lines | `reader-session-newsession.html` |
| live + range armed (+ pending undo) | live | `Tap the last word · Cancel`. Range outranks undo, as today (F113 "hides routine toast"). When the range completes, its own Undo shows. | `reader-session-range.html` |
| live + marks sheet open + remove undo (F117) | covered by the sheet on phone; visible on desktop | Opening the sheet dismisses the "Marked" capsule. The sheet has its own status line in its header: `Removed one mark (×1 left) · Undo` | `reader-live-marks.html` |
| live + error | live | error capsule | `reader-session-error.html` |

**Toast homes outside the status line:**

| Where you are | Where the toast goes |
|---|---|
| Reader, no sheet open | Status line (above) |
| A sheet or dialog is open (ayah sheet copy F094; backup export/import F201-F204; summary) | Top-centre of the viewport over the dimmed backdrop (the page is inert while modal). Backup also keeps its inline `[data-backup-result]` / `[data-backup-error]`. |
| Progress, Mistakes, Sessions (F206 rename error, F207 delete toasts) | Phone: a capsule above the bottom row (lists scroll; it is not over the reading surface). Desktop: bottom-centre. |

Sonner remains the engine (F026, 1 visible). The status line is a second `Toaster` region (or a
custom renderer) mounted only on the reader. Toast ids and texts are unchanged, so check scripts
find the same strings.

### 1.5 Page turn

| | Phone | Tablet | Desktop |
|---|---|---|---|
| Visible control | Chevrons flank the folio in the status line: `‹` (Next, left) and `›` (Prev, right). They stay through short messages. | Same | Arrow buttons 48 px, centred vertically in each margin, 56 px from the page edge. Left = **Next** (chevron-left), right = **Previous** (F040). **No visible captions**; the accessible names "Next page" / "Previous page" stay. The hover target is the full margin height. |
| Gestures | Swipe (F042) | Swipe | none |
| Keys | n/a | ArrowLeft/Right (F041, F043) | ArrowLeft/Right |
| Disabled | at 1 / 604 (F040) | same | same |

The sr-only live region "Page N of 604" stays.

### 1.6 Search (jump palette)

- **Phone:** a bottom-anchored sheet. The search field sits at the bottom, above the keyboard, with
  a detached ✕ circle (Notes pattern). Results stack above it with the nearest match next to the
  field. It opens from the title capsule (reader) and from the search circle (tabs).
- **Tablet and desktop:** a centred panel, 560 px wide, at 18vh (F169). Input on top, groups,
  and a footer with key hints `↑↓ navigate · ↵ open · esc close`.
- **Empty query:** the first row shows grammar chips (`2:255`, `p 50`, `j 30`, `yaseen`, `amma`).
  Tapping a chip fills the field. Then the Actions, Pages (Progress, Mistakes, Sessions) and
  Surahs groups follow, unchanged (F163). The chips are new affordances, not new data.

### 1.7 Large titles and pushed views (non-reader tabs)

- A large title (34/41) sits at the top of the scroll content. A subtitle line goes under it where
  useful (Mistakes: "248 words · 404 mistakes"). Trailing circles: search (palette) and gear (settings).
- On scroll the large title collapses into a compact 44 px bar with the title centred and the circles
  kept. On desktop the title stays large: it is in the content, under the top band.
- **Pushed views** (`/sessions`, `/sessions?id=`): a leading back capsule `‹ Progress` /
  `‹ Sessions`, a large title, the same circles. `router.push` keeps history, so browser back works.

### 1.8 Settings: one sheet

Opened by **Aa** in the reader and **gear** on the tabs. Both open `[data-settings-sheet]`. Aa opens it
at *Reading* (the top). The gear opens it **scrolled to Data** (backup and persistence), because off the
reader that is what you came for. This fixes the audit fault "backup only at the bottom of reading
settings". The sheet title changes from "Reading settings" to "Settings", because it now holds more
than reading. The sentence "Changes apply as you make them." is **demoted to the sheet's accessible
description** (`aria-describedby` on the dialog, visually hidden): it stays in the DOM but is no
longer a visible header line. The Aa trigger keeps `aria-label="Reading settings"`.

**Justification for keeping one sheet:** outside reading options, the app has only two settings
groups, Appearance (theme) and Data (backup, persistence). A separate Settings screen or tab would
add a destination for two rare actions. Two different sheets would make users guess which one holds
Theme. One grouped sheet with a live preview keeps a single mental model. The reference board also
recommends against "a separate screen for two buttons" for backup.

---

## 2. Screen map (every old route and deep link)

All four static routes stay real pages (F001), precached by the service worker (F302) and listed in
the palette (F163). New query parameters are additive and optional.

| Old route / link | New location | Tab highlighted | Notes |
|---|---|---|---|
| `/` | Reader | Read | unchanged |
| `/?p=N` (clamp, non-numeric ignored) | Reader at page N | Read | F002 unchanged |
| `/?v=S:A` | Reader, verse pulse | Read | F003 unchanged |
| `/?v=S:A&w=N` | Reader, word pulse | Read | F004 unchanged |
| `/` with no query → `lastPage` | Reader | Read | F005 |
| `/?v=` invalid | Reader at lastPage | Read | F007 |
| `/progress` | Progress: streak hero, stats, calendar, **recent sessions** | Progress | Heatmap and By surah moved out (see below) |
| `/progress` heatmap section (F226) | `/mistakes?view=map` → Map view, "Across the Quran" card | Mistakes | **Relocated.** `[data-page-cell]` etc. keep their attributes. |
| `/progress` By surah section (F227) | `/mistakes?view=map`, "By surah" card (phone/tablet); left pane of `/mistakes` (desktop) | Mistakes | **Relocated** |
| `/mistakes` | Mistakes, Words view | Mistakes | |
| `/mistakes?surah=N` | Mistakes, **Words** view filtered to surah N | Mistakes | F008 unchanged. `?surah` always forces the Words view. |
| `/mistakes?view=map` (new) | Mistakes, Map view | Mistakes | new and optional, so the Map is linkable and back-button safe |
| `/sessions` | "Sessions" list pushed under Progress (phone); list pane of a split view (desktop) | Progress | |
| `/sessions?id=<uuid>` | Session detail (phone: pushed; desktop: right pane next to the list) | Progress | F009 unchanged |
| `/sessions?id=nope` | Not-found in the detail region + back link | Progress | F265 |
| Header "Navigate" menu (F021) | Tab bar | n/a | removed and replaced |
| Header "Continue recitation" (F025) | Session mini pill (phone: bottom row; tablet and desktop: first item of the top band's **trailing** group) | n/a | `data-live-session-link` moves |
| Heatmap cell → `/?p=` (F010) | unchanged (now from Mistakes → Map) | | |
| Mistake row → `/?v=&w=` (F010, F246) | unchanged | | |
| By surah row → `/mistakes?surah=N` or `/?p=` (F011) | unchanged target. On desktop the left pane selects the surah in place (same URL). | | |
| Palette "Pages: Progress / Mistakes / Sessions" | unchanged | | |
| Unknown route offline (F306) | unchanged SW fallback | | |

---

## 3. Screens

The Mobbin links are from REFERENCE_BOARD.md. Grids are content grids. Chrome placement follows §1.

### 3.1 Reader, mushaf (`reader.html`, plus states)

**Regions (top to bottom):** top band → page frame → status line → bottom band (phone/tablet).
Side margins hold the page arrows (no captions) and, on desktop, the session pill (bottom-right)
and the live marks sheet (above the pill). Desktop chrome is four quiet clusters: title capsule,
tab pill, `[layout][Aa]`, and the pill; the two arrows sit in the margins.

| | 390 | 768 | 1440 |
|---|---|---|---|
| Columns | 1. Page frame is full width minus 16 + 16. The glyph column is width-limited (about 349). | 1. Page frame centred, glyph column height-limited (about 473 x 824). | 3 zones: margin, page column (417 at scale 1, max 34 rem x scale), margin. Arrows sit in the margins. The pill and marks sheet sit in the right margin (min 340 px; see the note below). |
| Max width | n/a | 34 rem x scale | 34 rem x scale |
| Gutter | 16 | 32 | margins are auto, at least 380 |

At `1024-1279` the right margin can be under 340 + 24 px. In that range the pill drops into a
bottom band, centred like the tablet layout, and the page height gives up 72 px. The rule is
written as a container query on the free margin, not a fixed width.

**Content order (DOM):**
1. Tab nav
2. Top band (title capsule with search, layout, Aa)
3. `main[data-layout]`
4. Page
5. Status line
6. Session pill

Keyboard Tab order follows this list. Words are reachable after the title (F116).

**Primary action:** Start recitation, in the pill (bottom row on phone, bottom-right on desktop).
After it, the primary action is the text itself, because marking is a tap on a word.

**Mobile behaviour:**
- Swipe turns the page.
- On small phones (height under 740) the page scrolls between the bands. The page region is its
  own scroll container (`main` scrolls, the bands do not). The top band shows the F020 scroll edge
  once `main` has scrolled more than 4 px (§1.2). `window.scrollY` stays 0, so F006's
  scroll-to-top check becomes `main.scrollTop === 0`.
- While a session is live the bottom row is the pill alone (§1.3).
- At `fontScale` above 1 on phone the page is still width-limited (F047), so the budget holds. In
  the installed PWA it is height-fit (see §0.1).

**References:**
- Books reader: https://mobbin.com/screens/85456030-39bd-46df-ae9a-5150b5ae8a17 and https://mobbin.com/screens/535e2c32-e793-4670-b87c-586afde71c48
- Books tab pill + detached circle: https://mobbin.com/screens/68920dda-fcb5-42f4-8bdf-e7ae411c821b
- Music mini player: https://mobbin.com/screens/f5f0bcaa-68ca-4e17-a463-5d840e90c1b5 and https://mobbin.com/screens/f090ae7c-0fc2-49a9-9b83-28a416f4c5ea
- Fitness live timer: https://mobbin.com/screens/e62de56f-10a9-4212-80fc-69dd96ca3887

**Reader states:**
- **Loading** (F034, F046): the skeleton sits *inside the same page frame*, so the frame keeps its
  height. The status line shows the folio. Wireframe: `reader-loading.html`.
- **Error** (F044, F045, F305): the error card is centred in the page frame, with the message and
  a primary **Try again** button. The folio and chevrons stay in the status line, so nothing jumps.
  Wireframe: `reader-error.html`.

### 3.2 Reader, verse by verse (`reader-verses.html`)

**Regions:** same bands. The page frame becomes a scrolling column of verse blocks.

| | 390 | 768 | 1440 |
|---|---|---|---|
| Columns | 1, full width minus 16 + 16 | 1, max 600, centred | 1, max 640, centred; arrows in the margins as in mushaf |
| Verse gap | 32 | 32 | 32 |

**Verse block, restructured:**
1. Arabic, right-aligned, full width.
2. The verse key button `3:2` (F062) as a small capsule **inline at the end of the Arabic's last
   line**. In RTL that is the left side, after the ayah marker, so the key sits on the reading line
   rather than 600 px away.
3. Word-by-word glosses under each word (F064).
4. Translation, left-aligned, 17/24, at most 62 ch (F063).

The gap between verses is 32 px, which replaces the 120 px gap plus rule. A hairline appears only
between surahs. The surah heading (F061) is a compact frame plus a one-line meta row.

**Primary:** read, then tap a word. **Mobile:** the column scrolls between the fixed bands (the top
band is static, §1.2). Once it has scrolled more than 4 px, the column's top edge shows the F020
scroll edge (hairline); the wireframe is drawn in that state. The last verse's padding clears the
bottom band.

**References:** Books reader (above). Photos Markup inset glass sheet for the ayah sheet:
https://mobbin.com/screens/efb9e714-f2a1-4e4f-8129-18f942729576

### 3.3 Word popover (`word-popover.html`)

**Structure:**
1. Header row: the Arabic word (large, right) facing the key `3:3:1` and gloss (left).
2. Meta line: `Missed 3× · last 2 days ago` (F140).
3. **Mark mistake** (primary, full width, F141).
4. One row of two secondary capsules: **Meaning of verse** (F142) and **Clear marks** (only when the
   count is above 0, F143; opens a confirm). The copy is unchanged.

**Size and placement:**
- Width 300 (desktop) or 100% minus 32 (phone).
- It has a pointer to the word. It is placed above the word if there is room, otherwise below, and
  it never covers the word itself.
- Closing behaviour is unchanged (F144).

**Kept because:** an anchored popover is the right container for a one-word lookup, and the baseline
already uses one. Only its interior changes: the word leads, there is a pointer, and the actions are
regrouped.

| | 390 | 768 | 1440 |
|---|---|---|---|
| Container | 100% minus 32, pointer to the word | 300, pointer | 300, pointer |
| Actions | Mark mistake full width; two capsules in one row | same | same |

**References:**
- Photos Markup inset glass card over content: https://mobbin.com/screens/efb9e714-f2a1-4e4f-8129-18f942729576 and https://mobbin.com/screens/e751c09d-a294-42c2-a76f-e51e4267d491
- Liquid Glass Hover Card (21st): https://21st.dev/@obaidqatan/components/liquid-glass-hover-card

### 3.4 Ayah sheet (`ayah-sheet.html`)

- **Phone:** a bottom sheet inset 8 px from the edges, with a grabber and detents at medium (55%)
  and large (92%) (F090).
- **Tablet and desktop:** a right inspector sheet, 360 px wide, starting under the top band (top 72,
  right 24) so Aa and Search stay visible. The 360 px width clears the margin arrow at 1440. Height
  fits its content (max 100% minus 96).
- **Order:**
  1. Header: surah name, verse key, meaning line, "Juz 3 · Page 50" (F091), glyph, ✕.
  2. Arabic (F092).
  3. Translation, plus source.
  4. "Word by word" as an inset grouped list. Each row: gloss, `N×` badge, Arabic.
  5. Pinned footer: **Go to verse** (primary, F094) and **Copy translation** (secondary capsule).
- Its states (F093) render inside the body.

| | 390 | 768 | 1440 |
|---|---|---|---|
| Container | bottom sheet, 374 wide (inset 8) | inspector 360 | inspector 360 |
| Body | 1 column, padding 20 | same | same |

**Kept because:** sheet content (header, verse, translation, words, two actions) already has the right
order. The change is the container: detents instead of a fixed drawer, and an inspector sized to its
content instead of a full-height side sheet.

**References:** https://mobbin.com/screens/e751c09d-a294-42c2-a76f-e51e4267d491

### 3.5 Live marks sheet (`reader-live-marks.html`)

This is the expanded mini player (F117).

- **Phone:** a bottom sheet (medium detent).
- **Desktop:** a card in the right margin, anchored above the pill, 340 wide, max 60vh. It is
  non-modal and the page stays live.
- **Header:**
  - Left: "Marked in this session" (the existing copy). Under it: "5 marks · 4 words · 12:34".
  - Right: **Finish**, mirrored here so it stays reachable when the sheet covers the pill on phone.
  - The header's own status line shows the existing toast text, `Removed one mark (×1 left)` with
    **Undo**.
- **Rows:** `3:3`, `×2`, Arabic (right), and a 36 px **−** circle (`data-remove-mark`,
  `aria-label` "Remove one mark"). Tapping a row jumps to the word and closes the sheet.
- **Footnote:** "Tap a row to go to the word. − removes one mark." Esc closes the sheet.

| | 390 | 768 | 1440 |
|---|---|---|---|
| Container | bottom sheet, medium detent (62vh), 374 wide | card above the bottom-centre pill, 360 | card in the right margin above the pill, 340, max 60vh |
- **Empty:** "No marks yet. Tap a word you got wrong."

**References:** https://mobbin.com/screens/f090ae7c-0fc2-49a9-9b83-28a416f4c5ea

### 3.6 Start recitation sheet (`start-session.html`)

The dialog becomes a sheet.

- **Phone:** a bottom sheet, large detent.
- **Desktop:** a centred sheet, 480 wide.

**Order:**
1. Title "Start recitation" and the hint line.
2. Segmented control: Surah, Pages, Juz.
3. The picker:
   - Surah: the search field *in the list header*, not a box in a box. The list is an inset grouped
     list showing verses and pages.
   - Pages: from and to numeric fields (`aria-invalid`, F103).
   - Juz: a list.
4. Selection summary.
5. Label (optional).
6. "Starting will finish your current session" note when live.
7. Pinned bottom: **Start** (primary, full width).

Validation is unchanged (F103). The segmented control keeps `role="tab"` (`memorise.cjs` selects the
"Pages" tab by role), and the surah list keeps `role="option"` rows.

| | 390 | 768 | 1440 |
|---|---|---|---|
| Container | bottom sheet, large detent, 374 wide | centred sheet 480, top 12vh | same as 768 |

**References:** Fitness Stack sheet with a pinned primary: https://mobbin.com/screens/1c8828ad-d18f-4269-9338-2caab1360a4e

### 3.7 Session summary (`session-summary.html`, `session-summary-trivial.html`)

- **Phone:** a sheet rising from the pill.
- **Desktop:** a centred card, 420 wide.

**Order:**
1. ✓ "Session finished".
2. Scope and start time.
3. Hero numeral **Mistakes** (accent).
4. Pair: Duration, Pages.
5. Primary **Done**.
6. Text button **View session** (`/sessions?id=`).

**Trivial** (F120): "Nothing was recorded", then **Keep** and **Discard** (destructive,
`data-discard-session`).

| | 390 | 768 | 1440 |
|---|---|---|---|
| Container | bottom sheet, 374 wide, content height | centred card 420 | centred card 420 |

**References:** Fitness Summary hero number: https://mobbin.com/screens/efde5767-3eb5-492d-b6a1-427e93f0dfc9 ;
Fitness Stack sheet with one pinned primary: https://mobbin.com/screens/1c8828ad-d18f-4269-9338-2caab1360a4e

### 3.8 Settings sheet (`settings.html`, `settings-data.html`)

- **Phone:** a bottom sheet with detents at medium and large (88dvh cap kept, F180).
- **Desktop:** a right inspector, 360 wide, under the top band (same geometry as the ayah sheet).
  At 1440 it sits beside the page without covering it.

**Header:** the title "Settings" and a ✕ circle, nothing else. "Changes apply as you make them." is
the dialog's `aria-describedby` text, visually hidden.

**Order:**
1. **Preview card**: an Arabic sample at the current size, script and tint level, showing three
   words tinted at levels 1, 2 and 4.
2. **Reading**:
   - Script segmented (F181) and the tajweed note.
   - Layout segmented (F182).
   - Text size slider (F183, `data-vaul-no-drag`) and its note.
3. **Verse by verse**: Translation (F184) and Word by word switches.
4. **Past mistakes**: Off, Subtle, Full, with a footnote (F185).
5. **Appearance**: Theme segmented (F186).
6. **Data**:
   - Counts footnote (F200).
   - Rows: **Export backup** (F201), **Import backup** (F202, with merge confirm).
   - Persistence row (F205) with **Keep my data safe**.
   - Footnote: "Imports merge; nothing is overwritten."

Each group is an inset rounded card with a caps header and an optional footnote.

| | 390 | 768 | 1440 |
|---|---|---|---|
| Container | bottom sheet, full width, medium and large detents, 88dvh cap | right inspector 360, top 72, right 24 | same; beside the page, never over it |
| Rows | segmented controls stack under their label (`.stk`) | label and control on one row | same |

**References:**
- https://mobbin.com/screens/c6b8a397-bf04-48e4-b3f3-63cd327f950b
- https://mobbin.com/screens/f618bfa8-e996-4cb6-b7b8-f138e29963b1
- https://mobbin.com/screens/fc5fdb71-30ed-46f1-873d-9a381d89e87a
- https://mobbin.com/screens/93bfce51-edf4-4ec2-9155-dccc2211d2da
- Backup: https://mobbin.com/screens/9312fdbc-2a51-4cb0-a765-ccab52f6b040 and https://mobbin.com/screens/a3996e8b-f0fa-4320-8beb-56b7b4da5ccb

### 3.9 Jump palette (`jump-palette.html`, `jump-palette-query.html`)

See §1.6. Phone: bottom field and results above. Desktop: centred, 560, footer hints.

| | 390 | 768 | 1440 |
|---|---|---|---|
| Container | results card + field anchored to the bottom, inset 8, results max 56vh | centred 560 at 18vh | same |

**Kept because:** the palette's grammar, groups and keys (F160-F168) already work well. Only its
placement (thumb reach on phone), the footer hints and the grammar chips change.

**References:**
- https://mobbin.com/screens/2063cf39-0f28-4f52-8856-b7c01edaf704
- https://mobbin.com/screens/4dfb85c6-2603-4587-aa3b-ae572baea5dd
- https://mobbin.com/screens/6803ba2d-cae1-4972-b257-eace657606e0
- https://mobbin.com/screens/76394832-d69d-497e-b007-13c6f0e7cfc3

### 3.10 Progress (`progress.html`, `progress-live.html`, `progress-empty.html`)

**Job:** "am I keeping up?"

**Order:**
1. Large title "Progress", with search and gear.
2. **Hero card**: current streak as a big numeral plus "days", and "Longest 8 days" beneath
   (F222).
3. **Stat trio**: Sessions, Active days, Mistakes (F222, `data-stat` kept; the Mistakes tile links
   to the Mistakes tab).
4. **Recitation** card: the calendar (F223-F225) with **month labels** above the week columns and
   **weekday labels** (Mon, Wed, Fri) at the left, the Less/More legend, and a range label that
   states the weeks actually shown: "Last 20 weeks · 27 Jul – 10 Dec 2026" at 390, "Last 30 weeks ·
   18 May – 10 Dec 2026" at 768, "Last 53 weeks · 8 Dec 2025 – 10 Dec 2026" at 1440. The calendar
   carries the same text as its accessible name.
5. **Recent sessions**: a group header "Recent sessions" with **one** trailing **See all ›** link
   (→ `/sessions`), then the inset card:
   - An "In progress" row if a session is live.
   - The 5 latest rows.
   There is no second "See all sessions" button.

| | 390 | 768 | 1440 |
|---|---|---|---|
| Columns | 1 | 6-col grid, gutter 24 | 12-col grid, gutter 24, max width 960 |
| Hero / stats | Hero full width, then 3 stats in a row (3 x 1) | Hero 3 cols + stats 3 cols (stacked) | Hero cols 1-4, stats cols 5-12 (3 tiles) |
| Calendar | 20 weeks, 11 px cells, 26 px weekday column (F223) | 30 weeks, 12 px cells | 53 weeks, 13 px cells, full 12 cols |
| Recent sessions | full | full (6 cols) | one list across all 12 cols (no side widgets) |

**Primary action:** none forced. This is a glance screen. The strongest tap targets are the recent
session rows and See all.

**Scroll edge (F020):** once the page scrolls more than 4 px, the large title collapses into the
compact bar on phone and the bar (phone) or top band (desktop) gains the hairline and material.
Wireframe: `progress-scrolled.html`.

**Empty** (F221): the existing sentence "No sessions yet. Start a recitation from the reader." with a
**Start recitation** button (→ `/`) in place of the inline link.

**Live:** the mini pill shows in the bottom row (phone) or as the first item of the top band's
trailing group (tablet and desktop).

**References:**
- https://mobbin.com/screens/efde5767-3eb5-492d-b6a1-427e93f0dfc9
- https://mobbin.com/screens/fcd6e073-c5ca-45cc-8675-76df62ea711e
- https://mobbin.com/screens/ef801eab-0b55-4042-8763-0f980714b094
- https://mobbin.com/screens/edb1e129-1f3c-4891-92dc-035e0b669b72
- https://mobbin.com/screens/e6fa2cbb-f7d3-4fbc-976e-ff0dd87b2f70

### 3.11 Mistakes, Words view (`mistakes.html`, `mistakes-empty.html`)

**Job:** review weak words. **Primary:** a row → the word in the reader (F246).

**Order:**
1. Large title "Mistakes", subtitle `248 words · 404 mistakes` (F245 summary, `data-summary`
   kept), with search and gear.
2. **One control row** (sticky under the compact bar): `[All · Recurring · 7 days] [filter] [map]`.
   - The segmented chips All, Recurring, 7 days (F243).
   - A **Sort & filter** circle with a badge for active filters. It opens a menu: Sort
     (Most repeated / Most recent), Surah, Juz (F244).
   - A trailing **Map** toggle circle (`aria-pressed="false"` here). It links to `?view=map`.
   - The active filters appear as removable tokens on the next line, plus **Clear filters**
     (F245).
   There is no separate Words | Map segmented row, so the first group header lands at y 181 at
   390 (measured in `mistakes-390.png`; the baseline's first row was at about y 300).
3. **Groups** by surah (F242): a sticky header with the number, name, glyph and count.
4. **Rows**, in an inset card:
   - Leading `×8` badge (tint level `data-m`).
   - `3:3` and "last today".
   - Trailing Arabic in context, right-aligned and large.
   - A chevron.

**Desktop (>= 1024): split view.**
- **Left pane**, 300 wide, sticky: "Surahs".
  - An "All surahs" row.
  - Then the By surah list: surahs with mistakes, with a count and a bar, plus a "Show all 114"
    toggle (F227).
  - Selecting a row filters the list in place (`?surah=N`, F008/F011).
- **Right pane**, max 720: the control row and the list.
- On desktop the Surah filter lives in the left pane, so the menu holds only Sort and Juz.

| | 390 | 768 | 1440 |
|---|---|---|---|
| Columns | 1 | 1, max 640 | 2 panes: 300 + 24 gutter + list (max 720) |

**Empty** (F241): the existing sentence "No mistakes yet. Start a recitation from the reader." with
a **Start recitation** button in place of the inline link. **Filtered empty**:
"Nothing matches these filters." and **Clear filters**.

**References:**
- https://mobbin.com/screens/fc30f48f-5db0-4805-abc2-0cc575be0dcb
- https://mobbin.com/screens/e69c8a0e-b8a4-4aac-879b-0d821e8b2426
- https://mobbin.com/screens/6803ba2d-cae1-4972-b257-eace657606e0
- https://mobbin.com/screens/8d0645f6-10b7-4e0a-ad3f-c0df0b9b6e42

### 3.12 Mistakes, Map view (`mistakes-map.html`)

**Order:**
1. Title block (as in Words).
2. **The same control row, in its map state:** `[Pages · Juz · Surahs] [map]`. The unit segmented
   (`aria-label="Heatmap unit"`, F226) takes the place of the All/Recurring/7 days chips, because
   those filters never applied to the heatmap. The Map toggle is **pressed** (`aria-pressed="true"`,
   `?view=map`); pressing it again returns to Words. The filter circle is hidden in this state.
3. **"Across the Quran"** card:
   - Header: the title, "604 pages", and the legend **with swatches**: `Fewer ▢ ▢ ▢ ▢ More`
     (F226's Fewer/More, not bare numbers).
   - Cell grid with a **juz marker column** at the left of every row. At 20 columns one row is one
     juz, so each row is labelled "Juz N" (the juz whose first page falls in that row, from the
     Madani page table: 1, 22, 42 … 582). At 40 columns each row holds two juz and is labelled
     "Juz 1·2" and so on. In the Juz and Surahs units the cells are already labelled by unit.
   - Cells link to the reader.
4. **"By surah"** card (phone/tablet only; on desktop the left pane is the By surah list): rows link
   to Words filtered (`/mistakes?surah=N`) or to the reader page (F011). Show-all toggle and empty
   line (F227).

| | 390 | 768 | 1440 |
|---|---|---|---|
| Grid | Pages: 34 px marker column + 20 cols, one juz per row (31 rows) | 52 px marker column + 40 cols, two juz per row | Right pane, 52 px marker column + 40 cols at max 720 (16 rows, fits without a long scroll) |

**References:**
- https://mobbin.com/screens/f6471b67-8921-4d71-826b-476849a1ec61
- https://mobbin.com/screens/c6961180-60fb-450b-88af-27755cdfd567

### 3.13 Sessions (`sessions.html`, `sessions-empty.html`)

This is a pushed list under Progress.

**Order:**
1. Back `‹ Progress`.
2. Large title "Sessions".
3. **In progress** card (F260), if a session is live.
4. Month groups: a header with the month and count, then an inset card of rows.

**Row** (F261):
- Leading: date "Today" and the time beneath it.
- Middle: the title (label, range or "Free recitation"). When the title is "Free recitation" it is
  shown in secondary weight. A label or range is shown in primary weight.
- Trailing: `5 mistakes` and `8 min`, then a chevron.

**Without `?id` the list stands alone at every width**, centred like Progress (max 720 on desktop).
There is no empty detail pane and no "Select a session" placeholder.

**With `?id` on desktop (>= 1024): split view.** List pane 380 plus the detail pane (max 720); see
§3.14. On phone `?id` is a pushed full screen. `/sessions` keeps meaning "the list", so F009 is
unchanged.

**Empty** (F262): the existing sentence "No sessions yet. Start a recitation from the reader." with a
**Start recitation** button in place of the inline link.

| | 390 | 768 | 1440 |
|---|---|---|---|
| Columns | 1, full width minus 16 + 16 | 1, max 640 | 1, centred, max 720 (no `?id`); 2 panes 380 + 24 + detail max 720 (with `?id`) |
| Rows | inset cards per month | same | same |

**References:**
- https://mobbin.com/screens/d6bcfb19-d452-4cba-a684-af0d92de9387
- https://mobbin.com/screens/ee9121d1-a2a1-4814-afb0-4f1793eb6242

### 3.14 Session detail (`session-detail.html`)

**Order:**
1. Back `‹ Sessions` (phone, pushed). On desktop the list is visible in the left pane, so the
   top band shows `‹ Progress`. Plus a ⋯ circle (menu: **Delete session…**, F207; the menu item keeps `data-delete-session`).
2. **Title** = label (editable inline, F206). When there is no label, the placeholder shows the
   scope ("Free recitation") with a pencil, not "Add a label".
3. Subtitle: "Thu 10 Dec 2026 · 19:19-19:19".
4. **Stat tiles** in a row of 4 (desktop) or 2 x 2 (phone): Duration, Mistakes, Pages, Range (F263).
5. "Mistakes in reading order": groups by surah, then rows (as on Mistakes, with session count and
   all-time count) (F263, F266). Empty: "No mistakes in this session." with a link to the page.

**Primary action** (F208, F264): **Recite again**, or **Continue recitation** when live.
- Phone: pinned full width above the tab bar.
- Desktop: a trailing button in the title row.

Not-found (F265): the message plus `‹ Sessions` in the detail region.

| | 390 | 768 | 1440 |
|---|---|---|---|
| Columns | 1 (pushed), stat tiles 2 x 2, gutter 12 | 1, max 640, stat tiles 4 x 1 | right pane of the split, max 720, stat tiles 4 x 1, gutter 12 |
| Primary | pinned above the tab bar, full width minus 24 | trailing in the title row | trailing in the title row |

**References:**
- https://mobbin.com/screens/fd0a3f92-31e3-4505-81eb-45d10b28013d
- https://mobbin.com/screens/1c8828ad-d18f-4269-9338-2caab1360a4e

### 3.15 Confirm dialogs (`confirm-clear-marks.html`, `confirm-delete-session.html`, `confirm-import.html`)

These are Apple alert structure: a centred compact card, 300-340 wide, on every breakpoint.
- Title and one sentence.
- Optional control: "Also delete its mistakes" checkbox (F207) or import counts (F202).
- Buttons stacked on phone and side by side on desktop. The destructive action is last and is the
  emphasised button (its colour and weight are the visual designer's call).

They are unchanged in behaviour.

| | 390 | 768 | 1440 |
|---|---|---|---|
| Container | centred card 300, buttons stacked full width | centred card 340, buttons side by side | same |

**Kept because:** a two-choice destructive confirmation is exactly what an alert is for. Only the
geometry and button order change.

**References:** destructive row and footnote pattern in Muse Data controls:
https://mobbin.com/screens/a3996e8b-f0fa-4320-8beb-56b7b4da5ccb

---

## 4. Feature map (every inventory ID → new home)

Legend: **=** same place, restyled only. **→** moved. **+** affordance added (no new data or
behaviour). **✎** check-script selector or text expectation needs updating.

| ID | New home | |
|---|---|---|
| F001 | 4 static routes kept; tabs Read/Progress/Mistakes; `/sessions` pushed under Progress | = |
| F002 | Reader `?p=` | = |
| F003 | Reader `?v=` pulse | = |
| F004 | Reader `?v=&w=` pulse | = |
| F005 | Reader lastPage | = |
| F006 | Page changes via replace (status line chevrons, margin arrows, keys, swipe) | = |
| F007 | Reader invalid `?v` | = |
| F008 | `/mistakes?surah=N` → Words view filtered; desktop left pane selection | = |
| F009 | `/sessions?id=` → pushed detail (phone) / right pane (desktop) | → |
| F010 | Heatmap cells (now Mistakes → Map) and mistake rows deep-link to reader | → |
| F011 | By surah rows (now Mistakes Map card / desktop left pane) link targets unchanged | → |
| F020 | Top band: sticky, safe-area padded, static. Border-on-scroll **moved to the scroll container**: after more than 4 px of scroll the band (tabs, pushed views, phone mushaf under 740 px) or the verse column's top edge gains the hairline and material; `data-scroll-edge="on"`. Absent only where nothing can scroll (mushaf that fits). | → ✎ |
| F021 | Navigate menu → tab bar (`aria-current` kept) | → ✎ |
| F022 | Reader title capsule, top-left; opens palette; "· Page N" in verses (copy unchanged) | = |
| F023 | Layout control: two icon-only buttons with `aria-pressed` ("Mushaf layout", "Verse by verse layout") from `sm`; one cycling button on phone; reader only | = |
| F024 | Aa circle in reader; gear on tabs. Search: in the reader the title capsule is the search button at every width and carries the `⌘K` kbd from `lg`; on tab screens the search circle (phone) or Search ⌘K capsule (desktop) | → ✎ |
| F025 | Live session: mini pill (phone bottom row) or capsule in the top band's trailing group (tablet/desktop), on every non-reader route including pushed views, `data-live-session-link` | → |
| F026 | Providers unchanged; Toaster bottom-centre off-reader + status-line renderer on reader | → |
| F027 | Metadata | = |
| F030 | Mushaf page frame | = |
| F031 | Line justification | = |
| F032 | Column height = viewport − top band − status line − 16 | = |
| F033 | Folio in status line centre; only the folio yields to a short message | = |
| F034 | Skeleton inside page frame | = |
| F035 | Neighbour prefetch | = |
| F036 | Script Uthmani (settings Reading) | = |
| F037 | Tajweed + note (settings Reading) | = |
| F038 | IndoPak | = |
| F039 | RTL containers, LTR chrome | = |
| F040 | Prev/next: status-line chevrons (phone/tablet) that stay through short messages; caption-free margin arrows (desktop) named "Next page" / "Previous page"; disabled ends; sr-only live | → ✎ |
| F041 | Arrow keys | = |
| F042 | Swipe | = |
| F043 | Rapid steps | = |
| F044 | Error card centred in page frame, Try again | = |
| F045 | Font failure → same | = |
| F046 | Loading skeleton | = |
| F047 | Font scale | = |
| F048 | Surah header / basmala slots | = |
| F060 | Verse view column | = |
| F061 | Surah heading (compact) | = |
| F062 | Verse key capsule inline at end of Arabic line | → |
| F063 | Translation under Arabic | = |
| F064 | Word-by-word glosses | = |
| F065 | Same scripts and tokens | = |
| F066 | Verse skeleton/error inside column | = |
| F067 | Ready flag | = |
| F068 | Layout/script switch keeps page | = |
| F100 | Idle pill `▶ Start recitation ⌄`: phone shares tab row, tablet bottom centre, desktop right margin | → ✎ |
| F101 | One-tap free start | = |
| F102 | Live pill: dot, clock, count, scope, Finish | = |
| F103 | Start sheet (was dialog) | → |
| F104 | Mark → status line `Marked ×N · Undo` | → ✎ |
| F105 | Undo in status line, 2.5 s ring, newest replaces | → ✎ |
| F106 | Haptic | = |
| F107 | Tap tolerance | = |
| F108 | Ayah marker → ayah sheet | = |
| F109 | Loading-state tap ignored | = |
| F110 | Range start; hint in status line | → ✎ |
| F111 | Range completion undo in status line | → ✎ |
| F112 | Range cancel (Esc, same word, Cancel in status line, page turn); off-page info in status line | → ✎ |
| F113 | Range hint never over text (status line), outranks routine undo | → |
| F114 | Range outside session (idle + range state) | = |
| F115 | Context menu suppressed | = |
| F116 | Keyboard marking | = |
| F117 | Live marks sheet (expanded pill), remove with `−`, its own undo line, Finish mirrored; Esc closes; row tap jumps; **opening it dismisses the "Marked" capsule** | → ✎ |
| F118 | Finish in pill (and marks sheet header) | = |
| F119 | Summary sheet/card; Mistakes hero; Done primary; View session text button | → |
| F120 | Trivial: Keep / Discard | = |
| F121 | Page tracking | = |
| F122 | Idle-timeout message in status line (reader) / toast (elsewhere) | → |
| F123 | New-session message in status line: long capsule with Undo, column width, two lines max, grows downward | → |
| F124 | Startup reconcile | = |
| F125 | Closed-session message in status line | → |
| F126 | Save failure in status line (error tone) / toast elsewhere | → |
| F127 | Storage blocked 12 s in status line (reader): long capsule, two lines max, grows downward; toast elsewhere; id kept | → |
| F128 | In-session outline | = |
| F140 | Word popover with pointer, compact header | = |
| F141 | Mark mistake (primary capsule), undo in status line | → |
| F142 | "Verse" capsule → ayah sheet | = |
| F143 | "Clear" capsule → confirm → 8 s undo in status line | → ✎ |
| F144 | Popover closing rules | = |
| F145 | Tint levels | = |
| F146 | Overlay modes (settings Past mistakes + preview) | = |
| F090 | Ayah sheet: inset bottom sheet with detents / right inspector | = |
| F091 | Header | = |
| F092 | Body; word-by-word as inset list | = |
| F093 | Skeleton/error in body | = |
| F094 | Pinned footer Go to verse / Copy; copy toast top-centre over backdrop | = |
| F095 | Close behaviour | = |
| F160 | Ctrl/Cmd+K | = |
| F161 | "/" | = |
| F162 | Openers: title capsule (reader, all widths), search circle (tabs, phone), Search ⌘K capsule (tabs, desktop), `/` and ⌘K | → |
| F163 | Groups unchanged, grammar chips added on empty | + |
| F164 | Grammar | = |
| F165 | No match | = |
| F166 | Keys, query reset | = |
| F167 | Actions | = |
| F168 | Surah → `/?v=N:1` | = |
| F169 | Placement: phone bottom-anchored; desktop 18vh, 560 | → ✎ |
| F180 | Settings sheet (drawer < 768, right inspector ≥ 768), opened by Aa or gear; title "Settings", "Changes apply as you make them." as the accessible description (visually hidden) | → |
| F181 | Script segmented in Reading group | = |
| F182 | Layout segmented in Reading group | = |
| F183 | Text size + preview card (now shows script and tint too) | = |
| F184 | Switches in "Verse by verse" group | = |
| F185 | Past mistakes group | = |
| F186 | Theme in Appearance group | = |
| F187 | Persist + sanitise | = |
| F188 | Defaults | = |
| F189 | Slider no-drag | = |
| F200 | Data group counts | = |
| F201 | Export row | = |
| F202 | Import row + confirm alert | = |
| F203 | Merge result inline + toast | = |
| F204 | Import failure inline | = |
| F205 | Persistence row | = |
| F206 | Label = session detail title, inline edit | → |
| F207 | Delete in ⋯ menu → confirm alert | → ✎ |
| F208 | Recite again / Continue: pinned primary | → |
| F209 | Clear marks per word (F143) | = |
| F210 | Devtools | = |
| F211 | Dexie schema | = |
| F220 | Progress skeleton | = |
| F221 | Progress empty: sentence + Start recitation button | → |
| F222 | Hero (Current streak, Longest streak) + stat trio (Sessions, Active days, Mistakes); all 5 values, labels and `data-stat` keys kept | → |
| F223 | Calendar card: 53 weeks (20 phone, 30 tablet), month labels above columns, Mon/Wed/Fri weekday labels, Less/More legend, range label stating the weeks shown | = |
| F224 | Calendar keyboard | = |
| F225 | Calendar tooltip | = |
| F226 | Quran heatmap → Mistakes → Map (`?view=map`, pressed Map toggle); unit segmented in the control row; juz marker per row; Fewer/More swatch legend | → ✎ |
| F227 | By surah → Mistakes Map card / desktop left pane | → ✎ |
| F228 | Progress order now: Hero+stats, Recitation, Recent sessions. The former sections 3-4 live in Mistakes → Map | → ✎ |
| F240 | Mistakes skeleton | = |
| F241 | Mistakes empty: sentence + button | → |
| F242 | Groups with sticky headers; rows | = |
| F243 | Chips, in the single control row `[chips][filter][map]` | = |
| F244 | Sort/Surah/Juz in a menu (desktop Surah = left pane) | → ✎ |
| F245 | Summary as large-title subtitle; filter tokens + Clear filters | → |
| F246 | Row → word | = |
| F247 | Surah text retry | = |
| F260 | Sessions list (pushed), In progress card; without `?id` the list stands alone, centred | → |
| F261 | Rows with chevron | = |
| F262 | Sessions skeleton/empty | = |
| F263 | Detail stats tiles, mistakes list | = |
| F264 | Detail actions (pinned primary, ⋯ Delete) | → |
| F265 | Not found | = |
| F266 | Row → word | = |
| F280 | Themes / single accent | = |
| F281 | Overlay attributes | = |
| F282 | Fonts | = |
| F283 | Reduced motion | = |
| F284 | Focus rings on every new control (tabs, pill segments, status-line actions) | = |
| F285 | Targets ≥ 44 px | = |
| F300 | Manifest | = |
| F301 | SW registration | = |
| F302 | Precache 4 routes | = |
| F303 | Caching | = |
| F304 | First-visit warm | = |
| F305 | Offline unvisited page → error card | = |
| F306 | Offline fallback page | = |
| F307 | Cache cleanup | = |
| F308 | CDN fonts | = |
| F309 | Persistence request | = |

### 4.1 Check-script impact (the ✎ items)

Grepped from `src/features/*/__checks__/*.cjs` and `scripts/smoke.cjs`. Anything not listed keeps
its selector, text and accessible name.

- **`memorise.cjs`**
  - `liveToast` / `liveUndo` use `[data-sonner-toast][data-front="true"]`. On the reader they must
    target `[data-status-line]` instead. The texts ("Marked ×2", "Marked 4 words", "Removed one mark
    (×N left)") and the **Undo** button name are unchanged.
  - Accessible names that must stay exactly: `Start recitation` (the phone shows "Start" but keeps
    this name), `Start a recitation of a surah, pages or juz` (the ⌄ button), `Finish`, `Done`,
    `Keep`, `Mark mistake`, `Clear marks`, `Undo`, `Start`. The Start sheet keeps
    `role="tab"` named `Pages` and the surah `role="option"` items.
  - Attributes kept: `data-live-panel` (now on the marks sheet), `data-remove-mark`,
    `data-range-hint` (now inside the status line), `data-session-toggle`.
- **`insights.cjs`**
  - The `[data-page-cell]` assertions (604 cells, `data-count` on page 50, the click to the reader)
    move from `/progress` to `/mistakes?view=map`. `data-juz-cell`, `data-surah-row`,
    `data-surah-list` and `aria-label="Heatmap unit"` move with them.
  - Stays on `/progress`: `[data-calendar] [data-day]`, `[data-stat]`, `[data-chip]`, `[data-empty]`.
  - Delete: the script clicks `[data-delete-session]` directly. It must first open the ⋯ menu;
    `data-delete-session` stays on the **Delete session…** menu item. `data-delete-mistakes-box`
    and `data-confirm-delete` are unchanged.
  - No script asserts the F228 section order; only the inventory's verify step changes.
- **`settings.cjs`**: `Reading settings` stays the accessible name of the Aa button (the sheet's
  visible title becomes "Settings"). `Export backup`, `Keep my data safe`, `Cancel`,
  `[data-settings-sheet]` and `[data-jump-palette]` are unchanged. The palette is bottom-anchored
  on phone (geometry only).
- **`verses.cjs`**: unchanged. `[data-verse-key-button="3:2"]`, `Copy translation`, `Go to verse`,
  `Try again` and `[data-surah-heading="3"] p[lang="ar"]` (the basmala stays inside the heading).
- **`mushaf.cjs`**: unchanged (`Try again`).
- **`scripts/smoke.cjs`**: unchanged. It waits for `[data-reader-ready]` / `[data-screen-ready]` on
  each route, and every old route still resolves.
- **Inventory verify steps only (no script checks these):** F020 reads `data-scroll-edge` on the
  band after scrolling Progress (or verses) by 200 px, not the reader's header colour; F024's `⌘K`
  kbd is inside the title capsule at 1440; F023's "Verse by verse layout" button keeps its name.
  Also: F006 "page turn scrolls to top" should
  read the reader's scroll container (`main.scrollTop`) rather than `window.scrollY`; F021's
  `[aria-label="Navigate"]` header menu is replaced by `nav[aria-label="Main"]`. "Next page" and
  "Previous page" stay the arrows' names.

---

## 5. Decisions for the CEO to scrutinise

1. **Three tabs, Sessions under Progress.** This is cleaner, but Sessions becomes one tap deeper
   (Progress → See all). The recent 5 on Progress cover most visits.
2. **Heatmap and By surah moved to Mistakes (Map view).** This breaks F228's literal order and
   moves `insights.cjs` assertions. Progress loses its most striking visual. The gain is that
   "where am I weak" lives in one place.
3. **The status line replaces toasts on the reader.** All reader feedback sits under the page
   (Undo, range, errors). This removes the toast over ayat at 1440, but it is a custom toast home:
   sonner on its own cannot do it.
4. **No tab bar on the phone while you recite.** The live pill takes the whole row and shows its
   scope in full; Progress and Mistakes are reachable through the title capsule's palette, and the
   tab bar returns on Finish. (Gate 1 item 4.)
5. **Desktop split views** on Mistakes (surah pane) and Session detail (list and detail, only when
   `?id` is set). These are new layouts to build and test.
6. **Copy changes, the complete list.** Visible labels that change: the phone pill shows "Start"
   (accessible name stays "Start recitation"); the settings sheet title "Reading settings" becomes
   "Settings" and the subtitle becomes a visually hidden description (the Aa button's name kept);
   "Delete session…" moves into a ⋯ menu; an unlabelled session's title placeholder shows its scope
   with a pencil instead of "Add a label"; the palette grammar chips; empty states gain a **Start
   recitation** button; the calendar range reads "Last N weeks · …"; the layout control loses its
   words (icons with the same accessible names). Everything else, including every toast text and every
   id and data attribute, is unchanged.
7. **Long status messages take the column.** Short messages sit between the chevrons; only F123
   and F127, which are rare, span the column for their 4 s / 12 s and wrap to two lines downward.
8. **One search door in the reader.** The title capsule is search at every width (with ⌘K on
   desktop); there is no separate reader Search button.
9. **Installed-PWA phone page is height-fit**, about 4% smaller than the width fit, so all bands fit
   without overlapping the ayat.
10. **The top band is static.** Hide-on-read was considered and cut. F020's border-on-scroll is
   kept on whichever container scrolls under chrome (Gate 1 item 1).

---

## 6. Wireframe index

The mushaf page and the Arabic in rows are crops of the baseline screenshots in
`wireframes/assets/`; the verse-by-verse screen is rendered from `public/data/page/50.json` in the
Uthmanic Hafs font. Everything else is grey boxes. They are light only: they show structure, not theme, so there is no dark set.
Each file is responsive: open it at 390 and 1440. Files:

| Screen | File |
|---|---|
| Reader idle | `reader.html` |
| Reader idle + popover undo / + range / + clear undo / + storage blocked (long) | `reader-idle-undo.html`, `reader-idle-range.html`, `reader-clear-undo.html`, `reader-storage-blocked.html` |
| Reader live / + undo / + range / + error / + new session (long) | `reader-session.html`, `reader-session-undo.html`, `reader-session-range.html`, `reader-session-error.html`, `reader-session-newsession.html` |
| Live marks sheet | `reader-live-marks.html` |
| Verse by verse (scrolled, scroll edge) | `reader-verses.html` |
| Reader loading / error | `reader-loading.html`, `reader-error.html` |
| Word popover | `word-popover.html` |
| Ayah sheet | `ayah-sheet.html` |
| Start recitation sheet | `start-session.html` |
| Session summary / trivial | `session-summary.html`, `session-summary-trivial.html` |
| Settings top / data | `settings.html`, `settings-data.html` |
| Jump palette empty / query | `jump-palette.html`, `jump-palette-query.html` |
| Progress / live / empty / scrolled (scroll edge) | `progress.html`, `progress-live.html`, `progress-empty.html`, `progress-scrolled.html` |
| Mistakes words / map / empty | `mistakes.html`, `mistakes-map.html`, `mistakes-empty.html` |
| Sessions / empty / detail | `sessions.html`, `sessions-empty.html`, `session-detail.html` |
| Confirm dialogs | `confirm-clear-marks.html`, `confirm-delete-session.html`, `confirm-import.html` |

Every screenshot is listed with its notes in `redesign-screens/wireframes/INDEX.md` (generated by
`build.cjs`).

Notes:
- `sessions.html` is drawn in the live state (to show the trailing "Continue recitation" capsule);
  `sessions-empty.html` and `session-detail.html` are idle.
- The `1024-1279` rule (pill drops into a bottom band, §3.1) is written but not wireframed: the
  checks run at 390, 768 and 1440 only.

---

## 7. Gate 1 response

The CEO vetoed Gate 1 with eight required changes (`redesign-screens/GATE1.md`). The approved parts
are untouched: three tabs, Sessions under Progress, the heatmap on `/mistakes?view=map`, the status
line, and the visible "Settings" title. Each item and what changed:

| # | Required change | What changed | Where |
|---|---|---|---|
| 1 | Restore F020 border-on-scroll | Kept and moved to the scroll container: tab screens, pushed views, the verse column and the phone mushaf under 740 px show a hairline plus material after 4 px of scroll (`data-scroll-edge`). Absent only where nothing scrolls. The F020 row now reads "moved to the scroll container". | §1.2, §3.1, §3.2, §3.10, §4 F020, §4.1; `progress-scrolled.html`, `reader-verses.html` |
| 2 | Calendar month and weekday labels (F223), true range | Month labels above the week columns, Mon/Wed/Fri at the left, and a range label for the weeks shown ("Last 20 weeks · 27 Jul – 10 Dec 2026" at 390; 30 and 53 weeks at 768 and 1440). | §3.10, §4 F223; `progress*.html` |
| 3 | Mistakes: one control row, Map as a toggle, juz markers, swatches | The Words / Map segmented row is gone. One row `[All · Recurring · 7 days][filter][map]`; Map is a trailing toggle that keeps `?view=map` and is pressed in the map view, where the row carries the unit `[Pages · Juz · Surahs]`. The first group header lands at y 181 at 390. The map has a juz marker on every row and a Fewer/More swatch legend. | §3.11, §3.12, §4 F226/F243; `mistakes.html`, `mistakes-map.html` |
| 4 | Phone live pill: no folded tab circle, no truncation | The circle is cut. While live the pill takes the whole row; Progress and Mistakes are in the title capsule's palette (Pages) and the tab bar returns on Finish. The scope shows in full ("Free recitation"), or is dropped, never cut. | §1.3, §3.1, §5 item 4; `reader-session*.html` |
| 5 | Status line: page turn must not vanish | Short capsules sit between the chevrons (`‹ [Marked ×2 · Undo] ›`); only the folio yields. F123 and F127 take the column width, wrap to two lines at most and grow downward into the band gap (y 692-744 at 390; the page ends at 690, the bottom row starts at 776). | §1.4, §1.5, §4 F033/F040/F123/F127; `reader-session-undo.html`, `reader-session-range.html`, `reader-session-newsession.html`, `reader-storage-blocked.html` |
| 6 | Calmer desktop reader | Arrow captions removed (accessible names kept). The layout control is two icon-only buttons with `aria-pressed`. Search is folded into the title capsule with the `⌘K` kbd inside; the trailing group is `[layout][Aa]`. | §1.2, §1.5, §3.1, §4 F023/F024/F040/F162; `reader*.html` |
| 7 | No void and no duplicate at 1440 | `/sessions` without `?id` shows the list alone, centred (max 720); the split opens only with `?id`. Progress keeps only the "See all ›" header link; the "See all sessions" button is cut. | §3.10, §3.13, §4 F260; `sessions.html`, `progress*.html` |
| 8 | Housekeeping | F025 is the trailing group everywhere (§2 fixed). F117's "opening the marks sheet dismisses the Marked capsule" restored in §1.4 and §4. F020 and F223 rows updated. `redesign-screens/wireframes/INDEX.md` added (generated). The settings subtitle is the sheet's visually hidden accessible description. | §1.4, §1.8, §2, §3.8, §4; `settings.html`, `settings-data.html`, `INDEX.md` |

All 36 wireframes were rebuilt and reshot at 390 and 1440 (and checked at 768): no chrome over
ayat, no horizontal overflow.

