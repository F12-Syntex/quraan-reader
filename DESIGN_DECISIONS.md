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
