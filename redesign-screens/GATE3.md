# Gate 3: Component library. CEO verdict

## VETO

The parts that already work are calm, premium and ours, and I don't want them reopened: the tab bar,
the session pill and mini pill, the status line, the button matrix, the grouped lists, the large title
with its scroll edge, the empty, error and loading trio, and the confirm alert with Cancel focused.
The heatmaps are right too: an ink ramp for *time* and terracotta for *mistakes*, so colour keeps its
meaning.

The veto is about the library as a contract. Phase 4 builds screens from these specimens. Today that
contract is missing three parts that the check scripts depend on, and its specimens advertise features
this product does not have. Each fix below is a single pass.

1. **Gate 2 conditions 2–7: all landed. Verified in code and in `phase3/glass-contrast.txt`.**
   - **Grain** is only on `.ambient-grain`.
   - **Refraction:** `GlassFilters` and `glass-refract` are deleted, and the cut is logged as 47161.
   - **Idle Start** is tinted on an opaque fill, with `min-w-36` and the word always shown (`showcase-390-light-pill.jpg`).
   - **No umber:** dark `--ambient-b` is transparent.
   - **Thick glass:** `TabBar`, `SessionPill`, `MiniPill`, the toaster and `BackCapsule` default to thick. The measured minimums on thick glass are tint 4.82 and mistake 4.70 (light), and 5.46 and 4.63 (dark).
   - **Map tooltip** comes through `Tip` on `ToggleCircle`.
   - **Darker tint and mistake-text:** approved. The hue is kept and every pair improved. Regular glass is limited to primary labels and icons, and `StatusCapsule` qualifies because it sits in flow over the canvas.

2. **Missing parts the screens and checks need (LAYOUT_PLAN §1.2, §3.6, §3.14, §3.15).**
   - **Tabs semantics on `SegmentedControl`.** The start sheet's Surah / Pages / Juz must stay `role="tab"`, because `memorise.cjs:305` calls `getByRole('tab', { name: 'Pages' })`. The control is a radiogroup only. Add `semantics="tabs"` (tablist, tab, tabpanel), with the same look.
   - **`Checkbox`.** F207 needs "Also delete its mistakes" (`[data-delete-mistakes-box]`) inside `ConfirmDialog`, and `overlay-delete-*.jpg` omits it. Give `ConfirmDialog` a body-control slot and draw the real dialog.
   - **`IconToggleGroup`.** F023 is two icon buttons with `aria-pressed` on desktop and one cycling circle on phone. A radiogroup is the wrong semantics.
   - **`TitleCapsule`.** It holds the surah glyph, "Juz N", "· Page N" in verses, the `⌘K` kbd, and opens the palette (F022, F024). Today it exists only as showcase markup. Promote it.
   - **`EditableTitle`.** The session label is the title, edited inline with a pencil (F206).

3. **One sheet, not two (`GlassSheet.tsx`, `AdaptiveSheet.tsx`).** Both wrap 31360, and "Summary" is listed under both in `showcase-*-library.jpg`. Two APIs for one surface means two behaviours in Phase 4.
   - Make one `Sheet` with its forms: phone sheet with detents, right inspector, centred card, and the **anchored non-modal card** that the desktop live-marks sheet needs (§3.5). That last form is missing today.
   - `SheetSurface` stays the shared skin.

4. **Cut `ActivityRing`. This is over-design (`showcase-*-stats.jpg`).** "Recited today 38 min · Goal 45 min" draws a goal this product does not have and must not invent. The Progress hero is the current streak as a numeral, with the longest streak beneath it (F222). A ring with no data behind it is ornament. Mark 3223 as "considered, not used".

5. **The specimens must tell the truth. Use the inventory's copy, controls and data, or Phase 4 will build fiction.**
   - Remove features that do not exist: the "Daily reminder" switch, "Delete all data", "Pages 214" and "1.8 /page" stats, "Words to review… last 30 days" and the "Juz 3 · Pages 42–61" pushed view.
   - **Start sheet** (`overlay-start-*.jpg`): the tabs are "This page / Surah / Free", but they must be Surah / Pages / Juz (F103).
   - **Word popover** (`overlay-word-*.jpg`): it shows "Mark again / Ayah…", but it must be **Mark mistake** as the full-width primary, then **Meaning of verse** and **Clear marks** (F141–F143). Those are check-script names.
   - **Empty state:** it must read "No mistakes yet. Start a recitation from the reader." (F241).
   - **Delete dialog:** use F207's copy and checkbox.

6. **States: add busy.** Buttons cover rest, hover, pressed, focus and disabled, but nothing shows work in progress.
   - Give `GlassButton` and `ListButtonRow` a `loading` state: a small spinner, `aria-busy`, the same width, and taps ignored.
   - It is needed for Export backup, Import → Merge (one transaction, F203) and Keep my data safe (F205).
   - Draw it in the matrix. Also draw the Start sheet's invalid page range (`aria-invalid`, Start disabled, F103) at 390.

---

# Round 2

## APPROVED

I checked all six points against the code in 5d2426e and 650241a and against the re-shot screens. The
library now tells the truth, and it is complete for the screens in LAYOUT_PLAN.md. Points 5 and 6
below are small and go straight into Phase 4. They don't need another round.

1. **Missing parts: landed.**
   - `SegmentedControl semantics="tabs"` (tablist, tab, `aria-selected`, `segmentPanelProps`) carries Surah / Pages / Juz on the start sheet (`overlay-start-390-light.jpg`), so `memorise.cjs`'s `getByRole('tab', { name: 'Pages' })` holds.
   - `GlassCheckbox` sits inside `ConfirmDialog`'s new body slot ("Also delete its 5 mistakes", `overlay-delete-*.jpg`).
   - `IconToggleGroup` uses `aria-pressed` from `sm` and becomes one cycling circle on phone (F023).
   - `TitleCapsule` and `EditableTitle` are real exports.
2. **One `Sheet`: landed.** It has four forms (phone, inspector, centre, anchored), with `SheetSurface` as the shared skin. The anchored live-marks card sits non-modal above the pill, with Finish mirrored (`overlay-marks-1440-light.jpg`).
3. **The ring is gone and the specimens are honest.** `ActivityRing` is cut and logged. The streak is the hero (`showcase-*-stats.jpg`). The reminder, "Delete all data", goal and per-page stats are all gone. The popover reads **Mark mistake / Meaning of verse / Clear marks** with real counts (`overlay-word-390-light.jpg`). The start-sheet Juz summary "Pages 42–61" is real data.
4. **Busy: landed.** The button matrix has a busy column at a held width (`showcase-1440-light-buttons.jpg`). `ListButtonRow` and `ConfirmDialog` have `loading` and `pending` with `aria-busy`, and the dialog keeps itself open while the work runs.
5. **Fix in Phase 4 (phone geometry, LAYOUT_PLAN §3.3 and §3.15).**
   - **Word popover:** at 390 it is about 300 wide, so "Clear marks" runs into the card edge (`overlay-word-390-light.jpg`). The plan says 100% minus 32 on phone.
   - **Alerts:** on phone the buttons stack full width. Side by side, "Delete session" wraps to two lines (`overlay-delete-390-light.jpg`).
6. **Fix in Phase 4 (lost affordances).**
   - **Empty state** (`showcase-*-states.jpg`): the specimen has no action. The real F241 text carries a link to the reader, and the plan replaces it with a **Start recitation** button (§3.11, F221/F241/F262). Every empty state keeps its one way forward.
   - **Mistakes stat tile:** it must stay a link with its "›" to the Mistakes tab (§3.10). The specimen dropped it.
