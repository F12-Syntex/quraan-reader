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

**None.** P1: 0. P2: 0.

### Notes (not failures)

- Reduced motion keeps 120 ms opacity cross-fades (`hifz-fade-in`, `hifz-sheet-up`, `hifz-pop`, the vaul scrim); accepted by the coordinator's decision, stricter than "about 10 ms" otherwise.
- The words are tab stops by design, so without the skip link a keyboard user needs about 150 Tab presses to reach Next page. Shift+Tab, ArrowLeft/Right and the skip link are the routes.
- The two measured-contrast flags in section 4 are artifacts of the measurement (scrolled-out palette row, words under the translucent filter menu); I did not find a visible text that fails AA.
- Gate scripts were run under `flock /tmp/hifz-build.lock` for the build only.
- Vertical fit is measured only for the glyph scripts at fontScale 1 (as the veto specified), at the viewports listed in section 5.1. Larger font scales and other routes are covered by the horizontal check and the screenshots, not by an assertion.
