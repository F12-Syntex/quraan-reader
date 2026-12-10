# 21st.dev components

The 21st.dev picks behind the Phase 2 design system and the Phase 3 component library. Each one was fetched with `get_component` and
then rebuilt on our tokens: structure and behaviour came across, the visual style did not. None of
them is a dependency, and no package was added. The licence notes are kept in each file's header.

| # | Component | URL | Where used | What we took | Changes |
|---|---|---|---|---|---|
| 47128 | Liquid glass tab bar (floodesign) | https://21st.dev/@floodesign/components/liquid-glass-tab-bar | `src/components/system/TabBar.tsx` | Capsule bar with a lens that moves to the active tab | `nav` of links/buttons with `aria-current` instead of divs. The lens is measured and springs on `--ease-spring-snappy`. Phone and desktop forms. Our glass recipe, not theirs |
| 47161 | Liquid glass tab bar (pedro21062014) | https://21st.dev/@pedro21062014/components/liquid-glass-tab-bar | ~~`GlassFilters.tsx`~~, nothing now | The SVG displacement "liquid" edge idea | **Cut at Gate 2.** The refraction edge showed only over the showcase stripes, ran on Chromium desktop only (so the bar looked different per browser) and cost an SVG filter on the two always-on surfaces. `GlassFilters.tsx` and `glass-refract` are deleted; the specular edge says "glass" on its own |
| 17835 | Grain gradient (Paper Shaders, Apache-2.0) | https://21st.dev/@paper-design/components/grain-gradient | `src/components/system/AmbientField.tsx`, `.ambient-*` in `globals.css` | The look of soft colour fields under grain | Rebuilt in CSS (3 radial blooms drifting by transform, plus an SVG noise tile) instead of a WebGL shader. Paused when hidden, static under reduced motion |
| 34762 | Segmented control (halaska-studio, MIT) | https://21st.dev/@halaska-studio/components/segmented-control | `src/components/system/SegmentedControl.tsx` | Track with a sliding thumb | Typed generic radiogroup with arrow, Home and End keys. The thumb is measured and moves on `--ease-spring-smooth`, with no slide on first paint. Equal-width segments |
| 29941 | Undo pill (arihantcodes) | https://21st.dev/@arihantcodes_1f7b8c4d/components/undo-pill | `src/components/system/StatusLine.tsx` (`StatusCapsule`) | Message, then an Undo button whose countdown ring drains | The capsule lives in the status line under the page, not as a toast. The ring is CSS (`.countdown-ring`) and holds still under reduced motion. Adds error tone and two-line long mode |
| 31360 | Drawer (wensity) | https://21st.dev/@wensity/components/drawer | `src/components/system/Sheet.tsx` (`Sheet`, `SheetSurface`) | Inset floating sheet: grabber, title, close circle | Built on vaul (already a dependency) instead of Base UI. Thick glass, 34 px continuous corner, inset 8 px, scrim, `Drawer.Title` and `Drawer.Description`. Gate 3 merged the Phase 2 `GlassSheet` and the Phase 3 `AdaptiveSheet` into this one `Sheet` with four forms (see the Phase 3 table) |


### Phase 3: component library

All in `src/components/system/`, exported from `index.ts`, shown in `/showcase`. "Where used" names
the screens the Phase 4 rebuilds will put them on (LAYOUT_PLAN.md, wireframes/INDEX.md).

