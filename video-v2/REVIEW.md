# Hifz Reader film v2: independent final review

Reviewer: clean-context agent, read-only. Method: `video-shotcraft/references/final-review.md` and `aesthetic-rules.md`.

**Renders reviewed (out/, 2026-12-11):**
- `hifz-reader-v2.mp4`: 1805 frames, 1920x1080, 30 fps, with AAC audio.
- `hifz-reader-v2-silent.mp4`
- `hifz-reader-v2-vertical.mp4`: 875 frames, 1080x1920, 30 fps, with AAC audio.
- `hifz-reader-v2-vertical-silent.mp4`

All four are H.264 and tagged bt709. Frame numbers below are 0-based film frames, so `m820` is frame 820 of the 16:9 film and `v757` is frame 757 of the 9:16 film.

**Evidence gathered:**
- Every 10th frame of both films on contact sheets.
- Dense extraction around each cut, press and route change.
- 1:1 crops of the Arabic and of the UI text.
- Per-frame luma and frame-difference scan of both films.
- Audio onset detection checked against the event frames in `timeline.ts`.
- ebur128 and astats loudness.
- PSNR between the sound and silent renders.
- Source read of `Main.tsx`, `Vertical.tsx`, `lib/*` and `capture/takes.mts` / `stepper.cjs`.

Severity codes below are **P1 / P2 / P3** (my ranking). The checklist codes from final-review.md are written **[F-P1]**, **[F-F2]** and so on, so the two are not confused.

## Verdict: **FAIL** (fixable; the core requirement is met)

The user's main requirement holds:
- Every screen is real footage of the real app, driven by real mouse, touch, keyboard and wheel input.
- The source adds only clips, captions, the ring, dips, plain rounded frames and the end title.
- The Arabic is never distorted.
- Audio sync is exact.

The film fails on the user's hard rule that each key state holds at least 1 s. That rule is broken in several places, and the maker's own QA says the opposite (P1-1). It also has five one-frame blank flashes and some story-clarity problems that should be fixed before delivery.

---

## P1: must fix before delivery

### P1-1. The 1-second hold rule is broken, and DESIGN.md §17 says it is met

I measured each hold from the first frame the state is visible to the next change or the cut.

| Film | Frames | State | Hold |
|---|---|---|---|
| 9:16 | v660 to about v673 | Mistakes list (V6). The tab tap is at v657 and the list first shows at v660; the Map tap is at v671. | **about 13 f (0.43 s)** |
| 9:16 | v731 to about v757 | Mistakes list again (V7), where the list is the subject. Map-off tap at v728, row tap at v754. Neither visit holds 1 s. | **about 26 f (0.87 s)** |
| 9:16 | about v269 to v288, then to v308 | "Marked", then "Marked ×2". V3 taps are at 265, 285 and 305, and the capsule appears after the 3-frame press. | **about 18 to 20 f (0.6 s) each** |
| 16:9 | m1718 to m1741 | S11 phone popover. Touch at 1713; first visible at 1718; the S12 cross-fade starts at 1741 and is done by 1753. The popover is also tiny. | **about 23 f (0.77 s) at full opacity** |
| 16:9 | about m395 to m421, then to m447 | S3 "Marked", then "Marked ×2". Taps at 392, 418 and 444. | **about 26 f (0.87 s) each** |

The QA claims are wrong:
- DESIGN §17 deviation 7 says the V3 taps were retimed to t20, 40, 60 "so every state holds 30 frames or more". Taps 20 frames apart cannot do that.
- §17's "36 key-state holds all at least 30 frames" therefore does not cover these states.

**Fix:**
- V3: space the taps at least 30 f apart. Takes are shot to timings, so this means re-shooting phone take `P1`.
- V6 and V7: hold the list at least 30 f before the next tap. This means re-shooting phone take `P3`.
- S11: either drop the phone touch or end the shot at least 30 f after it. The phone clip shows the same thing without a touch.
- If the lead rules that ×1 → ×2 → ×3 is one gesture, the tap rows can drop to P2. The Mistakes-list rows and the S11 popover cannot, and §17 must be corrected either way.

---

## P2: should fix

### P2-1. One-frame blank screens on route changes (five frames)

On each of these frames the new screen has not painted. The film shows only the app chrome and background for exactly one frame, then the content appears:
- **m820**: Enter in the palette. The mushaf page disappears.
- **m1343**: Progress tab.
- **m1466**: Mistakes tab.
- **v572**: Progress tab.
- **v757**: mistake-row jump. The reader is empty except for the header.

