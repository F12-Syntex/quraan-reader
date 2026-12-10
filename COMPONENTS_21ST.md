# 21st.dev components

The 21st.dev picks behind the Phase 2 design system. Each one was fetched with `get_component` and
then rebuilt on our tokens: structure and behaviour came across, the visual style did not. None of
them is a dependency, and no package was added. The licence notes are kept in each file's header.

| # | Component | URL | Where used | What we took | Changes |
|---|---|---|---|---|---|
| 47128 | Liquid glass tab bar (floodesign) | https://21st.dev/@floodesign/components/liquid-glass-tab-bar | `src/components/system/TabBar.tsx` | Capsule bar with a lens that moves to the active tab | `nav` of links/buttons with `aria-current` instead of divs. The lens is measured and springs on `--ease-spring-snappy`. Phone and desktop forms. Our glass recipe, not theirs |
| 47161 | Liquid glass tab bar (pedro21062014) | https://21st.dev/@pedro21062014/components/liquid-glass-tab-bar | `src/components/system/TabBar.tsx`, `GlassFilters.tsx` | The SVG displacement "liquid" edge idea | Reworked as an `objectBoundingBox` `feDisplacementMap` limited to the outer 14 %. Chromium desktop only, with feature detection, and off under Reduce Transparency |
| 17835 | Grain gradient (Paper Shaders, Apache-2.0) | https://21st.dev/@paper-design/components/grain-gradient | `src/components/system/AmbientField.tsx`, `.ambient-*` in `globals.css` | The look of soft colour fields under grain | Rebuilt in CSS (3 radial blooms drifting by transform, plus an SVG noise tile) instead of a WebGL shader. Paused when hidden, static under reduced motion |
| 34762 | Segmented control (halaska-studio, MIT) | https://21st.dev/@halaska-studio/components/segmented-control | `src/components/system/SegmentedControl.tsx` | Track with a sliding thumb | Typed generic radiogroup with arrow, Home and End keys. The thumb is measured and moves on `--ease-spring-smooth`, with no slide on first paint. Equal-width segments |
| 29941 | Undo pill (arihantcodes) | https://21st.dev/@arihantcodes_1f7b8c4d/components/undo-pill | `src/components/system/StatusLine.tsx` (`StatusCapsule`) | Message, then an Undo button whose countdown ring drains | The capsule lives in the status line under the page, not as a toast. The ring is CSS (`.countdown-ring`) and holds still under reduced motion. Adds error tone and two-line long mode |
| 31360 | Drawer (wensity) | https://21st.dev/@wensity/components/drawer | `src/components/system/GlassSheet.tsx` (`GlassSheet`, `SheetSurface`) | Inset floating sheet: grabber, centred title, close circle | Built on vaul (already a dependency) instead of Base UI. Thick glass, 34 px continuous corner, inset 8 px, scrim, `Drawer.Title` and `Drawer.Description` |

## Considered, not used

| # | Component | URL | Why not |
|---|---|---|---|
| 19360 | Magnetic Drawer (animbits) | https://21st.dev/@animbits/components/specials-magnetic-drawer | Snap points and spring settle overlap what vaul already does, and 31360 is closer to the inset iOS 26 sheet. Phase 3 can use vaul snap points for half and full sheets. |
| 3223 | Apple Activity Ring (Kokonut UI) | https://21st.dev/@kokonutd/components/apple-activity-ring | Progress rings belong to the Progress screen (Phase 3). The Undo countdown ring is a single SVG stroke and did not need it. Phase 3 may pick it up and log it here. |
