# Phase 4: Screens (parallel implementers)

Rebuild every screen from its approved wireframe in LAYOUT_PLAN.md (§1, §3, §4, §4.1, §7) using
the frozen design system (DESIGN_SYSTEM.md, src/components/system, src/components/ui,
/showcase). The result is a new page structure, not the old structure with new paint.

## Shared rules
- Read: REDESIGN_BRIEF.md, LAYOUT_PLAN.md (full), wireframes/INDEX.md and your wireframes,
  DESIGN_SYSTEM.md, COMPONENTS_21ST.md, FEATURE_INVENTORY.md (your IDs per LAYOUT_PLAN §4),
  redesign-screens/GATE1.md, GATE2.md and GATE3.md (CEO notes), STACK.md.
- **Design system is frozen.** Don't edit globals.css tokens, src/components/system/**,
  src/components/ui/** or src/features/showcase/**. If you need a change, work around it locally
  and add a line `DS-REQUEST: <what, why>` to your report. The lead routes it.
- Don't change src/lib/** (data, db, quran, store, fonts). If a contract is insufficient, add a
  line `CONTRACT-ISSUE:` to your report.
- Structural changes beyond the approved wireframes go back to the lead (`LAYOUT-QUESTION:`).
- Keep every FEATURE_INVENTORY ID in your area working. Update your area's `__checks__` scripts
  where LAYOUT_PLAN §4.1 says the selector or flow changes. Keep the user-visible intent, and
  every check must pass.
- Motion per DESIGN_SYSTEM.md: page and route transitions, shared-element transitions where
  cheap, press and hover states, skeletons. Respect `prefers-reduced-motion` and
  `prefers-reduced-transparency`. AA contrast, focus rings, keyboard nav.
- Quran text: never covered by glass, never distorted; mistake overlay levels unchanged.
- Four agents share one working tree. Use your own dev port and dist dir (A: 3101 .next-t7,
  B: 3102 .next-t8, C: 3103 .next-t9, D: 3104 .next-t10). Never run git stash, reset, checkout
  or clean. Commit only your own paths (`git add <paths> && git commit`), retrying if
  index.lock exists. Use the trailers from REDESIGN_BRIEF.md. Don't push.
- Verify with Playwright at 390×844 (touch) and 1440×900, light and dark. Save shots to
  `redesign-screens/phase4/<area>/` as JPEG (quality ~80), and look at them.
- Gate per area: `npm run typecheck && npm run lint && npm test`, plus your area's `__checks__`
  against your dev server.
- Report in at most 150 words, no code: STATUS / FILES / CHECKS / FEATURE IDs verified /
  DEVIATIONS / DS-REQUEST / CONTRACT-ISSUE / LAYOUT-QUESTION.

## Areas and file ownership (disjoint)
- **A: Shell and navigation** (LAYOUT_PLAN §1.1, §1.2, §1.6, §1.7, §1.8, §2 routes and deep links,
  §3.8, §3.9, §3.15 import confirm):
  - src/app/layout.tsx and src/components/shell/{AppHeader,Providers,ClientOnly}.tsx
  - any new shell files (tab bar mount, route transitions, ambient layer mount)
  - src/features/{settings,jump,backup,pwa}/**
  - Owns the reader's top band component; B composes it.
- **B: Reader surfaces** (§1.5, §3.1, §3.2, §3.4):
  - src/app/page.tsx and src/components/shell/{ReaderScreen,PageNav}.tsx
  - src/features/{mushaf,verses}/**
- **C: Memorise layer** (§1.3 session pill, §1.4 status line, §3.3 word popover, §3.5 live marks,
  §3.6 start sheet, §3.7 summary, §3.15 clear-marks confirm):
  - src/features/memorise/**
  - CEO notes: on phone the word popover is full width; alert buttons stack.
- **D: Insights** (§3.10 to §3.14, §3.15 delete-session confirm):
  - src/app/{progress,mistakes,sessions}/page.tsx
  - src/features/{progress,mistakes,sessions}/**
  - CEO notes: empty states get their Start recitation action; the Mistakes stat tile links to
    the Mistakes tab; the Map toggle has a label, aria-pressed and a desktop tooltip.
- Cross-area mounts (where B renders C's pill or status line, or A's tab bar sits around B) use
  the existing exports. Keep export names stable. If you must rename an export, say so in your
  report.
