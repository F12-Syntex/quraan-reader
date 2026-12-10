# Hifz Reader promo: final review (stage 7)

Independent cold review of `video/out/hifz-reader-promo.mp4` (foley) and
`video/out/hifz-reader-promo-silent.mp4`. Checked against `video/DESIGN.md` (§1–§12), the
skill's `references/final-review.md` and `references/aesthetic-rules.md`, the nine chosen cards
in `references/shots/`, their demo TSX, `gallery/api/library.json` (revision `bdd94be16d60fa8f`)
and `video/src/`.

Evidence: 137 full-resolution keyframes, with every cut ±3 frames, a contact sheet every
10 frames, crop-zooms, a frame-difference scan over all 1500 frames (960×540, changed pixels
> 6 levels), a 48 kHz decode of both audio tracks, and `framemd5` of both video streams. All
of it is in `/tmp/claude-0/s/281634926804/scratchpad/review/`. Frame numbers below are absolute
(0–1499, 30 fps).

## Verdict: FAIL (0 × P0, 4 × P1, 13 × P2)

The film meets every reverence requirement:

- The Arabic is never distorted, shaken, glitched, blurred or rotated.
- No caption sits over the ayat.
- The QPC V2, V4 COLR Tajweed and IndoPak glyphs render correctly. There are no fallback fonts.
- The sound is synced to within ±0.4 f.
- The silent variant is truly silent.

It fails on fixable must-fix items:

- Text the film asks you to read is too small: the verse English (the payload of F5), the
  script labels, and the toast and session bar.
- Shot 3b never comes to rest before its dip.

None of these needs new captures except, possibly, P1-1.

## Technical facts

| Item | Result |
|------|--------|
| Container | H.264 1920×1080, yuv420p, 30/1, 1500 frames, 50.000 s; AAC 48 kHz stereo, 50.048 s |
| Colour tags | `color_space=bt709`; primaries and transfer **unknown** (untagged) |
| Foley vs silent picture | `framemd5` of all 1500 video frames identical (empty diff) |
| Silent variant audio | AAC track present, decoded max \|sample\| = 0.0 (digital silence) |
| Foley loudness | Integrated −30.9 LUFS (gated, sparse foley), true peak −10.2 dBFS, no clipping; no signal outside the 16 cue windows (last sound ends f1252, film ends in silence) |
| A/V sync | 16/16 cues peak within −0.40…+0.36 f of their target frame (table below) |

## Checklist: final-review.md

### P: product goal
- **P1 ✓** Positioning is clear from the tagline (f60, "A quiet Quran reader for memorisation") and the shot captions. The audience and the one-sentence promise read through 3a→4.
- **P2 ✓** Attention follows F1–F7 in order. Each feature has a shot (see F1).
- **P3 ✓** There are no claims of AI, voice, audio or accounts. "604 pages · 15 lines · the King Fahd Complex glyph fonts" (f99–236) is consistent with the QPC fonts in the brief.
- **P4 ✓** The decision table is visible in the picture:
  - caption column x 96–650 and page zone x ≥ 700 hold in every keyframe;
  - flat camera;
  - one accent colour;
  - dips are paper-coloured;
  - foley only, plus a silent version.

### F: feature completeness
- **F1 ✓** Every must-show feature has a shot:

  | Feature | Frames |
  |---|---|
  | F1 | f99 MACRO, f221 full page |
  | F2 | f347 ×2, f407 ×3 + toast, f471 stray + Undo, f513 dashed anchor, f540 five words |
  | F3 | f591 slider, f676 all 12 marks |
  | F4 | f767 Tajweed light, f820 Tajweed dark, f882 IndoPak. The same tinted words (عليك, هو, إله, بين, انتقام, يخفى) appear in all three. |
  | F5 | f1021 |
  | F6 | f1178 heatmaps, f1230 list, f1262 word |
  | F7 | f1395 |

- **F2 ✓** No caption sentence repeats, and the closing line is used only at f1419+.
  - Minor overlap: the Backup card sentence restates the f1395 sub-line (P2-11).
- **F3 ✗ (partial)** Most page states explain themselves. F5 does not: its English meaning is not legible at delivery size (P1-1).

