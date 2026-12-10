# Hifz Reader design system

Phase 2 of the Apple glass overhaul, revised after Gate 2 and extended with the Phase 3 component
library (§9). This file is the reference for every token. The code lives in
`src/app/globals.css` (tokens and utilities) and `src/components/system/` (the shared parts). The
live specimen is `/showcase`. It is not linked from the nav, carries `noindex`, and is screenshotted
in `redesign-screens/phase2/` and `redesign-screens/phase3/`. Keep this file, the CSS and the showcase in step.

The idea in one line: **calm paper, quiet glass.** The page is opaque paper, like a printed mushaf.
Everything around it (tab bar, session pill, sheets, status capsules) is glass floating over a slow,
grainy ambient field. The grain belongs to the field only; glass itself is clean (Gate 2). The field never sits behind or over ayat.

Layers, from the bottom up:

| # | Layer | Token or utility | Notes |
|---|---|---|---|
| 0 | Canvas | `bg-canvas` | App background. The hex is pinned. |
| 1 | Ambient field | `<AmbientField/>` | Signature layer (§8). Behind chrome only. |
| 2 | Paper | `paper` / `bg-paper` | The page. Opaque, never blurred, never translucent. |
| 3 | Glass chrome | `glass-thin` / `glass` / `glass-thick` | Tab bar, pill, capsules, sheets. |
| 4 | Scrim + sheet | `glass-scrim`, `glass-thick` | Modal level. |

---

## 1. Colour

Each name is a CSS custom property (`--canvas`) and a Tailwind colour (`bg-canvas`, `text-label`,
`border-separator`, and so on). The shadcn names (`background`, `primary`, `muted-foreground`,
`destructive`, `border`, `ring`, …) are kept as aliases, so every existing screen keeps working.

There is **one accent for interaction** (tint, lapis blue) and **one for mistakes** (terracotta). They
are never swapped and never mixed. Blue against orange-red stays apart for every common kind of colour
blindness, where the old green-vs-red never would have.

### Surfaces

| Token | Light | Dark | Use |
|---|---|---|---|
| `canvas` | `#f7f3ea` (pinned) | `#0b0b0c` (pinned) | App background, under the ambient field |
| `paper` | `#fcfaf5` | `#131315` | **The page.** Opaque, sacred-text-safe, never under glass or blur |
| `paper-edge` | `rgb(64 52 32 / .10)` | `rgb(255 248 235 / .07)` | Hairline round the paper |
| `surface` | `#fdfbf6` | `#1a1a1d` | Grouped cards and rows (shadcn `card`) |
| `surface-elevated` | `#ffffff` | `#232327` | Solid popovers and menus (shadcn `popover`) |

The canvas and ink hexes are pinned on purpose. `manifest.webmanifest`, the `theme-color` meta tags,
the settings smoke check and the Tajweed V4 font palettes in `page-fonts.ts` all use them.

### Labels (text hierarchy)

| Token | Light | Dark | Use |
|---|---|---|---|
| `label` (= `ink`) | `#1f1b16` (pinned) | `#ece8df` (pinned) | Primary text and Arabic ink |
| `label-secondary` | `#5f584d` | `#a9a498` | Secondary text. AA on every surface |
| `label-tertiary` | `#857d6f` | `#7d786f` | Placeholders, large text, icons. 3:1 or better |
| `label-quaternary` | `#b9b1a2` | `#4c4943` | Disabled and decorative only, never information |

### Fills and separators

| Token | Light | Dark | Use |
|---|---|---|---|
| `fill` | `rgb(118 104 80 / .20)` | `rgb(235 228 214 / .20)` | Strong control fill |
| `fill-secondary` | `… / .16` | `… / .16` | Hover |
| `fill-tertiary` | `… / .12` | `… / .12` | Control rest: segmented track, gray button, tab lens |
| `fill-quaternary` | `… / .08` | `… / .08` | Subtle hover in lists |
| `separator` | `rgb(64 52 32 / .16)` | `rgb(255 248 235 / .12)` | Hairline over any surface, glass included |
| `separator-opaque` | `#e6dfd0` | `#262629` | Hairline on canvas (shadcn `border`) |

