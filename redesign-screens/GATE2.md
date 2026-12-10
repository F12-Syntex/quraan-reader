# Gate 2: Direction and design system. CEO verdict

## APPROVED, with conditions

This is the right idea: calm paper and quiet glass. The page stays an opaque page, and everything
around it floats. It reads as Apple's glass era without copying it. The paper, the warm umber shadows
and the lapis make it ours. Nothing obscures ayat, and no feature is lost. But there is still
decoration that has not earned its place. Points 2 to 6 must land in the tokens before Gate 3.

1. **Kept as is: Arabic, the overlay and the two accents (`showcase-1440-*-mistakes.png`).**
   - The paper is opaque, and Arabic is untouched.
   - The overlay levels keep their 14/24/32/40 % meaning, with ink above 8:1 on level 4 and each step at least 1.12 in both themes.
   - **Lapis plus terracotta is right, and one accent would be wrong.** Lapis is the blue of illuminated mushafs. Terracotta means only "you missed this". One accent would make actions and mistakes speak the same word. Keep the rule that the two are never swapped and never mixed.

2. **Cut the grain from glass (`globals.css` `.glass-thin/.glass/.glass-thick` `background-image`; `showcase-390-light-pill.png`).** The grain is on the ambient field *and* on every glass surface. On chrome it speckles 11 px tab labels and the clock, and turns glass into stone. Keep one texture in one place: grain on the field only. Glass is the sheen plus the specular edge, nothing else.

3. **Cut `glass-refract` and `<GlassFilters/>` (`showcase-1440-*-materials.png`).**
   - It only shows against the stripes the showcase paints behind it. Over the real canvas there is nothing to bend.
   - It is Chromium-desktop-only, so the same tab bar looks different in each browser.
   - It costs an SVG filter on the backdrop of the two surfaces that are always on screen.
   - The specular edge already says "glass". Log the cut in DESIGN_DECISIONS.md and COMPONENTS_21ST.md (47161).

4. **The idle Start pill is `tinted`, not `filled` (`showcase-390-dark-navigation.png`, `showcase-390-light-pill.png`).** The filled lapis slab is the loudest object on the reader. That is audit fault 2.1, the black pill heavier than the page, repainted blue.
   - On the reader the page is the hero, so the idle pill uses tint-fill with tint text (4.68:1 light, 6.38:1 dark).
   - `filled` is reserved for sheet confirmations: Start in the start sheet, Done, Recite again.

5. **Dark ambient: drop the umber bloom (`--ambient-b: rgb(64 48 30)`; `showcase-1440-dark.png`).** A warm orange glow in the reader's margins rhymes with terracotta, which in this app means "mistake". Colour must carry meaning or stay out.
   - Keep lapis and teal in dark mode, at lower alpha. Someone reciting at night should see near-black margins.
   - The light blooms (sand, sage, sky) are fine.

6. **Prove contrast on glass over real content (DESIGN_SYSTEM.md §7).**
   - §7 measures glass only over canvas, ambient and a worst case. But on phone tab screens, rows and calendar cells scroll under the tab bar and the mini pill (Gate 1 plan).
   - The active tab label (tint) and the pill's count (`mistake-text`) sit on regular glass, where the worst case for tint is 2.46:1.
   - Add measured rows for regular glass over the blurred Progress calendar and the Mistakes rows.
   - If either colour drops below 4.5:1, the bar switches to `glass-thick` once content passes under it. `data-scroll-edge` already tells it when.
   - (Inactive tab labels are `label`, which passes even the worst case. Good.)

7. **Gate 1 carry-forwards (`showcase-1440-light-controls.png`, `showcase-390-light-pill.png`).**
   - **Map toggle: satisfied.** `ToggleCircle` requires `label`, which gives the accessible name "Map", and `aria-pressed`. The pressed state is filled lapis and unmistakable. Add a "Map" tooltip on desktop hover, because a grid glyph alone does not say "map".
   - **Steady pill: satisfied.** Finish has a fixed width of 4.25 rem, the clock is tabular in a 5ch or 7ch slot, and the count has a 3ch slot. The single shift at the one-hour mark is accepted.
   - **One fix: the phone tab-bar specimen shows Start as a bare ▶ (`showcase-390-light-navigation.png`).** The primary action must speak. Draw the specimen at the real 390 geometry, where "Start" fits (about 126 px). Below that width, shrink the tab bar's padding before the label ever goes.
