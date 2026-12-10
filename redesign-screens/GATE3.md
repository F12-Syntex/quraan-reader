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
