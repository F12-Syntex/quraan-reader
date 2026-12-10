# Hifz Reader — promo film design spec

Stages 0–3 of the video-shotcraft pipeline (product understanding, visual direction, feature→shot
mapping, storyboard and frame timeline), made in autonomous free-creation mode: every decision
below was taken by the director without a confirmation pause and is recorded so the implementer
(stages 4–7) and the final reviewer can check the film against it.

- Format: 1920×1080, 30 fps, **1500 frames = 50.0 s**, English captions, 11 shots.
- Styleframe: `video/styleframe/index.html` → `A-mushaf-macro.png`, `B-tap-x2.png`,
  `C-tajweed-dark.png`, `D-progress.png`, `E-lockup.png` (rendered with Playwright and looked at).
- `$SKILL` below is the root directory of the installed video-shotcraft skill (the folder that
  holds `SKILL.md`, `references/`, `demos/`, `assets/`, `gallery/`).
- Gallery index checked: `$SKILL/gallery/api/library.json`, revision `bdd94be16d60fa8f`
  (157 cards, 214 styles).

---

## 1. Product brief

**What it is.** Hifz Reader is a quiet Quran reader for memorisation (hifz). You recite from it and
tap the words you got wrong. The marks stay: later reads show the weak spots, repeated mistakes
show more strongly, and the history screens help you review. It runs entirely in the browser
(static Next.js export, IndexedDB, installable PWA); no accounts, no server.

**Audience.** People memorising the Quran, and their teachers or family, on a phone or laptop.

**One-sentence promise.** Recite, tap what you missed, and the page remembers it for next time.

**Tone.** Calm, reverent, paper and ink. The product has one accent colour and uses it only for
mistakes; the film does the same.