| # | Component | URL | File | Where used | What we took | Changes |
|---|---|---|---|---|---|---|
| 23562 | Sticky Header (ddoemonn) | https://21st.dev/@ddoemonn/components/sticky-header | `LargeTitle.tsx` | Progress, Mistakes, pushed views (juz, page) | A header that changes once the page scrolls | Becomes the iOS large title: 34 pt title in content condenses into a 44 pt sticky bar (IntersectionObserver); `glass-bar` only when content is under it; `BackCapsule` as a real link |
| 30553 | Preferences Card (ssychui) | https://21st.dev/@ssychui/components/preferences-card | `GroupedList.tsx` | Settings, Progress lists, Mistakes word rows, session list | Grouped rows with icon tiles, values and controls | Inset grouped list: 44 pt rows, hairlines inset to the text column, header/footer, link/button/static rows, destructive rows, `MeterBar` |
| 34781 | Switch (halaska-studio) | https://21st.dev/@halaska-studio/components/switch | `Controls.tsx` (`GlassSwitch`) | Settings | Pill switch with a sliding thumb | On Radix Switch, 51×31, tint when on, thumb on `--ease-spring-snappy` |
| 34777 | Slider (halaska-studio) | https://21st.dev/@halaska-studio/components/slider | `Controls.tsx` (`GlassSlider`) | Settings (Arabic size) | Thin track with a large thumb | On Radix Slider, 4 px track, 28 px white thumb with float shadow |
| 16260 | HeroUI Search Field | https://21st.dev/@hero_ui/components/heroui-search-field | `Fields.tsx` | Mistakes search, start sheet range, palette | Search icon, input, clear button | Filled shell on `fill-tertiary`, capsule or field shape; `TextField`/`NumberField` share it with hint and `aria-invalid` error |
| 6579 | Stat Card (beratberkayg) | https://21st.dev/@beratberkayg/components/stat-card | `Stats.tsx` (`HeroStat`, `StatTile`) | Progress hero and tiles, session summary | Label, big number, unit | Decoration and trend arrows dropped; numbers on the type scale with `tabular-nums`; tile can be a link |
| 35054 | Activity Heatmap (kuratlielia) | https://21st.dev/@kuratlielia/components/activity-heatmap | `HeatmapShells.tsx` (`CalendarGrid`, `PageMapGrid`, `Legend`) | Progress calendar, Mistakes map | Weeks as columns, month labels, weekday labels, Less/More legend | Shells without the rolling numbers, wave reveal and gliding tooltip; ink ramp for the calendar, mistake scale and juz marker column for the map; cells are links |
| 32339 | Liquid Glass Hover Card (obaidqatan) | https://21st.dev/@obaidqatan/components/liquid-glass-hover-card | `Popover.tsx` | Word popover on the reader | Glass card anchored to a trigger | On Radix Popover (tap, not hover), thick glass, arrow, collision-aware, reflection blob dropped |
| 2075 | Command Palette (rafa-porto) | https://21st.dev/@rafa-porto/components/command-palette | `Palette.tsx` | Jump palette (⌘K) | cmdk in a modal: search row, grouped items with icons and hints, key-hint footer | Thick-glass card; centred 560 at 18vh on desktop; bottom with the field last and a detached close circle on phones; Raycast sidebar and action bar dropped |
| 207 | Tooltip (Origin UI) | https://21st.dev/@originui/components/tooltip | `Tooltip.tsx` (`Tip`), `ToggleCircle.tsx`, `FilterRow.tsx` | Map toggle ("Map", Gate 2 point 5), icon circles | Radix tooltip with delay and offset | Small thick-glass capsule, no arrow, 400 ms delay |
| 389 | Dropdown Menu (Origin UI) | https://21st.dev/@originui/components/dropdown-menu | `Menu.tsx` | Mistakes sort and filter, row actions | Radix menu with labels, radio items, separators | Thick-glass context menu, 44 pt rows, leading checkmark, destructive item |
| 43620 | Chip (alexander-rukin) | https://21st.dev/@alexander-rukin/components/chip | `FilterRow.tsx` (`Chip`, `FilterToken`, `FilterCircle`) | Mistakes control row, palette grammar chips | Removable chip and pressed chip | Capsules on our fills; filter circle with an active-count badge; tokens with a remove button |
| 27575 | Empty State (wensity) | https://21st.dev/@wensity/components/empty-state | `States.tsx` (`EmptyState`, `ErrorState`) | Every list screen, import errors | Icon tile, title, message, one action | Centred, calm, one action; error tone with `role="alert"` |
| 24972 | Skeleton shimmer (motiondotdev) | https://21st.dev/@motiondotdev/components/motion-skeleton-shimmer | `States.tsx` (`Skeleton`, `LoadingState`), `.skeleton` in `globals.css` | Loading lists and stats | Shimmer sweep over placeholder bars | CSS only (no motion package); still under reduced motion; announces once via `role="status"` |
| 27363 | Sonner Toast (isaiahbjork) | https://21st.dev/@isaiahbjork/components/primitive-sonner | `Toaster.tsx` (`GlassToaster`) | Toasts off the reader (export, clear, undo) | Sonner restyled through `toastOptions.classNames` | Thick-glass capsule, one at a time, above the bottom row (88 px), top-centre while a sheet is open |
| 702 | Alert Dialog (shadcn) | https://21st.dev/@shadcn/components/alert-dialog | `ConfirmDialog.tsx` | Import backup, delete session, clear marks | Radix AlertDialog with a destructive action | iOS alert: 300 px thick card, centred text, two equal capsules, Cancel focused |
| 31360 | Drawer (wensity), again | https://21st.dev/@wensity/components/drawer | `Sheet.tsx` | Ayah sheet, start sheet, session summary, Reading settings, live marks | The same inset sheet surface | One `Sheet`, four forms: phone vaul sheet with detents; from 768 px a non-modal right inspector (settings, ayah), a centred card (start, summary) or an anchored non-modal card above the pill (live marks, LAYOUT_PLAN §3.5). Optional header `action` (Finish) |

### Gate 3 additions (own components, no 21st.dev source)

Built from the app's real controls, so they have no catalogue source: `GlassCheckbox` (Radix Checkbox, the "Also delete its mistakes" box in the delete dialog), `IconToggleGroup` (layout pair: two `aria-pressed` buttons from 640 px, one cycling circle on phones), `TitleCapsule` (reader title that opens the jump palette), `EditableTitle` (session label edited in place), `Spinner` and the `loading` state on `GlassButton` and `ListButtonRow`.

## Considered, not used

| # | Component | URL | Why not |
|---|---|---|---|
| 19360 | Magnetic Drawer (animbits) | https://21st.dev/@animbits/components/specials-magnetic-drawer | Snap points and spring settle overlap what vaul already does, and 31360 is closer to the inset iOS 26 sheet. Phase 3 can use vaul snap points for half and full sheets. |
| 3223 | Apple Activity Ring (Kokonut UI) | https://21st.dev/@kokonutd/components/apple-activity-ring | **Cut at Gate 3.** It was fetched and built as `ActivityRing`, but the app has no daily goal, so a ring of "today vs goal" would show invented data. The Progress hero is the current streak numeral with the longest streak beneath it (F222). `ActivityRing` and `.activity-ring` are deleted. |
