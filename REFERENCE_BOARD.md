# Reference board (Scout: Research/UX)

Inputs: REDESIGN_BRIEF.md, README.md, the hifz-reader design spec. Sources: Mobbin (ios + web, same task intent every call), 21st.dev catalog, web search (Apple HIG, WWDC25, CSS Liquid Glass write-ups).
Mobbin links are canonical screen links (`https://mobbin.com/screens/<id>`). 21st items were judged from thumbnails and metadata only; no code was fetched, so licences and internals are unchecked.

## 1. Per screen type

### 1.1 Reading view (mushaf page and verse-by-verse)
References
- Apple Books reader, chrome-free page, page count and a small control at the bottom: https://mobbin.com/screens/85456030-39bd-46df-ae9a-5150b5ae8a17 and https://mobbin.com/screens/535e2c32-e793-4670-b87c-586afde71c48
- Apple Books floating tab pill plus a detached circular search button: https://mobbin.com/screens/68920dda-fcb5-42f4-8bdf-e7ae411c821b
- Apple Music mini player floating above the tab bar (model for the session control): https://mobbin.com/screens/f5f0bcaa-68ca-4e17-a463-5d840e90c1b5 and https://mobbin.com/screens/f090ae7c-0fc2-49a9-9b83-28a416f4c5ea
- Apple Fitness lock-screen live timer (running session at a glance): https://mobbin.com/screens/e62de56f-10a9-4212-80fc-69dd96ca3887
- Apple Photos Markup, a glass sheet that floats over content, inset from the screen edges, with its own segmented control: https://mobbin.com/screens/efb9e714-f2a1-4e4f-8129-18f942729576 and https://mobbin.com/screens/e751c09d-a294-42c2-a76f-e51e4267d491

Take
- The page is the hero. Chrome is two circular glass buttons at the top corners and a thin footer, and it hides while reading. Tap the margin to bring it back.
- A single floating glass pill for the session: idle shows "Start recitation"; live shows timer, mark count, Undo, End. Expanding it opens the marks list as a sheet.
- Word and ayah popovers are small glass cards anchored to the word, with a pointer. Ayah and translation use an inset glass sheet.

Avoid
- Glass over ayat. Use an opaque paper surface for the text area; put glass only on the gutters, bars and popovers.
- Page-turn skeuomorphism. Slide plus fade is enough.
- Books' sepia/serif theming. Keep our own paper tones.

### 1.2 Settings sheet
References
- Apple Fitness Account sheet, grouped inset rounded cards on dark, circular close button, centered title: https://mobbin.com/screens/c6b8a397-bf04-48e4-b3f3-63cd327f950b
- Units of Measure, single-select groups with a trailing checkmark and small caps section headers: https://mobbin.com/screens/f618bfa8-e996-4cb6-b7b8-f138e29963b1
- Apple Photos profile sheet, toggles with footnotes under each group: https://mobbin.com/screens/fc5fdb71-30ed-46f1-873d-9a381d89e87a
- stoic. "your data" (large rounded title, caps section labels, toggles): https://mobbin.com/screens/93bfce51-edf4-4ec2-9155-dccc2211d2da

Take
- Group by intent: Script, Layout, Mistake overlay (Full/Subtle/Off), Text size, Theme, Data (backup). Use inset rounded cards, one row = one decision, footnote under groups that need explaining.
- Choice of 2 to 4 values is a segmented control; longer lists are a checkmark list.

Avoid
- A flat stack of controls with no grouping, or sliders without a live preview line.

### 1.3 Jump palette (Cmd/Ctrl+K)
References
- Dovetail, search overlay with result list and preview pane, key hints in the footer: https://mobbin.com/screens/2063cf39-0f28-4f52-8856-b7c01edaf704
- Tines, grouped "Go to" list with Navigate/Select/Close hints: https://mobbin.com/screens/4dfb85c6-2603-4587-aa3b-ae572baea5dd
- Expensify, recent searches shown before typing: https://mobbin.com/screens/0d20e4b6-d931-4a03-87d7-0a49792b5960
- Apple Notes search, the bar sits at the bottom with a detached close button, results in "Top Hits" groups: https://mobbin.com/screens/6803ba2d-cae1-4972-b257-eace657606e0 and https://mobbin.com/screens/76394832-d69d-497e-b007-13c6f0e7cfc3

