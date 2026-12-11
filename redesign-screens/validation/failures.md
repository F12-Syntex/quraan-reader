### Resolved since final gate round 2 (fix 9aaf6e9, docs 3dcf1ad; validated on HEAD 3dcf1ad)

| Round 2 veto item | Now |
|---|---|
| IndoPak mushaf at fontScale 1.3 to 1.6 from 1024 to about 1199 wide: margin arrows off screen and the app scrolls sideways | `validate-hfit.cjs` 687/687 PASS: no sideways scroll and both page-turn controls on screen and topmost at their centre, for every script and layout at fontScale 0.8, 1, 1.3, 1.6, at 1024, 1100, 1180, 1200, 1279, 1280, 1366, 1440 with the inspector closed and open, and at 390, 375, 320; the 1024x768 touch tablet at IndoPak 1.6 stays at scrollX 0 after a sideways wheel and swipe |
| Hole in the validator: vertical fit asserted at fontScale 1 only, horizontal fit never | closed: section 5.3 and `validate-hfit.cjs`; coverage statement in section 5.3 |
| Inspector made non-modal | re-checked, see section 4: focus return, Esc, axe and page-live all PASS; one new P2 (Tab loop) below |

### Resolved since the CEO final gate (FINAL_GATE.md veto; fixes dc16418, 30d9106, adae5ea; validated on HEAD adae5ea)

| Veto item | Now |
|---|---|
| Fix 1: glyph mushaf (Uthmani QPC and Tajweed COLR) cut square by `main` at 1024x768, 1280x720, 1366x650, 1536x730, 1180x820, 375x667 | `validate-vfit.cjs` 24/24 PASS: at 1024x768, 1112x834, 1180x820, 1280x720, 1366x650, 1536x730, 1440x900 and 768x1024 the whole page, rim and folio sit inside main (overflow 0); at 375x667 and 320x568 the page is in a closed `[data-paper-frame]` with the cue on until the end of the page; with the settings inspector open at 1024x768 the page stays whole and clear of it |
| Fix 2: live "In progress" row wrapped "Free recitation" in Recent sessions | `insights.cjs` 178 ok (14 new assertions); live dot is out of the title column |
| Segmented labels overlapping or clipped at 320 | `validate-segments.cjs` 28/28 PASS (settings Script, Layout, Past mistakes, Theme; start sheet tabs; Mistakes Show; map unit) |
| Hole in the validator: only horizontal overflow was checked, and every shot was 1440x900, 768x1024 or 390x844 | closed: vertical-fit row and `validate-vfit.cjs` added (section 5.1); `capture-after.cjs` now shoots 1024x768, 1366x650, 375x667 and 320x568 |

### Resolved since the first pass (commit f2945bc against HEAD b3253d5)

| First-pass finding | Now |
|---|---|
| P1 focus lost to BODY after Esc (settings, start sheet, palette, ayah sheet, live marks, summary) | fixed: 14 keyboard FAILs and 2 `A11Y-focus-return-*` FAILs are now PASS |
| P1 ambient bloom drifting under reduced motion (F283) | fixed: motion 18/18 PASS |
| P1 axe `aria-prohibited-attr` on the folio span (52 runs) | fixed: 0 axe violations in 104 runs (the folio is `[data-folio]` with an aria-hidden digit and sr-only "Page N"; my F033/F036/F039/F048 test now asserts that) |
| P1 "(optional)" 3.64:1 / 3.96:1 | fixed: no real contrast fail left |
| P2 palette overflow at 320 | fixed: responsive 114/114 PASS |
| P2 vaul scrim 500 ms under reduce | fixed: all sheets only run <=120 ms cross-fades (accepted by decision) |
| P2 marginal contrast: Discard, capsule Undo (dark), start-sheet tabs, palette hint | no longer flagged |
| P2 slider `aria-label` on the root (axe incomplete) | no longer reported |
| P2 keyboard reach behind ~150 word tab stops | mitigated: skip link added (words stay tab stops by decision) |
| P2 dead shadcn `ui/` files, ReaderError, PageSkeleton | deleted |
| /showcase horizontal overflow | fixed; ships by decision |
| my own test bugs: F033/F036/F039/F048 looked up `[aria-label="Page 50"]`; F264 raced | fixed in `scripts/validate-parity.cjs` |

### Still failing

**P1: 0. P2: 1.**

- **P2 (new in 9aaf6e9): Tab loops inside the non-modal settings inspector.** Files: `src/components/system/Sheet.tsx` (`InspectorSheet`, Radix `Dialog.Content` with `modal={false}` keeps FocusScope `loop`). Repro: at 1024 or 1440 press Aa, then Tab 60 times: focus cycles Uthmani > Mushaf > Text size > ... > Close > Uthmani and never reaches the page. Pointer users can use the page beside it; keyboard users cannot until Esc. Test: `A11Y-inspector-tab-reach-1024/1440` in `parity-results.json`. The ayah inspector (same component) behaves the same way. Esc closes it and returns focus to the trigger, so this is a reach gap and not a trap in the WCAG 2.1.2 sense.

### Notes (not failures)

- Reduced motion keeps 120 ms opacity cross-fades (`hifz-fade-in`, `hifz-sheet-up`, `hifz-pop`, the vaul scrim); accepted by the coordinator's decision, stricter than "about 10 ms" otherwise.
- The words are tab stops by design, so without the skip link a keyboard user needs about 150 Tab presses to reach Next page. Shift+Tab, ArrowLeft/Right and the skip link are the routes.
- The two measured-contrast flags in section 4 are artifacts of the measurement (scrolled-out palette row, words under the translucent filter menu); I did not find a visible text that fails AA.
- `validate-media.cjs --part responsive` flagged `reader+settings` at 1024, 1280 and 1440 on the first run of this round: wrapper elements (`main[data-overlay]`, `[data-page-column]`, `[data-margin-arrows]`) extend 192 px past the left edge because the inspector centres the page by translating `main`. That is the intended design, and no leaf, text or control is outside (hfit covers the arrows and the page in every state). I narrowed my check to leaf elements and controls (`scripts/validate-media.cjs`); it is 114/114 PASS after that. Recorded here so the change to my own check is visible.
- Gate scripts were run under `flock /tmp/hifz-build.lock` for the build only.
- Coverage: vertical fit (5.1) is asserted for the glyph scripts at fontScale 1 at 13 viewports; horizontal fit (5.3) at fontScale 0.8, 1, 1.3 and 1.6 for every script and layout, with the inspector open and closed. Vertical fit at larger font scales is not asserted (by design the glyph page then scrolls in its closed card); it is covered by screenshots.
