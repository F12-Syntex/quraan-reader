# Hifz Reader film v2: director's plan

Stages 0 to 3 of video-shotcraft (autonomous free creation). This file is the whole brief for the implementer. Nothing here needs a follow-up question; where something could not be measured in advance it says so and says what to do.

The rule that governs every decision below, in the user's words: **"to actually showcase the app, not creating your own content"**.

Contents: 17 as built (read this first for frame numbers), 1 brief, 2 what is allowed on screen, 3 design spec, 4 capture method, 5 capture profiles and encoding, 6 camera notation, 7 feature to shot map, 8 storyboard 16:9, 9 proof that the method works, 10 take scripts, 11 vertical cut, 12 pointer ring, 13 captions and the caption check, 14 sound, 15 skill cards used and deviations, 16 acceptance.

---

## 1. Product brief

- **Product**: Hifz Reader, a browser-only Quran reader for people memorising the Quran. A reciter (or their listener) taps the words that went wrong; the app remembers them and shows them on the page next time.
- **Audience**: huffaz, students and teachers. They know the Madani mushaf by sight and will notice anything wrong with the Arabic.
- **One idea**: "calm paper, quiet glass" (the app's own design idea). The film is the app, filmed.
- **Tone**: calm, reverent, premium, Apple-like pacing. No hype, no shake, no glitch.
- **Formats**: main film 1920x1080, 30 fps, 1800 frames (60.0 s). Vertical cut 1080x1920, 30 fps, 840 frames (28.0 s). **As built (after the fix round): 1924 frames (64.13 s); the vertical is 1000 frames (33.33 s) after the final vertical round; see §17.**
- **What v1 got wrong** (video/REVIEW.md, verdict FAIL): constructed styleframes stood in for the product, text meant to be read was too small, one shot never came to rest. v2 answers each: real footage only, every readable text has a minimum size in the storyboard, every shot has a rest written into its frame budget.

## 2. What may appear on screen

| Layer | Allowed | Notes |
|---|---|---|
| App pixels | Yes, always | Only from the takes in section 10: the real static build, real input. |
| Camera on those pixels | Yes | Pan, push-in, pull-back, crop. No rotation of Quran text beyond 0 degrees (see 15). |
| Plain rounded frame around a capture | Yes | Shots S11, V1, V6, V7 only. A rounded rectangle with the app's shadow token. No bezel, notch, buttons or device art. |
| Captions | Yes, 8 in the main film | At most 6 words, Inter SemiBold, app tokens, never over Quran text or any app panel (checked by script, section 13). |
| Pointer ring | Yes | A hollow ring that follows the recorded pointer. The only thing ever drawn over a page, and only so the tap can be seen (section 12). |
| End title | Yes, one | The real app icon file, the manifest name and the manifest description. |
| Anything else | No | No mock UI, no drawn cards, charts, chips or toggles, no re-set Arabic, no stand-in graphics, no fake device. If the app does not do it on camera, it is not in the film. |

Two things are added in Remotion that are not app pixels: captions and the pointer ring. Nothing else.

## 3. Design spec (from the app's own tokens, DESIGN_SYSTEM.md)

| Token | Light | Dark | Used in the film for |
|---|---|---|---|
| canvas | `#f7f3ea` | `#0b0b0c` | Stage colour behind framed captures, dip colour, end title |
| label | `#1f1b16` | `#ece8df` | Captions, end title name |
| label-secondary | `#5f584d` | `#a9a498` | End title description |
| tint | `#2956c0` | `#82a8ff` | Long-press arc on the pointer ring |
| shadow | `0 1px 2px rgb(48 36 16/.06), 0 8px 24px rgb(48 36 16/.10)` | same umber, alpha x2 | Rounded frames, icon |

- **Type**: the app's stack resolves to Inter on the capture machine (`fc-match system-ui` gives Inter), so captions match the UI in the footage. Bundle `video/public/fonts/Inter-{Regular,SemiBold}.otf` (already in the repo, OFL).
  - Caption: Inter SemiBold 56/64, letter-spacing -0.012em (the app's large-title tracking), colour label.
  - End title: name 72/84 SemiBold, description 34/44 Regular in label-secondary.
- **Radii**: desktop frame 22, phone frame 44 (16:9) and 72 (9:16), icon 44 on a 192 px icon. These follow the app's 26/34 px sheet radii scaled to output.
- **Motion**: the app's `ease-out-soft` `cubic-bezier(.16,1,.3,1)` for every camera move and caption. Caption in: 12 frames, opacity 0 to 1 and 8 px rise. Out: 10 frames, opacity only. No springs with overshoot on the camera.
- **Colour pipeline**: sRGB capture (`--force-color-profile=srgb`), clips tagged bt709, Remotion render tagged bt709 (v1 was untagged).

## 4. Capture method (recommendation)

**Recommended and proven: frame-stepped capture of the real app under controlled time.** Code: `video-v2/capture/stepper.cjs` (tested, see section 9).

How it works:

1. The real static build runs in headless Chromium (preinstalled Playwright 1.63, `require('playwright')`; never `playwright install`).
2. Time does not run by itself. For each film frame the script moves app time on by exactly 1/30 s, then takes one screenshot.
   - JS time (Date, timers, requestAnimationFrame): Playwright `page.clock`, paused, moved with `runFor`. `clock.install()` alone leaves time running; `pauseAt()` is required.
   - CSS time (transitions, keyframes, the vaul sheets, the ambient bloom drift): CDP `Animation.setPlaybackRate(0)` freezes it, then each animation's `currentTime` is advanced by hand. Animations still finish and fire their events, so sheets unmount and capsules leave as in real use.
   - IndexedDB and React commits are on no clock, so `quiesce()` waits in real time until the DOM stops changing before each screenshot.
3. Input is real: `page.mouse` move/down/up along an eased path (one move per frame, so hover states are real), CDP `Input.dispatchTouchEvent` for the phone, `page.keyboard` for keys, `page.mouse.wheel` for scrolling. No store calls and no `__hifz.actions` on camera.
4. Each frame is a CDP `Page.captureScreenshot` PNG at the device pixel ratio. `clip.scale` must be passed or CDP returns 1x.
5. The pointer position and every press are written per frame to `track.json`, so the pointer ring can be drawn later in exact sync.

Why this one:

| Method | Verdict | Reason |
|---|---|---|
| Frame-stepped (this) | **Use** | Every frame is a lossless screenshot at 2x to 3x. No dropped or doubled frames. Interactions land on exact film frames, so takes are shot to the storyboard and never retimed. Repeatable. |
| CDP `Page.startScreencast` | Rejected | Frames arrive at irregular times and must be resampled to 30 fps, which gives judder on the slow ambient drift. JPEG frames. |
| Playwright `recordVideo` | Rejected | Low-bitrate VP8 at viewport size (1x). Soft text, banding on the paper tone. |
| `HeadlessExperimental.beginFrame` | Rejected | Not supported through Playwright's launch path; known to hang. |

The three rejected methods were rejected on these known properties, not on a bake-off. Only the recommended method was run.

Cost: about 0.85 s per frame at 3840x2160, 0.5 s at 2880x1620, 0.1 to 0.3 s for the phone. The whole film is about 45 minutes of capture.

## 5. Capture profiles, data and encoding

Build and serve (the build rewrites the repo's `out/`; take the lock):

```
flock /tmp/hifz-build.lock sh -c 'npm run build && rm -rf /tmp/claude-0/s/281634926804/scratchpad/out-video2 && cp -r out /tmp/claude-0/s/281634926804/scratchpad/out-video2'
cd /tmp/claude-0/s/281634926804/scratchpad && npx serve@14.2.8 out-video2 -l 4190      # ports 4173-4180 belong to other agents
```

Stop the server by its process id when done.

| Profile | Viewport (css) | DPR | Frame size | Used for | Output px per css px |
|---|---|---|---|---|---|
| **C** desktop | 1280x720 | 3 | 3840x2160 | Everything on desktop except scripts | 1.5 (fit) to 3.0 (native) |
| **S** scripts | 1100x620 | 3 | 3300x1860 | Shot S7 (so page and inspector both fit at readable size) | 1.745 (fit) to 2.11 |
| **W** wide | 1440x810 | 2 | 2880x1620 | The desktop window in S11 only (it is shown at 0.875 scale) | 0.875 |
| **P** phone | 390x844, touch | 3 | 1170x2532 | Phone clip in S11 and the whole vertical cut | 1.015 (S11), 1.867 to 2.769 (vertical) |

Never show a clip above its native scale (3.0 for C, S and P).

**Data**: demo data only. Before the first take on each rig, off camera: open `/progress`, wait for `window.__hifz`, call `window.__hifz.seedDemo()`. It is deterministic (fixed seed) and dated from the fake clock, fixed at **2026-03-14 09:41 UTC**. Nothing personal is ever loaded. Service workers are blocked.

Facts about the seed that the storyboard relies on (verified):
- Page **282** (start of Al-Isra, surah header and basmala) has no seeded mistakes. It is the clean page for the opening and the core loop.
- Page **50** (start of Ali 'Imran) has 12 or more seeded marks at mixed intensity. It is the "later read" page.
- Streak is 5 ending yesterday; after the session recorded in S3/S4 it reads **6 days**, and today's heatmap cell reads "14 Mar · 1 session · 7 min · N mistakes".

**Settings** are injected by `stepper.open()` through localStorage before first load: Uthmani, mushaf layout, light theme, translation on.

**Disk and encoding**: a 3840x2160 PNG frame is about 10 MB (the ambient grain does not compress). Encode each take as soon as it ends, then delete its PNGs. Keep frames and clips in the scratchpad, not in git.

```
ffmpeg -y -framerate 30 -i %05d.png -c:v libx264 -preset slow -crf 12 -g 15 -bf 0 -pix_fmt yuv420p \
  -vf "scale=out_color_matrix=bt709:out_range=tv" -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart take.mp4
```

Measured on a test encode at crf 10: flat colours move by 1 to 2 levels out of 255 (paper 252,250,245 became 251,249,243). That is acceptable. `-g 15 -bf 0` keeps seeking exact for Remotion `OffthreadVideo`. If a colour match ever matters more (the S11 stage colour against a clip edge), sample the stage colour from the encoded clip instead of using the token.

## 6. Camera notation

All camera moves are a 2D transform of a clip. No 3D tilt is used (reason in section 15).

`K(s, x0, y0)`: s is output pixels per css pixel of the take; (x0, y0) is the css point at the top-left of the output frame. The clip is drawn at width `W*s` at `left = -x0*s`, `top = -y0*s`. The visible css area is `1920/s` by `1080/s`.

Hard limits, enforced by a build-time assert: `0 <= x0`, `x0 + 1920/s <= W`, `0 <= y0`, `y0 + 1080/s <= H`, `s <= 3`. The camera never shows anything outside the capture.

`fit(box, pad)` means the largest K that shows `box` plus `pad` css pixels on each side, clamped to the limits. It is used where a box could not be measured ahead; `stepper.boxes()` gives the box at capture time.

Moves interpolate s, x0 and y0 together with one progress value and `ease-out-soft`. Between moves the camera is completely still: the footage itself carries the life (ambient drift, the app's own motion).

Implement with `assets/lib/PageCam` in flat mode (it is exactly this transform) wrapping an `OffthreadVideo`, or `assets/lib/ClipCard` for the framed clips in S11 and the vertical cut after changing its square `size` prop to width and height and replacing its dark card styling with the tokens in section 3.

## 7. Feature to shot map

| # | Required feature | Shot | How the app itself shows it |
|---|---|---|---|
| 1 | Mushaf page, Madani lines, QPC glyph fonts, glass shell, ambient bloom | S1 | Real page 282 from 3x close-up pulled back to the whole shell; the bloom drifts because app time runs |
| 2a | Start sheet | S2 | Real click on the session bar chevron; the sheet opens with Al-Isra preselected; real click on Start |
| 2b | Tap tints, again x2, x3 | S3 | Three real clicks on word 17:5:6; capsule reads Marked, Marked x2, Marked x3 |
| 2c | Long-press range | S3 | Real 533 ms press on 17:7:2 (hint "Tap the last word"), real click on 17:7:5; capsule "Marked 4 words" (expected from the word keys; the probe marked a 5-word range) |
| 2d | Undo in the status capsule | S3 | Real click on Undo; the four marks go |
| 2e | Finish, session summary | S4 | Real click on Finish after a 7 minute time-lapse cut; summary shows Mistakes 3, Duration 7 min |
| 3 | Past mistakes by intensity on a later read | S5 | The jump lands on page 50 with the seeded marks at three intensities |
| 4 | Uthmani to Tajweed (dark) to IndoPak, marks stay | S7 | Real clicks in the settings inspector; the same words stay tinted through all three |
| 5 | Verse view with English, word popover, ayah sheet | S6 | Real click on the layout toggle, real click on a word, real click on "Meaning of verse" |
| 6 | Heatmap, streaks, 604-page map | S8, S9 | Real click on the Progress tab, hover on today's cell; real click on Mistakes then Map |
| 7 | Mistakes list with filters, tap to jump | S10 | Real click on the Recurring chip, real click on a row, the reader opens on that word with the focus pulse |
| 8 | Palette, settings inspector, light/dark | S5, S7 | Real keyboard shortcut and typing; real click on the Aa button; real click on Dark |
| 9 | Phone 390 and desktop 1440 | S11, all of the vertical cut | Two real captures side by side in plain rounded frames; the phone clip takes a real touch |

## 8. Storyboard, main film 16:9 (1800 frames; as built 1924 after the fix round, timeline in §17)

Frame ranges are film frames. `t` is frames from the start of the shot. Takes are shot to these timings, so film frame = take frame + a fixed offset and nothing is retimed. "Min text" is the smallest text the viewer is meant to read, in output pixels (floor: 32).

| Shot | Frames | Take | Real app state and real interaction | Camera | Caption | Min text | SFX (film frame) |
|---|---|---|---|---|---|---|---|
| **S1 Mushaf** | 0-150 | C1 | Page 282, idle, Uthmani, light. No input. Bloom drifts. | `K(3.0,320,70)` hold t0-20, pull back t20-115 to `K(1.5,0,0)`, rest t115-150 | "The Madani mushaf, line for line." in t100, out S2 t12-22. x96 y476 w470 | Quran lines only | paper-slide, soft (20) |
| **S2 Start** | 150-255 | C1 | Cursor to chevron `button[aria-label^="Start a recitation of a surah"]` t0-22, click t24. Start sheet opens (Al-Isra preselected). Cursor to "Start" t66-84, click t84. Sheet closes, bar goes live. | Still at fit until t24; push t24-54 to `K(1.95,147,83)`; hold; from t88 move to S3 frame | none | Sheet body 17 css = 33 | paper-move-quick (174), switch-tap (234) |
| **S3 Core loop** | 255-555 | C1 | Tap 17:5:6 at t48, t74, t100: tint deepens, capsule Marked / x2 / x3. Long-press 17:7:2 down t152 up t168: dashed anchor, hint. Tap 17:7:5 at t204: "Marked 4 words". Click Undo at t254: marks go. Rest to t300. | Arrive `K(2.4,112,270)` by t24, then completely still to t300. Page sits right of centre; status capsule in frame. | A "Tap the word you missed." t20-122. B "Long-press to mark a range." t150-242. Both x96 y476 w470 | Capsule 15 css = 36 | switch-tap (303, 329, 355), switch-light (407), pencil-write-short (459), switch-click-quick (509) |
| **S4 Finish** | 555-665 | C2 | Cut: 7 minutes of app time pass off camera, the bar timer now reads 7:xx. Cursor to Finish t10-28, click t28. Summary opens. Cursor to Done t84-96, click t96. | Dip t0-10. `K(1.75,182,102)` to t28; push t28-58 to `K(2.2,203,68)`; hold t58-96 | none | Summary rows 15 css = 33 | paper-move-quick (583), switch-tap (651) |
| **S5 Remember** | 665-830 | C2 | Ctrl/Cmd+K at t14: palette. Type i,m,r,a,n at t34,39,44,49,54. Result "3. Ali 'Imran ... p. 50". Enter at t84: reader opens page 50 with past marks at three intensities. | Glide t0-14 to `K(2.0,160,0)`; hold; t84-114 to `K(1.8,0,74)`; slow push to `K(1.84,0,80)` by t165 | "Next time, the page remembers." t108-165. x96 y476 w470 | Palette input 17 css = 34 | switch-light (679), keyboard, trimmed (699-719), paper-page-turn (749) |
| **S6 Verses** | 830-1066 | C2 | Click `[data-icon-toggle] [data-option="verses"]` at t20: verse list with English. Tap a word of verse 3:2 at t140: word popover with gloss. Click "Meaning of verse" at t176: ayah inspector slides in, page shifts left. | t0-18 to `K(1.7,150,0)`; t92-122 push to `K(2.3,222,68)`; t176-204 to `K(2.1,365,60)`; hold t204-236 | "Verse by verse, with meanings." t38-90 (gone before the push), on the right: x1424 y476 w440 | Translation 15 css = 34.5 at 2.3; inspector 15 css = 31.5 (see note 3) | switch-click-quick (850), switch-tap (970), paper-move-quick (1006) |
| **S7 Scripts** | 1066-1286 | S1 | Page 50. Click Aa at t22: glass inspector. Click Tajweed t68: colour appears, marks stay. Wheel +600 t100-112, click Dark t122. Wheel -600 t156-168, click IndoPak t180: marks stay, page widens. | Dip t0-10. Fit `K(1920/1100,0,0)` (use the exact fraction, 1.74545); push t22-52 to `K(2.11,180,66)`; t180-200 to `K(1.85,40,36)` | "Same marks. Every script." t62-118, two lines, centred on x922 (the middle of the 418 px gap between page and inspector), y760 | Segment labels 15 css = 32 | paper-move-quick (1088), switch-click-quick (1134, 1188, 1246) |
| **S8 Progress** | 1286-1401 | C3 | Reader, idle. Cursor to the "Progress" tab t2-14, click t14 (after the dip). Streak tile reads 6 days. Cursor glides to today's cell in the heatmap, hovers at t84: tip "14 Mar · 1 session · 7 min · ...". | Dip t0-10. Fit `K(1.5,0,0)` to t22; t22-44 to `K(2.3,140,60)`; t56-80 to `fit(heatmap, 24)`, s <= 2.2; still from t80 | none (the app's own title "Progress" is 78 px) | Tile label 13 css = 30 (see note 3) | switch-tap (1300) |
| **S9 Map** | 1401-1476 | C4 | Progress page. Cursor to the "Mistakes" tab t2-12, click t12. Click `role=button[name="Map"]` at t32: the 604-page map. | Dip t0-10 at fit; t32-56 to `fit(union(map, Map button), 20)` so the button stays in frame for S10; still t56-75 | none | Map legend, measure | switch-tap (1413), switch-click-quick (1433) |
| **S10 Jump** | 1476-1621 | C4 | Click Map off at t14: list. Click `[data-chip="recurring"]` t44: list filters. Click first `[data-mistake-row]` t84: reader opens on that word, focus pulse. | Still on the S9 frame to t14; t14-40 to `fit(union(chip row, first four rows), 16)`, s <= 2.0 (about `K(2.0,320,120)`); t84-112 to the word frame (rule below); still t112-145 | "Tap one. Jump to the word." t100-145. x96 y476 w470 | Row title 17 css = 34 | switch-click-quick (1490, 1520), paper-page-turn (1560) |
| **S11 Both** | 1621-1715 | W1 + P4 | Desktop: the same page captured at 1440 wide (take W1; it is a different capture from C4, so there is a cut, not a morph). Phone: the same page at 390 wide; one real touch on a word at t50 opens the word popover. | Dip t0-10 to canvas. Desktop window in its slot 1260x709 at (96,186) r22: opacity 0 to 1 and scale 1.03 to 1, t5-30. Phone 396x857 at (1438,112) r44: opacity and 40 px rise, t12-40. Still from t40 | "Phone or desktop. Same reader." t30-94. x96 y60 w1200 | Clip UI is small by design; the caption carries the shot | switch-tap (1671) |
| **S12 Title** | 1715-1800 | none | App icon `public/icons/icon-512.png`, "Hifz Reader", "A calm Quran reader for memorisation." (manifest name and description) on canvas. | Cross-fade t0-12; title in t8-28; hold to t85 | (title) | 34 | none |

Notes:

1. **Continuity**: C1 is one unbroken take for S1 to S3 (555 frames) and C2 one take for S4 to S6 (511 frames). The camera moves across shot boundaries inside a take; there is no cut. Cuts happen only between takes and use the dip: 5 frames to canvas colour, 5 back (light canvas; into and out of S7 use the canvas of the frame being left and entered). The pointer ring fades with the dip.
2. **Word frame for S10**: after the jump, read the box of `[data-focus]` (or the word in the URL's `v` and `w`). Use `s = 2.4`, `x0 = 112`, and `y0 = clamp(wordCentreY - 225, 0, 270)`. This keeps the page right of centre with the caption column free, like S3.
3. **Sizes to confirm at capture**: the translation size in the verse list, the inspector body size and the Progress tile labels were not measured as css values. `stepper.boxes()` plus `getComputedStyle` at capture time gives them. If any text the shot depends on lands under 32 output px, raise s for that hold (up to the limits in section 6) and keep the timing. Do not ship a shot whose point is text under 32 px.
4. **Rest**: every shot ends with at least 30 frames in which the camera is still and nothing new arrives (S1 35, S2 30 on the sheet, S3 46, S4 38, S5 51, S6 32, S7 35, S8 31, S10 33, S11 54, S12 57). S9 has 19 and stays on the same frame for the first 14 frames of S10.
5. **Heatmap "filling"**: the Progress tab is opened by a real click on camera, after the dip. The progress feature has no entrance animation in its source (only hover transitions), so the heatmap appears filled; it does not fill over time. Do not add a fill animation in Remotion. What the film shows instead is real: the streak reads 6 and today's cell carries the session recorded in S3 and S4.
6. **Palette shortcut**: the probe used `Control+k`. If the app prints a platform hint in the palette, it will read as the capture machine reports. That is the real app; leave it.
7. **Presses are always visible**: add a build-time assert that at every `down` event in a take's `track.json` the pointer is inside the output frame by at least 24 px and the dip opacity is 0. The timings above satisfy it.

## 9. Proof that the method works

All of this was run against the real build on port 4190 with `video-v2/capture/`.

| Check | Result |
|---|---|
| `node video-v2/capture/probe.cjs close -` (3840x2160) | Pass. Start sheet mounts and unmounts under stepped time; taps give level 1, 2, 3 with "Marked", "Marked ×2", "Marked ×3"; 16-frame press sets the range anchor and hint; range click gives "Marked 5 words"; real click on Undo clears it; the capsule leaves after 2.5 s of app time; after a 7 minute advance the summary reads "Mistakes 3 · Duration 7 min · Pages 1"; Ctrl+K, typing "imran", Enter lands on `/?v=3:1`. 594 frames, 0.84 s per frame. |
| Same flow on phone 390x844@3 with CDP touch | Pass, including touch long-press. Run with the bake-off script that `stepper.cjs` was cleaned up from (same core); the committed `probe.cjs phone` was not re-run after the clean-up. |
| Sharpness | CDP screenshot with `clip.scale` is pixel-identical to `page.screenshot()` at the same DPR. |
| Repeatability (two runs, frame hashes; bake-off script, same core) | Events land on identical frames. 21 of 327 desktop frames and 42 of 230 phone frames differ between runs, by at most 1 level out of 255 on under 0.01% of pixels (around the Undo countdown ring). Not visible. It is not bit-exact and the plan does not need it to be. |
| Every state in the storyboard reached by real clicks | Pass at 1280x720, 1100x620, 1440x810 and 390x844 (stills viewed). |
| Not captured in a still | The focus pulse after a mistake-row jump (it had ended by the time the still was taken). S10 records it frame by frame; confirm it is visible in the take. |

Framing proofs in `video-v2/styleframe/` are real captures placed by the camera maths above. Only the caption, the ring, the stage colour and the rounded frame are added.

| File | Proves |
|---|---|
| `A-loop-x3-16x9.png` | S3 layout: page right of centre, caption in the ambient margin, ring on the x3 word. (Shot at s 2.55 before the status capsule was brought into frame; the final key is `K(2.4,112,270)`.) |
| `B-tajweed-dark-16x9.png` | S7: page, caption gap, inspector at s 2.11; Tajweed colours in dark with the marks. |
| `C-both-16x9.png` | S11: 1440 and 390 captures in plain rounded frames. |
| `D-phone-wide-9x16.png` | V1/V7: phone capture framed, caption above. |
| `E-phone-close-9x16.png` | V3: full-bleed phone at native scale, capsule and session bar readable. |
| `F-title-16x9.png` | S12. |

## 10. Take scripts

Write one script per rig on top of `stepper.cjs`. API: `open(profile)`, `go(rig, route, readySelector)`, `beginTake(rig, dir)`, `frame(rig, n)`, `press(rig, selector, {approach, hold, after})`, `moveTo`, `key`, `type`, `wheel`, `advance(rig, ms)` (off camera), `waitReal(rig, selector)` (wait for data or fonts while app time stands still), `boxes(rig, {name: selector})`, `endTake(rig, extra)`. `probe.cjs` is a worked example.

Rules for every take:

- In the tables below "at N" means the press goes down on film frame N; the travel (`approach`) comes before it. Call `frame()` so that each press lands on the storyboard's `t`. `press(sel, {approach: a, hold: h})` uses `a` frames of travel before the press and `h` frames held: a tap is `hold: 3`, the long-press is `hold: 16`.
- After any click that loads a page or a font set (Start, Enter in the palette, script change, layout change, tab change, mistake row), call `waitReal(rig, '[data-reader-ready="true"]')` or `'[data-screen-ready="true"]'` before the next `frame()`. It costs no film frames.
- At each press, store `boxes()` for the things on screen (`[data-paper]`, sheets, inspector, popover, capsule) in `endTake` extra. The caption check and `fit()` read them.
- Capture 15 extra frames at the end of each take as handles.
- Between takes anything may be done off camera (navigate, reset layout, move the cursor), with real clicks where possible.

**Rig C** (profile C, one browser context for all four takes so the session recorded in C1/C2 is in the data for C3/C4). Seed, then `go('/?p=282')`.

| Take | Film frames | Steps (t in take frames) |
|---|---|---|
| C1 | 0-555 | Cursor parked at (1010,560). 150 idle frames. `press(chevron, approach 22)` at 174. `press('[data-start-session-dialog] button:text-is("Start")', approach 18)` at 234. `press('main [data-word-key="17:5:6"]', approach 18)` at 303; again with `approach 0` at 329 and 355. `press('main [data-word-key="17:7:2"]', approach 18, hold 16)` at 407. `press('main [data-word-key="17:7:5"]', approach 16)` at 459. `press('[data-status-line] [data-status-capsule] button', approach 14)` at 509. Frames to 555 + 15. |
| off camera | | `advance(rig, 7*60000)` |
| C2 | 555-1066 | `press(role=button[name="Finish"], approach 18)` at 583. `press(role=button[name="Done"], approach 12)` at 651. `key('Control+k')` at 679. `type('imran', gap 5)` from 699. `key('Enter')` at 749, `waitReal` for a `3:` word. `press('[data-icon-toggle] [data-option="verses"]', approach 16)` at 850, `waitReal('[data-verse-key-button="3:2"]')`. `press` a word of 3:2 (`[data-word-key="3:2:2"]`) at 970, expect `[data-word-popover]`. `press('[data-word-popover] button:has-text("Meaning of verse")', approach 10)` at 1006. Frames to 1066 + 15. |
| off camera | | Escape, layout back to mushaf by a click, cursor parked on the Progress tab. |
| C3 | 1286-1401 | Cursor parked 60 px below the Progress tab. `press('a:has-text("Progress")', approach 12)` at 1300, `waitReal('[data-screen-ready="true"]')`. Move to the last `[data-day]` whose `aria-label` starts "14 Mar", arriving at 1370; no press. Frames to 1401 + 15. |
| off camera | | Cursor parked 60 px below the Mistakes tab. |
| C4 | 1401-1621 | `press('a:has-text("Mistakes")', approach 10)` at 1413. `press(role=button[name="Map"], approach 12)` at 1433. Same button again at 1490. `press('[data-chip="recurring"]', approach 14)` at 1520. `press('[data-mistake-row]', approach 14)` at 1560, `waitReal` reader. Log `page.url()`. Idle to 1621 + 15. |

**Rig S** (profile S). Seed, `go('/?p=50')`.

| Take | Film frames | Steps |
|---|---|---|
| S1 | 1066-1286 | `press(role=button[name="Reading settings"], approach 16)` at 1088. `press('[data-setting="script"] [data-option="tajweed"]', approach 16)` at 1134, `waitReal` reader. `wheel(600, 12)` from 1166 with the cursor over the inspector. `press('[data-setting="theme"] [data-option="dark"]', approach 10)` at 1188. `wheel(-600, 12)` from 1222. `press('[data-setting="script"] [data-option="indopak"]', approach 12)` at 1246, `waitReal` reader. Frames to 1286 + 15. |

**Rig W** (profile W). Seed, `go` to the URL logged at the end of C4. Take W1: 109 idle frames (the bloom drifts). No pointer.

**Rig P** (profile P, touch). Seed, `go('/?p=282')`. Takes P1 to P3 are in section 11. Take P4 for S11: `go` to the URL logged in C4, 50 idle frames, one touch tap on a word in the middle of the page, 59 more frames.

Measured boxes (css px) to plan against; re-read them at capture time:

- **1280x720**: paper [451,77,377,593]; session bar [916,640,340,56]; status line [451,671,377,40]; tabs Read [473,14,93,36], Progress [565,14,121,36], Mistakes [686,14,121,36]; layout toggle [1122,10,82,44]; Aa [1212,10,44,44]; start sheet [400,86,480,547]; summary [430,86,420,456]; palette [368,179,544,74]; verses frame [320,68,640,520]; popover [541,240,300,184]; ayah inspector [896,72,360,552] with the page at [128,68,640,520]; streak tile [160,125,316,146]; mistake row [484,287,636,64].
- **Page 282 words at 1280x720** (line top y, 30 high): 17:5:6 at x 707-764, y 436. 17:7:2 at x 709-761 and 17:7:5 at x 571-595, both y 548 (one line, four words 7:2 to 7:5).
- **1100x620**: with the inspector open paper [198,77,320,494], inspector [716,72,360,452], script control [748,350,296,36], theme control after a 600 px scroll [748,156,296,36]; IndoPak frame [62,68,592,432].
- **390x844**: paper [12,64,366,652]; status line [12,703,366,40]; idle bar [208,776,170,56]; live bar [12,776,366,56]; tabs Read [16,780,60,48], Progress [76,780,60,48], Mistakes [136,780,60,48]; Aa [334,8,44,44]. Words on page 282: 17:5:6 at x 270-333, y 460; 17:7:2 at x 272-330 and 17:7:5 at x 118-145, y 588. Sheets are bottom sheets.

## 11. Vertical cut 9:16 (840 frames, 28.0 s; as built 1000 after the final vertical round, timeline in §17)

Made only from rig P takes: a real phone-width capture with real touch. Two framings:

- **Framed**: the whole 390x844 screen at s 1.867 in a plain rounded frame 728x1576, radius 72, at (176,268) on canvas `#f7f3ea`, caption centred above it (y 92, width 1080). Styleframe D.
- **Full-bleed**: s 2.769 (1080/390), which shows 693 of the 844 css rows. `y0 = 151` shows the page, the status capsule, the tab bar and the session bar (styleframe E). `y0 = 0` shows the header and the top of the screen. No caption.

The move between the two is one eased transform of the same clip; the frame's radius and shadow go to 0 as it reaches the edges.

| Shot | Frames | Take | Real state and touch | Framing | Caption | SFX |
|---|---|---|---|---|---|---|
| V1 Mushaf | 0-95 | P1 | Page 282 idle | Framed t0-55, push to full-bleed `y0 = 151` t55-88 | "The Madani mushaf, line for line." t10-55 | paper-slide (55) |
| V2 Start | 95-190 | P1 | Tap the chevron on the idle bar at t20: bottom sheet. Tap Start at t65. | Full-bleed `y0 = 151` | none | paper-move-quick (115), switch-tap (160) |
| V3 Loop | 190-410 | P1 | Tap 17:5:6 at t20, t44, t68. Long-press 17:7:2 at t100 (16 frames). Tap 17:7:5 at t140. Tap Undo at t180. Rest to t220. | Full-bleed `y0 = 151`, still | none | switch-tap (210, 234, 258), switch-light (290), pencil-write-short (330), switch-click-quick (370) |
| V4 Finish | 410-510 | P2 | 7 minute cut. Tap Finish at t16: summary sheet. Tap Done at t84. | Dip t0-10, full-bleed `y0 = 151` | none | paper-move-quick (426), switch-tap (494) |
| V5 Progress | 510-590 | P3 | Tap the Progress tab (bottom bar) at t14: streak 6 days, heatmap. | Dip t0-10, full-bleed `y0 = 151` for the tap; pan to `y0 = 0` t18-40 (title and streak tile); still to t80 | none | switch-tap (524) |
| V6 Map | 590-675 | P3 | Tap the Mistakes tab at t22. Tap Map (header) at t42: the map. | Pull back to framed t0-18 so both the tab bar and the header are in frame; push to full-bleed `y0 = 0` t46-66; still to t85 | none | switch-tap (612), switch-click-quick (632) |
| V7 Jump | 675-770 | P3 | Tap Map off at t8, tap the first mistake row at t34: reader opens on the word, focus pulse | Full-bleed `y0 = 0` to t40, pull back to framed t40-64, still to t95 | "Tap one. Jump to the word." t58-95 | switch-click-quick (683), paper-page-turn (709) |
| V8 Title | 770-840 | none | Icon, name, description as S12, stacked for 9:16 | | (title) | none |

The Map button is in the header and the tabs are in the bottom bar, and full-bleed shows only 693 of the 844 css rows. The framings above are chosen so that every touch is in frame. The assert in note 7 of section 8 applies here too.

Rig P takes: P1 = V1 to V3 (410 frames), then `advance(7 min)`, P2 = V4 (100), P3 = V5 to V7 (260). Touch presses use `press()` exactly as on desktop; `stepper` sends real touch events and the finger "lands" without a travel path, so set `approach: 0`.

## 12. Pointer ring

Drawn in Remotion from `track.json` (`track[f] = [x, y, down]` in css px, plus `events`). Position on screen = camera transform of (x, y) at that frame. It is the only overlay that may cross a page and exists so the viewer can see what is tapped.

- Hollow ring, 44 output px across, stroke 2.5 px, `rgb(31 27 22 / .55)` on light and `rgb(236 232 223 / .6)` on dark. No fill, no arrow, no shadow. It never hides a letter.
- Press: the ring tightens to 34 px over 3 frames. A second ring spreads 44 to 96 px over 22 frames and fades over 26 (the card's two separate timings).
- Long-press: an arc in tint sweeps round the ring over the 450 ms threshold (13.5 frames), then the ripple.
- Mouse takes: visible while moving, fades out after 45 idle frames, fades with dips.
- Touch takes: fades in 4 frames before a touch and out 12 frames after. No travel path is shown for a finger.

## 13. Captions and the caption check

Eight captions in the main film, each six words or fewer:

| Shot | Caption | Words |
|---|---|---|
| S1 | The Madani mushaf, line for line. | 6 |
| S3 | Tap the word you missed. | 5 |
| S3 | Long-press to mark a range. | 5 |
| S5 | Next time, the page remembers. | 5 |
| S6 | Verse by verse, with meanings. | 5 |
| S7 | Same marks. Every script. | 4 |
| S10 | Tap one. Jump to the word. | 6 |
| S11 | Phone or desktop. Same reader. | 5 |

Placement: over the ambient field only. On reader shots the page is framed right of centre so that x 96 to 566 is free. Caption colour follows the theme of the frame under it; the S7 caption is gone 4 frames before the Dark click, so no caption ever crosses a theme change.

**Check script** (write it, run it in the build, fail on any hit). For every caption and every frame it is visible:
1. Take the caption's measured text box in output px (the ink of the laid-out lines, from Remotion `measureText` or a DOM measure, not the layout width), grown by 16 px.
2. Take every protected box live at that frame from the take's recorded `boxes()`: `[data-paper]`, `[data-paper-frame]`, the verses frame, any sheet, the inspector, the popover, the session bar, the status line. Map each through the camera at that frame.
3. Assert no intersection.

Known tight spots the check must hold: S1 (the page's left edge passes x 600 only near the end of the pull-back, so the caption starts at t100), S6 (caption is on the right and is out at t90, before the push at t92 and long before the inspector at t176), S7 (the gap is 418 px, so the two lines "Same marks." / "Every script." must measure 386 px or less; at 56 px Inter SemiBold the longer line is about 350 px. If it measures wider, set this one caption at 52 px. IndoPak widens the page into the gap at t180; the caption is out at t118).

## 14. Sound

- **No music.** The skill's bundled tracks are house and hip-hop; none suits a Quran product, and the brief allows SFX only. No voice, nothing with vocals.
- **Sparse real-object foley** from `$SKILL/assets/audio/sfx`: `ui/switch-tap`, `ui/switch-light`, `ui/switch-click-quick`, `paper/paper-slide`, `paper/paper-move-quick`, `paper/paper-page-turn`, `text/pencil-write-short`, `text/keyboard`. The synthetic `ui/` tones are not used. v1 already carries copies of six of these in `video/public/audio/` with attribution; reuse them and copy `ATTRIBUTION.md`.
- One sound per real event, on the frame in the SFX column (that frame is the press, i.e. the audible peak). Compute the start as in sound-design.md: `from = peak frame - file's peak lag - output offset`, with the peak lag measured per file and the output offset measured on a rendered test (about 1.28 frames for AAC at 48 kHz).
- Levels: taps 0.30, sheets and paper 0.22, page turn 0.28, pencil 0.25 (normalise it first; the file is quiet), keyboard 0.15 and trimmed to the 20 typing frames; if the keyboard file does not trim cleanly use five `switch-tap` at 0.12. Nothing above 0.35. Target about -24 LUFS integrated: this is room tone, not a soundtrack.
- No sound on camera moves, captions or dips.
- Ship a silent variant from the same composition with an `sfx: boolean` input prop. Silence is a valid way to watch this film.

## 15. Skill cards used, and deviations

Cards are used for camera and transition grammar on real footage only. Names checked against `gallery/api/library.json` (revision `bdd94be16d60fa8f`); demo TSX read for each.

| Card · style | Source | Used for | Taken from the demo |
|---|---|---|---|
| `crane-rise-reveal` | references/shots/opening/, demos CraneRiseReveal.tsx | S1 | 20-frame hold, then one progress value drives scale and aim; ease-out |
| `cursor-flyover` | references/shots/camera/, demos CursorFlyover.tsx | S8, S10 | Camera and pointer driven from one key table |
| `input-trigger-moves` · `cursor-performance` | references/shots/interaction/, demos CursorPerformancePunchIn.tsx | Pointer ring | Ripple spread 22 frames and fade 26 frames, timed separately |
| `shot-transitions` · `flash-cut` | references/shots/transition/, assets/lib/FlashCut.tsx | Cuts between takes | Dip structure |
| lib `PageCam`, `ClipCard` | assets/lib/ | All shots | Flat-mode camera; clip wrapper |

Recorded deviations from the skill's defaults, all on purpose:

1. **No constructed cards.** Grid builds, slider demos, re-drawn segmented controls, card deals and the group-photo outro are excluded. They are how v1 failed the user's requirement.
2. **Energy arc** (`promo-energy-arc`): no brand open and no breathing title cards. The film opens on the product and the only title is the last 85 frames. The low open, single-hero passage (S3) and feature climb are kept.
3. **No 3D tilt or orbit.** The brief allows it, but rotating the mushaf page resamples the Arabic at an angle and reads as an effect on the text. All moves are flat pan and scale. PageCam's 3D mode is not used.
4. **Crane rise without its row pulse**: nothing is drawn over the text.
5. **`transition-travel` · `shared-element-morph` was considered for S11 and dropped**: the 1280 and 1440 captures are different layouts, so a morph between them would be a cheat. S11 opens on a dip instead.
6. **Flash cut is a dip to the canvas colour**, 10 frames, not a white flash.
7. **`assets/lib/Caption`** is not used: it is a 22 px mono strip, below the 56 px caption floor.
8. **ClipCard** is adapted (width and height instead of a square, app tokens instead of the dark card).

## 16. Acceptance

(As built: footage runs to frame 1740 and the timeline moved; §17 lists the current frames and the checks that were run.)

Render stills at film frames 60, 140, 228, 365, 440, 475, 540, 625, 740, 815, 900, 990, 1055, 1150, 1210, 1275, 1380, 1465, 1540, 1610, 1690, 1780 and look at every one. Then run the skill's final review (`references/final-review.md`).

The film passes only if all of these hold:

- Every frame from 0 to 1714 is app footage plus, at most, a caption and the pointer ring. No drawn UI anywhere.
- The Arabic is never rotated, skewed, blurred, glitched or covered. The caption check passes with zero hits.
- Each of the nine features in section 7 is visibly performed by the app.
- Text the viewer is meant to read is at least 32 output px; captions are 56.
- The camera limit assert passes (nothing outside a capture, nothing above native scale).
- Every shot has its rest frames; nothing is still moving when the cut comes.
- Clips and the final render are tagged bt709.
- Both a sound and a silent render exist for 16:9 and 9:16.

## 17. As built (implementer, stages 4 to 7)

App build: `5261a000e46187298d15b292e51366075d9eb86b` (later commits on the branch touch docs and tests only). Source of truth for every number below: `src/timeline.ts`; `npm run check` asserts it against the recorded tracks.

### Lead's decisions applied

1. **Honest heatmap fill, before and after.** A new take **C0** opens Progress before the session (streak 5 days, today's cell empty, the app's own tip on hover reads "14 Mar · No activity") and is cut in after S1 as **S1b** (94 frames). S8 (take C3, after the session) shows streak 6 and the tip "14 Mar · 1 session · 7 min · 3 mistakes". Both states are real app renders; nothing is drawn. The vertical cut gets the same beat (**V1b**, take P0, 60 frames). To pay for S1b the other shots were trimmed: S1 150 to 145, S3 300 to 290, S4 110 to 102, S5 165 to 150, S6 236 to 220, S8 115 to 125 (+10, it now carries the tip hold), S11 94 to 70, S12 85 to 64. Main film 1805 frames (60.17 s) in the first build; the fix round re-timed it to 1924 (see "Fix round").
2. **Pointer ring.** Thin hollow ring (44 px, 2.5 px stroke) while approaching; on the press it becomes the touch ripple (44 to 96 px) and the ring is gone within 10 frames of the press (long-press: within 10 frames of the release). Mouse movement after the last press shows the ring for at most 10 frames after the last move. `check.ts` asserts the ring is never visible more than 10 frames after a press or move, so it never rests over the ayahs.

### Timeline

As built after the fix round (REVIEW.md). The table below replaces the first build's (1805 and 875 frames).

Main: 1924 frames
| Shot | Film frames | Length | Take @take frame | Caption | SFX (src, event film frame) |
|---|---|---|---|---|---|
| S1 Mushaf | 0-130 | 130 | C1 @0 | "The Madani mushaf, line for line." t56-128 (x96 y340) | none |
| S1b Progress, before | 130-254 | 124 | C0 @0, dip | "Today: nothing yet." t56-124 (x1560 y452) | none |
| S2 Start | 254-341 | 87 | C1 @130, dip | none | paper-move-quick 272, switch-tap 320 |
| S3 Core loop | 341-653 | 312 | C1 @217 | "Tap the word you missed." t20-150 (x96 y476); "Long-press to mark a range." t160-268 (x96 y476) | switch-tap 389, switch-tap 429, switch-tap 469, switch-light 513, pencil-write-trim 565, switch-click-quick 619 |
| S4 Finish | 653-739 | 86 | C2 @0, dip | none | paper-move-quick 675, switch-tap 725 |
| S5 Remember | 739-905 | 166 | C2 @86 | "Next time, the page remembers." t98-166 (x96 y340) | key-a 759, key-a 779, key-b 784, key-a 789, key-b 794, key-a 799, paper-page-turn 833 |
| S6 Verses | 905-1113 | 208 | C2 @252 | "Verse by verse, with meanings." t14-83 (x1424 y340) | switch-click-quick 919, switch-tap 1015, paper-move-quick 1055 |
| S7 Scripts | 1113-1335 | 222 | S1 @0, dip | "Same marks. Every script." t50-118 (x713 y760) | paper-move-quick 1135, switch-click-quick 1181, switch-click-quick 1239, switch-click-quick 1299 |
| S8 Progress, after | 1335-1483 | 148 | C3 @0, dip | "Today: logged." t80-148 (x1560 y452) | switch-tap 1349 |
| S9 Map | 1483-1595 | 112 | C4 @0, dip | "Every page, at a glance." t58-125 (x1568 y600) | switch-tap 1495, switch-click-quick 1529 |
| S10 Jump | 1595-1775 | 180 | C4 @112 | "Tap one. Jump to the word." t111-179 (x96 y476) | switch-click-quick 1609, switch-click-quick 1643, paper-page-turn 1703 |
| S11 Both | 1775-1860 | 85 | W1 @0, dip | "Phone or desktop. Same reader." t12-80 (x96 y60) | none |
| S12 Title | 1860-1924 | 64 | none | none | none |

Vertical: 1000 frames
| Shot | Film frames | Length | Take @take frame | Caption | SFX (src, event film frame) |
|---|---|---|---|---|---|
| V1 Mushaf | 0-105 | 105 | P1 @0 | "The Madani mushaf, line for line." t4-71 | none |
| V1b Progress, before | 105-185 | 80 | P0 @0, dip | "Today: nothing yet." t8-76 | none |
| V2 Start | 185-271 | 86 | P1 @105, dip | none | paper-move-quick 203, switch-tap 247 |
| V3 Loop | 271-536 | 265 | P1 @191 | "Tap the word you missed." t8-118; "Long-press to mark a range." t124-226 | switch-tap 291, switch-tap 331, switch-tap 371, switch-light 411, pencil-write-trim 467, switch-click-quick 501 |
| V4 Finish | 536-616 | 80 | P2 @0, dip | none | paper-move-quick 552, switch-tap 600 |
| V5 Progress, after | 616-708 | 92 | P3 @0 | "Today: logged." t24-92 | switch-tap 634 |
| V6 Map | 708-808 | 100 | P3 @92 | none | switch-tap 730, switch-click-quick 768 |
| V7 Jump | 808-936 | 128 | P3 @192 | "Tap one. Jump to the word." t58-126 | switch-click-quick 844, paper-page-turn 882 |
| V8 Title | 936-1000 | 64 | none | none | none |

Camera keys are in `CAM_KEYS` / `VCAM_KEYS` (`src/timeline.ts`); S1b and S8 use the same two framings (`PROG_WIDE` K(2.15,150,110) for the streak tile and heatmap, `PROG_TIP` K(2.5,512,280) for today's cell and its tip, with the caption in the free margin right of the heatmap card). S9 uses `MAP_K` K(2.41,483,102); S10 ends on the target word at K(2.5, word centre x − 384, word centre y − 205). V3 uses the `window` framing (`V_WINDOW`: s 2.585 at (36,275), 1008x1564, y0 239, top edge in the gap between two mushaf lines).

### Takes

| Take | Rig | Covers | Frames (+15 handles) |
|---|---|---|---|
| C0 | C 1280x720 @3 | S1b, Progress before the session | 124 |
| C1 | C | S1 to S3 | 529 |
| C2 | C | S4 to S6 (after advance 7 min) | 460 |
| C3 | C | S8, Progress after | 148 |
| C4 | C | S9, S10 | 292 |
| S1 | S 1100x620 @3 | S7 | 222 |
| W1 | W 1440x810 @2 | S11 desktop | 85 |
| P0, P1, P2, P3, P4 | P 390x844 @3, touch | V1b; V1 to V3; V4; V5 to V7; S11 phone (no touch) | 50, 456, 80, 310, 85 |

Each take is recorded by `capture/takes.mts` on `capture/stepper.cjs` (frame-stepped clock, CDP animation stepping, real mouse, touch, keyboard and wheel). Every press is asserted to land on its planned frame. Per frame the track also stores the protected UI boxes (page, verses card, sheets, dialogs, popover, session bar, status line, palette, tip, Progress tiles, map, chips, rows, and the reader's margin arrows) for the caption check.

### Deviations from this plan

1. **Caption positions.** The reader's page-turn arrow circles (`[data-margin-arrow] > span`) sit in the caption column at y about 520 to 620 on S1, S5 and S6. Those three captions moved up to y 340; S3 and S10 stay at y 476. The caption check now protects the arrows too and passes with zero hits.
2. **Caption timings**: see the timeline table; since the fix round every caption is fully visible for at least 45 frames, and S1b, S8, S9 and V3 have captions (none in the first build).
3. **Sound.** No paper-slide on camera moves (§14 says no sound on camera moves; the §8 S1 and V1 cells listed one). Ctrl+K and the five typed letters use two single keystrokes cut from `keyboard.mp3` (`key-a`, `key-b`), one per real key event, instead of switch-light plus a trimmed keyboard bed. Levels are the §14 levels scaled by 7/6 so the loudest cue sits at the 0.35 cap. Since the fix round the versions with sound get one fixed gain after the render (`scripts/loudness.sh`) to about -21 LUFS with true peak at most -1.5 dBTP (the first build was -26.9 / -28.0 LUFS); the pencil cue is trimmed to its first stroke (`pencil-write-trim.mp3`, 0.4 s). Every cue is placed from the recorded event frame; every peak lands within 0.47 frame of its event (45 cues), except the S5 page turn, whose two near-equal transients put the measured peak at +2.18 frames (its first transient is within 1 frame). The output offset is measured at 1.28 frames.
4. **Ring** per the lead's decision 2 instead of §12's 45-frame idle fade.
5. **Helpers.** PageCam and ClipCard are copied and adapted (`src/lib/`, origin noted); FlashCut is not copied because the dip is a plain opacity layer; the skill's helpers module is not needed.
6. **Capture intermediates** are PNG per frame, encoded per take to x264 crf 12, `-g 15 -bf 0`, then deleted.
7. **Vertical**: V1b added. *Correction (fix round):* the first build said the V3 retime made every state hold 30 frames or more. That was computed from press frames, not measured, and it was wrong: taps 20 frames apart held about 20 frames on screen, and the Mistakes list in V6 and V7 held 13 and 26 frames. The holds are now measured on the clips (see "Fix round" below), and every key state in both films holds at least 30 frames.
8. **Minimum text size**: measured css sizes (getComputedStyle on the capture build): streak label 15, tip bubble 13, verse translation 17, inspector body 16, settings segment labels 15. `PROG_WIDE` is K(2.15,150,110) (was 2.0 in blocking, 2.3 in §8) so "Current streak" is 32.3 px; the S7 hold is K(2.14,180,66) (was 2.11, 31.7 px) so the segment labels are 32.1 px. The verse translation is 28.9 px at the verse-list framing (s 1.7) and 36.5 px in the pushed hold (s 2.15, t106-150; was s 2.3, which cut 3:2's English after "the"), which is the hold the text relies on. `check.ts` asserts every listed text at 32 px or more through its hold.
9. **Fonts**: the font `delayRender` is taken in the root component, not at module load (a module-load handle was dropped by Remotion's own init and its timer killed the first full render after 118 s).

### Fix round (REVIEW.md)

The independent review failed the first build on the 1 s hold rule. Changes:

- **Holds are measured, not planned.** `scripts/take-diff.py` counts, per take frame, the pixels of the real clip (1/8 scale) that moved by more than 10. The pointer is not in the clips, so this is the app's own picture. `check.ts` now times every key state from the first frame of the change that shows it to the first frame of the next change (at least 150 moved pixels; hovers, the session timer and carets stay below that), or to the cut, and fails under 30 frames. The plan-based list is gone. `scripts/measure-holds.py` repeats the timing on the rendered mp4s, on camera-still frames, with the ring and captions masked.
- **Retimes and re-shoots** (all takes re-shot):
  - Taps ×1, ×2, ×3 are 40 frames apart in both films (S3 t48, 88, 128; V3 t20, 60, 100).
  - The Mistakes list holds 48 to 52 frames in V6 and V7, and 34 frames in S9 (Map moved to t46).
  - S2's Start is at t66 and V2's at t62; S5's Enter is at t94; S7 is retimed so Tajweed, Dark and IndoPak each hold 33 frames.
  - The S6 ayah inspector slides in over 22 frames, so Meaning of verse is at t150, and the inspector is then still for 33 frames.
  - The check also asserts that each state stays on screen for at least 24 frames after its own entrance animation has ended.
  - The vertical is 960 frames (32.0 s). The main film is 1924 frames (64.1 s). Shot lengths against the first build: S1 145→130, S1b 94→124, S2 105→87, S3 290→312, S4 102→86, S5 150→166, S6 220→208, S7 220→222, S8 125→148, S9 75→112, S10 145→180, S11 70→85, S12 64.
- **Blank flashes.** The app's route entrance is a 0.24 ms Web Animation. On the frozen timeline it was captured at its first keyframe (opacity 0), giving one chrome-only frame on each route change. `stepper.cjs` now finishes any one-shot animation shorter than a frame before each screenshot. `scripts/scan-blank.py` finds no flash in any of the four renders.
- **S11** no longer has the phone touch: the popover was unreadable, and the shot is now 85 frames. The title starts after the S11 fade has ended (`TITLE_IN` 12), so it is a clean dip.
- **S10 payoff.** The Recurring list holds camera-still (t51 to 82). The camera then settles on the target word's framing (s 2.5, word centred) at t104, before the jump at t108, so the app's 1.6 s focus pulse plays on a still frame.
- **S6.** The meaning hold is at s 2.15, so "…the Ever-Living, the Self-Sustaining." is fully in frame.
- **New captions,** in the same style and checked against the live UI boxes:
  - S1b: "Today: nothing yet."
  - S8: "Today: logged."
  - S9: "Every page, at a glance."
  - V3: "Tap the word you missed." and "Long-press to mark a range."
- **Sound.** The pencil is trimmed. One fixed gain after the render brings it to about −21 LUFS.
- **Not changed (review P3):**
  - The streak framing (`PROG_WIDE`) still crops the March columns. Showing them would need s ≤ 1.9, and "Current streak" would then fall below the 32 px minimum. The heatmap fill itself is shown in `PROG_TIP`.
  - The other P3 items are unchanged:
    - the half-cut "Start recitation" pill in S5;
    - the Arabic cut at the left edge in the S6 inspector hold;
    - the Recurring chip's top rows, which are the app's data;
    - the timer jump after S4.

### Final vertical round (REVIEW.md, Round 2)

The 16:9 film passed round 2 and was not touched or re-rendered: both 16:9 mp4s have the same sha256 before and after this round. The vertical changes are:

- **Sound-off captions (P2-A).**
  - V1b is 80 frames (was 50), with "Today: nothing yet." at t8-76 (film 113-181, fully visible 125-171).
  - V5 has "Today: logged." at t24-92 (film 640-708, fully visible 652-698).
  - Both shots now use the `framed` camera, so each caption sits above the phone, clear of the live UI and the ayahs. Takes P0 and P3 were re-shot for the new lengths.
- **V4 to V5 (P3).**
  - The dip is gone. V5 is a straight cut: P3 opens on the same reader frame that P2 ends on, so the cut at film 616 is invisible. A pixel diff of 615 against 616 shows only encoding noise.
  - The camera then eases to `framed` (t0-16), and the Progress tab is pressed at t18.
- **V7 Mistakes list (P3).**
  - The camera now moves back to `framed` before Map off (v7 t14-32, press at t36), not during the list.
  - Measured on the render, the list holds 38 frames on a still camera (v847-885) through to the jump at t74. The map before it is still for 44 frames.
- **New lengths.** The vertical is 1000 frames (33.33 s). V5 is 92 frames, V6 100 (Map at t60) and V7 128.
- **Checks after this round** (vertical only):
  - `npm run check` passes.
  - `measure-holds.py`: PASS on both vertical mp4s.
  - `scan-blank.py`: 0 flashes.
  - AV: 15 cues, max |delta| 0.47 frame.
  - Loudness: -21.0 LUFS integrated, true peak -2.2 dBTP.
  - The silent file's video is frame-for-frame identical to the foley file (framemd5, 1000 of 1000 frames).

### Checks run on the final takes and renders

After the fix round:

- **`npm run check`** passes. It covers:
  - camera limits;
  - 38 presses on their planned frames and at least 24 px inside the frame;
  - captions against the live UI boxes, with zero hits;
  - every caption fully visible for at least 45 frames and no more than 6 words;
  - 45 key-state holds measured on the clips: all at least 30 frames, and at least 24 frames still after their own entrance;
  - the minimum-text holds at 32 px or more;
  - the ring never visible more than 10 frames after a press or move;
  - 45 SFX cues on their events, each at a volume of 0.35 or less.
- **Rendered holds.** `scripts/measure-holds.py` on all four mp4s: PASS. Every key state is at least 30 frames from its first frame to the next change on screen.
  - Tap ×1, ×2 and ×3: 40, 40 and 55 frames (16:9), 40, 40 and 51 frames (9:16).
  - Mistakes list: 34 frames (S9), 48 frames (V6) and 52 frames (V7).
  - Shortest holds: S3 "after Undo" 31 frames; V3 "after Undo" 32 frames.
- **Blank frames.** `scripts/scan-blank.py` on all four mp4s finds 0 flashes. The first build had five: m820, m1343, m1466, v572 and v757.
- **Sound.**
  - 30 + 15 cues; every audible peak is within 0.47 frame of its event. One exception: the S5 page turn (two near-equal transients 3 frames apart, 0.1 dB different) peaks at +2.18 frames, and its first transient is within 1 frame.
  - Loudness, integrated: main -21.0 LUFS (true peak -3.2 dBTP); vertical -21.1 LUFS (true peak -2.2 dBTP).
  - The silent versions have no audio stream.
- **Takes.** Every take script's state expectations pass on the final takes.
- **Stills.** These were looked at:
  - S1b and S8: the caption sits right of the heatmap card, with the tip on today's cell.
  - S6: both lines of 3:2's English are in frame.
  - S9: the left column is off-frame.
  - S10: the target word is centred, with the pulse on a still camera.
  - V3: the window's top edge is between mushaf lines.
- **Formats.** All four mp4s are H.264 yuv420p, with bt709 primaries, transfer and matrix.
  - Main: 1924 frames.
  - Vertical: 960 frames.
  - Both at 30 fps.
- **Not run here:** workbench `npm run parity`, for the same reason as before. `src/workbench.ts` is typechecked only.