Take
- Desktop: centered glass panel, about 560px wide, input on top, groups (Recent, Pages, Surahs, Juz), footer with key hints. Phone: bottom-anchored search field with a detached X, results above it (thumb reach).
- Empty state shows recents and examples (`2:255`, `p50`, `yaseen`, `amma`) so the query grammar is discoverable.

Avoid
- A preview pane (no value here), heavy dimming that hides the page.

### 1.4 Progress dashboard (stats, calendar heatmap, 604-cell map, surah list)
References
- Apple Fitness Summary, one hero ring with small stat pairs beneath and big round-cornered cards: https://mobbin.com/screens/efde5767-3eb5-492d-b6a1-427e93f0dfc9 and https://mobbin.com/screens/fcd6e073-c5ca-45cc-8675-76df62ea711e
- Apple Fitness week strip of small rings (model for a streak row): https://mobbin.com/screens/ef801eab-0b55-4042-8763-0f980714b094
- Apple Fitness Trends card (label, value, colour key): https://mobbin.com/screens/e387ab82-7659-44c6-a48b-62c201d4996c
- Apple Health, D/W/M/6M/Y segmented range over a chart: https://mobbin.com/screens/f6471b67-8921-4d71-826b-476849a1ec61
- Cursor profile, current/longest streak above a dot-grid year: https://mobbin.com/screens/edb1e129-1f3c-4891-92dc-035e0b669b72
- BitePal streak calendar, a streak shown as a joined pill across days: https://mobbin.com/screens/c6961180-60fb-450b-88af-27755cdfd567
- Atoms streak card (big number, one sentence): https://mobbin.com/screens/e6fa2cbb-f7d3-4fbc-976e-ff0dd87b2f70