### Tint (interaction)

| Token | Light | Dark | Use |
|---|---|---|---|
| `tint` | `#2956c0` (was `#2b5bc8`, darkened at Gate 2 for §7.1) | `#82a8ff` | Selection, primary action, links, active tab (shadcn `primary`) |
| `tint-pressed` | `#224aa6` | `#6b93ef` | Hover and press of filled buttons |
| `tint-foreground` | `#ffffff` | `#0b0b0c` | Text on a filled tint. White on light tint is 6.59:1; dark tint needs dark text (8.43:1) |
| `tint-fill` | `rgb(43 91 200 / .12)` | `rgb(130 168 255 / .18)` | Tinted button background |
| `focus` | `= tint` | `= tint` | Focus ring (§7) |
| `control-thumb` | `#ffffff` | `#3a3a3f` | Segmented-control thumb |

### Mistakes (overlay levels 1–4)

| Token | Light | Dark | Use |
|---|---|---|---|
| `mistake` | `#c8472d` | `#e8674c` | Overlay base. Unchanged from before the redesign |
| `mistake-text` | `#a8391f` (was `#b03c22`, Gate 2 §7.1) | `#ef7a61` | Mistake counts and destructive text (AA; plain `mistake` is 4.31:1 on light canvas) |
| `mistake-1` | `mistake` 14 % | 14 % | One miss |
| `mistake-2` | 24 % | 24 % | Two misses |
| `mistake-3` | 32 % | 32 % | Three to four misses |
| `mistake-4` | 40 % | 40 % | Five or more misses |

Each level is `color-mix(in oklab, var(--mistake) N%, transparent)`. The overlay CSS
(`.word-token[data-m]`) now reads `--m-fill: var(--mistake-N)`, with the same intensities as before,
so the reader looks exactly the same. These are the measured values over paper:

| Level | Light fill | Ink on it | Step from previous | Dark fill | Ink on it | Step |
|---|---|---|---|---|---|---|
| 1 | `#f5e1d9` | 13.58:1 | 1.21 vs paper | `#311f1d` | 12.78:1 | 1.19 |
| 2 | `#f0cfc5` | 11.77:1 | 1.15 | `#462722` | 10.91:1 | 1.17 |
| 3 | `#ebc1b5` | 10.46:1 | 1.13 | `#572e27` | 9.41:1 | 1.16 |
| 4 | `#e7b2a5` | 9.22:1 | 1.13 | `#68352b` | 8.05:1 | 1.17 |

Ink stays above 8:1 on the darkest level, and each level is a visible step (≥ 1.12) from the one
below it. The level is never shown by colour alone, because the count also appears in the marks sheet.
Mistake tints **never animate** (pitfall 1 in the brief).

---

## 2. Type

### Families

```
--font-sans:    -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "SF Pro",
                "Inter", "Inter Variable", ui-sans-serif, system-ui, "Segoe UI", Roboto, …
--font-rounded: ui-rounded, "SF Pro Rounded", -apple-system, …   (numerals in rings, optional)
--font-mono:    ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace
```

Apple devices get SF Pro. Inter is used where it is installed, then the platform UI font. No web font
is downloaded for UI text, which keeps the app offline-first and adds no bytes.

**Arabic is unchanged:** QPC per-page fonts (`p{N}-v2` / `p{N}-v4`, loaded by `usePageFont`),
`UthmanicHafs`, `IndoPak` and `SurahNames`. Don't set Arabic in `--font-sans`. Arabic-Indic numerals
in UI chrome (the folio) use `font-sans`, because UthmanicHafs draws digits as ayah-end ornaments.

### Scale

Sizes follow Apple's text styles at the default ("Large") Dynamic Type size. Each `text-*` utility
sets size, line height, tracking and weight together.

