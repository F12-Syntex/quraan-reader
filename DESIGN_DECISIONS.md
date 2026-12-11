# Design decisions — Apple glass overhaul

- **Reference:** owner asked for "Apple in general, glassmorphic" instead of one Mobbin app.
  We reference Apple's Liquid Glass-era language across several Apple apps on Mobbin.
- **CEO persona:** Steve Jobs (owner's choice).
- **Branch:** the skill asks for `redesign/<slug>-overhaul`; this session may only push to
  `claude/serene-bardeen-s7pvrv`, so the overhaul is committed there. The pre-redesign state is
  tagged `pre-redesign`.
- **frontend-design skill:** not installed in this environment; design agents rely on 21st.dev,
  Mobbin and this brief instead.

## Phase 2: design system

- **Accent:** the interaction tint is lapis blue (`#2b5bc8` light, `#82a8ff` dark). The old ink accent
  became `label`. Blue stays apart from the terracotta mistake colour for every common kind of colour
  blindness, so "selected" and "wrong" can never be confused. Tint is mapped to shadcn `--primary`,
  so existing primary buttons turn blue now.
- **Pinned hexes:** canvas (`#f7f3ea` / `#0b0b0c`) and ink (`#1f1b16` / `#ece8df`) are unchanged.
  The manifest, the `theme-color` tags, the settings smoke check and the Tajweed V4 palettes rely on them.
- **Paper is its own token** (`--paper`). It is opaque and never glass. Existing screens don't use
  `bg-paper` yet; Phase 3 moves the page onto it.
- **Mistake levels as tokens:** `--mistake-1..4` hold the same 14 / 24 / 32 / 40 % intensities the
  overlay always used, so the reader looks identical. `--mistake-text` (`#b03c22`) is added because
  `--mistake` on canvas is 4.31:1.
- **Type:** system stack (SF Pro, then Inter, then the platform font). No UI web font is downloaded.
  Apple's text-style names (`text-headline`, `text-footnote`, …). `cn()` is extended so these sizes
  don't fight colour classes in tailwind-merge.
- **Glass:** three materials (thin, regular, thick). Thin is for icons only. Edge refraction is
  Chromium desktop only, behind feature detection. No glass on glass. At most 3 blurred layers on a
  phone screen. Solid fallbacks for Reduce Transparency and for browsers without `backdrop-filter`.
- **Ambient field in CSS, not WebGL:** the Paper Shaders grain gradient (21st 17835) inspired it, but
  a CSS version (3 transform-drifting blooms and an SVG grain) costs almost nothing, needs no
  dependency, and pauses and stops cleanly. This phase mounts it only in `/showcase`. Phase 3 adds it
  under each screen's chrome, never under the page.
- **No new dependencies.** The 21st picks were rebuilt on our tokens (see COMPONENTS_21ST.md).
  Sheets stay on vaul.
- **`/showcase`:** a static route that the nav doesn't link to (`noindex`). `AppHeader` returns
  `null` there so the specimen shows the new chrome on its own. It never seeds data or fetches
  anything beyond the local page JSON and fonts.
- **Ownership:** from now on, only the UI and design-system agent edits `globals.css` tokens,
  `src/components/system/` and `src/components/ui/`.

## Gate 2 conditions and Phase 3: component library

- **Grain only on the field.** Glass is sheen plus the specular edge. The grain tile is gone from
  `glass-thin`, `glass` and `glass-thick` (GATE2 point 2).
- **Refraction cut.** `glass-refract`, `<GlassFilters/>` and the `data-glass-refraction` detection are
  deleted (GATE2 point 3). 47161 is marked as cut in COMPONENTS_21ST.md.
- **Idle Start is tinted.** `bg-tint-fill text-tint`, not the filled slab. Filled stays for the one
  confirming action in a sheet (Start in the start sheet, Save in the summary) (point 4).
- **Dark ambient: lapis and teal only.** The umber bloom is hidden in dark (point 5).
- **Contrast over real content decides the material** (point 6). Measured with
  `scripts/glass-contrast.cjs` over the reader page, Mistakes, Progress and Sessions with demo data:
  regular glass fails AA for secondary, tint and mistake text (as low as 3.36), thick passes. So the
  tab bar, session pill, mini pill, toasts and back capsule are thick by default. The light tint went
  from `#2b5bc8` to `#2956c0` and the light mistake text from `#b03c22` to `#a8391f`: the old values
  measured 4.52 and 4.41 on thick in the worst spot. Same hues, one step darker; every solid-surface
  pair improves. DESIGN_SYSTEM.md §7.1 has the table.
- **"Map" says Map.** `ToggleCircle` wraps itself in a tooltip of its label (on by default), so the
  grid glyph is named on desktop hover (point 5 of the second list).
- **"Start" never shrinks to ▶** (point 7). The idle pill has a 144 px floor and the Start button an
  88 px floor with its label always rendered; on narrow phones the tab bar items shrink first (to
  46 px). The showcase draws the phone row at real 390 geometry: tabs 188 + pill 178.
- **Component library before screens.** Phase 3 adds 15 component modules, about 40 exports (inventory in
  DESIGN_SYSTEM.md §9 and at the top of `/showcase`'s library section), each started from a 21st.dev
  component and rebuilt on Radix, vaul, cmdk and sonner, which are already dependencies. No packages
  were added. Screens are not rebuilt yet; that is Phase 4.
- **One adaptive sheet API.** `AdaptiveSheet` gives the phone bottom sheet, the desktop right
  inspector (non-modal, settings) and the desktop centred card (start, summary, ayah) behind one prop,
  so screens don't branch on width.
- **Calendar empty days use a fill, not `chart-1`.** In dark, `chart-1` (`#1d1d20`) is invisible on
  the surface. Levels 1–4 keep `chart-2..5`.
- **Showcase toasts use their own toaster** (`<GlassToaster id="showcase"/>` with `toasterId`), so
  they never double up with the app's current Sonner until Phase 4 swaps it.
- **Fills under tint text on glass are opaque** (`--lens-fill`, `--tint-fill-glass`, mixed with the
  thick solid). Measured on thick glass, the translucent lens and Start fills let the active tab
  label and "Start" drop to 3.91:1 over the page; opaque, they are 4.95 / 5.32 (light) and 5.48 /
  5.70 (dark) whatever scrolls behind.
- **Phone glass budget on tab screens:** header bar, tab bar and mini pill. A toast on a phone is
  solid thick, not a fourth blur.
- **Sheets take focus.** vaul leaves focus on the trigger by default; our sheets set `autoFocus`, so
  focus lands on the sheet's close circle (no keyboard pops up) and returns to the trigger on close.

## Gate 3 veto fixes

- **One sheet.** `GlassSheet` and `AdaptiveSheet` are merged into `Sheet` (`Sheet.tsx`). It has four
  forms: phone bottom sheet; and from 768 px a non-modal inspector, a centred card, or an anchored
  card. The anchored card is the live-marks card above the session pill (LAYOUT_PLAN §3.5). It is
  non-modal, so the page stays tappable while it is open, and outside clicks don't close it (Esc
  does). Finish sits in the header as `action`.
- **Real semantics where checks query them.** When `SegmentedControl` switches panels it renders
  tablist/tab with `aria-selected` and a matching tabpanel (`semantics="tabs"`). memorise.cjs finds
  the start sheet's Pages tab by role. Every segment keeps `data-option`; filter chips add
  `data-chip`.
- **The real controls are in the library:** `GlassCheckbox` (the delete dialog's "Also delete its
  mistakes", in a `body` slot on `ConfirmDialog`), `IconToggleGroup` (F023), `TitleCapsule`
  (F022/F024) and `EditableTitle` (F206).
- **Busy state.** `GlassButton` and `ListButtonRow` take `loading`: they keep the same width, show a
  spinner, set `aria-busy` and ignore taps. `ConfirmDialog pending` does the same for its action.
  This covers Export backup, Import → Merge (one transaction) and Keep my data safe. The button
  matrix has a busy column, and the Inputs card shows each of those three idle beside busy. The label
  is hidden with opacity, not visibility, so a busy button keeps its accessible name.
- **Activity ring cut.** The app has no daily goal, so the ring could only show invented data. The
  Progress hero is the current streak numeral with the longest streak beneath it (F222).
- **Specimens use only real copy, controls and data.** The invented reminder switch, "Delete all
  data", the pages/rate stats, the 30-day review list and the juz pushed view are gone. The start
  sheet tabs are Surah / Pages / Juz. The word popover leads with a full-width "Mark mistake". The
  empty state and delete dialog use the app's own copy. `ErrorState` no longer invents a default
  title.

## Phase 4 integration decisions (lead)
- Reader grid contract: B owns top band | main page frame | status row | bottom band. C supplies `ReaderStatusLine` and an in-flow `SessionBar`. The phone bottom row is `[PhoneTabBar][SessionBar]`; the tab bar hides at >=768 and during a live session.
- Toasts: the sonner toaster stays mounted everywhere. On the reader with no modal open, toasts sit inside the top band's height, so they never cover the paper, the status line or the pill. With a modal sheet or alert open they go top-centre over the scrim. Off the reader they sit at the bottom, above the bottom row. Memorise messages on the reader go to the status line only, except while a modal is open, when they go to sonner only. A message never shows in both places.
- TabHeader (A) handles `leading` (portalled to the band at >=768), `titleSlot` and `actions` at every width, so screens never build their own title rows.
- Arrow keys turn pages while non-modal sheets (anchored marks card) are open. Modal sheets still block them, per F041. The inspector keeps the baseline behaviour (it blocks).
- ConfirmDialog: buttons stack with the action on top below 640px (overrides LAYOUT_PLAN §3.15 "destructive last, inline from 768" at the implementers' request; DOM order stays Cancel then action). Dialogs opened from a menu return focus to the menu trigger.
- Heatmaps on /progress and /mistakes use the system CalendarGrid and PageMapGrid: one tab stop, roving arrows, tips on hover and focus. Juz and Surah tiles keep Tab order, because their columns change with width.

## Gate 4 round 1 fixes (lead)
- Quran text is never CSS-truncated anywhere: it wraps between whole words. insights.cjs asserts this on /mistakes and session detail.
- Session Pages: the tile shows a count; the full page list sits on a visible line of reader links below the tiles. This changes §3.14, and the summary dialog follows the same pattern. Session titles in lists wrap instead of truncating.
- PageMapGrid's marker column sizes to its widest label ("Juz 29·30"); `marker` is now a minimum, not the fixed 34/52 in §3.12.
- Inspector at >=1024: the page column, its margin arrows and the status line slide left into the space beside it. The inspector's max height is 100dvh − 168, so it ends above the pill (§3.4 said −96). When both arrows can't fit beside an open inspector (verses at 1100–1280, mushaf at 1024), they hide and the status-line chevrons turn the page.
- Flowing pages (verses, word by word, IndoPak, CSS tajweed) sit in a static rounded paper card, and the content scrolls inside it. No fade or mask over ayat. The scrollbar is hidden in framed pages. QPC glyph pages get the same card and cue whenever they overflow (final-gate amendment below).
- Phone palette: the results card is full width; only the field row narrows for the close circle.
- Word popover: two equal capsules in a 300 px card, plus a visible arrow pointing at the word at every width.
- Status line: one capsule. The newest message is in front. When the 8 s Clear-marks Undo and another message are both live, a +1 badge brings the other forward (keyboard focus follows), so both undos stay reachable for their full time (F143).

## Phase 5 polish decisions (lead)
- TabColumn (shell) is the single frame for every tab: mx-auto, md:px-8, lg:max-w-[1008px] lg:px-6. Title x is 16 / 32 / 32 / 240 at 390 / 768 / 1024 / 1440. TabHeader is its first child, above any split grid. Split grids sit inside it: Mistakes 300|1fr, Sessions 380|1fr. Non-split lists fill the 960 content box.
- SectionHeader (system) gives one style per level: 'section' is sentence case, title 3, semibold; 'group' is footnote, secondary, sentence case (grouped lists, menus, palette). Caps stays only for labels (the translation credit, the surah heading caption).
- The inspector form starts at 1024. Below it, settings and the ayah sheet are bottom sheets. All segmented rows in settings are stacked, in every form (this reverses "short segmented controls inline").
- Toasts sit top-centre while an inspector is open, shifting left just enough to clear it below about 1156 px.
- The page column slides with the smooth spring when an inspector opens, and jumps instantly under reduced motion.
- Framed flowing pages show a small chevron below the card rim (never inside the card) while there is more to scroll.
- Folio is 15 px medium; primary label colour in dark.
- Mistake heat ramp: the top steps are 55% and 85%, and the highest step is about 3.1:1 against empty in both themes. Heat cells use data-level, not data-m, so the reader overlay rule can't repaint them; CountBadge does the same.
- EmptyState is a card with an icon disc, balanced text and a filled Start recitation button.
- Finish lives only on the pill at >=768 (the live marks card doesn't repeat it). This reverses a Gate 3 line.
- The calendar's cell size and week count follow the card width.
- Session Pages tiles always read "Pages"; session rows have fixed date and count columns.
- At >=768, once the large title scrolls away, the band shows a compact title at its leading edge (after the back capsule), as in iPadOS 18 where the top tab bar holds the centre. The screen's actions move into the band's trailing area as icon-only circles. Below 1024 the tab pill goes icon-only while the band is compact, and long custom session labels may truncate in the band; they are never Quran text. Under reduced motion the hand-off is an instant cut.

## Validation decisions (Phase 5)
- **/showcase ships.** It is the design-system reference route the overhaul requires. It stays noindex and unlinked, and its horizontal overflow gets fixed.
- **Reduced motion:** motion is replaced by cross-fades of at most 120 ms, the way iOS's Reduce Motion does it. These are accepted. Anything longer, plus the ambient bloom drift, gets removed under `prefers-reduced-motion`.
- **Dead code:** unused shadcn files in src/components/ui and the orphaned ReaderError/PageSkeleton are deleted, so nothing of the old visual layer survives in the tree.
- **Keyboard reach:** words stay tab stops, because word marking by keyboard is a baseline feature. A "Skip to page controls" link is added at the start of the reader instead.
- **Focus return:** every sheet, palette and dialog returns focus to its opener on Esc or close. A dialog with no opener returns focus to the reader's main region, never to BODY.
- **Commit trailers:** subagent commits carry the trailer of the model that ran them. That is accepted.

## Final gate amendment: glyph page vertical fit
- From 1024 px wide at fontScale 1, the QPC glyph column's floor drops from 22rem to 17rem (`--glyph-floor`), so the height fit wins and the whole page, rim and folio included, is visible down to 1366x650 and 1024x768.
- Whether a page is framed now depends on whether it overflows, not on its script. Any glyph page that still has to scroll (375x667, 320x568, fontScale above 1) sits in the closed paper card with the "continues below" cue, the same as IndoPak. No page is ever cut square through Quran text at rest.
- Glyphs never shrink below a 17rem column (about 17 px text). Below that the page frames and scrolls.
- scripts/validate-vfit.cjs guards this across 11 viewports for Uthmani and Tajweed, plus the inspector-open case at 1024x768.

## Final gate round 2: horizontal fit
- **The document never scrolls sideways**, at any script, layout, width or fontScale, with the inspector open or closed. This is guarded by scripts/validate-hfit.cjs (687 states, including a real touch swipe at 1024 with IndoPak at 1.6).
- **Margin arrows give way:** from 1024 px, when the arrow lanes don't fit beside the page, the arrows hide and the status-line chevrons take over. This happens with or without the inspector open. The reader's chosen text size is never reduced to make room.
- **The inspector is truly non-modal:** a Radix `Dialog` with `modal={false}`. Before, vaul silently made it modal, which locked the page while settings was open. Now the page stays live beside it: words, chevrons and wheel scrolling all work. Esc or the close button dismisses it, and arrow keys stay reserved while it is open.
- **Columns beside the inspector** are capped to the space left of it, with 24 px of air on both sides.
- **The "continues below" cue** uses label-secondary, at least 5.4:1 in both themes.