### V: visual direction
- **V1 ✓** Paper `#f7f3ea` decodes as (248,241,234). Ink, Inter (bundled, `src/fonts.ts`), radii and one-red discipline match §4.
- **V2 ✓** Moves use symmetric ease-in-out with no overshoot anywhere. Product micro-timings are kept: thumb 8 f in `Scripts.tsx:128`, tint 5 f, focus pulse.
- **V3 ✓** No drift to Ink Press or neon. The single dark passage (f790–895) is the planned Tajweed "lights down".
- **V4 ✓** No glow, gradient, grain, vignette, blur or depth of field on Arabic. No second accent colour.

### S: shot cards and Gallery styles
- **S1 ✓** Each mapped card is present in its shot:

  | Card | Frames |
  |---|---|
  | `brand-ink-open` | 0–81 |
  | `crane-rise-reveal` | 89–205 |
  | `cursor-performance` | 275–393 |
  | `before-after-slider-scrub` | 561–661 |
  | `segmented-thumb-hero` | 712–852 |
  | `doc-park-left-pill-deal` | 906–1004 |
  | `avatar-grid-radial-build-colorize` | 1052–1158 |
  | `flash-cut` (paper variant) | 1230–1252 |
  | `paper-title-card` | 1339–1371 |
  | `shot-transitions-6` (fade timings) | every dip |

- **S2 ✓** Every style-key exists in `library.json`. `cursor-performance` and `flash-cut` are styles of `input-trigger-moves` and `shot-transitions`. All ten demo/asset TSX paths in §6 exist.
- **S3 ✓ (against card + demo TSX), motion sample 无法验证.** The kept parameters match the demos, and every change from them is listed in §2/§12:
  - segmented thumb 8 f out-cubic, press 0.86, 12 f ripple (demo `SegmentedThumbHero.tsx:61-110`);
  - title-card words at 4+4i, 9 f, bezier(0.2,0.75,0.3,1) (`Private.tsx:35`);
  - dip fades of 10 f, within the card's 6–10 f;
  - crane uses one `Easing.out(quad)` progress (`Mushaf.tsx:21`);
  - grid builds in rings with opacity and scale 0.8→1;
  - the slider keeps a fast:slow ratio of about 7:1 (card minimum 3:1).

  The gallery mp4s are not on disk (only `gallery/media/poster/`), so the film could not be compared with the reference motion samples.
- **S4 ✗ (minor)** Two card pitfalls are missed:
  - **before-after-slider-scrub** wants "末 ≥40f 真静止" (at least 40 f of true stillness at the end). The film is static only 662–682 (21 f) before the dip (P2-1).
  - **segmented-thumb-hero** wants the new state "静置 ≥30f" (still for at least 30 f). IndoPak is still for 865–887 (23 f) (P2-1).

  The other pitfalls are respected. There is one input trigger per film (limit ≤ 2), and the click sound lands on the click frame.
- **S5 ✓** Screenshot textures sit on the paper with no seams. Coordinates land on the real word boxes: the ring is on 3:4:6 at f347, the focus ring on 3:7:29 at f1262.
- **S6 n/a** No style marked "reference only" or "missing preview" was used.

### B: storyboard consistency
- **B1 ✓** The order and durations match §8 exactly (`timeline.ts`: 81/156/186/128/141/204/142/156/141/84/81 = 1500).
- **B2 ✓** Actions, states, captions, transitions and SFX match §7 with the §12 changes. Two small differences:
  - The storyboard's 30 f content holds are shortened to 21–27 f of true stillness (P2-1).
  - 3b has no still frames at all (P1-2).
- **B3** Wordmarks ✓; batch settle ✓.
  - Open wordmark: fully static 45–74 = **30 f (1.00 s)**. Only the tagline cursor blinks. This passes, with no margin.
  - Close wordmark: static from about 1441, and without any change 1450–1499. That is ≥ 50 f.
  - Grid build: static 1159–1185, 27 f (≥ 0.5 s) ✓.
- **B4 ✓** No key shot was removed, swapped or added. The extra QA frame 1262 is documented.