| Utility | Size / line | Weight | Tracking | Use |
|---|---|---|---|---|
| `text-large-title` | 34 / 41 | 700 | −0.012em | Screen titles (Progress, Mistakes) |
| `text-title-1` | 28 / 34 | 700 | −0.01em | Section heroes |
| `text-title-2` | 22 / 28 | 600 | −0.008em | Card titles |
| `text-title-3` | 20 / 25 | 600 | −0.006em | Surah names in lists |
| `text-headline` | 17 / 22 | 600 | −0.004em | Row titles, sheet titles |
| `text-body` | 17 / 22 | 400 | −0.004em | Body copy |
| `text-callout` | 16 / 21 | 400 | −0.002em | Buttons, pill labels |
| `text-subhead` | 15 / 20 | 400 | 0 | Segmented labels, secondary rows |
| `text-footnote` | 13 / 18 | 400 | 0 | Helper text, folio |
| `text-caption-1` | 12 / 16 | 400 | +0.002em | Metadata |
| `text-caption-2` | 11 / 13 | 400 | +0.006em | Tab labels on phones |

Numbers that change in place (the clock, counts, page numbers) use `tabular-nums`. The `cn()` helper
in `src/lib/utils.ts` knows these names, so `text-callout text-tint` keeps both classes. Before this
change, tailwind-merge read the size as a colour and dropped one of them.

### Spacing

Tailwind's 4 px grid (`--spacing: 0.25rem`) is unchanged: **4, 8, 12, 16, 20, 24, 32, 40, 48, 64**.
Margins are 16 on phones, 32 on tablets and 24 for desktop chrome. Touch targets are at least 44 × 44
(`h-11`). Chrome sits 8 px from the screen edge on phones.

---

## 3. Radii

These approximate continuous (squircle) corners:

