axe-core (wcag2a, wcag2aa) was injected with `page.addScriptTag` on 26 screens and states (reader mushaf, marked, verses, IndoPak, error; ayah sheet; word popover; live session; live marks; start sheet; summary; settings; palette with and without a query; progress; mistakes words, map and filter menu; sessions list and detail; delete dialog; empty states) at 390 and 1440, light and dark: 104 runs, **0 violations**. Because axe cannot judge contrast over glass or gradients (it reports those as "incomplete"), text contrast was also measured on pixels: the element's own text is hidden, its box is screenshotted, the real foreground colour is composited over the sampled pixels, and the 5th percentile of the inner box is used. This pass: 1773 elements measured, 950 skipped (off-screen), 1531 occluded by a modal scrim (not visible), 3 flagged. The first pass had 7 flags; all real ones are fixed.

**Still flagged by the measurement, all artifacts (no action)**

| Where | Measurement | Why it is a false positive |
|---|---|---|
| Palette @390 light, "Family of Imran · p. 50" (2.11, median 5.95) | reproduced twice | That list row is scrolled out of the palette list's visible area, sitting under the chip row/blur strip; the sampled box is not the pixels the user sees the text on. The visible rows (e.g. "Choose a surah, pages or juz") pass. |
| Mistakes filter menu open @1440 light, row words "نَزَّلَ" / "ٱلۡكِتَـٰبَ" (2.76 / 2.55 vs 3:1 large) | Radix menu with the page behind | These are words of a mistake row that sit under the open filter menu, which is translucent in the sample; with the menu closed the same words measure as the other rows (all pass in `mistakes-words`). |

**axe "incomplete" (needs-review) items, judged false positives**: `color-contrast` (104 runs: background gradient or glass, covered by the pixel measurement above); `aria-hidden-focus` (34: Radix focus guards and the background content behind modal sheets, palette, summary, delete dialog; focus is trapped inside); `scrollable-region-focusable` (2: the open Radix `role=menu` of the Mistakes filter, which is keyboard-operable with arrow keys). No `bypass` flag now that the reader has a skip link.

**Keyboard (40 checks, 40 PASS).**
- Tab walks: every primary action is reachable. Tab ring is visible on every stop (the margin arrows ring their inner circle, `focus-margin-arrow-1440.png`).
- Escape closes the settings sheet (from Aa and from Progress), start sheet, palette, ayah sheet, live-marks card and session summary at 390 and 1440, and focus returns to the trigger (was: BODY, P1 in the first pass).
- Control+K, Meta+K and "/" open the palette with the input focused and Esc closes it, on reader, /progress and /mistakes at 390 and 1440.
- Words stay tab stops (decision). A "Skip to page controls" link is a Tab stop in the first stops of the reader (#4 at 390 and #8 at 1440, test `A11Y-skip-link-*`), becomes visible when focused, and Enter moves focus to a page-control button. Without it, Next/Prev page is still about 150 Tab presses behind the words (walk in section 4.2).