### D: data and asset safety
- **D1 ✓ / D5 ✓** All data is seeded and fictional, or empty: 45 sessions · 52 days · 5 · 8 · 400 (f1178, f1395). Dates are relative to a fixed clock ("Dec 2025 – 10 Dec 2026").
- **D2 ✓** No names, URLs, localhost, browser chrome, keys or devices appear. The app header is clipped. The headless "Storage is not persistent" box is cropped out (f1395).
- **D3 ✓** Every product view is a real 2×/4× screenshot. Only two pieces are hand-built: the segmented control (f767) and the neutral heatmap squares. Both match the product at rest.
- **D4 ✓** All fonts and states loaded. Tajweed is COLR colour, not a CSS fallback (zoom f820).
  - The boxed grey tanwīn over شَدِيدٌ and the circled ḥarakāt on يَشَآءُ and ٱلْفُرْقَانَ (f767) are in the 4× product capture `public/cut/tajweed-light-page.png`.
  - They occur only before a waqf sign. That is the V4 Tajweed font's own marking of a vowel dropped on a pause, not a notdef/tofu box.

### A: audio and rhythm
- **A1 n/a ✓** There is no BGM, by decision (§2). The foley is quiet (cues −10.6 to −17.3 dBFS).
- **A2 ✓** Every cue peaks on the frame of its action. In the frame-diff scan the pointer rests one frame before each click: 316, 470, 520, 723, 835, 1229. The press starts on the target frame, and the audio peaks 0.2–0.4 f later.

  | cue | target f | measured peak f | Δ f | peak dBFS | expected (20·log10 level) |
  |-----|---------:|----------------:|----:|----------:|--------------------------:|
  | pencil (hairline) | 2 | 7.35 | sustained, onset at 2 | −17.3 | −14.9 ✗ |
  | page-turn (page in) | 85 | 84.60 | −0.40 | −13.0 | −13.2 |
  | Start click | 275 | 275.17 | +0.17 | −12.0 | −11.7 |
  | tap ×1 / ×2 / ×3 | 317 / 337 / 357 | +0.34 / +0.35 / +0.36 | | −10.6 / −12.4 / −13.9 | −10.5 / −12.4 / −14.0 |
  | stray tap | 447 | 447.36 | +0.36 | −12.3 | −12.4 |
  | Undo (switch-light) | 471 | 471.18 | +0.18 | −13.2 | −13.2 |
  | range end | 521 | 521.34 | +0.34 | −11.7 | −11.7 |
  | paper-slide (sweep) | 573 | 572.99 | −0.01 | −13.9 | −14.0 |
  | click Tajweed / IndoPak | 724 / 836 | 723.73 / 835.72 | −0.27 / −0.28 | −12.6 | −12.4 |
  | verse 3:1 / 3:2 | 946 / 980 | 945.94 / 979.96 | −0.06 / −0.04 | −13.3 / −16.1 | −13.2 / −15.9 |
  | row click | 1230 | 1230.36 | +0.36 | −11.7 | −11.7 |
  | page-turn (cut) | 1246 | 1245.60 | −0.40 | −14.0 | −14.0 |

- **A3 n/a** There is no music.
- **A4 n/a** The outro is quiet by decision (§2). Shots 9 and 10 are silent ✓.
- **A5 ✓** Every `<Sequence>` has `durationInFrames`, with a 4 f fade. No sound runs past its action; the active ranges end by f+18.
- **A6 ✓ (with note)** Every cue is present in the render with no clipping. The pencil, at −17.3 dBFS, is 2.4 dB below its target, which contradicts §12's "within 0.5 dB" (P2-9).
- **A7 无法验证** Nobody has auditioned the foley, neither the implementer (§12) nor this review. The file choices (switch-tap, switch-light, switch-click-quick, paper-*, pencil) are the real-object recordings from sound-design §3.3; no `ui-*` tones are used.
- **A8 ✓ (adapted)** The silent and foley versions come from the same timeline, with all 1500 frames identical.
- **A9 ✓** The output offset of 1.28 f is measured and recorded in `timeline.ts`, and applied once in `sfxFrom`. The re-measured residual is −0.40 to +0.36 f, with no systematic one-way bias.

### Q: visual technical quality
The `aesthetic-rules.md` run is below.

## Checklist: aesthetic-rules.md

### Rhythm (R)

**R1 ✗**

Wordmark holds pass: open is static 45–74 (30 f) and close is static 1450–1499.

Content holds are shorter than the film's own 30 f token. This table counts true-static runs only, ending where the dip-out or caption-out begins:

| Shot | Static frames | Length |
|---|---|---|
| 2 | 206–229 | 24 f |
| 3a | 394–415 | 22 f |
| 3b | none (ripple runs from 521 until the dip at 543) | 0 f |
| 4 | 662–682 | 21 f |
| 5, Tajweed | 753–784 | 32 f ✓ |
| 5, dark | 807–822 | 16 f |
| 5, IndoPak | 865–887 | 23 f |
| 6 | 1004–1028 | 25 f |
| 7 | 1159–1185 | 27 f |
| 8 | 1271–1323 | 53 f ✓ |
| 9 | 1371–1411 | 41 f ✓ |

§12 records that the dips sit inside the holds. The rule still asks for a full rest on key information. 3b is the real failure (P1-2); the others are P2-1.

**R2 ✓** No linear motion was found, and there is no batch fly-in. The grid builds in rings with jitter.

**R3 ✓ (mostly)**
- The opening arc lasts 2.7 s with a 30 f hold.
- The pull-back is 96 f.
- Interaction moves at human speed: taps are 20 f apart and the long-press lasts 14 f.
- Shot 9 is tight: about 33 words are fully visible for only about 40 f (1371–1411) (P2-11).

**R4 ✓** There are no whole-frame beat impacts. The only whole-frame events are the paper dips and one lights-down.

### Texture, camera and composition (Q)

**Q1 ✓** Real screenshots throughout. The data is fictional (see D).

**Q2 ✓** Glyph edges are clean at MACRO s = 2.1 (crop f99), TAP s = 1.45 (f347) and SCRIPT s = 1.636 (crop f820). There are no pixel blocks.

**Q3 ✓** No shake. Every static run reads 0 changed pixels (for example 396–415 and 1004–1028).
- The 4-frame ripple of 8–25 px in 1281–1323 matches the P/B frame pattern (P every 4th frame) and peaks at 55 levels. It is codec noise, not motion.

**Q4 ✓** There are no glints or sweeps.

**Q5 ✓** The opening has one hero: the lockup, and then the single page.

**Q6 ✓** Every camera is frontal and flat 2D.

**Q7 / Q8 / Q9 n/a or deviation recorded.** There is no object close-up and nothing flies in. The quiet outro is §2's decision.

**Q10 ✓** The page shots are the full native layout.

**Q11 ✗** Measured on the rendered frames. A cap height of about 0.73 × font size.

| Text | Frame | Cap height | Effective size | Status |
|------|------:|-----------:|---------------:|--------|
| Caption sentence | f347 | 48 px | 66 px | ✓ |
| Caption sub-line | f347 | 25 px | 34 px | ✓ |
| Kicker | f347 | 23 px | 32 px | ✓ |
| Chips ×1 ×2 ×3 | f407 | 25 px | 34 px | ✓ |
| Backup card body (shot 9) | f1395 | 21 px (x-height range) | ≈ 30 px | ✓ (borderline) |
| **Verse English, the F5 payload** | f1021 | 13–14 px | ≈ 19 px | ✗ P1-1 |
| **Segmented labels Uthmani / Tajweed / IndoPak** | f767 | 15 px | ≈ 22 px | ✗ P1-3 |
| **Toast "Marked ×3" / bar "0:04 · 3 mistakes"** | f407 | 7–8 px | ≈ 11 px | ✗ P1-4. DESIGN calls these "readable" |
| Progress stat numbers "45 52 5 8 400" | f1178 | 18 px | ≈ 26 px | ✗ P2-10 |
| Progress labels, list meta, verse refs "3:1" | f1178, f1230, f1021 | 8–12 px | — | texture (acceptable, not referenced by captions) |

At the 480 px shrink test (`shrink480.png`), every caption reads. The verse English and the toast and bar do not. The segmented labels and stats are barely legible.

### Sound (S)

**S1 ✓ (by decision)** No BGM. There are no game or synth tones, only real-object recordings. Timbre is 无法验证 (see A7).

**S2 ✓** There is one declarative cue table (`timeline.ts`). Repeated taps use a volume ladder of 0.30/0.24/0.20, rendered at −10.6/−12.4/−13.9 dBFS.

**S3 ✓** The cue table derives from `SHOTS`, and the render matches it.

**S4 ✓** Each sound is its action's own foley: switch for taps, paper for pages. Lengths are clipped to the action.

**S5 ✓** The output offset is measured and applied in the `from` formula, and per-file peak lag is recorded.

### Copy (C)

**C1 ✓** Every caption matches its picture. No animated passage longer than 3 s goes without a caption, apart from the brand shots.