At normal speed each reads as a flicker. Frame-difference spikes, on the blank frame or the frame after it: m820 39.6, m1344 14.4, m1466 14.5, v572 22.4, v757 20.3.

The cause is unconfirmed. `takes.mts` calls `waitReal` after the press, but the frame after it is still blank.

**Fix:** re-shoot with a wait for painted content, or replace each frame with the next frame of the take. That is a 1-frame time remap of real footage.

### P2-2. The story is hard to follow without sound

**S1b, m145 to m239.** Three seconds after the opening, the film cuts to a stats page (streak 5, "14 Mar · No activity"):
- There is no caption.
- Its payoff (streak 6, "1 session · 7 min · 3 mistakes") comes 37 s later in S8, also uncaptioned.
- A first-time viewer reads it as a random detour.

**Caption gaps.** There is no caption from m1224 to m1626 (13.4 s), across Dark, IndoPak, Progress and Map.

**Vertical.** It has only two captions in 29 s. V3 (v245 to v455, the core tap-to-mark loop) has none, so a muted social viewer never learns what the taps do.

**Fix:**
- Caption S1b and S8 as a pair, for example "Today: nothing yet." and "Today: logged."
- Give S8/S9 one caption.
- In the vertical, reuse the 16:9 captions "Tap the word you missed." and "Long-press to mark a range." over V3, above the frame or in the canvas margin.

### P2-3. Some captions are on screen too briefly

These are measured at full opacity (12-frame in, 10-frame out):

| Film | Caption | Words | Frames | Fully opaque | Total |
|---|---|---|---|---|---|
| 9:16 | V7 "Tap one. Jump to the word." | 6 | v778 to v815 | **15 f (0.5 s)** | 1.23 s |
| 16:9 | S11 "Phone or desktop. Same reader." | 5 | m1701 to m1741 | **19 f** | 1.33 s |
| 16:9 | S10 "Tap one. Jump to the word." | 6 | m1626 to m1671 | 23 f | 1.5 s |

**Fix:** at least 45 opaque frames for 5 or 6 words. Start the captions earlier or lengthen the end hold.

### P2-4. S6 cuts the translation mid-sentence at the push-in hold

The push runs from m978 to m1008 and the hold from m1008 to m1052. This hold (s 2.3) is the one the text relies on, and it shows 3:2's English as "…the Ever-Living, the". "Self-Sustaining." is below the frame edge (see m1000). This is the "with meanings" payoff.

**Fix:** drop s to about 2.15 to 2.2 so both lines are in frame. Raising y0 instead would push the surah header to the top edge.

### P2-5. The S10 jump payoff is not legible

The focus outline on the target word (3:7 تأويله) plays from m1616 to m1631, while the camera is still moving and the caption is fading in. Once the camera settles (m1640 to m1671), the word is just one tinted mark among a dozen, at the far left edge of the text block (x about 890 to 990).

**Fix:** settle the camera before the pulse, or keep the camera still for t84 to t100 so the pulse is seen. Frame the word nearer the centre of the page.

---

## P3: nits

1. **Cropped Arabic at rest holds.** These are not distortion, but a hafiz audience will notice:
   - S10, m1640 to m1671: the top ayah line is cut through by the frame edge.
   - S6 final hold, m1080 to m1106: 3:2 and the basmala are cut at the left edge.
2. **Progress framing (`PROG_WIDE`).**
   - m160 to m185 and m1360 to m1395 crop the current weeks of the heatmap: the March columns, where today's cell is, are off-frame right.
   - They also cut the date to "10 Mar 2025 – 14" and cut the Mistakes tile.
   - The camera then moves to `PROG_TIP`, but the wide beat hides exactly what changes.