| Token | px | Use |
|---|---|---|
| `rounded-xs` | 6 | Keyboard hints, tiny chips |
| `rounded-sm` | 8 | Word focus box, inline tags |
| `rounded-md` | 10 | Inputs |
| `rounded-lg` | 12 | Default (`--radius`), list groups |
| `rounded-xl` | 16 | Paper page, small cards |
| `rounded-2xl` | 20 | Cards |
| `rounded-3xl` | 26 | Large cards, popovers |
| `rounded-4xl` | 34 | Sheets (inset 8 px, so the corner follows the device's) |
| `rounded-full` | capsule | Buttons, pill, tab bar, segmented, status capsules |

`corner-continuous` adds `corner-shape: superellipse(1.5)` where the browser supports it. Never put
it on capsules. For a nested radius, the inner radius equals the outer radius minus the padding: the
tab lens is 48 tall inside a 56 bar with 4 px padding, so both are capsules.

## 4. Elevation

| Utility | Light | Dark | Use |
|---|---|---|---|
| `shadow-raised` | `0 1 2 /.06, 0 1 1 /.04` | `0 1 2 /.40` | Cards, inline capsules, segmented thumb |
| `shadow-float` | `0 1 2 /.06, 0 8 24 /.10, 0 24 48 /.06` | `…/.30, /.36, /.30` | Tab bar, pill, circle buttons (default for `glass`) |
| `shadow-overlay` | `0 2 6 /.08, 0 18 40 /.14, 0 40 80 /.08` | `…/.35, /.45, /.35` | Popovers, palette (default for `glass-thick`) |
| `shadow-modal` | `0 4 12 /.10, 0 30 70 /.22` | `…/.40, /.60` | Modal sheets and dialogs |

Light shadows are warm umber (`rgb(48 36 16)`), not grey, so they sit on the cream canvas without
looking dirty. A glass element takes its elevation from `--glass-elevation`, which can be overridden
per instance: `[--glass-elevation:var(--elev-raised)]`, or `glass-flat` for none.

---

## 5. Glass materials

There are three materials. Each one combines a translucent tone, a backdrop blur plus saturation, a
top sheen gradient, and an edge made of an inset 1 px specular top line, an inset 0.5 px rim and an
outer 0.5 px hairline. **No grain and no refraction** (both cut at Gate 2: grain speckled 11 px labels
and the clock and turned glass into stone; the displacement edge only showed over the showcase
stripes, was Chromium-desktop-only and cost an SVG filter on the two always-on surfaces).

| Utility | Light tone | Dark tone | Backdrop | Default elevation | Use |
|---|---|---|---|---|---|
| `glass-thin` | `rgb(251 249 244 / .44)` | `rgb(28 28 31 / .56)` | `blur(12px) saturate(170%)` | raised | Icon-only chips over calm backdrops. **Not for text** (fails worst case) |
| `glass` (regular) | `/ .66` | `/ .72` | `blur(20px) saturate(180%)` | float | Icon circles, label-only capsules, status capsules on the canvas, the scrolled header bar |
| `glass-thick` | `/ .86` | `/ .90` | `blur(36px) saturate(160%)` | overlay | **Tab bar, session pill, mini pill, toasts** (text over scrolling content, §7.1), sheets, popovers, menus, palette, tooltips |
| `glass-bar` | regular tone | | `blur(20px) saturate(180%)` | none, bottom hairline only | The large-title header once content is under it |

Recipe (regular):

```css
background-color: var(--glass-regular);
background-image: var(--glass-sheen);                    /* specular wash; no grain */
backdrop-filter: blur(20px) saturate(180%);
box-shadow: var(--glass-edge), var(--glass-elevation, var(--elev-float));
```

- **Specular highlight.** `--glass-sheen` is a top-down white wash (.38 light, .07 dark) over the
  first 46 % of the element. `--glass-edge` adds an inset 1 px top line (.78 / .13 white) and an inset
  0.5 px rim, which together give the lit, bevelled edge.
- **No refraction.** The `glass-refract` utility and `<GlassFilters/>` (the 21st 47161 displacement
  edge) were removed at Gate 2. Glass is blur, saturation, sheen and a lit edge, nothing more.
- **No glass on glass.** Glass nested inside glass keeps its tone and edge but drops its own backdrop
  pass. Apple's rule, and it keeps GPU cost down.
- **Cap: at most 3 backdrop-filtered layers on screen on phones.** The reading screen's budget is the
  tab bar, the session pill, and one of a status capsule or a sheet. A sheet's scrim (`glass-scrim`)
  is a plain dim colour with no blur. A fourth glass surface on a phone has to be `glass-solid` or opaque.
  On tab screens the budget is the scrolled header bar, the tab bar and the mini pill; a toast on
  top of those renders `glass-solid` (it is brief and thick-toned anyway). The phone palette's card
  and its close circle count as one modal layer over a scrim, with the chrome under the scrim.
- **Paper is never glass.** Never put backdrop blur over the page or under ayat. Chrome over the page
  sits in the page's margins (status line below, tab bar and pill in the bottom bar), never over ayat.

### Solid fallback

The fallback applies when any of these hold: `prefers-reduced-transparency: reduce`, no
`backdrop-filter` support (`@supports not`), the `[data-transparency="reduce"]` preview switch, or the
`.glass-solid` class. Glass then becomes opaque, with no blur and no sheen, while the edge and
elevation stay:

| Material | Light solid | Dark solid |
|---|---|---|
| thin | `#efeae0` | `#18181b` |
| regular | `#faf8f2` | `#1c1c1f` |
| thick | `#fdfbf7` | `#212124` |

---

## 6. Motion

Things that move use springs. Things that appear use short fades. Nothing loops except the ambient
drift and the live dot.

### Tokens

| Token | Value | Use |
|---|---|---|
| `--dur-micro` | 100 ms | Press scale |
| `--dur-fast` | 160 ms | Colour, hover, pill content pop, capsule exit |
| `--dur-base` | 240 ms | Status capsule rise, scrim fade |
| `--dur-slow` | 360 ms | Large cross-fades |
| `--dur-page` | 280 ms | Page turn |
| `--ease-standard` | `cubic-bezier(.2,0,0,1)` | Colour, press, hover |
| `--ease-out-soft` | `cubic-bezier(.16,1,.3,1)` | Entrances: capsules, popovers, page turn |
| `--ease-in-soft` | `cubic-bezier(.4,0,1,1)` | Exits |
| `--ease-spring-smooth` | `linear(…)`, 680 ms | Bounce 0. Segmented thumb, layout changes |
| `--ease-spring-snappy` | `linear(…)`, 650 ms | Bounce 0.15. Tab lens, sheet-up, pill expand |
| `--ease-spring-bouncy` | `linear(…)`, 730 ms | Bounce 0.3. Success pulse only |

The springs are SwiftUI-style springs (response 0.5 s) sampled into CSS `linear()`. Each sample window
is the spring's settle time, so always pair a spring with its own `--dur-spring-*` duration.

### Per component

| Element | Motion |
|---|---|
| Sheet | vaul drag physics. Open and close use vaul's `cubic-bezier(.32,.72,0,1)` over 500 ms, the iOS sheet curve. vaul fades the scrim alongside. `animate-sheet-up` (snappy spring) is for non-vaul surfaces |
| Tab bar | The lens slides to the active tab on `spring-snappy`. Labels change colour over `dur-fast`. No bounce on the icons |
| Segmented control | The thumb slides on `spring-smooth`. It animates only after the first frame, so it never slides in on load |
| Session pill | Idle ↔ live content uses `animate-pop` (160 ms, scale .94 → 1 and fade). The live dot pings (`motion-safe` only). Finish never moves |
| Status capsule | `animate-rise`: 8 px up and fade over 240 ms. A newer message replaces it with no queue. The Undo countdown ring drains linearly over its timeout (2.5 s default) |
| Page turn | `animate-page-next` / `animate-page-prev`: 24 px slide and fade over 280 ms, `ease-out-soft`. In the RTL mushaf, *next* arrives from the left. Glyphs stay hidden until their font is ready. Tints never animate |
| Press | Scale .96 over 100 ms (`press` utility). The web has no haptics, so this stands in for them |

### Reduced motion

Under `prefers-reduced-motion: reduce` (or the `[data-motion="reduce"]` preview switch):

- Every duration token above 100 ms drops to **120 ms** (`--dur-micro` stays 100 ms), and every spring becomes `linear`.
- `--motion-distance` becomes 0, so rise, pop, sheet-up and page turn keep only their fade, with no travel.
- `--press-scale` becomes 1.
- vaul sheets fade in and out over 120 ms instead of sliding. This needs `!important`, because vaul
  injects its rules at runtime. The sheet is portalled to `<body>`, so only the media query reaches it.
- The ambient blooms stop (static gradient), the countdown ring holds still, and the live dot does not ping.

The tokens are the only thing components read, so reducing the tokens reduces everything.

---

## 7. Focus and contrast

### Focus ring

`focus-ring` gives `:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }`. Use
`focus-ring-inset` inside clipped containers (segments, tab items). A word on the page gets a
box-shadow ring instead, so the session outline stays visible. The ring is the tint colour:

| Ring against | Light | Dark |
|---|---|---|
| canvas | 5.95:1 | 8.43:1 |
| paper | 6.32:1 | 7.95:1 |
| regular glass over ambient | ≥ 5.75:1 | ≥ 7.05:1 |

All of these clear the 3:1 non-text minimum (WCAG 1.4.11).

### Text on solid surfaces

| Pair | Light | Dark |
|---|---|---|
| label on canvas / paper | 15.46 / 16.41 | 16.09 / 15.18 |
| label-secondary on canvas / paper | 6.34 / 6.73 | 7.92 / 7.47 |
| label-secondary on surface-elevated | 7.02 | 6.30 |
| label-tertiary on canvas (large text and icons only) | 3.67 | 4.49 |
| tint on canvas | 5.95 | 8.43 |
| mistake-text on canvas | 5.80 | 7.14 |
| tint-foreground on tint | 6.59 | 8.43 |
| tint on tint-fill (tinted button, e.g. the idle Start, over canvas) | 4.99 | 6.38 |
| active tab label: tint on `lens-fill` (opaque, any backdrop) | 4.95 | 5.48 |
| idle Start: tint on `tint-fill-glass` (opaque, any backdrop) | 5.32 | 5.70 |

### Text on glass

The glass is composited over the real backdrop. *Ambient* is the brightest or darkest bloom. *Worst
case* is pure black under light glass, or pure white under dark glass, which the app never actually puts there.

| Material | Backdrop | Light: label / secondary / tint | Dark: label / secondary / tint |
|---|---|---|---|
| regular | canvas | 16.01 / 6.57 / 6.16 | 14.63 / 7.20 / 7.66 |
| regular | ambient (min of 3) | 14.95 / 6.13 / 5.75 | 13.46 / 6.62 / 7.05 |
| regular | worst case | 6.89 / 2.83 / 2.65 | 5.46 / 2.68 / 2.86 |
| thick | canvas | 16.13 / 6.62 / 6.21 | 14.20 / 6.99 / 7.44 |
| thick | worst case | 11.80 / **4.84** / 4.54 | 10.31 / **5.07** / 5.40 |
| thin | worst case | 3.35 / 1.37 / 1.29 | 3.22 / 1.59 / 1.69 |

(The table above is computed. §7.1 is measured over the real app, and it is what decides the
materials.)

### 7.1 Text on glass over real scrolled content (measured, Gate 2 point 6)

`scripts/glass-contrast.cjs` loads the built app at 390×844 (DPR 2) with demo data seeded by the
test script, hides the app's own fixed chrome, and lays three bottom-row probes over the content at
eight positions (several heights and scroll offsets) on the reader (`/?p=50`, `/?p=3`: Arabic page
with overlay), `/mistakes`, `/progress` (calendar) and `/sessions`. The probes are bare glass, glass
with the tab lens fill, and glass with the idle Start fill. Text colours are read from the live CSS
variables. It screenshots the glass and computes the contrast of each text colour against **every
pixel** behind it. Below is the minimum across routes and positions (per-route minimum and 2nd
percentile: `redesign-screens/phase3/glass-contrast.txt`).

| Material | Theme | label | label-secondary | tint | mistake-text | tint on lens | tint on Start fill |
|---|---|---|---|---|---|---|---|
| regular | light | 9.13 | **3.75** | **3.52** | **3.43** | 5.04 | 5.32 |
| regular | dark | 7.82 | **3.85** | **4.09** | **3.47** | 5.48 | 5.70 |
| thick | light | 12.53 | 5.14 | 4.82 | 4.70 | 4.95 | 5.32 |
| thick | dark | 10.42 | 5.13 | 5.46 | 4.63 | 5.48 | 5.70 |

Two fixes came out of this:

- **Light tint and mistake-text, one step darker.** With the Phase 2 values (`#2b5bc8`, `#b03c22`)
  thick measured 4.52 and **4.41** at the worst spot. Now `#2956c0` and `#a8391f`; the hue is kept and
  every solid-surface pair above improved too.
- **Fills under tint text are opaque.** With the translucent `fill-tertiary` lens and `tint-fill`
  Start, tint text measured as low as **3.91** (dark) even on thick glass, because the fill darkens
  whatever scrolls behind. `--lens-fill` and `--tint-fill-glass` are now mixes with the thick solid
  (`color-mix(in oklab, var(--label) 10% | var(--tint) 12%, var(--glass-thick-solid))`), so those two
  labels are fixed numbers whatever is behind. `tint-fill` stays for tinted controls on the canvas.

The rules that follow:

- **Any floating chrome that carries text other than primary label is thick.** `TabBar`,
  `SessionPill` and `MiniPill` default to `material="thick"`; `GlassToaster` and `BackCapsule` are
  thick. `material="regular"` is allowed only where nothing but the canvas can ever be behind.
- **Regular glass:** primary label text (≥ 7.57:1 measured) and icons only. Status capsules use it
  because they sit in flow under the page, over the canvas, never over content.
- **Thin glass:** icons only, never text.

The Reduce Transparency fallback makes every pair at least the "canvas" row.

---

## 8. Signature layer: the ambient field

`<AmbientField/>` (`src/components/system/AmbientField.tsx`) is a slow grain gradient adapted from the
Paper Shaders *Grain Gradient* (21st.dev 17835, Apache-2.0), rebuilt in CSS with no WebGL:

- Soft radial **blooms** (`--ambient-a/b/c`). Light: sand, sage, sky. Dark: lapis and deep teal
  only; the umber bloom is hidden in dark since Gate 2 (a warm glow in the margins rhymes with
  terracotta, which in this app means "mistake"). They sit on the canvas and drift by `transform` only, over 74 s, 92 s and 110 s, alternating.
  The motion is compositor-only, with no blur filter, no canvas and no layout work.
- One static **grain** tile (an SVG `feTurbulence` data URI, 160 px) over the blooms. Its alpha is
  tuned so it reads as paper tooth, not noise.
- `position: fixed; z-index: -1; contain: strict; pointer-events: none`. `contained` makes it
  `absolute` for previews.
- **Paused when hidden:** `visibilitychange` sets `data-paused`, which pauses the animations.
- **Static under reduced motion:** the blooms stop where they are.
- **Never behind or over the Arabic page.** The paper is opaque and covers it, and the field is never
  placed above paper. On the reader it shows only in the margins and through chrome.
- It is mounted only in `/showcase` so far. Screens adopt it in Phase 4, under their chrome.

---

## 9. Components (`src/components/system/`)

Phase 2 built the core; Phase 3 added the library the new screens are assembled from. All of them are
exported from `src/components/system/index.ts` and shown in `/showcase`. The 21st.dev source of each
is in `COMPONENTS_21ST.md`.

| Component | What it is |
|---|---|
| `GlassButton`, `Spinner` | cva button. Variants: `filled`, `tinted`, `gray`, `glass`, `plain`, `destructive`. Sizes: `sm` 32, `md` 44, `lg` 50. Shapes: capsule, `circle`. `asChild`. `loading`: same width (label kept but hidden), centred spinner, `aria-busy`, taps ignored. The spinner slows to 2.4 s under reduced motion rather than stopping |
| `SegmentedControl`, `segmentPanelProps` | Generic control with a sliding thumb. Arrow, Home and End keys. Sizes `md` 36 and `sm` 32. `semantics="radio"` (default: radiogroup/radio) for a setting, `semantics="tabs"` (tablist/tab, `aria-selected`, `aria-controls`) when it switches panels, as in the start sheet's Surah / Pages / Juz; `segmentPanelProps(idBase, value)` gives the matching tabpanel. Every segment carries `data-option`, and `optionAttr` adds e.g. `data-chip` |
| `ToggleCircle` | 44 px glass circle with `aria-pressed`, tint-filled when pressed, with a tooltip of its label (the desktop "Map" tooltip, Gate 2 point 5) |
| `Tip` | Radix tooltip as a small thick-glass capsule. 400 ms delay, no arrow. For icon-only controls |
| `TabBar` | `form="phone"` (56 px, icon over label; items shrink to 46 px before the pill gives way) and `form="desktop"` (44 px, inline). Spring lens, `aria-current`, thick by default |
| `SessionPill` | Idle: a **tinted** Start capsule (filled is reserved for the confirm in the start sheet) plus a scoped chevron; the label never drops below "Start" (min 88 px). Live: dot, clock, count and scope, with Finish fixed (62 px). 4 px gaps; the clock reserves exactly its widest string in the real font; the scope drops to footnote below 380 px, so "Free recitation" shows at 340. Live hooks: `data-session-id` (prop) and `data-session-count="N"` (from `count`) |
| `MiniPill` | The live session on a tab screen: a link back to the reader with dot, clock, count and chevron |
| `StatusLine` / `StatusCapsule` | Chevrons around the folio. A short message replaces the folio, long ones get two lines at column width. Undo has a countdown ring |
| `LargeTitleHeader`, `BackCapsule`, `useScrollEdge`, `EditableTitle` | 34 pt large title in the content that condenses into a 44 pt sticky bar; the bar takes `glass-bar` (glass plus bottom hairline) only when content is under it. `EditableTitle` is the session label as the large title, edited in place (Enter saves, Esc reverts, blank clears). The field is as wide as its text (or placeholder), grows as you type up to the row, and the pencil sits beside it |
| `Sheet` / `SheetSurface` | The one sheet. Phone (<768 px): vaul bottom sheet, inset 8 px, 34 px continuous corner, grabber, detents, scrim. From 768 px, `desktop=` `inspector` (non-modal right panel: settings, ayah), `centre` (card at 12vh: start, summary) or `anchored` (non-modal card above the session pill that stays open on outside clicks: live marks, LAYOUT_PLAN §3.5). Focus goes to the close circle. Optional header `action` (Finish) left-aligns the title |
| `GlassPopover` | Radix popover on thick glass with an arrow: the word popover |
| `GlassPalette`, `PaletteGroup`, `PaletteItem` | cmdk palette. Desktop: centred 560 at 18vh with key hints. Phone: bottom, field last, detached close circle. `PaletteItem` forwards any `data-*` to the row (`data-jump-item`) |
| `ConfirmDialog` | iOS alert: thick card, 300 px on phones and 340 from 640 px, Cancel focused, destructive or filled action. Phones stack the buttons full width (≥ 44 px) with the action on top; from 640 px they sit side by side, Cancel left. Import, delete, clear marks. `body` slot for a control (the delete dialog's "Also delete its mistakes" checkbox); `pending` disables both buttons, spins the action and sets `aria-busy` on the dialog; `onConfirm` gets the event so the caller can keep it open while work runs; `confirmData` / `data` carry the check hooks; `returnFocus` (a ref) sends focus back to e.g. the ⋯ trigger when the dialog was opened from a menu item |
| `Menu` (+ `MenuContent`, `MenuRadioItem`, `MenuItem destructive`…) | Radix dropdown as a thick-glass context menu: sort and filter, row actions. Focus returns to the trigger only after a keyboard close; after a pointer close it stays put, so a trigger's `Tip` does not reopen |
| `FilterRow`, `FilterCircle`, `FilterToken`, `Chip` | The Mistakes control row: control, sort/filter circle with active badge, removable tokens; chips for palette grammar |
| `ListSection`, `ListGroup`, `ListRow`, `ListLinkRow`, `ListButtonRow`, `RowIcon`, `MeterBar` | Inset grouped lists: 44 pt rows, hairlines inset to the text column, header/footer text, chevrons, destructive rows. `ListButtonRow loading` swaps the trailing for a spinner (Export backup, Keep my data safe) |
| `HeroStat`, `StatTile`, `CountBadge`, `Kbd` | A long tile value truncates inside the tile. Progress numbers (the hero is the current streak, longest streak beneath), mistake-level count badges. The activity ring was cut at Gate 3: the app has no goal to fill it |
| `CalendarGrid`, `PageMapGrid`, `Legend` | Shells: weeks-as-columns calendar on the ink ramp; page map on the mistake scale with a juz marker column and cells as links. Each grid is one tab stop with arrow-key roving focus, every cell has an aria-label, and mouse hover or keyboard focus shows it (or `MapCell.tip`) in a thick-glass tip (never on touch). Hooks: `cellData(i)` and `data` on the calendar, `MapCell.data` and `data` on the map. `useGridTip` gives other tile grids (the map's Juz and Surah views) the same tip: cells carry `data-cell-tip` |
| `EmptyState`, `ErrorState`, `LoadingState`, `Skeleton` | Centred empty and error blocks with one action; skeleton lines with a shimmer that stops under reduced motion |
| `GlassToaster` | Sonner restyled as a thick-glass capsule, one at a time, above the bottom row |
| `GlassSwitch`, `GlassSlider`, `GlassCheckbox` | Radix switch (51×31, tint when on), slider (4 px track, 28 px thumb) and checkbox (22 px, 7 px corner, tint with a white check) |
| `TitleCapsule` | The reader's title: surah name, Juz, and Page only in verse by verse; opens the jump palette; ⌘K hint from 1024 px |
| `IconToggleGroup` | Two-option icon switch (Layout). From 640 px two `aria-pressed` buttons named by their option; on phones one circle named by the switch it makes ("Switch to mushaf") |
| `SearchField`, `TextField`, `NumberField` | Filled fields with focus ring, hint and error (`aria-invalid`) |
| `AmbientField` | The signature layer (§8) |

`src/components/ui/` (shadcn) is unchanged and picks up the new palette through the aliases. Screens
should move to the system components as they are rebuilt in Phase 4.