**C2 ✓** Copy is concrete and feature-named: tint, Undo, Tajweed, Saheeh International, 604 pages, backup.

**C3 n/a** There is no 3D.

### Process (P)

**P1 ✓** Implementer QA stills are in `video/out/qa/`, plus `npm run check:captions`.

**P2 n/a** No reference film was supplied.

**P3 n/a** No feedback round.

**P4 ✓** Each hero technique is used once. The touch ring is a pointer, never a hero.

## Fix list (prioritised)

### P0: none
No reverence breach was found. Specifically:

- No Arabic is scaled, blurred, rotated or shaken.
- No caption overlaps the page zone in any keyframe or contact-sheet frame (every 10th frame) reviewed.
- Every Quran glyph comes from the product's own fonts.

### P1: must fix before publishing

1. **Verse English is unreadable (F5). Frames 946–1036, worst at 1021.**
   - The Saheeh International line renders at about 19 px (cap 13–14 px), so the feature "with the meaning" cannot be read at phone size.
   - Ways to fix it:
     - show the verse blocks larger, for example one block at about 2.3× as in shot 9, with the parked page smaller or cropped to the matching rows;
     - or recapture the English paragraph at 4× and display it at ≥ 32 px effective;
     - or keep the product text as texture and set the English as a ≥ 34 px film line beside each block. It must be copied verbatim, because it is a translation of the Quran.
   - Keep the word-by-word darkening.
   - **Resolved:** Verse blocks re-captured from the reader at phone width (400 px, 4x) and shown at ×2.15 beside the parked page: the English reads at ≈ 33 px; word-by-word darkening kept. Check 1090, 1170.
2. **Shot 3b never rests. Frames 521–551.**
   - The five-word range tint and the "Marked 5 words" toast land at 521. The ripple is still expanding through 542, and the dip-out starts at 543.
   - The film's most complex interaction is shown for 0.7 s with motion on top.
   - Give 3b at least 30 static frames after the ripple ends (about 547). Per DESIGN risk 9, take the time from shot 5's holds (Tajweed hold 753–784 has room) or from 3a's back-to-F move.
   - **Resolved:** 3b re-timed (172 f): the hand leaves at end + 18 and the five-word result rests ≥ 30 f before the dip (measured still run in the final render). Check 640.
3. **The segmented control labels are below the readable minimum, and the ring covers the active label. Frames 712–896.**
   - Labels are 22 px (cap 15 px; 767, 820, 882). They name the feature, so set them ≥ 32 px. The 554 px control has about 180 px per segment, which fits that size.
   - The touch ring stays on "Tajweed" through the whole hold (753–784, also 820). After the click, move it off the control or fade it.
   - **Resolved:** Segment labels set at 32 px (control 80 px high). After each click the ring drops below the control and fades, so no label is covered in a hold. Check 862, 925, 1000.
4. **The toast and session bar are DESIGN-"readable" but render at 11 px. Frames 393–423 (f407); also 471 and 540 at R.**
   - "Marked ×3 · Undo" and "0:04 · 3 mistakes" have a cap height of 7–8 px at F (s = 0.83).
   - Pick one:
     - hold the ease-back on a composition where the toast is ≥ 32 px effective;
     - or reclassify the toast and bar as texture: dim or soften them, drop "readable" from DESIGN §7, and let the ×3 chip carry the message.
   - Q11 forbids the in-between state.
   - **Resolved:** After a 30 f hold on the ×3 word, the camera glides to a toast composition (s 2.4) and holds "Marked ×3 · Undo" at ≈ 33 px for ≥ 30 f; the session bar is off frame there. The 3b toasts stay at R as the pressed button (DESIGN §12 Review round 1). Check 400, 465.

### P2: recommended

1. **Content holds are 21–27 f of true stillness against the 30 f token.**

   | Shot | Static frames | Length |
   |---|---|---|
   | 2 | 206–229 | 24 f |
   | 3a | 394–415 | 22 f |
   | 4 | 662–682 | 21 f (card ≥ 40 f) |
   | 5, IndoPak | 865–887 | 23 f |
   | 6 | 1004–1028 | 25 f |
   | 7 | 1159–1185 | 27 f |

   §12 allows the dip inside the hold. If time can be found, give 4 and the IndoPak state the full 30 f of stillness.
   - **Resolved:** Every content hold is now ≥ 30 f of still frames before its dip or caption exit (film 1662 f, 55.4 s): see the measured runs in DESIGN §12 Review round 1.