**Must-show features** (owner's list) and where they land:

| # | Feature | Shot |
|---|---------|------|
| F1 | Mushaf page, exact Madani lines, QPC glyph fonts | 2 |
| F2 | Start a recitation session; tap a word → tint; tap again → ×2 / ×3 deeper tint; range marking; undo | 3a, 3b |
| F3 | Past mistakes visible on the page, with intensity | 4 |
| F4 | Script switching Uthmani → Tajweed (colour, in dark) → IndoPak; marks stay on the same words | 5 |
| F5 | Verse-by-verse view with the English meaning | 6 |
| F6 | Progress: activity heatmap + streaks, 604-page mistake heatmap; Mistakes list jumps to the word | 7, 8 |
| F7 | Works offline in the browser, private, backup export | 9 |

Not in the product and therefore not in the film: AI, voice, audio recitation, accounts, sync.

**How it runs.** `npm run build` then `npm run preview` (serves `out/` on :4173).
`window.__hifz.seedDemo()` writes a deterministic fictional history (45 sessions, 400 marks).
`out/` on disk was built one commit before `HEAD`; **rebuild before the final capture.**

---

## 2. Requirement → execution decisions

| Requirement | Decision in this film |
|-------------|-----------------------|
| Reverent treatment of the Quran text | The Arabic is only ever shown from real 2x/4x screenshots of the running app; it is never re-typeset, mirrored, rotated in 3D, blurred, shaken, glitched or slammed. All cameras are flat 2D pan/zoom. Page changes happen by a dip to paper, never by sliding or tearing the text. |
| No text over the ayat | Fixed layout: a **caption column at x 96–650** and a **page zone at x ≥ 700**. Every camera position, including push-ins, keeps the whole page column inside the page zone (this caps zoom at 2.1). The app's own toast is captured at a 1300 px tall viewport, where it sits below the last line. |
| No hard-cut ayat while holding | Hold frames start and end on row boundaries where possible; the top and bottom 84 px of the page zone feather to the paper colour so a partial line fades instead of being sliced. |
| Pointer on the text | The pointer is a hollow "touch ring", never an arrow, so it does not cover glyphs. |
| One accent | Mistake red (`#c8472d` light / `#e8674c` dark) is used only for mistake tints, and for the single caption word that means "mistake". No other colour is introduced. |
| No music with vocals | **No music at all.** Sparse, non-tonal foley only, and a fully silent render as the second deliverable (see §3). |
| 35–50 s, 1920×1080, 30 fps | 1500 f = 50.0 s. Calm pacing needs the full 50 s for seven features; every shot keeps a hold of at least 30 f. |
| English captions / title cards | One kicker + one sentence + optional sub-line per shot; one title card (shot 9); wordmark at both ends. |
| Whole look grows from the product | Tokens in §4 are read from `src/app/globals.css` and computed styles; the UI sans resolved to Inter in the captures, so captions are set in Inter. |
| Real pages, safe data | Only `seedDemo()` data or an empty database. No real user data exists in the repo. |

### Deliberate deviations from skill defaults

Each of these is intentional. The final review should treat them as decided, not as misses.

| Rule / card | Default | What this film does | Why |
|-------------|---------|---------------------|-----|
| S1, pipeline stage 6 | Strong-drum electronic BGM | No BGM; foley only; silent variant | Subject and owner's constraint; many of the intended viewers avoid music alongside Quran text. |
| S1 SFX vocabulary | whoosh / riser / impact / sparkle | None of these; only real-object sounds (paper, switch, pencil) | Synthetic swells read as "tech promo" and as music-like. |
| Q8, promo-energy-arc ④ | Outro is the energy peak (`outro-group-photo-launch`) | Quiet lockup with a 2 s hold | A launch-style finale over Quran pages would break the tone. |
| promo-energy-arc breathing cards | 2–4 `paper-title-card`s | One (shot 9) | Captions and long holds already give the breathing; more cards would push the film past 50 s. |
| R2 hard-acceleration group entrance | Batch entrances accelerate | Not used; no batch fly-ins | Nothing flies in this film. |
| `crane-rise-reveal` | scale 3.2→1.0, row pulse (dark overlay 0→0.22) as rows enter, aims at bottom row | scale **2.1→1.0**, **no pulse over the text**, starts on the top rows (surah name, basmala) and pulls back | Zoom cap from the caption-column rule; an overlay flashing on ayat is not acceptable; reading order starts at the top. The one-progress-drives-both camera rule and the `Easing.out(quad)` curve are kept. |
| `input-trigger-moves` · cursor-performance | Arrow cursor with wrist-flick overshoot, 1.4× push pinned to the click point, hover brightening | Hollow touch ring, no overshoot, push 0.83→1.45 that lands on a caption-safe composition (ring and page share the camera layer, so they never drift apart) | Reverence and the caption column. Ripple timing (22 f spread / 26 f fade, decoupled) and "push starts on the click frame, holds, eases back" are kept. |
| `before-after-slider-scrub` | Fast whip 8→76 %, bounce to 70 %, slow scan **back** to 40 % | Right-to-left (reading direction), fast 8→76 %, settle to 72 % without bounce past it, slow scan **on** to 100 %, bar fades | Final state must show every past mark. Speed ratio kept at about 7:1 (card minimum 3:1). |
| `segmented-thumb-hero` | Control is 1080 px wide, alone on screen; best with two segments; new icon pops | Control is 554 px wide in the caption column with the page beside it; three segments, each move is one adjacent step; no icon pop | The result of the switch (the page) is the point. Thumb stays exactly 8 f `Easing.out(cubic)`; press 0.86 and 12 f ripple are kept. |
| `doc-park-left-pill-deal` | Document parks with ~35 % visible, keeps auto-scrolling; three pills land with outBack | Page parks **fully visible** at 0.56 scale, does not scroll; two verse blocks land with ease-out, no overshoot | No cropped or sliding ayat, no bounce on verse blocks. Deal cadence (about 38–42 f between items), opacity-before-position, and word-by-word darkening of the English line are kept. |
| `avatar-grid-radial-build-colorize` | 8×7 grid, 15 % turn red, 4 f per ring | 604-cell and 368-cell grids, the real proportion of hot cells (26 of 604), 3 f per ring | The data is the product's; ring count is 18 instead of 4, so the per-ring step is shortened to keep the build near 2 s. |
| `shot-transitions` A flash-cut | White flash, 5 f each side | Paper-coloured dip, 6 f each side | A white flash is a flash; paper is the product's own background. |
| C3 (annotations live in 3D space) | — | Not applicable: there is no 3D in the film. |
| Skill core idea 5 (beat-synced cuts) | — | Not applicable: no music. |

---

## 3. Data and audio constraints

### Data

- Database states allowed: **empty** (`__hifz.clearAll()`) or **seeded** (`__hifz.seedDemo()`), plus
  marks made during capture by scripted taps. Seed gives 45 sessions · 52 active days · current
  streak 5 · longest 8 · 400 mistakes; page 50 carries 12 pre-marked words.
- `seedDemo()` dates are relative to `Date.now()`, and the session bar shows a live timer. All
  captures run in **one script run with the clock fixed** (Playwright `page.clock`), `timezoneId:
  'UTC'`, `locale: 'en-GB'`, a fresh browser context per capture set. Record the fixed time in
  `layout.json`.
- Paired states (off/full overlay, each tap state, each script) are captured **from one page
  load** by changing the store (`__hifz.stores.settings.getState().set(...)`) or by real clicks,
  so glyph positions stay pixel-identical between the two halves of a pair.
- The Backup panel's storage-status box reads "Storage is not persistent yet…" in a headless
  browser. It is cropped out of the cutout (it is a browser-permission state, not product data).
- Nothing is edited in the app. Capture may inject nothing that changes Quran content.

### Audio

Decision: **no music, no ambient pad; foley only; plus a silent version.**

Reasoning. The film shows Quran text for most of its length. A sung or vocal track is excluded by
the brief. Instrumental music and synth pads are still music, and a meaningful share of the
people this app is for prefer not to have music with the Quran, so a pad would cost trust and add
nothing the picture needs. Silence alone can feel like a broken file on social platforms, so the
default render carries a few quiet real-object sounds that confirm the on-screen actions (a tap,
a page, a pencil). They are non-tonal, non-rhythmic and optional: the captions carry the whole
message, and the film must read complete with the sound off.

- Deliverables: `promo.mp4` (foley) and `promo-silent.mp4` (no audio track content), from the same
  timeline through one boolean input prop `sfx` (default `true`), following the skill's `bgm`
  prop pattern.
- Allowed sources, all in `$SKILL/assets/audio/sfx/`: `paper/paper-slide`, `paper/paper-move-quick`,
  `paper/paper-page-turn`, `text/pencil-write-short`, `ui/switch-tap`, `ui/switch-light`,
  `ui/switch-click-quick` (the three `switch-*` files are the real-switch recordings named in
  sound-design §3.3). Every file must be auditioned in the cut; drop any that reads as synthetic.
- Not allowed: anything in `riser/`, `impact/`, `light/`, `scifi/`, `transition/` whooshes, the
  tonal `ui-*` files, chimes, and any sample with pitch or rhythm.
- Levels: quiet. Start at 0.18–0.30 against measured peaks (sound-design §4.1), never louder than
  a soft desk sound. Repeated taps use a volume ladder (0.30 → 0.24 → 0.20).
- No sound on shots 1 (after the first second), 9 and 11 beyond what is listed; the film ends in
  silence.
- Pins are written relative to shot starts (`SHOTS.x.from + n`) and corrected for encoder offset
  per S5.

---

## 4. Visual direction

### Directions considered

| Direction | Idea | Motion tokens | Verdict |
|-----------|------|---------------|---------|
| **A. Paper and ink, quiet** | The app as it is: warm paper, ink, one red. Flat camera, captions in the margin like marginalia, one dark breath for Tajweed. | 42 f moves, symmetric ease-in-out, overshoot 1.0, squash 0 | **Chosen.** It is the product's own voice and satisfies every reverence rule without workarounds. |
| B. Night study | Whole film in the true-dark theme, Tajweed colours as the hero. | 48 f moves, ease-in-out, overshoot ≤ 1.02 | Rejected. The default and most recognisable look is light paper, and the single-accent idea reads weaker in dark. Kept as one shot. |
| C. The page as an object | Mushaf page as a physical sheet on a desk, tilted 2.5D orbit, depth of field. | 30 f moves, bezier(0.25,0.46,0.45,0.94), overshoot 1.04 | Rejected. Perspective and blur on ayat count as distortion, and the app has no such material. |

### Colour tokens (from `src/app/globals.css`)

| Token | Light | Dark | Film use |
|-------|-------|------|----------|
| background / paper | `#f7f3ea` | `#0b0b0c` | Stage background, dips, feathers |
| foreground / ink | `#1f1b16` | `#ece8df` | Captions, wordmark, touch ring |
| card | `#fbf8f1` | `#141416` | Segmented thumb, chips |
| muted / secondary | `#efe9dc` | `#1b1b1e` | Segmented track |
| muted-foreground | `#756e61` | `#8b877e` | Kicker, sub-line |
| accent | `#ece5d6` | `#1f1f23` | — |
| border | `#e6dfd0` | `#232326` | Hairlines on UI |
| input | `#e0d8c7` | `#2a2a2e` | Dark segmented thumb |
| ring | `#b3aa98` | `#4a4740` | Caption rule |
| **mistake** (= destructive) | `#c8472d` | `#e8674c` | Tints, the one accent word |
| chart-1…5 (activity levels) | `#e6dfd0 #c9bfab #a19783 #6e6658 #3a342b` | `#1d1d20 #3a3833 #66625a #a39e93 #ece8df` | Calendar cells |
| Surah-header hairline | ink at 18 % opacity, 1 px | same rule | Lockup hairline |

Mistake tint (word level 1–4): `color-mix(in oklab, mistake α, transparent)` with α = 14 %, 24 %,
32 %, 40 %, painted as a centred band 74 % of the word height, radius 0.3 em. In a live session a
word also gets a 1.5 px solid mistake outline (offset 1 px); a range anchor gets a 1.5 px dashed
outline (offset 2 px). Measured in the running app: tap ×1 → level 1, ×2 → level 2, ×3 → level 3;
level 4 only appears on older, recurring words. The tint transition is 160 ms (5 f). The film
never redraws these: they come from screenshots.

Tajweed colours come from the V4 colour font palettes and are only ever seen in screenshots.

### Type

| Role | Font | Size / weight / tracking | Notes |
|------|------|--------------------------|-------|
| Quran text | QPC V2 page fonts (`p{N}-v2`), QPC V4 tajweed (`p{N}-v4`), IndoPak Nastaleeq, Uthmanic Hafs (basmala, verse view), SurahNames | — | **Screenshots only.** Never loaded into the film project. |
| Wordmark | Inter | 124 px / 600 / −0.035 em | With the app icon glyph ح (from `public/icons/icon-512.png`, shown at 168 px) |
| Title card (shot 9) | Inter | 96 px / 600 / −0.03 em, line-height 1.12 | |
| Caption sentence | Inter | 66 px / 600 / −0.022 em, line-height 1.1 | Q11: ≥ 56 px |
| Sub-line | Inter | 34 px / 400 / −0.005 em, line-height 1.32, muted-foreground | Q11: ≥ 32 px |
| Kicker | Inter | 32 px / 500 / +0.2 em, uppercase, muted-foreground | Echoes the app's section labels ("PROGRESS") |
| Counter chips, segmented labels | Inter | 34 px / 500 tabular; 22 px / 500 | |

The product declares `ui-sans-serif, system-ui, …`; on the capture machine this resolved to
Inter, so the film pins **Inter** (bundle the font files in the film project; do not rely on a
system font). UI text inside screenshots is "texture" and is not meant to be read at 0.83 scale.

### Layout, radii, spacing

- Frame 1920×1080. Outer margin 96 px. Caption column x 96–650, block vertically centred, order:
  kicker → 64×1 px rule (ring colour) → sentence → sub-line, 30 px apart.
- Page zone x 700–1920. Feather 84 px top and bottom, only over the page zone.
- Product radius scale: base 10 px (`--radius: 0.625rem`), sm 6, md 8, lg 10, xl 14; word token
  0.3 em; heatmap cell 2 px. Film chips use 10 px; the segmented control is the product's at
  ×1.7 (track radius 17, thumb radius 14, padding 3).
- Shadows: only the product's `shadow-sm` (thumb, session bar inside screenshots). No glows, no
  gradients, no grain, no vignette.

### Motion personality tokens

Preset: **calm care** (低能量 × 严肃), tuned slightly slower on camera moves.

| Token | Value |
|-------|-------|
| Main move duration | 42 f |
| Easing | symmetric ease-in-out, `bezier(0.45, 0, 0.55, 1)`; camera pull-back in shot 2 keeps the card's `Easing.out(quad)` |
| Overshoot / squash | 1.0 / 0 everywhere |
| Element entrance | opacity + 14 px rise, 12 f ease-out. No blur and no scale on Arabic. English captions may use blur 6 px → 0. |
| Product micro-timings (kept real) | word tint 5 f; segmented thumb 8 f; focus pulse 48 f |
| Shot change | dip to paper: 10 f out, 10 f in (6/6 for the click-through in shot 8) |
| Camera | flat 2D only; no shake, no rotation, no depth of field, no motion blur |
| Holds | ≥ 30 f after the last change in every shot; wordmark ≥ 30 f at both ends |
| Three words for the motion | still, patient, exact |

Self-check: the three words match the brand words (quiet, calm, focused), and the same tokens
drive entrances, transitions and holds.

---

## 5. Camera compositions

All reader and screen textures are captured at a **1920×1300 viewport**. PageCam maps
`screen = (app − c) × s + (960, 540)`; children are positioned in app CSS px.

| Name | c (app x, y) | s | What is in frame | Used in |
|------|--------------|---|------------------|---------|
| MACRO | (797.5, 308.1) | 2.10 | Surah name, basmala, rows 1–5; page column at screen x 730–1872 | 2 start (styleframe A) |
| P | (848, 578) | 1.00 | Whole page 50 (screen x 800–1344, y 43–1012) and the folio; header and page arrows out of frame | 2 end, 4, 6 start |
| F | (790, 650) | 0.8308 | The whole app viewport: page at screen x 875–1327, toast at y 962–1010, session bar at x 1685–1879, y 1023–1070 | 3a, 3b start |
| TAP | (798.3, 422.1) | 1.45 | Rows 1–9, tapped word 3:4:6 at about (1206, 467) | 3a (styleframe B) |
| R | (770, 885) | 1.30 | Rows 5–15 from a row boundary, toast at y 895–970; session bar out of frame | 3b |
| SCRIPT | (810.3, 400.1) | 1.636 | Surah name to row 8/9; page column at screen x 760–1650 | 5 (styleframe C) |
| PROG | (703.2, 581.7) | 1.05 | Whole Progress content, screen x 860–1599, y 30–1053 | 7 (styleframe D) |
| LIST | (731, 495) | 1.30 | Mistakes heading, filters, first 8 rows; column at screen x 800–1715 | 8 first half |
| J | (770, 757) | 1.30 | Rows 3–15 of page 50, focus word 3:7:29 at about (900, 540) | 8 second half |

Texture edges fall on flat paper, so the stage background (`#f7f3ea`) continues them without a
seam. Recheck this on the first still of each composition.

---

## 6. Feature → shot mapping

Card names and style-keys are validated against `library.json`. Demo paths are relative to
`$SKILL` and were confirmed to exist. Gallery sample = `$SKILL/gallery/media/<file>`; the mp4s are
**not present locally** (only some posters are) — run `$SKILL/gallery/fetch-media.sh`, or view
<https://vincentwei1021.github.io/video-shotcraft/library.html>. Motion samples were not viewed
while writing this spec; card text and the demo source are the references.

| Shot | Feature | Card | style-key | Demo TSX (参考实现) | Gallery sample | Why this card |
|------|---------|------|-----------|--------------------|----------------|---------------|
| 1 | Brand | `brand-ink-open` | `brand-ink-open` | `demos/typography/brand-ink-open/BrandInkOpen.tsx` | `gallery/media/brand-ink-open.mp4` | Ink line, letterpress wordmark, full 1 s hold: the library's quiet paper opening. Crosshair becomes the app's surah-header hairline. |
| 2 | F1 mushaf | `crane-rise-reveal` | `crane-rise-reveal` | `demos/opening/crane-rise-reveal/CraneRiseReveal.tsx` | `gallery/media/crane-rise-reveal.mp4` | "This line is one of a whole page": start on the glyphs, pull back to the exact 15-line page. One hero, one complete move (Q5). |
| 3a | F2 session, tap ×1/×2/×3 | `input-trigger-moves` | `cursor-performance` | `demos/interaction/input-trigger-moves/CursorPerformancePunchIn.tsx` | `gallery/media/cursor-performance.mp4` | First-person "you are using it": click, push in on the click, hold, ease back. Used once in the film. |
| 3b | F2 range, undo | (same take as 3a, no new hero) | — | same file; ring and ripple only | — | Continues the hand from 3a at one calm zoom. No second punch-in (card limit: ≤ 2 triggers per film; this film uses 1). |
| 4 | F3 past mistakes | `before-after-slider-scrub` | `before-after-slider-scrub` | `demos/data/before-after-slider-scrub/BeforeAfterSliderScrub.tsx` | `gallery/media/before-after-slider-scrub.mp4` (poster: `gallery/media/poster/before-after-slider-scrub.jpg`) | The product really has both states (Past mistakes: Off / Full) on an identical layout, which is this card's precondition. |
| 5 | F4 scripts | `segmented-thumb-hero` | `segmented-thumb-hero` | `demos/interaction/segmented-thumb-hero/SegmentedThumbHero.tsx` | `gallery/media/segmented-thumb-hero.mp4` | The app's Script control is a segmented control; its 8-frame thumb is the cause, the page is the effect. |
| 6 | F5 verse by verse | `doc-park-left-pill-deal` | `doc-park-left-pill-deal` | `demos/ui-entrance/doc-park-left-pill-deal/DocParkLeftPillDeal.tsx` | `gallery/media/doc-park-left-pill-deal.mp4` (poster: `gallery/media/poster/doc-park-left-pill-deal.jpg`) | The source stays on screen while its meaning is dealt out slowly, one verse at a time. |
| 7 | F6 heatmaps, streak | `avatar-grid-radial-build-colorize` | `avatar-grid-radial-build-colorize` | `demos/data/avatar-grid-radial-build-colorize/AvatarGridRadialBuildColorize.tsx` | `gallery/media/avatar-grid-radial-build-colorize.mp4` (poster: `gallery/media/poster/avatar-grid-radial-build-colorize.jpg`) | A grid grows in place, then a few cells turn red: exactly what the 604-page map is. |
| 8 | F6 Mistakes → word | `shot-transitions` | `flash-cut` | `assets/lib/FlashCut.tsx` (usage: `template/src/aifl/Main.tsx`; click-confirm values in `demos/interaction/type-and-filter/TypeAndFilter.tsx`) | `gallery/media/flash-cut.mp4` | Click a row, push through, land on the word. The landing uses the product's own focus pulse. |
| 9 | F7 private, offline, backup | `paper-title-card` | `paper-title-card` | `demos/typography/paper-title-card/PaperTitleCard.tsx` | `gallery/media/paper-title-card.mp4` (poster: `gallery/media/poster/paper-title-card.jpg`) | A statement, pressed onto paper word by word; the one breathing card of the film. |
| 10 | Brand close | no card (new, minimal) | — | — | — | Fade-in lockup and hold. Scope: opacity and one hairline. Risk: none beyond type rendering. Reuses only the 1 s hold rule from `brand-ink-open`. |
| all seams | — | `shot-transitions` | `shot-transitions-6` (黑场字卡) fade timings only | `demos/transition/shot-transitions/BlackCardTransition.tsx` | `gallery/media/shot-transitions-6.mp4` | Dip to the background colour, 10 f / 10 f, with no card in between. |

Backups if a card fails on real material: shot 2 → `tension-camera-moves` · `slow-push-in`
(`demos/camera/tension-camera-moves/SlowPushIn.tsx`) reversed; shot 4 → plain staggered 5 f tint
fade by level; shot 6 → `blur-slide` on the English lines only.

Shared components to copy from `$SKILL/assets/lib/`: `PageCam.tsx` (flat mode only),
`Caption.tsx`, `FlashCut.tsx`, `helpers/rand.ts`, `helpers/motion.ts`. Capture script base:
`$SKILL/assets/scripts/capture-template.mjs`.

Technique audit (P4): each hero technique appears once — letterpress open (1), camera pull-back
(2), punch-in (3a), slider (4), thumb (5), park-and-deal (6), grid build/colourise (7),
click-through (8), title card (9). The touch ring appears in 3a/3b, 5 and 8 as a pointer, not as
a hero.

---

## 7. Storyboard

Time is `m:ss` at 30 fps. "Asset" names refer to §9.

| # | time | shot | key motion |
|---|------|------|------------|
| 1 | 0:00–0:02.7 | **Brand open.** Paper. Icon glyph ح, wordmark "Hifz Reader", hairline, "A quiet Quran reader for memorisation". Asset: `brand/icon`. Caption: none besides the lockup. | Hairline draws from the centre outwards (16 f). Glyph and wordmark letters press in (scale 1.6→1, blur 6→0 on Latin letters; the glyph only fades). Tagline types at 0.7 f/char with an ink block cursor. Wordmark static for 34 f. Exit: rise 40 px, fade, 7 f. SFX: `pencil-write-short` under the hairline, very low. → dip to paper into 2. |
| 2 | 0:02.7–0:07.9 | **Mushaf.** Page 50 (Al ʿImran opening), Uthmani, light, **empty database** so the page is clean. Asset: `reader/clean` + 4x page cutout. Caption: MUSHAF / "The Madani mushaf, line for line." / "604 pages · 15 lines · the King Fahd Complex glyph fonts". | Fade in at MACRO, hold 20 f on the surah name, basmala and first rows. One camera move MACRO→P over 96 f, `Easing.out(quad)`, scale and aim on one progress value; rows enter from below. No overlay or pulse on the text. Full page static 32 f. SFX: `paper-page-turn` at the fade-in, low. → continuous camera into 3a (no cut). |
| 3a | 0:07.9–0:14.1 | **Recite and tap.** Same page, empty DB. Session bar idle → active. Word 3:4:6 (ٱلْفُرْقَانَ, row 3) goes level 1 → 2 → 3. Toast "Marked ×3 · Undo", bar "0:03 · 3 mistakes". Assets: `session/*`. Caption: RECITE / "Tap the word you missed." / "Tap it again and the tint deepens." + chips ×1 ×2 ×3 (the current one filled with the matching tint). | Camera eases P→F (24 f). Ring glides to "Start recitation", click (press + ripple), bar swaps to the active state. Ring travels to the word (30 f). Tap 1: push F→TAP starts on the click frame (12 f); tint fades in 5 f. Taps 2 and 3 follow 20 f apart. Hold 18 f, ease back to F (18 f), hold 30 f with toast and bar readable. SFX: `switch-click-quick` on Start; `switch-tap` ×3 with a volume ladder. |
| 3b | 0:14.1–0:18.4 | **Range and undo.** Same session. A stray tap on 3:6:5 is undone from the toast; then long-press 3:7:14, tap 3:7:18 → five words marked, toast "Marked 5 words · Undo". Assets: `session/*`. Caption: RECITE / "Mark a whole run. Undo a slip." / "Long-press the first word, tap the last." | Camera F→R (18 f). Ring taps the stray word (tint + outline, toast "Marked"), moves to Undo, clicks: the mark fades out in 5 f, toast leaves. Ring moves to the first word, presses and holds 14 f (the product's long-press is 450 ms): dashed anchor appears. Ring moves to the last word, taps: five words tint together (as the product does). Hold 30 f. SFX: `switch-tap` (stray), `switch-light` (undo), `switch-tap` (range end). → dip to paper into 4. |
| 4 | 0:18.4–0:23.1 | **The page remembers.** Page 50, **seeded**, no session. Before = Past mistakes Off; after = Full (12 tinted words at four strengths). Assets: `reader/seeded-off`, `reader/seeded-full`. Caption: NEXT TIME / "The page remembers." / "A deeper tint means missed more often, more recently." | At P. A 2 px ink hairline with a small round handle (handle sits on the folio row, below the text) starts 8 % in from the right edge of the page. Fast sweep to 76 % (16 f, ease-out), settles to 72 % (10 f), pauses 14 f, then scans slowly on to 100 % (48 f) and fades. The "after" layer is clipped to the right of the bar. Hold 33 f. SFX: `paper-slide` on the fast sweep only. → dip to paper into 5. |
| 5 | 0:23.1–0:29.9 | **Scripts.** Page 50, seeded. Uthmani light → Tajweed light → Tajweed dark → IndoPak dark. Marked words 3:2:3, 3:2:5, 3:3:2, 3:3:7 stay in view throughout. Assets: `scripts/*`, film-built segmented control. Caption: SCRIPTS / "Change the script. Your marks stay on the same words." + segmented control Uthmani · Tajweed · IndoPak under the sentence. | At SCRIPT. Ring enters from the lower left (20 f), clicks "Tajweed": thumb slides 8 f; page dips out 10 f and Tajweed fades in 14 f. Hold 32 f. Lights down: light and dark Tajweed captures cross-dissolve over 26 f (identical layout, so no ghosting); stage, captions and control change to the dark tokens on the same curve. Hold 20 f. Ring clicks "IndoPak": thumb 8 f, dip, IndoPak in. Hold 32 f. SFX: `switch-click-quick` on each click; nothing on the lights-down. → dip to paper (back to light) into 6. |
| 6 | 0:29.9–0:34.6 | **Verse by verse.** Page 50 seeded, Uthmani light; then verse blocks 3:1 and 3:2 from the verse-by-verse layout (Arabic, tints on the same words, Saheeh International English). Assets: `reader/page-cutout`, `verses/3-1`, `verses/3-2`. Caption (normal caption column): MEANING / "Verse by verse, with the meaning." / "English: Saheeh International". | Page starts at P and parks: one curve, 30 f ease-in-out, to scale 0.56 at the left of the page zone (screen x 700–1005, y 268–811), whole page visible, clear of the caption column. Verse blocks sit to its right at scale 1.316 (x 1060–1860; 3:1 at y 195–527, 3:2 at y 553–886). Block 3:1 lands at f44 (opacity 6 f, then 14 px rise 12 f, no overshoot); block 3:2 at f78. The English line of each block darkens word by word after it lands. Hold 32 f. SFX: `paper-move-quick` ×2, second quieter. → dip to paper into 7. |
| 7 | 0:34.6–0:39.8 | **Progress.** `/progress`, seeded: totals (45 · 52 · 5 days · 8 days · 400), recitation calendar, "Mistakes across the Quran" 604-page map. Asset: `progress/seeded` + cell table. Caption: PROGRESS / "Your streak, and a map of all 604 pages." / "The redder the square, the more mistakes on that page." | At PROG, camera fixed. Labels and totals fade in (20 f). Act 1: both grids grow in place from the centre of the block in rings, 3 f per ring plus 0–3 f seeded jitter, each cell opacity + scale 0.8→1, all in the neutral colour. Act 2: calendar days ink in (chronological order) and 26 map cells turn red at scattered seeded times over 42 f, by revealing the real seeded texture. Hold 36 f. SFX: none, or one low `pencil-write-short` trimmed to act 2. → dip to paper into 8. |
| 8 | 0:39.8–0:44.5 | **Mistakes → the word.** `/mistakes`, seeded, sorted "Most repeated": first row ×8 · 3:7. Then the reader at `/?v=3:7&w=29` (mushaf layout), word تَأْوِيلَهُۥٓ on row 9 with the product's focus pulse. Assets: `mistakes/list`, `reader/seeded-full`. Caption: REVIEW / "Every mistake, one tap from its word." / "Most repeated first." | At LIST. Ring glides to the first row (24 f), clicks: two concentric ripples 3 f apart; camera pushes from LIST to c = (781, 420), s = 1.5 over 16 f (the list column stays right of x 700, so the caption column is never crossed). Paper dip centred on the cut (6 f each side). Reader appears at J; the focus ring expands and fades over 48 f exactly as `hifz-focus-pulse` does (ink 35 % → 0, spread 0 → 0.45 em, drawn outside the word). Hold 35 f. SFX: `switch-tap` on the click, `paper-page-turn` under the dip. → dip to paper into 9. |
| 9 | 0:44.5–0:47.3 | **Private.** Paper. Left: "No account. No server. Works offline." (three short lines, 96 px). Right: the real Backup block from Settings ("Your sessions and mistakes live only on this device. 45 sessions · 400 mistakes stored." + Export backup / Import backup). Asset: `settings/backup`. Sub-line: "Your marks stay in this browser. Export a backup any time." | Words press in one by one (card recipe: scale 1.28→1, blur 7→0, 9 f each, 4 f apart; Latin text only). Backup block fades and rises 14 px at f20. No accent word (nothing here is a mistake); the rule under the text draws at f16–34. Hold 36 f. No SFX. → dip to paper into 10. |
| 10 | 0:47.3–0:50.0 | **Close.** Lockup again: glyph, "Hifz Reader", hairline, new line "Memorise, one word at a time." Asset: `brand/icon`. | Lockup fades in as one piece (24 f, ease-in-out), hairline draws under it. Static for 57 f to the last frame. Ends on paper, in silence. |

Caption copy is final for implementation but must be re-read against the finished picture (C1).
No sentence repeats, and the closing line is not used earlier (P4).

---

## 8. Frame-level timeline

> Planning timeline (1500 f). The film was re-timed after the final review: the shipped frame
> numbers, durations and QA frames are in §12 "Review round 1".

`SHOTS` is the single source of truth; captions, transitions and SFX derive from it.

| shot | from | duration | content |
|------|------|----------|---------|
| 1 `open` | 0 | 81 | 0–16 hairline · 8–40 glyph + wordmark · 28–54 tagline types · 40–74 wordmark static · 74–81 exit |
| 2 `mushaf` | 81 | 156 | 0–8 fade in at MACRO · 8–28 hold · 28–124 MACRO→P · 124–156 hold. Caption in 4–20. |
| 3a `recite` | 237 | 186 | 0–24 P→F · 14–38 ring to Start · 38 click · 40–48 bar idle→active · 48–78 ring to word · 80 tap 1 + push 80–92 · 100 tap 2 · 120 tap 3 · 120–138 hold · 138–156 back to F · 156–186 hold |
| 3b `range` | 423 | 128 | 0–18 F→R · 6–22 ring to stray word · 24 tap · 26–46 ring to Undo · 48 undo click · 48–53 mark fades · 52–68 ring to first word · 68–82 long-press, anchor at 82 · 84–96 ring to last word · 98 tap, five words · 98–128 hold |
| 4 `remember` | 551 | 141 | 0–10 dip in at P · 10–20 bar at 8 % · 20–36 fast to 76 % · 36–46 settle 72 % · 46–60 pause · 60–108 slow to 100 % · 100–110 bar fades · 108–141 hold |
| 5 `scripts` | 692 | 204 | 0–10 dip in at SCRIPT · 10–30 ring in · 32 click Tajweed · 32–40 thumb · 36–46 page out · 46–60 Tajweed in · 60–92 hold · 92–118 lights down · 118–138 hold · 130–142 ring hop · 144 click IndoPak · 144–152 thumb · 148–158 out · 158–172 IndoPak in · 172–204 hold |
| 6 `verses` | 896 | 142 | 0–10 dip in (light) · 10–40 page parks · 44–58 block 3:1 · 58–74 its English darkens · 78–92 block 3:2 · 92–110 its English darkens · 110–142 hold |
| 7 `progress` | 1038 | 156 | 0–10 dip in at PROG · 6–26 labels and totals · 14–72 grids grow · 78–120 colourise · 120–156 hold |
| 8 `review` | 1194 | 141 | 0–10 dip in at LIST · 10–34 ring to row 1 · 36 click · 36–52 push · 46–58 paper dip (cut at 52) · 52– reader at J · 58–106 focus pulse · 106–141 hold |
| 9 `private` | 1335 | 84 | 0–8 dip in · 4–40 words press in · 16–34 rule · 20–32 Backup block · 40–76 hold · 76–84 dip out |
| 10 `close` | 1419 | 81 | 0–24 lockup in · 10–26 hairline · 24–81 hold |
| **total** | | **1500** | 81+156+186+128+141+204+142+156+141+84+81 |

Source files (suggested) and QA frames (absolute frame numbers for `npx remotion still`):

| shot | source file | QA frame 1 | QA frame 2 |
|------|-------------|-----------|-----------|
| 1 | `src/shots/Open.tsx` | 30 — letters mid-press, hairline done | 60 — lockup fully static |
| 2 | `src/shots/Mushaf.tsx` | 99 — MACRO hold: glyph edges sharp, caption column clear (compare styleframe A) | 221 — full page, 15 rows, nothing cut |
| 3a | `src/shots/Recite.tsx` | 347 — TAP, level 2 tint, ring on the word (compare styleframe B) | 407 — F, toast "Marked ×3", bar "3 mistakes" |
| 3b | `src/shots/Recite.tsx` | 513 — dashed anchor, stray mark gone | 540 — five words marked, toast "Marked 5 words" below the text |
| 4 | `src/shots/Remember.tsx` | 591 — bar at 72 %, both states visible, edges aligned | 676 — all marks shown, bar gone |
| 5 | `src/shots/Scripts.tsx` | 767 — Tajweed light | 820 — Tajweed dark (compare styleframe C); also check 882 — IndoPak dark |
| 6 | `src/shots/Verses.tsx` | 956 — page parked whole and clear of the caption, block 3:1 landed | 1021 — both blocks, English fully dark |
| 7 | `src/shots/Progress.tsx` | 1088 — grids mid-growth, all neutral | 1178 — colourised (compare styleframe D) |
| 8 | `src/shots/Review.tsx` | 1238 — ripples on row 1, push under way | 1284 — reader, focus ring around تَأْوِيلَهُۥٓ, not over it |
| 9 | `src/shots/Private.tsx` | 1365 — words mid-press, Backup block in | 1395 — static |
| 10 | `src/shots/Close.tsx` | 1431 — lockup half in | 1479 — static (compare styleframe E) |

Extra checks at every QA frame: no caption or UI overlay touches Arabic; no glyph is hard-cut by
the frame edge; shrink the frame to 480 px wide and read every caption.

### SFX pin table (intents; relative to shot `from`)

| pin | sound | volume (start value) | picture action |
|-----|-------|----------------------|----------------|
| `open + 2` | `text/pencil-write-short` (cut to 16 f) | 0.18 | hairline draws |
| `mushaf + 0` | `paper/paper-page-turn` | 0.22 | page appears |
| `recite + 38` | `ui/switch-click-quick` | 0.26 | Start recitation |
| `recite + 80 / 100 / 120` | `ui/switch-tap` | 0.30 / 0.24 / 0.20 | taps ×1, ×2, ×3 |
| `range + 24` | `ui/switch-tap` | 0.24 | stray tap |
| `range + 48` | `ui/switch-light` | 0.22 | Undo |
| `range + 98` | `ui/switch-tap` | 0.26 | range end |
| `remember + 20` | `paper/paper-slide` (cut to 26 f) | 0.20 | fast sweep |
| `scripts + 32`, `scripts + 144` | `ui/switch-click-quick` | 0.24 | script clicks |
| `verses + 44`, `verses + 78` | `paper/paper-move-quick` | 0.22 / 0.16 | verse blocks land |
| `review + 36` | `ui/switch-tap` | 0.26 | row click |
| `review + 46` | `paper/paper-page-turn` | 0.20 | jump to the page |

Shots 7, 9 and 10 are silent. Give every sample an explicit `durationInFrames`.

---

## 9. Capture list

One script, `video/capture/capture.mjs`, based on `$SKILL/assets/scripts/capture-template.mjs`.
Common settings unless stated: base `http://localhost:4173`; viewport **1920×1300**;
`deviceScaleFactor: 2` for full-viewport textures; element cutouts at **4** (a second context at
`deviceScaleFactor: 4`, same state); `colorScheme` matching the theme; fixed clock; `UTC`;
`en-GB`. Settings are injected before load into `localStorage['hifz-settings']`
(`{state:{script, layout, fontScale:1, showTranslation:true, showWordByWord:false,
mistakeOverlay, lastPage:1}, version:1}`) and `localStorage['theme']`. Wait for
`[data-reader-ready="true"]` (reader) or `[data-screen-ready="true"]` (other routes), then
`document.fonts.ready`, then 700 ms. Move the mouse off the page before each screenshot.

Selectors below were checked against the running preview (counts and boxes read with Playwright; the Start button, word taps, shift-click range, Undo, the script and overlay store flips, the Settings sheet and the Mistakes row click were all exercised).

| Set | Route · settings · state | Captures | Selectors / notes |
|-----|--------------------------|----------|-------------------|
| `brand/icon` | — | `public/icons/icon-512.png` as is (shown at 168 px) | If a larger glyph is wanted, re-render with `src/features/pwa/make-icons.cjs` at 1024 px. |
| `reader/clean` | `/?p=50` · uthmani, mushaf, light, overlay full · **empty** (`clearAll()` then reload) | Full 2x. Page cutout at 4x. | Page: `[data-glyph-page]` (app box 688,81,544,969). Rows: `[data-row="surah"]`, `[data-row="basmala"]`, `[data-row="text"]` (13 of them, 65 px each from y 210). Header: `header`. |
| `session/*` | Same load as `reader/clean`, then real clicks. Clock installed so the timer can be stepped. | One full 2x texture **and** 4x cutouts of the affected rows for each state: `s0` idle; `s1` after clicking Start (bar "0:00 · 0 mistakes · Free recitation · Finish"); `s2`/`s3`/`s4` after taps 1/2/3 on 3:4:6; `s5` after a tap on 3:6:5; `s6` after clicking Undo; `s7` after long-press on 3:7:14 (dashed anchor); `s8` after tapping 3:7:18 (five words). | Start: `[data-session-bar="idle"] button` (first; app box 1670,1238,171,44; one click starts a free recitation with no dialog — the second button opens the range dialog, do not click it). Active bar: `[data-session-bar="active"]`, count in `[data-session-count]`. Words: `[data-word-key="3:4:6"]` etc.; state attributes `data-m`, `data-s`, `data-anchor`. Long-press: mouse down for ≥ 450 ms, or shift-click. Toast: `[data-sonner-toast]` (app box 782,1158,356,58), Undo: `[data-sonner-toast] button` with text "Undo". Toast texts seen: "Marked", "Marked ×2", "Marked ×3", "Marked 5 words". Word boxes at this viewport: 3:4:6 (933,346,70,51), 3:6:5 (1143,540,67,51), 3:7:14 (958,669,36,51), 3:7:18 (768,669,40,51). |
| `session/bar` | within `session/*` | Bar cutouts at 4x: idle; active at 0:00/0; 0:03/3; 0:04/3; 0:05/3 | Step the clock (`page.clock.runFor`) to get each timer text. The bar is only in frame at F. |
| `session/toast` | within `session/*` | Toast cutouts at 4x: "Marked ×3", "Marked", "Marked 5 words" | The toast lives about 4 s; capture right after the click. |
| `reader/seeded-off`, `reader/seeded-full` | `/?p=50` · uthmani, mushaf, light · **seeded** (`seedDemo()` then reload) · one load, flip `mistakeOverlay` `'off'` ↔ `'full'` through the store | Full 2x each; page cutout 4x each | Expect `.word-token[data-m]` count 0 vs 12 (3:2:3, 3:2:5, 3:3:2, 3:3:7, 3:4:18, 3:5:4, 3:6:2, 3:6:9, 3:7:1, 3:7:11, 3:7:29, 3:8:2). |
| `scripts/uthmani-light`, `scripts/tajweed-light`, `scripts/tajweed-dark`, `scripts/indopak-dark` | `/?p=50` · seeded · overlay full · script set through the store in place; theme through the Settings control `[data-setting="theme"] [data-option="dark"]` | Full 2x each; page cutout 4x each | After each change wait for fonts again (1.2 s). Render modes seen: `qpc`, `tajweed-colr`, `indopak` on `[data-reader-ready]` `data-render-mode`. Word boxes move between scripts; export them all to `layout.json`. Check that the light and dark Tajweed captures differ only in colour (pixel-diff the glyph mask). |
| `settings/script-control` | Settings sheet open (`button[aria-label="Reading settings"]`) | 4x cutouts of `[data-setting="script"]` in each state, light and dark | Reference only: the film builds the control from these values and must match them at rest. Options: `[data-option="uthmani|tajweed|indopak"]`. |
| `reader/page-cutout` | = `reader/seeded-full` | Page cutout 2x is enough (shown at ≤ 1.0) | For the parked page in shot 6. |
| `verses/3-1`, `verses/3-2` | `/?p=50` · seeded · layout `verses`, uthmani, light, translation on | 4x element cutouts | `[data-verse-block="3:1"]`, `[data-verse-block="3:2"]` (app boxes 608×252 and 608×253). Also record the bbox of each block's English paragraph for the word-by-word darkening mask. |
| `progress/seeded` | `/progress` · seeded · light | Full 2x; cell table in `layout.json` | Totals: `[data-stat]` with keys `sessions, activeDays, current, longest, mistakes`. Calendar: `[data-day]` (368 cells, `data-level`, 10 px). Map: `[data-page-cell]` (604 cells, `data-count`, 20.56 px, pitch 23.56 px, 30 columns, radius 2 px; 26 with `data-count` ≠ 0). For each cell store bbox and computed background. The empty database shows "No sessions yet" with no grids, so the neutral state is drawn in the film: a square of the level-0 colour (`rgb(230,223,208)`) over each cell, removed in act 2. |
| `mistakes/list` | `/mistakes` · seeded · light · default sort "Most repeated" | Full 2x; row cutout of the first row at 4x | Rows: `a[data-mistake-row]` (first is `3:7:29`, ×8, `href="/?v=3:7&w=29"`). Groups: `[data-surah-group]`. |
| `reader/focus` | `/?v=3:7&w=29` · seeded · mushaf, uthmani, light | Not a new texture: reuse `reader/seeded-full`; record the bbox of `[data-word-key="3:7:29"]` | The jump sets `[data-focus]` and runs `hifz-focus-pulse` for 1.6 s. The film draws that pulse from the CSS keyframes instead of trying to freeze it. |
| `settings/backup` | Settings sheet open · seeded · light | 4x cutout of `[data-section="backup"]`, clipped to end above `[data-persist]` | Must read "45 sessions · 400 mistakes stored." — use a fresh seeded context (a context that also ran a session shows 46 · 402). |

`layout.json` must hold, per set: viewport, fixed clock time, page box, every row box, the box of
every word named in this spec in every script, session bar / toast / Start / Undo boxes, verse
block boxes, all heatmap cells, totals, the first mistake row, and the Backup crop.

Capture rules for sharpness (Q2): anything shown above 1.2× uses the 4x cutout, cross-faded in
over 6 f on top of the 2x texture; magnify with CSS `zoom`, not `transform: scale`, as `PageCam`
does.

---

## 10. Checks before release to stage 4

- Features F1–F7 each have a shot (§1). ✔
- Every hero technique is used once (§6). ✔
- Frame sum 1500; every shot holds ≥ 30 f after its last change; wordmark holds 34 f and 57 f. ✔
- Captions ≥ 56 px, sub-lines ≥ 32 px, none over Arabic in any composition, including MACRO. ✔
  (styleframes A–D)
- Deviations are listed with their reasons (§2). ✔
- Data is fictional or empty; the one misleading headless state is cropped (§3). ✔

## 11. Open risks for the implementer

1. **Clock freezing.** `seedDemo()` and the session timer both read the clock. Confirm that
   Playwright's fixed clock gives 45 / 52 / 5 / 8 / 400 and stable timer texts before capturing
   everything else.
2. **4x captures of colour fonts.** The Tajweed V4 fonts are COLRv1; check the 4x cutouts render
   in colour (`data-render-mode="tajweed-colr"`) and are not the CSS fallback.
3. **Light/dark Tajweed pair.** The cross-dissolve assumes identical glyph positions. If the two
   captures differ by even a pixel, replace the dissolve with a dip.
4. **Film-built segmented control and neutral heatmap squares** are the only UI drawn by hand.
   Compare both against the real cutouts at rest; if they do not match, fall back to cross-fading
   real cutouts.
5. **Touch ring over text.** Keep the ring's stroke in the gaps around the word where possible
   (diameter ≥ word width + 24 px) and at 55 % ink.
6. **Foley audition.** None of the listed sounds has been heard in the cut. If any sounds
   synthetic or draws attention, remove it; the silent version is always valid.
7. **Card demos were tuned on grey placeholders.** Each adapted parameter in §2 needs a still on
   real material before the shot is called done.
8. **Shot 6 has no styleframe.** Its three-zone layout (caption · parked page · verse blocks) is
   specified by coordinates only; judge it on the first still (frame 956) before building the rest.
9. **50.0 s is the ceiling.** If a shot needs more time, take it from shot 5's holds or merge
   shot 9 into shot 10; do not shorten any hold below 30 f.

---

## 12. Deviations (stages 4–6, implementation)

Small changes made while building the film. Each keeps the intent of the spec above; the
reason is given so the final review can check it.

### Capture (stage 4)

| Spec | Built | Why |
|------|-------|-----|
| 2x context for textures plus a second 4x context for cutouts | One **4x master** (7680×5200) per state from one context; the 2x texture is a Lanczos downscale of it and every 4x cutout is a crop of it at whole-px rounded CSS boxes (`capture/process.py`) | Textures and cutouts are then pixel-registered by construction (no second page load that could shift a glyph). |
| Session bar cutouts at 0:03 / 0:04 / 0:05 | Full-state captures `s4` (0:03) and `s4b` (0:04); the bar is only seen at F, where the 2x texture is sharp | The texture swap at 3a local 158 makes the timer tick once during the last hold. |
| Toast cutouts separately | The session cutouts (`s2`–`s8`) are the page box extended to y 1216, so they include the toast | One cutout per state. |
| IndoPak page selector `[data-glyph-page]` | `[data-glyph-page], .mushaf-flow` and a fixed script cutout region (600, 56, 800×1190) for all four scripts | IndoPak renders a flowing page, not a glyph page. |
| Sonner toasts with the clock paused | After every action: short real waits plus `clock.runFor` steps, then `runFor(300)` so a replaced toast has unmounted | Sonner mounts and removes toasts with timers. |
| Light/dark Tajweed pair | Identical geometry asserted at capture time; the dissolve is kept | Risk 3 checked. |

### Picture (stage 5)

| Shot | Spec | Built | Why |
|------|------|-------|-----|
| all | Holds ≥ 30 f after the last change | The 10 f dip-out to the next shot follows the hold; after the review every content hold is ≥ 30 f of true stillness before the dip or caption exit (see Review round 1) | The picture is still static under the dip. |
| all | Feather top and bottom of the page zone | Feather strength ramps with scale (none at s ≤ 1.0, full at 1.15); the top feather is used only where text is cut at the top (R, J, LIST), not where the surah frame is in view (MACRO, TAP, SCRIPT) | At P, F, PROG and the parked page nothing is cut, and a top feather over the surah frame only greyed its hairline. |
| all | App header in the textures | Clipped out of every reader/list texture (app y < 49) | At P its lower edge showed as a faint band at the top of frame. |
| 1 | Tagline types 28–54 | Types 16–42; letters press at 8 + 2.4·i | So the complete lockup is static for 30 f (44–74) before the 7 f exit, as the card requires. |
| 3a/3b | Touch ring 104 px | Diameter max(104, 70·s + 24) px | DESIGN risk 5 (word width + 24 px) at TAP (126 px). |
| 3a/3b | Ripple 60→380 px, 0.9→0 | Same timing; peak opacity scaled to 0.32 over Arabic and 0.54 over the UI buttons | A full-strength 9 px ink ring crossing ayat read as heavy; the card's decoupled timing is unchanged. |
| 3b | Long-press "presses and holds 14 f" | Ring held at 0.86 plus a thin 2 px arc that completes over the 14 f | Otherwise a held press is invisible. |
| 3a/3b | Caption block vertically centred | Both captions share a fixed top (334 px) | The chips make 3a taller; centred blocks made the kept kicker jump at the seam. |
| 4 | Handle on the folio row | Superseded in Review round 1: the slider is gone (cross-fade) | — |
| 5 | Caption centred | Fixed top 250, segmented control at y 742 | The pointer needs fixed control coordinates. |
| 6 | Camera P → park on one curve | One curve, but interpolating the page's on-screen corner and the scale instead of the camera centre | Centre interpolation made the page edge dip to x 697.9 mid-move; now it travels straight to x 700 (`npm run check:captions`). |
| 7 | All cells drawn neutral in act 1 | Cells that turn colour start as level-0 squares; cells that stay neutral show their real crop from the start | Otherwise the juz numbers inside neutral cells were hidden and the last frame would not match the product. Calendar days ink in chronological order over 78–114. |
| 8 | Focus pulse 58–106 "as `hifz-focus-pulse`" | Implemented with the CSS keyframes' per-interval `ease-out` (bezier 0, 0, 0.58, 1): the ring is visible about 58–85 and gone by 92 | Faithful to the product; QA frame **1262** added because 1284 falls after the pulse. |
| 8 | List push keeps the list right of x 700 | Rows stay right of x 700.5; the faint group-header background reaches x 652 | Still clear of the caption column (ends at 650); no Arabic there. |
| 9 | — | Backup block shown at 2.3× on a card-colour panel (product radius and border) | Reads as a settings card rather than a floating crop. |

### Sound (stage 6)

| Spec | Built | Why |
|------|-------|-----|
| `pencil-write-short` at 0.18 | A +19.6 dB copy (`pencil-write-short-gain.mp3`) at 0.18 of its peak | The library file peaks near −20 dB; the gain copy keeps every `<Audio>` volume ≤ 1. Recorded in `public/audio/ATTRIBUTION.md`. |
| Pins `mushaf + 0`, `remember + 20`, `verses + 44 / + 78`, `review + 46` | `mushaf + 4`, `remember + 22`, `verses + 50 / + 84`, `review + 52` | Peaks aligned to the moment that reads as the event: page fully in, fastest point of the sweep, verse block at full opacity, the cut itself. `paper-slide` and `paper-move-quick` have their quiet first 8 f trimmed (`trimBefore`). |
| Explicit `durationInFrames` | Kept; samples longer than their slot fade over its last 4 f | Avoids clicks from hard cuts. |
| Output names `promo.mp4`, `promo-silent.mp4` | `out/hifz-reader-promo.mp4`, `out/hifz-reader-promo-silent.mp4` (`--props=props-silent.json`, `{"sfx": false}`) | Names the product. |
| Peaks "measured" | Peaks re-measured on a stereo decode (highest sample of either channel); the first table mixed mono and stereo readings, which left `paper-move-quick` 6 dB hot and the pencil 3 dB quiet. Every cue now lands within 0.5 dB of `20·log10(level)` on the render. | Levels are what DESIGN §3 specifies. |
| Every file auditioned | Levels and peak alignment were measured on the render; the foley could not be listened to in this environment | Listen before publishing; the silent version is always valid. |

### Render

- `remotion.config.ts` sets `setColorSpace('bt709')`: the default render was tagged BT.601
  (`bt470bg`); HD video should carry BT.709. Decoded paper reads (248, 241, 234) against
  `#f7f3ea` (247, 243, 234), within 2 levels.
- Concurrency 3 and a 120 s delay-render timeout: with the 2x/4x textures, concurrency 4 timed
  out loading the bundled font in one tab.
- QA: `npm run check:captions` sweeps every camera frame (Arabic column left edge ≥ 700 px,
  caption column ends at 650 px); all shots pass. Final QA frames: see Review round 1.

### Repository

- The app's root `tsconfig.json` now excludes `video` (config only). Without it the app's
  `tsc --noEmit` type-checked the film sources and failed on a fresh clone, where
  `video/node_modules` does not exist. No app source was changed.

### Review round 1 (stage 7 fixes)

`REVIEW.md` failed the first render (4 × P1, 13 × P2). Fixed as below; the film is now **1662 f,
55.4 s** (lead allowance ≈ 56 s). All SFX pins still derive from `SHOTS`.

| Shot | from | dur | Change |
|------|-----:|----:|--------|
| 1 open | 0 | 81 | Exit is rise + fade only; no scale on the ح glyph (P2-7). |
| 2 mushaf | 81 | 164 | Whole-page hold 205–237 (33 f). |
| 3a recite | 245 | 244 | After tap ×3 the TAP frame holds 30 f (384–421), then the camera glides to **TOAST** (`cams.ts`, s 2.4) and holds the toast "Marked ×3 · Undo" at ≈ 33 px (449–481). The session bar is off frame there (P1-4). F moved 40 app px up so the Start button clears the frame edge (P2-6). |
| 3b range | 489 | 172 | Leaves from TOAST to R; taps re-pinned +4; the hand leaves at end + 18 and the five-word result rests ≥ 30 f before the dip (P1-2). The 3b toasts stay at R (≈ 17 px): they are the button being pressed, not copy to read. |
| 4 remember | 661 | 126 | The slider (line across the ayat) is replaced by a 36 f ease-in-out cross-fade of the overlay Off → Full over the whole page, then a still hold ≥ 40 f (lead decision; P2-1, P2-2). Card `before-after-slider-scrub` no longer used; its `paper-slide` cue and file are removed. |
| 5 scripts | 787 | 242 | Segment labels 32 px (control 80 px high, P1-3). The touch ring drops below the control and fades after each click, so no label is covered in a hold. Holds: Tajweed light, dark and IndoPak each ≥ 30 f. Before the dip the page, caption and control fade to the dark ground, so the dip to paper runs on an empty frame (P2-5). Click 2 at +164. |
| 6 verses | 1029 | 165 | Verse blocks re-captured from the reader at **phone width (400 px)** and shown at ×2.15: the English reads at ≈ 33 px beside the parked page (P1-1). Word-by-word darkening kept. |
| 7 progress | 1194 | 162 | Colourised hold ≥ 30 f. Stat row left at ≈ 26 px (P2-10, texture). |
| 8 review | 1356 | 141 | The click-through dip is drawn inside the shot under the caption, so the unchanged caption no longer blinks (P2-4). |
| 9 private | 1497 | 84 | Film sub-line dropped; the Backup card says it (P2-11). |
| 10 close | 1581 | 81 | — |

Also:

- Feather: 150 px with an opaque outer 42 % (300 px / 45 % for TOAST), so a row cut by the frame
  edge fades out instead of reading as a sliced line (P2-3).
- Capture: `ONLY=verses node capture/capture.mjs` re-captures one set and merges it into
  `layout.json`; the verse set uses its own 400×900 viewport at 4x and crops each block to its
  content (label, Arabic line, English) plus 12–16 px.
- Render: `npm run render` / `render:silent` remux through `scripts/tag-bt709.sh` (stream copy) so
  primaries, transfer and matrix are all tagged BT.709 (P2-12).
- Pencil cue re-measured (stereo peak table): −15.0 dBFS against −14.9 (P2-9).
- §7/§9: word 3:7:29 is تَأْوِيلَهُۥٓ (P2-13).
- Not changed: frame 0 is blank paper; set a poster frame (e.g. 60 or 1640) when publishing
  (P2-8). Tap ripples still cross the ayat at 0.32 opacity for ≈ 0.9 s per tap (P2-2, owner's
  call; they never distort or cover a word). The foley is still not auditioned.

Measured still runs in the final render (960×540, ≤ 40 px changed > 6 levels, i.e. codec noise
only): 205–237 (33 f), TAP ×3 384–421 (38), toast 452–481 (30), 3b rest 612–651 (40), shot 4
702–777 (76), Tajweed light 847–881 (35), dark 902–935 (34), IndoPak 979–1011 (33), verses
1139–1184 (46), progress 1314–1346 (33), review 1431–1487 (57), private 1533–1573 (41), close
1605–1661 (57). Every cue still peaks within ±0.4 f of its action, within 0.3 dB of its level.

Final QA frames (absolute):

| shot | frames |
|------|--------|
| 1 | 30, 60, 77 (exit, no scale) |
| 2 | 99 (MACRO), 230 (hold) |
| 3a | 283 (Start click), 355 (×2), 400 (×3 hold), 465 (toast hold) |
| 3b | 489 (leaving the toast), 543 (Undo), 579 (dashed anchor), 640 (rest, five words) |
| 4 | 701 (mid cross-fade), 750 (hold) |
| 5 | 862 (Tajweed light), 925 (dark), 1000 (IndoPak), 1022 (fading to the ground), 1026 (dip) |
| 6 | 1090 (3:1 landed), 1170 (hold, English dark) |
| 7 | 1240 (grid growing), 1335 (colourised hold) |
| 8 | 1400 (push), 1408 (dip at the cut, caption steady), 1424 (focus pulse), 1460 (hold) |
| 9 | 1527, 1560 |
| 10 | 1593, 1640 |

### Review round 2

- 3b toasts (≈ 18 px at R) are dimmed to texture (paper veil 0.6 over the toast box, ramping in as
  the camera leaves the toast frame), and the caption carries their text at 34 px as a chip:
  "Marked" from the stray tap until Undo, then "Marked 5 words" (the product's own toast strings).
- Mushaf pull-back aims at the page's on-screen top centre (interpolated with the scale), so the
  surah header moves straight from y 63 to y 43 and never reaches the frame edge.
- 3a: the top feather is on from the start of the TAP → TOAST glide, so no row is cut hard at y 0.
- Review: a bottom feather during the list push hides the last row at the frame edge.
- Timeline, SFX pins and QA frames unchanged (1662 f). Round-2 frames to check: 140, 430, 520,
  543, 640, 1396.