3. **S5 hold, m840 to m886:** a half-cut "Start recitation" pill with a blue focus outline sits in the bottom-right corner.
4. **S10 Recurring chip, m1570:** the count changes from 97 to 77, but the top rows are identical (3:7, 3:5, 3:8, …). The click looks like it does nothing.
5. **S9 map framing, m1490 to m1540:** the left surah-count column is sliced at the frame edge.
6. **S11:** the phone touch at m1713 is the only press in either film with no sound, and its popover is too small to read.
7. **Title cross-fades over footage.** "Hifz Reader" fades in over the fading S11 frames (about m1750). A clean dip would match the other cuts.
8. **Timer jump.** It reads 7:10 to 7:11 after the S4 dip (m640 to m660) with no cue that time passed. The summary's "7 min" may read as odd to a viewer.
9. **"Next time, the page remembers."** It plays over page 50's seeded history (m836 to m886), not over the page just marked. Page 282 does keep its mark (m725 to m735). Consider placing the caption there, or accept it.
10. **Pencil cue.** At the range end (m548), the pencil's first transient lands at 549.4, but its loudest stroke is at 561.5 and it scribbles for about 0.9 s after a single tap. Vertical: v385, loudest at 398. Consider trimming it to about 10 f.
11. **Loudness.** Measured −26.9 LUFS integrated (main) and −28.0 LUFS (vertical), true peak −9.3 dBFS. That is very quiet for web; YouTube and social players will not raise it. This is fine if it is intentional room tone.
12. **No URL or call to action on the end card.** Add one if a public deploy exists.
13. **Desktop sheets close instantly** (m326, m725). This matches `Sheet.tsx` (centre cards have no exit animation), so it is not a film defect.

---

## Checked and passing

- **[F-D3] / [F-Q1] Real footage only.**
  - `Main.tsx` and `Vertical.tsx` draw only `PageCam`/`ClipCard` clips, `Caption`, `Ring`, dip fills and `Title`.
  - `PageCam` and `ClipCard` only position an `OffthreadVideo` of a take; `ClipCard` adds a rounded clip with the shadow.
  - The title uses `public/icons/icon-512.png` (md5 identical) and the manifest name and description.
  - Capture input is `page.mouse`, CDP touch, `page.keyboard` and `mouse.wheel`. `page.evaluate` is used for `seedDemo()` (off camera), for reading boxes and for choosing P4's target word. It never drives the UI.
  - No mock UI was found in any frame.
- **Arabic integrity.** 1:1 crops are sharp, with no blur, smear, rotation or shake: m10, m45, m60 (moving), m140, m400, m1650, m1190 (Tajweed), m1250 (Tajweed dark), m1300 (IndoPak dark) and v380. The pull-back is clean.
- **No overlay on the ayahs at rest.**
  - Captions sit in the ambient margins in every caption frame I checked.
  - The ring and ripple appear only around presses and are gone within about 10 frames (m400, m505 to m560, m1650, m1190).
- **Captions are at most 6 words and legible.** They render at 56 px and stay readable when downscaled to 480 px wide (checked on m1650, m1710 and v790).
- **No vocal music.** The track is SFX only.
- **SFX sync.**
  - Every cue's peak lands within 0.5 f of its event, except the pencil. This covers 30 cues in the 16:9 film, the five typed keys included (769.6 to 789.6 against 770 to 790), and 15 in the 9:16 film.
  - For the pencil, the transient is on the event but the loudest point is later (P3-10). The maker's "all peaks within 0.48 f" does not hold for the pencil.
  - The paper cues start about 9 f before the press by design, since they are peak-aligned.
- **Sound and silent renders are frame-identical.** PSNR is infinite on all 1805 and 875 frames.
- **No black frames.** The dips go to the canvas colour.
- **Range mark is honest.** It reads "Marked 4 words" and shows exactly 4 words (m560 crop).
- **Before/after heatmap cell is real.** It is empty at m225 and level 1 at m1440, and the tip does not cover it.
- **No personal data.** Only demo seed data appears, dated 14 Mar 2026.

## Cannot verify

- [F-S1] to [F-S3]: Gallery card fidelity (crane-rise-reveal, cursor-flyover, cursor-performance). No Gallery reference clips or `library.json` were supplied to the reviewer.
- Workbench parity (`npm run parity`, not run).
- The cause of the P2-1 blank frames.

---

## Round 2

Reviewer: a second clean-context agent, read-only. I used the same method and took every number from the rendered files, not from DESIGN.md §17.

**Renders reviewed (out/, 2026-12-11 10:52 to 11:08):**
- `hifz-reader-v2.mp4`: 1924 frames, 1920x1080, 30 fps, AAC 48 kHz.
- `hifz-reader-v2-silent.mp4`: video only.
- `hifz-reader-v2-vertical.mp4`: 960 frames, 1080x1920, 30 fps, AAC 48 kHz.
- `hifz-reader-v2-vertical-silent.mp4`: video only.

All four are H.264 yuv420p and tagged bt709. Frame numbers are 0-based (`m` = 16:9 film, `v` = 9:16 film).