2. **Get the owner's sign-off on drawing over ayat.**
   - A 2 px ink slider line crosses all 15 lines of the page (frames 571–661, see f591).
   - Ripple rings sweep over the ayat at 0.32 opacity (f347, f540).
   - The DESIGN chose both, and neither distorts the text. The film's other rule, though, is that nothing sits on the ayat. Consider a lighter line (ring colour, about 50 %) and starting ripples outside the text column.
   - **Resolved:** Slider line removed (shot 4 is now a cross-fade). Tap ripples are unchanged at 0.32 over the ayat: left for the owner's call.
3. **Partial rows cut by the frame edge are still legible as sliced ayat.**

   | Frames | Composition | Cut |
   |---|---|---|
   | 89–205 (f99) | MACRO | bottom, y 1030–1080 |
   | 327–393 (f347) | TAP | bottom |
   | 712–896 (f767, f820) | SCRIPT | bottom, coloured Tajweed slice |
   | 441–543 (f471, f513) | R | top row |
   | 1252–1325 (f1262) | J | top row |

   The feather fades them to about 40 % but does not remove them. Deepen the feather so the part-row is gone at the edge, or frame on row boundaries, as §2 asks ("where possible").
   - **Resolved:** Feather deepened: opaque outer band (150 px / 42 %; 300 px / 45 % at the toast frame), so cut rows fade out at the frame edge.
4. **The caption blinks during the click-through. Frames 1240–1252.**
   - The 6/6 paper dip also covers the unchanged REVIEW caption, so it disappears and returns.
   - Put the caption layer above that dip.
   - **Resolved:** The click-through dip now sits inside the Review shot under the caption; the caption stays steady. Check 1408.
5. **The dark-to-paper dip is muddy. Frames 888–896.**
   - Fading paper over the black IndoPak frame passes through a flat grey-brown (f890–893). It is the largest luminance jump in the film.
   - Consider dipping to dark, then fading up to paper, or fading the dark page out to the dark background first.
   - **Resolved:** Scripts fades its page, caption and control to the dark ground first; the dip to paper runs over an empty frame. Check 1022, 1026.
6. **The Start recitation click is crammed into the corner. Frames 270–285 (f275).**
   - The button and touch ring sit 10–30 px from the bottom-right edge, and the ring and ripple are clipped by the frame.
   - Frame F slightly higher, or accept it as is.
   - **Resolved:** Composition F moved 40 app px up: the Start button and ring sit clear of the bottom edge. Check 283.
7. **The open exit scales the ح brand glyph. Frames 74–81.**
   - `Open.tsx:26` applies `scale(1 − 0.12·out)` to the whole lockup, glyph included.
   - The storyboard says "rise 40 px, fade", and the motion token says "no scale on Arabic". It is the brand icon, not Quran text, but keep the glyph out of the scale for consistency.
   - **Resolved:** Open exit is rise + fade only; nothing is scaled. Check 77.
8. **Frame 0 is blank paper.** Players and platforms that thumbnail frame 0 will show an empty card. Set a poster frame (for example f60 or f1479) when publishing.
9. **The pencil cue is 2.4 dB under its target. Frames 2–18.**
   - It measures −17.3 dBFS against −14.9 expected, which contradicts §12's "every cue within 0.5 dB".
   - Re-measure the gain copy, or correct the §12 claim.
   - **Resolved:** Peak table corrected to stereo measurements; the pencil renders at −15.0 dBFS against −14.9.
10. **Progress stats are about 26 px (f1178).** The caption says "Your streak", but the streak "5 days" is small. Consider a gentle push toward the totals row, or accept it as is.
11. **Shot 9 has a lot of text for its stillness. Frames 1371–1411.**
    - About 33 words are fully visible for about 1.3 s.
    - The Backup sentence ("live only on this device") restates the sub-line ("stay in this browser").
    - Drop or shorten the film sub-line.
   - **Resolved:** Film sub-line dropped; the Backup card carries the message.
12. **The colour tags are incomplete.** Only `color_space=bt709` is set. Tag `color_primaries` and `color_trc` as bt709 too (for example `-color_primaries bt709 -color_trc bt709` at mux), so players do not guess.
   - **Resolved:** Render scripts remux through scripts/tag-bt709.sh: primaries, transfer and matrix all tagged bt709.
