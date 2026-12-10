# Redesign brief — "Apple glass" overhaul

Shared context for every agent in the design overhaul swarm. Read this first.

## Inputs (from the owner)
- **REFERENCE:** Apple's design language in general — glassmorphic / Liquid Glass era
  (iOS/iPadOS/macOS 26): translucent layered materials with refraction and specular edges,
  floating tab bars and toolbars, sheets with grabbers, large titles that collapse, SF-style
  system typography, generous whitespace, continuous-corner (squircle) radii, spring motion,
  vibrancy. Look at Apple apps on Mobbin (Books, Notes, Journal, Fitness, Photos, Music,
  Settings) for each screen type. Base on it; do not copy it.
- **CEO persona:** the owner picked "something else" without naming anyone. Lead's call:
  **Alan Dye** (led Apple Human Interface design and Liquid Glass): materials and light,
  content first, chrome that recedes, motion that feels physical, nothing decorative
  without purpose, "does it feel inevitable".

## Product
Hifz Reader: a minimal Quran memorisation reader (see README.md and
docs/superpowers/specs/2026-12-09-hifz-reader-design.md). The owner reads/recites, manually
marks word mistakes (taps; ×N repeats; ranges; undo), sees past mistakes on the text later,
reviews them, and tracks activity with heatmaps. No AI, no audio. Phone and laptop.

## Non-negotiables
- 100% feature parity: every route, state, behaviour, keyboard shortcut, data path
  (Dexie schema, backup/import), PWA/offline, and every `__checks__` script's intent.
- Quran text is sacred content: QPC page glyph fonts, exact mushaf lines, IndoPak and Tajweed
  rendering are NOT restyled or distorted. Glass/blur/shader layers never sit over ayat in a way
  that reduces legibility; the page "paper" surface may be redesigned but Arabic stays crisp,
  high-contrast and undistorted. Mistake overlays keep their meaning and intensity levels.
- Restructure layout first (navigation model, regions, grid, primary actions), then visuals.
  A reskin is a failed job.
- Style: rounded, minimal, glassmorphic, smooth; premium, calm, deliberate. Our own signature:
  a restrained ambient layer (e.g. slow gradient/noise/grain, refraction on glass, soft glow).
- 21st.dev first for every primitive/section; log picks in COMPONENTS_21ST.md.
- Accessibility: AA contrast (including text on glass), focus rings, keyboard nav,
  `prefers-reduced-motion` and `prefers-reduced-transparency` respected.
- Stack stays: Next.js static export, Tailwind v4, shadcn/Radix, Dexie, Zustand.

## Process (lead-run, tiered-swarm rules)
Branch: work stays on `claude/serene-bardeen-s7pvrv` (the only branch this session may push to;
logged deviation from the skill's `redesign/...` branch).
Phase 0 inventory + baseline → Phase 1 layout (CEO gate 1) → Phase 2 design system + showcase
(gate 2) → Phase 3 component library (gate 3) → Phase 4 screens (gate 4) → Phase 5 validation
(final gate). Screenshots live in `redesign-screens/<phase>/` at 390×844 and 1440×900,
light and dark. Decisions go in DESIGN_DECISIONS.md.

## Commits
Conventional messages ending with exactly:
```
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01LW6ou8dC5Q2mLGUNPWYuGH
```
No AI model names anywhere else. Agents commit only their own files and never push.

## Running the app
`npm run build && npm run preview` → http://localhost:4173 (static export). Dev servers: use the
port/dist-dir conventions in STACK.md. `window.__hifz.seedDemo()` seeds fictional data.
Playwright + Chromium are preinstalled (`require('playwright')`; never `playwright install`).