**Evidence gathered:**
- Contact sheets of every 6th frame of both films.
- Every frame of both films decoded at 1/4 scale, with per-frame luma, spread and frame-difference. I segmented both films into still and moving runs.
- A 3-frame spike test for flash frames, and a low-spread test for blank frames.
- ±3 frames at every cut and at every route change.
- 1:1 crops of the Arabic (S3, S6, S7 IndoPak dark, S10, V7), of the captions and of the title.
- Caption opacity measured on the frames.
- framemd5 of every decoded frame, sound against silent.
- ebur128, astats and volumedetect.
- A 2 ms energy envelope with burst detection, checked against all 30 + 15 SFX events derived from `timeline.ts`.
- `git diff e7c1e22..HEAD` of the composition sources and `capture/stepper.cjs`.

### Verdict: **PASS WITH NITS**

- No P1.
- All eight hard rules (a) to (h) pass on the rendered files.
- Every round-1 P1 and P2 is fixed, with one exception: the vertical part of P2-2 is only partly fixed, and that is listed below as the one remaining P2.
- The re-shoot added no new rule breach.

**How I counted holds.** The verdict uses round 1's rule: a hold runs from the first frame of a state to the next state change or the cut, so a camera move during a hold does not end it.

On a stricter reading, where a camera move also ends the hold, seven states have fewer than 30 frames of still camera:

| State | Still camera | Frames |
|---|---|---|
| IndoPak | m1317 to m1335 | 19 |
| S10 list after Map off | m1631 to m1645 | 15 |
| S7 Settings | m1161 to m1183 | 23 |
| S2 Start sheet | m294 to m320 | about 27 |
| S4 summary | m698 to m725 | 28 |
| V2 sheet | v192 to v219 | 28 |
| V7 Mistakes list (a round-1 P1 row) | v778 to v794, then a move, then v813 to v828 | 17 + 16 |

If that stricter reading is the one meant, these become P2 items. The fix would be to move the camera before the press, or to hold the camera still for at least 30 frames after the state appears. The lead should decide which reading applies.

### Round-1 findings: status

#### P1-1: 1 s holds. **Fixed.**

I measured each hold from the first frame of the state to the next state change, or to the cut. Camera moves are not counted as a change here; see "How I counted holds" above.

| Film | State | Frames | Hold |
|---|---|---|---|
| 16:9 | Marked | m392 → m432 | 40 |
| 16:9 | ×2 | → m472 | 40 |
| 16:9 | ×3 | → m527 | 55 |
| 16:9 | anchor | → m568 | 41 |
| 16:9 | Marked 4 words | → m622 | 54 |
| 16:9 | after Undo | → m654 (dip) | 32 |
| 9:16 | Marked | v264 → v304 | 40 |
| 9:16 | ×2 | → v344 | 40 |
| 9:16 | ×3 | → v395 | 51 |
| 9:16 | anchor | → v440 | 45 |
| 9:16 | 4 words | → v474 | 34 |
| 9:16 | after Undo | → v507 | 33 |
| 9:16 | Mistakes list (V6) | v681 → v729 | 48 |
| 9:16 | Mistakes list (V7) | v777 → v829 | 52 |
| 16:9 | Mistakes list (S9) | m1498 → m1530 | 32 (§17 says 34; it is still at least 30) |

S11 no longer has the phone touch: there is no ring and no audio burst in m1775 to m1860.

Every other state listed in timeline.ts also holds at least 30 frames:

| State | Frames | Hold |
|---|---|---|
| Start sheet | m273 → m321 | 48 |
| Summary | m676 → m726 | 50 |
| Query "imran" | m799 → m833 | 34 |
| Page 50 | m833 → m920 | 87 |
| Verses | → m1019 | 99 |
| Popover | → m1056 | 37 |
| Inspector | → m1113 | 57 |
| Settings | m1136 → m1184 | 48 |
| Tajweed | → m1217 | 33 |
| Dark | m1242 → m1275 | 33 |
| IndoPak | m1300 → m1335 | 35 |
| Streak 6 | m1352 → about m1408 (estimated; still camera m1372 to m1401 is 30) | about 56 |
| Tip | about m1408 (estimated) → m1483 (still m1421 to m1475) | about 75 |
| Map | about m1532 (estimated) → m1610 (still m1551 to m1598) | about 78 |
| List | → m1646 | 36 |
| Recurring | → m1706 | 60 |
| Jump | → m1775 | 69 |
| V1b | v116 → v155 | 40 at full opacity |
| V2 sheet | v176 → v220 | 44 |
| V4 summary | v525 → v573 | 48 |
| V5 Progress | v603 → v681 | 78 |
| V6 map | v729 → v777 | 48 |
| V7 jump | v829 → v897 | 68 |
| Title (fully opaque) | m1882 → m1923 | 42 |
| V8 title (fully opaque) | v918 → v959 | 42 |