Take
- Top: one hero (current streak or today's recitation) as a ring or big numeral, then 3 small stats. Under it a segmented control: Calendar | Pages | Juz | Surahs. The heatmap is the content; the surah list is a grouped inset list under it.
- Heatmap cells are rounded squares, intensity by 4 to 5 steps of one hue. Tapping a cell opens a half sheet (not navigation) with a "Go to" action.

Avoid
- Fitness red/green/blue ring colours, flames and badges (not in the product's calm tone), per-card shadows that fight the page.

### 1.5 Mistakes list (filters and grouped rows)
References
- Apple Notes list, large title with a count subtitle, rows in one rounded card grouped under date headers, bottom search plus compose: https://mobbin.com/screens/fc30f48f-5db0-4805-abc2-0cc575be0dcb and https://mobbin.com/screens/e69c8a0e-b8a4-4aac-879b-0d821e8b2426
- Apple Notes Folders, rows with trailing counts and a chevron: https://mobbin.com/screens/6803ba2d-cae1-4972-b257-eace657606e0
- Apple Music, list rows with leading art and trailing "more": https://mobbin.com/screens/f16650b2-d584-4420-803b-b3df68385ec3
- 5 Minute Journal entries, date chip on the left of each row, list/grid toggle: https://mobbin.com/screens/8d0645f6-10b7-4e0a-ad3f-c0df0b9b6e42

Take
- Large title "Mistakes" with a count, a pinned segmented/filter strip (All, Recurring, 7 days) plus surah/juz pickers in a menu. Group by surah with sticky glass section headers. Row = Arabic word (QPC glyph font, large), reference `2:255:3`, a ×N chip and "last missed" in secondary text, chevron.
- Swipe or a context menu for "Go to word".

Avoid
- Tables with many columns, dense chip rows that wrap to three lines on a phone.

### 1.6 Session history list and session detail
References
- Apple Health Cycle Detail, a detail page with a header summary and a timeline grid: https://mobbin.com/screens/fd0a3f92-31e3-4505-81eb-45d10b28013d
- How We Feel week log, days as rows, marks as small discs on the right, W/M segmented control: https://mobbin.com/screens/d6bcfb19-d452-4cba-a684-af0d92de9387
- WHOOP "Your cycles", compact card with dotted day strips: https://mobbin.com/screens/ee9121d1-a2a1-4814-afb0-4f1793eb6242
- Apple Fitness Stack sheet, summary list with one pinned primary button ("Let's Go"): https://mobbin.com/screens/1c8828ad-d18f-4269-9338-2caab1360a4e

Take
- List grouped by month. Row: range label, date, duration, mark count, and a mini dot-strip of marks. Detail: summary header (range, time, marks), the marks list, and two actions: "Recite again" (primary, pinned) and "Continue" (when live).

Avoid
- Hiding "Recite again" in a menu; treating a live session like a finished one.

### 1.7 Backup export / import
References
- Structured Backup (card with toggle, "Backup now", list of past backups): https://mobbin.com/screens/9312fdbc-2a51-4cb0-a765-ccab52f6b040
- Muse Data controls (rows with chevrons, destructive action in red with a footnote): https://mobbin.com/screens/a3996e8b-f0fa-4320-8beb-56b7b4da5ccb
- stoic. Import & Export row: https://mobbin.com/screens/93bfce51-edf4-4ec2-9155-dccc2211d2da

Take
- A "Data" group in Settings with two rows: Export JSON, Import JSON (merge). Footnote states that imports merge and nothing is overwritten. After import, a result toast ("Added 12 sessions, 340 marks").

Avoid
- A separate screen for two buttons.

### 1.8 App navigation
References
- Apple Books and Music: a floating glass tab pill with the selected item in a lighter capsule, plus a detached circular search/action: https://mobbin.com/screens/68920dda-fcb5-42f4-8bdf-e7ae411c821b, https://mobbin.com/screens/f5f0bcaa-68ca-4e17-a463-5d840e90c1b5
- Apple Fitness three-item floating tab: https://mobbin.com/screens/efde5767-3eb5-492d-b6a1-427e93f0dfc9
- Apple Health two tabs and a detached search: https://mobbin.com/screens/f3fcb013-2d89-4968-8d17-96e1066f54bf
- Apple Photos Albums, top segmented control with back and "+"/more circles: https://mobbin.com/screens/fa1edb47-4986-41b3-936e-b13f3281065d

Take
- Replace hamburger plus top bar. Phone: floating glass tab pill with 4 items (Read, Progress, Mistakes, Sessions) and a detached circular Search (opens the palette). Settings and Backup move to a circular avatar/gear button in the large-title header. Laptop: same destinations as a slim left glass rail or a centered floating pill; Cmd+K stays.
- In the reader the tab pill minimises (icon-only or hidden) while scrolling or in a live session; the session pill takes its slot.

Avoid
- More than 5 tabs; a hamburger as the only route to primary screens.

## 2. UX improvements (no feature removed)

Hierarchy
- One primary action per screen: Read = Start recitation (becomes the live session pill); Progress = continue where you stopped; Mistakes = Go to word; Sessions = Recite again.
- Large titles collapse into a compact glass bar on scroll (Notes, Journal pattern). Secondary actions live in circular glass buttons top right.
- Reader chrome is invisible by default; mistakes tint is the only colour on the page.

Navigation
- Tabs for the four lists, search for the palette, header button for Settings/Backup. This turns a hamburger menu into permanently visible destinations, and every route stays reachable.
- Heatmap cells, mistake rows and session rows all deep-link into the reader with the same transition and a "back to where you were" affordance.
- Keep all keyboard shortcuts; show hints in the palette footer and in a tooltip on glass buttons.

Primary actions
- Marking stays one tap. Make the Undo toast a glass pill next to the session pill, with a countdown ring (see 21st 29941, 22221 family) and auto-dismiss at about 4 s.
- Range marking: show a small "Select end word" glass hint when a start is set, with a Cancel.
- End session lands on a summary sheet with Discard (if empty) and Done.

Other
- Settings: live preview of text size and tint level at the top of the sheet.
- Empty states: one sentence plus one action each (e.g. "No mistakes yet. Start a recitation").

## 3. 21st.dev candidates

"from" and "used" are as reported by the search tool. Code not fetched.

| Need | id: name | URL | Why | from / used |
|---|---|---|---|---|
| Glass tab bar | 47128: Liquid Glass Tab Bar | https://21st.dev/@floodesign/components/liquid-glass-tab-bar | Dark pill with a lifted glass lens on the active tab; closest to the Tahoe look | individual / 0 installs, 106 this month |
| Glass tab bar | 47161: Liquid Glass Tab Bar | https://21st.dev/@pedro21062014/components/liquid-glass-tab-bar | Hold or drag across tabs to move the lens; 5 labelled tabs, dark and light | individual / 49 this month |
| Floating bar | 44972: Liquid Glass Notched Dock | https://21st.dev/@automateflows/components/liquid-glass-notched-dock | Floating pill with a raised active bubble, matches Books/Music | individual / 30 this month |
| Glass primitive | 2882: Liquid Glass | https://21st.dev/@suraj-xd/components/liquid-glass | Most installed generic glass surface (1038); a base for panels | individual / 1038 installs |
| Glass button | 12460: Apple Tahoe Liquid Glass Button | https://21st.dev/@jahed/components/apple-tahoe-liquid-glass-button | Explicit Tahoe styling with moderate use | Moderato / 74 installs |
| Glass button | 3166: Liquid Glass Button | https://21st.dev/@designali-in/components/liquid-glass-button | 2943 installs, simple translucent pill | individual / 2943 installs |
| Glass toggle | 43112: Liquid Glass Toggle | https://21st.dev/@gughigug/components/liquid-glass-toggle | Switch with glass knob | Nimbus UI / 5 installs |
| Sheet/drawer | 52390: Drawer essentials (glass variant) | https://21st.dev/@ai2/components/ai2-drawer-styled | Translucent drawer with grab handle and spring | individual / 0 installs (new) |
| Sheet/drawer | 19360: Magnetic Drawer | https://21st.dev/@animbits/components/specials-magnetic-drawer | Snap points with spring; good for half/full sheets | animbits.dev / 11 installs |
| Sheet/drawer | 31360: Drawer | https://21st.dev/@wensity/components/drawer | Drag handle, velocity dismiss, spring settle; most used | individual / 129 installs |
| Sheet/drawer | 11442: Drawer (coss) | https://21st.dev/@coss.com/components/drawer | Nested drawers, built on a maintained library | coss / 83 installs |
| Segmented | 34762: Segmented Control | https://21st.dev/@halaska-studio/components/segmented-control | iOS look, sliding thumb, 65 installs | github import / 65 installs |
| Segmented | 46708: Segmented Control | https://21st.dev/@pmalay694/components/segmented-control | Day/Week/Month/Year pill, ideal for heatmap tabs | individual / 4 installs |
| Command palette | 2075: Command Palette | https://21st.dev/@rafa-porto/components/command-palette | Most installed (161) | individual / 161 installs |
| Command palette | 33510: Command Menu | https://21st.dev/@uvain/components/command-menu-palette | Grouped list with shortcuts and footer hints | Liro UI / 60 installs |
| Toast | 29941: Undo Pill | https://21st.dev/@arihantcodes_1f7b8c4d/components/undo-pill | Dark pill, countdown ring, Undo; exactly our mark-undo | spectrumhq import / 17 installs |
| Toast | 3977: Toast (Geist) | https://21st.dev/@shugar/components/toast | Stacked toasts with undo action | Geist / 191 installs |
| Popover | 32339: Liquid Glass Hover Card | https://21st.dev/@obaidqatan/components/liquid-glass-hover-card | Glass popover for word meaning | github import / 4 installs |
| Popover | 23548: Popover | https://21st.dev/@ddoemonn/components/popover | Plain animated popover to wrap in our glass | github import / 16 installs |
| Floating toolbar | 39294: AI Floating Toolbar | https://21st.dev/@su2491251/components/ai-floating-toolbar | Pill toolbar with an inline success state; model for the session pill | amicro / 1 install |
| Progress ring | 3223: Apple Activity Ring | https://21st.dev/@kokonutd/components/apple-activity-ring | Directly Apple Fitness rings, animated | Kokonut UI / 59 installs |
| Stat card | 49902: Revenue Ring Card | https://21st.dev/@noahgdev/components/dashboardcn-revenue-ring-card | Hero ring plus legend plus action in one card | individual / 0 installs |
| Calendar heatmap | 35054: Activity Heatmap | https://21st.dev/@kuratlielia/components/activity-heatmap | Streak line plus Calendar/Weekdays/Months tabs, rounded cells | github import / 13 installs |
| Calendar heatmap | 29361: Heat Calendar | https://21st.dev/@starc007/components/heat-calendar | Clean year grid, 37 installs | beui.dev / 37 installs |
| Calendar heatmap | 36571: Activity Heatmap Calendar | https://21st.dev/@dhxwhy/components/activity-heatmap | Streak counts in the header | individual / 16 installs |
| Settings rows | 30553: Preferences Card | https://21st.dev/@ssychui/components/preferences-card | Icon-tile rows with descriptions; adapt to inset groups | ssych ui / 5 installs |
| Switch | 34783: Switch (spring) | https://21st.dev/@halaska-studio/components/switch | Spring switch, iOS proportions | github import / 9 installs |
| Slider | 305: Slider (Origin UI) | https://21st.dev/@originui/components/slider | Radix-based, accessible, 829 installs | Origin UI / 829 installs |
| Gradient / grain | 17835: Grain Gradient | https://21st.dev/@paper-design/components/grain-gradient | Paper Shaders: GPU grain gradient, matches the ambient layer idea | Default Registry / 23 installs |
| Gradient / grain | 37627: Grainy Mesh Gradient Background | https://21st.dev/@kedhareswer/components/meridian-mist | Soft mesh plus grain, calm | individual / 2 installs |
| Gradient | 18017: Mesh Gradient Background | https://21st.dev/@uilayout.contact/components/mesh-gradient-background2 | Animated CSS mesh, no WebGL | github import / 6 installs |
| Large title | 23562: Sticky Header | https://21st.dev/@ddoemonn/components/sticky-header | Shrinks on scroll; base for large-title collapse | github import / 18 installs |
| Large title | 23532: Hide On Scroll | https://21st.dev/@ddoemonn/components/hide-on-scroll | Hides chrome while reading, returns on scroll up | github import / 12 installs |
| Page transition | 24523: Shared layout animation | https://21st.dev/@motiondotdev/components/motion-shared-layout-animation | Motion layout IDs, for heatmap cell to reader and tab lens | motion.dev / 4 installs |
| Page transition | 29262: Page Transition | https://21st.dev/@su2491251/components/page-transition | Route transition wrapper | amicro / 12 installs |

Gaps: no strong grouped-inset-list (iOS Settings) component, no true large-title header. Build both on shadcn primitives. For a popover and for list rows, use Radix primitives with our glass tokens.

Strongest picks for build: 47128, 47161, 31360, 19360, 34762, 29941, 17835, 3223 (and 35054 for the heatmap).

## 4. Glass and material recipes

Sources: CSS write-ups (ekino Medium, LogRocket, DEV "6 ways", Frontend Masters) and Apple's HIG and WWDC25 guidance. Values are starting points to tune by screenshot, not Apple constants.

Tokens (light / dark)
- Regular glass (bars, pills, popovers): `background: rgb(255 255 255 / .55)` light, `rgb(28 28 30 / .55)` dark; `backdrop-filter: blur(24px) saturate(180%)`; 
- Thick glass (sheets, palette): background alpha .72 to .8, `blur(40px) saturate(160%)`. Content behind sheets is dimmed with `rgb(0 0 0 / .25)`.
- Clear/small controls (circular buttons): alpha .35, `blur(12px) saturate(170%)`.
- Specular edge: `box-shadow: inset 0 1px 0 rgb(255 255 255 / .6), inset 0 0 0 1px rgb(255 255 255 / .18)` light; dark uses `/ .22` and `/ .08`. Add a faint bottom edge `inset 0 -1px 0 rgb(0 0 0 / .06)`.
- Shadow stack (floating): `0 1px 2px rgb(0 0 0 / .06), 0 8px 24px rgb(0 0 0 / .10), 0 24px 48px rgb(0 0 0 / .08)`; dark: raise alpha to .25/.35/.35.
- Radii (continuous): pill = 9999px; cards 20 to 28px; sheets 28 to 36px top; nested radius = outer minus padding. `corner-shape: squircle` where supported, else plain radius.
- Refraction (optional, Chromium only): SVG `feDisplacementMap` (scale about 20 to 30) referenced by `backdrop-filter: url(#id)`, guarded with `@supports`; Safari/Firefox fall back to blur+saturate. Mount the SVG before first paint to avoid a transparent flash. Use only on the tab pill and the live session pill.
- Grain: tiled 128 to 256px noise PNG/SVG feTurbulence at opacity .03 to .06 (light) / .05 to .08 (dark), `mix-blend-mode: overlay`, fixed behind content. Also layer it faintly (opacity .04) on glass to avoid banding.
- Ambient layer: 2 to 3 large blurred radial gradients (blur 80 to 120px, opacity .25 to .4) drifting over 40 to 90 s; static when `prefers-reduced-motion`. Paper Shaders Grain Gradient (21st 17835) is the WebGL option; CSS version is the default for phones.
- Paper (reading surface): opaque, e.g. `#FBF8F1` light, `#17171A` dark; Arabic text at 15:1 or better; never blurred.
- Accessibility fallbacks: `@media (prefers-reduced-transparency: reduce)` replaces glass with solid `--surface-elevated` and keeps the border; `@media (prefers-contrast: more)` raises borders and text.

Apple guidance worth following
- Tab bar floats over content; minimise on scroll; prefer a monochrome tab bar over busy content ([HIG tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars.md)).
- On iOS 26 partial-height sheets are inset with a glass background; remove custom sheet backgrounds ([WWDC25 323](https://developer.apple.com/videos/play/wwdc2025/323/)).
- Do not stack glass on glass and limit it to key functional elements ([Adopting Liquid Glass](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass.md)).

Typography
- System stack `-apple-system, "SF Pro", Inter, system-ui` for UI; Arabic always the QPC / IndoPak fonts. Large title 34/41 semibold, title 22/28, body 17/24, footnote 13/18, caption 12/16. Tracking about -0.01em on large titles. Tabular numerals for counts and timers.

## 5. Motion notes

- Default spring: SwiftUI `.smooth` (duration .5, bounce 0), `.snappy` (.5, bounce .15), `.bouncy` (.5, bounce .3). SwiftUI's `default` is a spring with response .55 and damping 1.0 ([Apple Spring docs](https://developer.apple.com/documentation/swiftui/spring.md)). I did not verify the preset numbers on a primary page; they are from memory.
- Motion/Framer equivalents: `{type:"spring", duration:.45, bounce:0}` for layout and tabs; `{type:"spring", duration:.4, bounce:.15}` for sheets and pills; `bounce:.3` only for success pulses.
- Sheets: drag with rubber-banding, snap at about 45% and 92% height, dismiss on velocity above about 500 px/s; backdrop fades over 250 ms.
- Tab lens: shared layout (layoutId) pill that slides under the tab; press scales to .96 then settles.
- Popovers: scale from .92 plus fade, origin at the anchor, 160 to 200 ms; exit 120 ms.
- Large title collapse: interpolate size and opacity over the first 60 to 80 px of scroll; the compact bar fades its blur in at the same time.
- Heatmap to reader: shared-element expand of the cell to the page (or a simple 220 ms cross-fade on phones).
- Toasts: slide up 12 px plus fade; countdown ring 4 s.
- Reduced motion: remove ambient drift, replace springs with 120 ms fades, no parallax. Never animate mistake tints.
- Haptics are not available (web); use scale feedback on press (.96, 80 ms).

## 6. Risks

1. Glass over Arabic text. Blur plus a moving background changes the perceived contrast of thin QPC glyphs and tajweed colours. Rule: the paper surface is opaque; glass only on chrome, and chrome never overlaps the text area when idle. Popovers over the page get thick glass (alpha .8+) or a solid fallback. The ambient layer sits behind the paper, not through it.
2. Contrast on glass. Text on translucent surfaces varies with what is behind it. Check AA (4.5:1) on both extremes of the backdrop in both themes; use thick glass plus a text-shadow-free solid tint for labels; icons-only controls need 3:1. Honour `prefers-reduced-transparency` and `prefers-contrast`. Mistake tints must keep their three intensity levels distinguishable on both paper themes.
3. Performance of backdrop-filter on phones. Large blur radii on full-width layers cost GPU fill rate and battery, and scrolling a page of 15 lines of font glyphs under a blurred bar can drop frames on low-end Android. Mitigations: at most 3 glass layers on screen; blur 12 to 24px, not 40+ except for sheets; avoid animating blur values; promote layers with `will-change: transform` only while moving; no SVG displacement on phones; WebGL shader only when `prefers-reduced-motion` is off, the page is visible and the device is not low-power (CSS gradient fallback otherwise). Test on a 4 to 6 year old phone.
4. Firefox and Safari differences. SVG backdrop refraction is effectively Chromium only; keep a plain blur fallback.
5. Font loading. Per-page font loading already hides text until ready; transitions that animate the page must not reveal fallback glyphs.
6. PWA/offline. Shader and noise assets must be bundled or generated inline; no network fetches.
7. 21st components are mostly demos by individual authors with low install counts for the newest glass pieces: expect to rewrite internals with Radix for keyboard and focus behaviour.
