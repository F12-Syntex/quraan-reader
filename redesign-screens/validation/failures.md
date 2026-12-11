### P1 (broken behaviour or AA failure)

1. **Focus is not restored to the trigger after Esc** (settings from Aa and from Progress, start sheet, palette, ayah sheet, live-marks card, session summary; 390 and 1440; keyboard and mouse openers). Focus lands on `BODY`. The filter menu, delete dialog and confirm dialogs restore correctly. File guess: `src/components/system/Sheet.tsx` (vaul `autoFocus`, nothing restores), `src/features/jump/JumpPalette.tsx`, the summary dialog. Repro: focus the Aa button, Enter, Esc, then read `document.activeElement` (BODY). Check keys `A11Y-focus-return-*` in `parity-results.json` and the `[escape]` rows of `a11y-keyboard.json`. Fix idea: store `document.activeElement` on open, restore in `onCloseAutoFocus`/on close.
2. **Ambient blooms keep drifting under `prefers-reduced-motion: reduce`** (F283). `.ambient-bloom{animation:none}` (about `globals.css:840`) loses on specificity to `.ambient-bloom[data-bloom=a|b|c]{animation-name:...}` (about `:807-822`). `getComputedStyle` shows `hifz-drift-a/b/c` (74, 92, 110 s) running. Repro: emulate reduced motion, open any screen, `document.getAnimations()`. Also relevant to WCAG 2.2.2.
3. **A1 `aria-prohibited-attr` on the folio span** (`Page N`), 52 state-runs, AA by axe definition, serious. Files: `StatusLine.tsx:133`, `ReaderStatusLine.tsx:109`. Repro: axe on `/?p=50`.
4. **A2 contrast "(optional)" in the start sheet**: 3.64:1 light, 3.96:1 dark at 13 px (`text-label-tertiary`). File: `src/components/system/Fields.tsx`. Repro: open the start sheet and measure.

### P2 (minor)

5. **Palette at 320 px overflows**: the chip row does not wrap, so the "amma" chip spans 298..367 inside a 16..309 palette; the layout viewport grows to 325 and the Close button is clipped (`palette-overflow-320.png`). Files: `src/components/system/Palette.tsx` or `src/features/jump/JumpPalette.tsx`. Repro: 320 px, Ctrl+K.
6. **vaul scrim `fadeIn` stays 500 ms under reduce** on the settings, start and ayah sheets at 390. Everything else is a 120 ms cross-fade (by design, DESIGN_SYSTEM). File guess: scrim animation in `Sheet.tsx` or `globals.css` `glass-scrim`.
7. **Marginal contrast over glass** (A-list in section 4): Discard (light), capsule Undo (dark), unselected start-sheet tabs (dark), palette hint (dark). Fails only on the brightest backdrop pixels; medians pass.
8. **`aria-label` on `span[data-glass-slider]` root** (axe incomplete). Move the label to the thumb.
9. **Keyboard reach**: about 150 Tab presses to Next page / Start recitation, because each word is a tab stop (F116). Inherited from baseline; consider `tabIndex=-1` with roving focus.
10. **Dead code**: 25 unused shadcn `src/components/ui/*` files, `ReaderError.tsx`, `PageSkeleton.tsx`.

### Questions for the owner

- The brief asked for the trailer `Co-Authored-By: Claude Opus 5.5`; the harness reminder says `Claude Sonnet 5.5`. The commit uses the harness line.
- Should `/showcase` ship in the production build (noindex, unlinked, horizontal scrollers)?
- Are the 120 ms reduced-motion cross-fades acceptable against the stricter "no animation or transition longer than about 10 ms"? Strictly read, `hifz-fade-in`, `hifz-sheet-up` and `hifz-pop` at 120 ms exceed it, so I classified them as PASS-by-design and failed only what exceeds 120 ms.
- Should the dead shadcn `ui/` files be removed?
- Is keyboard reach behind about 150 word tab stops intended?