#### P2-1: one-frame blank screens. **Fixed.**

- Each route change now lands on a fully painted frame: m833, m1352, m1498, m1706, v603, v681 and v829. I checked these at full resolution.
- The spike scan finds no flash frame in either film.
- The only low-spread frames are the planned 10-frame dips to the canvas colour, centred on m135, m259, m658, m1118, m1340, m1488, m1780, v110, v160, v511 and v591.
- The fix in `stepper.cjs` only finishes Web Animations whose end time is less than one frame. This does not change how the real app looks.

#### P2-2: muted clarity. **Fixed in 16:9; partly fixed in 9:16** (see P2-A below).

New captions in the 16:9:
- S1b "Today: nothing yet." (m186 to m254)
- S8 "Today: logged." (m1415 to m1483)
- S9 "Every page, at a glance."

The vertical now has two V3 captions. The longest gap without a caption in the 16:9 is 7.6 s (m609 to m837).

#### P2-3: short captions. **Fixed.**

I measured the frames at full opacity in the mp4 where the background is static:

| Caption | Fully opaque |
|---|---|
| S1 | 60 f |
| S5 | 55 f |
| S6 | 55 f |
| S9 | 53 f |
| S10 | 56 f |
| S11 | 54 f |

The other captions fade in or out during camera moves, so I took their opaque runs from the still/moving segmentation:

| Caption | Fully opaque, frames | Frames |
|---|---|---|
| V1 | v10 to v61 | about 52 |
| V3a | v255 to v349 | 95 |
| V3b | v371 to v457 | 87 |
| V7 | v824 to v884 | 61 |
| S3a | m367 to m481 | 115 |
| S7 | m1169 to about m1220 (the fade-out overlaps the scroll) | about 52 |
| S8 | about m1427 to m1475 (fade-out from m1476 to m1482) | about 49 |
| S1b | about m198 to m244 | about 46 |

S1b's opaque run is estimated because its fade-in overlaps the move to the tip framing. It matches the planned 46.

All captions:
- are 6 words or fewer;
- are Inter SemiBold, sharp at 1:1;
- sit in the canvas margins, never over a page, and never over the Arabic.

#### P2-4: S6 English cut. **Fixed.**

From m1008 to m1052, both lines of 3:2's English, "…the Ever-Living, the Self-Sustaining.", are in frame.

#### P2-5: S10 payoff. **Fixed.**

- The camera is still from m1697.
- The jump lands at m1706.
- The focus outline on تأويله plays on a still frame from about m1707 to m1735.
- The word sits at the frame centre (x about 915 to 1005).

#### Round-1 P3s

Fixed:
- **P3-6:** the S11 touch is removed.
- **P3-7:** the title now follows a clean dip, with the canvas at m1872.
- **P3-10:** the pencil is a 12-frame burst. Its first transient is at +1 f and is as loud as anything after it.
- **P3-11:** loudness is now in range (see "Checked and passing" below).

Unchanged, as §17 says. They are still visible but I do not escalate them:
- **P3-1:** S6 inspector hold, m1080 to m1113: the basmala and 3:2 are cut at the left edge.
- **P3-2:** `PROG_WIDE` crops the streak tile and the March columns (m141 to m174, m1372 to m1401).
- **P3-3:** the S5 pill.
- **P3-4:** the Recurring chip's top rows look identical before and after.
- **P3-8:** the timer jump.

### New or remaining findings

#### P2-A. The vertical's before/after beat is still unexplained to a muted viewer

**The problem:**
- V1b (v106 to v165) cuts from the mushaf to a Progress page showing "5 days". It has no caption and no hover tip.
- Its payoff, V5 "6 days" (v603 to v681), comes 15 s later and also has no caption.
- V5 and V6 (the Mistakes list and the page map) have no caption either. The gap without a caption runs from v467 to v818 (11.7 s), across Finish, the summary, Progress, Mistakes and Map.
- The 16:9 fixed exactly this with "Today: nothing yet." and "Today: logged."
- The vertical is the cut most likely to be watched muted.

