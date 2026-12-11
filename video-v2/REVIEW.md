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
