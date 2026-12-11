axe-core (wcag2a, wcag2aa) was injected with `page.addScriptTag` on 26 screens and states (reader mushaf, marked, verses, IndoPak, error; ayah sheet; word popover; live session; live marks; start sheet; summary; settings; palette with and without a query; progress; mistakes words, map and filter menu; sessions list and detail; empty states) at 390 and 1440, light and dark. Because axe cannot judge contrast over glass blur or gradients (it reports those as "incomplete"), text contrast was also measured by pixels: the element's own text is hidden, its box is screenshotted, the real foreground colour is composited over the sampled pixels, and the 5th percentile of the inner box is used. Elements hidden behind a modal scrim (`elementFromPoint`) and `aria-hidden` ones are skipped.

**Real, fix needed (AA by definition)**

| # | Finding | Impact | Where |
|---|---|---|---|
| A1 | `aria-prohibited-attr`: `<span aria-label="Page N" data-folio>` has no role, so the label is not allowed. 52 state-runs. The digit child is `aria-hidden`, so a screen reader currently gets nothing. Fix: `role="img"` or sr-only text. | serious | `src/components/system/StatusLine.tsx:133`, `src/features/memorise/ReaderStatusLine.tsx:109` |
| A2 | Contrast: "(optional)" in the start sheet uses `text-label-tertiary` at 13 px: 3.64:1 light, 3.96:1 dark (needs 4.5:1). | serious | `src/components/system/Fields.tsx` (optional label) |
| A3 | Focus is lost to `BODY` after Esc on settings, start sheet, palette, ayah sheet, live-marks card and session summary (see keyboard table). DESIGN_DECISIONS says sheets return focus to the trigger. WCAG 2.4.3 / 3.2.x focus order. | serious (a11y behaviour) | `src/components/system/Sheet.tsx`, `src/features/jump/JumpPalette.tsx`, summary dialog |

**Marginal contrast, glass-dependent (judged real but low risk, P2)**: destructive "Discard" text at 390 light (worst pixel 4.03, median 4.72); capsule "Undo" in dark (worst 4.31, median 7.3); unselected start-sheet tabs "Pages" and "Juz" in dark (4.03 / 4.15, median 4.56); palette hint "Choose a surah, pages or juz" in dark (4.49). These pass on the median and fail only on the brightest backdrop pixels behind the blur.

**axe incomplete, minor**: `aria-prohibited-attr` on the `span[data-glass-slider]` root that carries `aria-label` in settings (P2). Move the label to the slider thumb.

**Judged false positives**
- `scrollable-region-focusable` on the start-sheet `role=listbox` with `tabindex=-1`: cmdk keeps focus on the combobox input and drives the list with `aria-activedescendant`; the list is keyboard-operable.
- `aria-hidden-focus` on `[data-bottom-row=tabs]` and the header while the Mistakes filter menu is open: Radix modal menu sets `aria-hidden` on the background; focus is trapped in the menu and Tab closes it.
- `aria-hidden-focus` incomplete on Radix focus guards and on background content behind modals (focus trapped).
- `bypass` incomplete: three landmarks and a 3-link tab bar, no repeated block that needs a skip link.
- Contrast nodes behind a modal scrim (1646 occluded): not visible to the user.
- Palette and popover Tab-escape artifacts in my keyboard walk: the popovers are non-modal by design.
- 950 off-screen text nodes could not be measured (limit of the method).

**Tab order (P2)**: every word is a tab stop (F116, `WordToken` `tabIndex=0`, inherited from the baseline), so Next/Prev page and Start recitation are 152-155 Tab presses after the title at 1440 and 148-163 at 390 where the tab bar is also late in DOM order. Shift+Tab wraps to them and ArrowLeft/Right turn pages. Progress and Sessions order is fine. Mistakes chips are one roving stop. Tab rings are visible on every stop (the margin arrows ring the inner circle, `focus-margin-arrow-1440.png`).

**Palette shortcuts**: Control+K, Meta+K and "/" open the palette with the input focused and Esc closes it, on reader, /progress and /mistakes at 390 and 1440 (all PASS).