13. **There is a documentation slip in DESIGN §7/§9.** Shot 8's word 3:7:29 is written as تَأْوِيلِهِ. The word at 3:7:29 is تَأْوِيلَهُۥٓ, which is the word the film correctly shows (list row f1230, focus ring f1262). Fix the spec text only.
   - **Resolved:** DESIGN §7/§9 corrected to تَأْوِيلَهُۥٓ.

### 无法验证 (could not be verified)
- **Comparison with the Gallery reference motion samples:** the mp4s are absent locally (only posters are present).
- **Foley timbre audition (A7/S1):** not listened to by the implementer or by this review. DESIGN §3 requires it before publishing.
- **Deterministic re-render:** not re-rendered in this review.

## Round 2 (re-render 75713d2: 1662 f, 55.4 s)

**Verdict: FAIL, narrowly.** One P1 is still partly open: the shot 3b toast (P1-4, frames about 505–651). It is a cheap fix. Everything else from round 1 is resolved or accepted, and the re-timing broke nothing. Counts: 0 P0, 1 P1 (partial), 5 P2 (2 carried over, 3 new and minor).

### Checks a timeline shift could break

| Check | Result | Evidence |
|---|---|---|
| Container | ✓ | Both files: 1920×1080, 30 fps, 1662 f, 55.400 s. bt709 primaries, transfer and matrix. |
| Silent picture = foley picture | ✓ | framemd5: 0 of 1662 frames differ. |
| Silent audio | ✓ | Decoded peak 0.0. |
| Loudness | ✓ | −30.7 LUFS integrated. Nothing sounds outside the cue windows; last active audio is frame 1414. |
| SFX sync | ✓ | All 15 cues peak within −0.40…+0.36 f of their `timeline.ts` targets, levels within about 0.3 dB. Examples: page-turn 84.60 (target 85); start 282.73 (283); taps 325/345/365 at +0.34 f with a −10.5/−12.2/−13.9 dBFS ladder; Tajweed 819 +0.16; IndoPak 951 −0.29; verse 1079/1113 −0.04; row click 1392 +0.36; cut page-turn 1407.60 (1408). |
| Cut points | ✓ | Frames ±3 viewed at 81, 245, 489, 661, 787, 1194, 1356, 1497, 1581. Dips are clean, with no stray frame or flash. |
| Holds of 30 f or more | ✓ | Still runs (≤ 40 changed px at 960×540): 206–237 (32), 385–421 (37), 453–481 (29 strict; 450 is identical and 451–452 differ by 80 px, so about 30), 613–651 (39), 703–777 (75), 848–881 (34), 903–935 (33), 980–1011 (32), 1140–1184 (45), 1315–1346 (32), 1432–1487 (56), 1534–1573 (40), 1606–1661 (56). Open wordmark 45–74 (exactly 30 f; only the cursor blinks). |
| Ripples vs holds (lead decision) | ✓ | Every hold above is still, so no tap ripple persists into one. f400 (×3 hold) and f640 (3b rest) show no ring. Ripples that cross the ayat are brief and inside the action: about 330–392 and 521–532. |
| Reverence | ✓ | No Arabic is scaled on its own, distorted, shaken or glitched. The open exit is rise and fade only, with no scale on ح (f77, f78). No caption enters the page zone. New verse captures use the product's Uthmani glyphs and are correct: 3:1 الٓمٓ (f1090), 3:2 ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ (f1170). |

### Round-1 items re-verified