**Fix:**
- Reuse the two 16:9 captions in the top margin over V1b and V5. A caption needs 12 + 45 + 10 = 67 f. V1b is only 50 f, with a dip at each end, so it has to grow by about 20 to 27 f; the caption can also run into the dips.
- Optionally add "Every page, at a glance." over V6.

This is not a hard-rule breach, so it does not block the PASS. It is the one thing I would still fix.

#### P3, new in the re-shoot

1. **The V4 → V5 dip blinks** (v586 to v596). It dips to the canvas and back to an identical reader frame: v590 and v592 differ by 0.03 mean. Nothing changes across it, so it reads as a blink. Use a straight cut, or cut on the Progress tap.
2. **The jump ripple crosses the Arabic for about 5 frames** (m1706 to m1711 and v829 to v835).
   - The row's tap point now lies over the newly painted page. The ring sits on "لَهُمْ" and "عَلَيْهِ" in the 16:9 (top right of the page) and on line 3 in the 9:16.
   - It is gone within 10 frames of the press (m1713, v836), so the page is not at rest. This is the same allowed press ripple as the S3/V3 taps and the long-press, which sit on words by design. The only difference is that here it lands on text that was not the press target, just as the page arrives.
   - Fix: fade the ripple on the route change, or end it at the frame the page paints.
3. **The S10 pre-jump push-in** (m1677 to m1705) zooms the Mistakes list to s 2.5, centred on where the word will appear. For about 1 s the frame shows the surah column and the left half of the rows, with every row's Arabic preview off-frame right.
   - The clicked row ("×8 3:7 last 4 days ago") is still readable, so this is framing only.
   - Fix: a cut, or a push that keeps the row's Arabic preview in frame, would read better.
4. **The focus pulse is faint.** It is a pale grey outline that shows for about 1 s in the 16:9. In the vertical (v829 to about v860), at the phone-in-frame scale, the word is about 70 px wide and the outline is easy to miss.
5. **The palette shows for only 19 f before typing starts** (Ctrl+K at m759, the first letter at m779). It reads as one gesture, and the resulting state ("imran" → Ali 'Imran) holds 34 f.
6. **Some camera moves start at full speed with no ease-in** (first-frame mean difference): m740 (12.7), m906 (14.7) and v657 (23.1). Each reads as a small snap.

### Checked and passing (round 2)

- **(a) Real footage.**
  - The composition sources have not changed since round 1, apart from removing S11's phone ring and timing the title by `TITLE_IN`.
  - Every frame is an app clip, a caption, the ring, a dip or the end title. The end title uses the app icon and the manifest text.
  - `page.evaluate` is still used only for seeding, reading and checks.
- **(b) Arabic.**
  - 1:1 crops at m400, m1030, m1100, m1175 (Tajweed), m1310 (IndoPak dark), m1707 to m1765 and v832 to v860 are sharp, with no blur or shake.
  - Captions never cover the ayahs. The only exception is the ripple in new P3-2.
- **(c) Captions.** See P2-3 above.
- **(d) Holds.** See P1-1 above.
- **(e) No flash frames.**
  - Cuts that continue the same take are seamless: m341, m739, m905, m1595, v241, v656 and v766.
  - All dips are smooth 5 + 5 frame fades.
  - The title dips are clean: m1872 and v908.
- **(f) Sound.**
  - There are 30 bursts for 30 events in the 16:9 and 15 for 15 in the 9:16. No burst is unexplained and no press is silent.
  - Switch, key and click peaks are within −0.54 to +0.36 f of their events.
  - Page-turn peaks are at −0.38 f.
  - Paper-move peaks are at 0 ± 0.1 f. By design, their tails start 9 f early.
  - Long-press and pencil onsets are within 1.3 f.
  - Visible state changes follow 0 to 3 f after the sound.
  - No music.
  - Loudness: 16:9 −21.0 LUFS, true peak −3.2 dBFS; 9:16 −21.1 LUFS, true peak −2.2 dBFS. Sample peaks are −3.5 and −2.5 dB. Nothing clips.
- **(g) Silent versions.** framemd5 of every decoded frame matches: 1924/1924 and 960/960. The silent files have no audio stream.
- **(h) No personal data.** Only demo seed data appears (14 Mar 2026, Al-Isra / Free recitation). No names, emails or URLs.

### Cannot verify (unchanged)

- Gallery card fidelity: no Gallery reference was supplied.
- Workbench parity (`npm run parity`).