| Item | Status | Evidence |
|---|---|---|
| P1-1 verse English | ✓ resolved | Cap of "A" is 24 px (f1090: y 408–431), so about 33 px type. The 3:2 sentence sits on two full, unclipped, darkened lines (f1170: y 810–841, 870–901). |
| P1-2 3b never rests | ✓ resolved | Still 613–651 (39 f) before the dip at 652. |
| P1-3 segment labels and ring | ✓ resolved | Cap of "T" in Tajweed is 23 px (f862: y 771–793), so 32 px type. The ring sits below the control, and no label is covered at f862, f925 or f1000 (IndoPak on dark is readable). |
| P1-4 toast and bar at 11 px | ◐ **3a resolved, 3b open** | 3a: "Marked ×3 · Undo" at about 33 px, held 453–481, session bar off frame (f465). 3b: the toasts "Marked" and "Marked 5 words · Undo" stay at R with a cap of **13 px** ("M" in f640: y 924–936), which is about 18 px type, at full contrast through the 39 f rest (f543, f640). DESIGN §12 calls them "the button being pressed", but Q11 allows text in only two states: dimmed or blurred texture, or ≥ 32 px. Undimmed 13 px text is the in-between state Q11 forbids. |
| P2-1 holds < 30 f | ✓ resolved | See the still-run table above. |
| P2-2 drawing over ayat | ✓ closed | The slider line is gone (shot 4 is a cross-fade, f701 and f750). Tap ripples are accepted by the lead decision and do not persist through holds. |
| P2-3 sliced edge rows | ◐ mostly resolved | Rows fade out at the frame edge in every hold (f99, f230, f862 bottom; f1300 top). For residual slices in motion, see N1–N3. |
| P2-4 caption blink at click-through | ✓ resolved | The caption is steady at f1400, f1405, f1408 and f1411, and the dip sits under it. |
| P2-5 muddy dark-to-paper dip | ✓ resolved | The page fades to the dark ground (1012–1019), the frame is empty (1020–1021), then the dip to paper runs 1022–1029. There is no grey-brown frame. |
| P2-6 Start click crammed | ◐ mostly resolved | The button is clear of the edge (f283), but the click ripple is still clipped by the bottom edge for 285–292. Accept it as is. |
| P2-7 ح scaled on exit | ✓ resolved | f77: rise and fade, glyph unscaled. |
| P2-8 frame 0 blank | ✗ open | Frame 0 is still empty paper. Set a poster frame (for example f60 or f1606) when publishing. |
| P2-9 pencil level | **Withdrawn: this was my measurement error in round 1.** | My round-1 window (t−8…t+12 f) missed the sustained peak. Over frames 0–20, both the old and the new render peak at −14.98 dBFS at frame 14.95, which matches the −14.9 target. |
| P2-10 stats about 26 px | ✗ open (accepted) | Left as texture at f1335, but not dimmed. That is the same Q11 in-between state as the 3b toast at a milder size. Dim it in the same pass, or accept it. |
| P2-11 shot 9 text load | ✓ resolved | Sub-line dropped (f1527, f1560). |
| P2-12 colour tags | ✓ resolved | All three tags are bt709. |
| P2-13 DESIGN typo | ✓ resolved | DESIGN now reads تَأْوِيلَهُۥٓ. |

### Remaining fix list

- **[P1] Shot 3b toast at 13 px cap, full contrast (frames about 505–651; f543, f640).** Make it texture by dimming the toast text and the Undo label to about 40–50 % and/or blurring them 1–1.5 px, and let the five-word tint and the caption carry the message. The other option is a composition where the toast reaches ≥ 32 px. Either way, re-check that the 613–651 rest stays at 30 f or more.
  - Resolved (round 2): the 3b toast is dimmed to texture (paper veil 0.6) and the caption shows its text at 34 px as a chip ("Marked", then "Marked 5 words"); the rest still holds ≥ 30 f. Check f520, f543, f640.
- **[P2] N1. Ayah row sliced at the top edge during the TAP→TOAST glide (frames 425–442, f430).** The feather does not cover the top edge while the camera moves, so the lower half of a row is cut hard at y 0 for about 17 frames. Extend the feather to the top edge for the glide.
  - Resolved (round 2): top feather on from the first frame of the TAP → TOAST glide. Check f430.
- **[P2] N2. The surah-name band touches the top edge during the mushaf pull-back (frames 130–155, f140).** It is the header, not an ayah, and it is in motion. Low priority.
  - Resolved (round 2): the pull-back interpolates the page's on-screen top centre with the scale; the header stays at y 43–63. Check f140.
- **[P2] N3. Review list's last row (3:2 لَآ إِلَٰهَ) is cut by the bottom edge (frames 1393–1398, f1396).** It is brief and sits inside the click-through. Feather or crop the list at a row boundary.
  - Resolved (round 2): bottom feather during the list push. Check f1396.
- **[P2] P2-8. Frame 0 is blank.** Set a poster frame at publish.
- **[P2] P2-10. Stats at about 26 px, undimmed (f1335).** Dim them or accept them.

### Still not verified (publish gates, unchanged)
- **Foley audition.** DESIGN §3 requires a listening pass before publishing. This review measured timing and levels only.
- **Gallery motion comparison.** The gallery mp4s are absent.
