# Gate 1: Layout. CEO verdict

## VETO

This is close. The skeleton is right: the hamburger is gone, the page owns the screen, the session is
an object rather than a link, and Undo finally lives where your eye already is. But the plan drops two
inventoried behaviours, and it leaves two of the audit's own faults sitting in the wireframes. Under the
rules, a lost feature is a veto. Fix the eight items below and bring it back. It should be a one-pass
fix, not a redesign.

**What I approve as drawn, and don't want reopened:**
- **Three tabs (Read, Progress, Mistakes).** Read is where you live. Progress answers "when". Mistakes answers "where am I weak". A fourth tab for a log would be clutter.
- **Sessions one tap deeper.** Five recent sessions on Progress cover the real visits.
- **The page heatmap moving to `/mistakes?view=map`.** Mistake geography belongs with mistakes.
- **The status line replacing the reader toasts.** No toast ever crosses ayat again.
- **A visible "Settings" title.** The sheet now holds more than reading, and a sheet needs a name.

## Required changes

1. **Every non-reader tab, and verses (`progress-*.png`, `mistakes-*.png`, `sessions-*.png`, `reader-verses-*.png`): restore F020.** The plan drops border-on-scroll "because nothing scrolls under the band". That is only true of the fit-to-screen mushaf. Progress, Mistakes and Sessions scroll under the top band and the floating tab pill. The verses column scrolls, and on phones under 740 px so does the mushaf `main`. Keep a scroll-edge appearance (border or material change after more than 4 px) on whichever container scrolls under chrome. Drop it only where nothing can scroll. Change the F020 row in §4 from "dropped" to "moved to the scroll container".

2. **Progress (`progress-390.png`, `progress-1440.png`): the calendar has lost its month and weekday labels (F223).** Draw them. The 390 range label reads "Dec 2025 – Dec 2026" over a 20-week grid, which is wrong. It must state the weeks actually shown. A heatmap without a time axis is just decoration.

3. **Mistakes (`mistakes-390.png`, `mistakes-1440.png`, `mistakes-map-*.png`): content first, as the audit demanded (§3.10).** The first row still starts at y ≈ 300 at 390, the same as the baseline. The Words | Map segmented control costs a whole row.
   - Use one control row: `[All · Recurring · 7 days] [filter] [map]`. Map becomes a trailing toggle circle that keeps `?view=map` and is pressed in the map view.
   - The first group header must land by y ≈ 200.
   - On the map, restore what the baseline had. Put juz markers on the rows: at 20 columns, one row is one juz, so label it. Add a legend with swatches, not bare numbers. Without these, the 31-row grid is grey noise.

4. **Phone reader, live (`reader-session-390.png`, `reader-session-undo-390.png`): cut the folded tab circle.** It shows the Read icon of the tab you are already on, so it reads as a dead button, and its expanded state is not even drawn.
   - While you recite, you recite. The pill takes the full row. Progress and Mistakes stay one tap away through the title capsule's palette (F163 "Pages"), and the tab bar returns on Finish.
   - The 68 px this frees must cure the audit's "Free rec…" truncation (§2.1), which the wireframe still reproduces. Show the whole scope, or drop the scope on phone, since the marks sheet header carries it.

5. **Status line (`reader-session-undo-390.png`, `reader-session-range-390.png`, `reader-session-error-390.png`): page turn must not vanish on every tap.** Each mark currently wipes the chevrons (F040) and the folio (F033) for 2.5 s, and an armed range wipes them indefinitely.
   - Short capsules ("Marked ×2 · Undo", "Tap the last word · Cancel") fit between the chevrons at 390, so draw them as `‹ [capsule] ›`. Only the folio yields.
   - Specify overflow for the long, unchangeable strings: F127 (80 characters) and F123 (with Undo). They get at most two lines, they grow downward into the band gap, and they never grow up into the page. Wireframe both at 390.

6. **Desktop reader (`reader-1440.png`, `reader-session-1440.png`): make it calmer. Right now the chrome has five clusters around a sacred page.**
   - Remove the visible "Next page" / "Previous page" captions under the margin arrows. Keep their accessible names.
   - Return the layout control to two icon-only buttons with `aria-pressed`, as F023 specifies. Drop the "Mushaf / Verses" words.
   - Fold Search into the title capsule, as on the phone, and carry the `⌘K` kbd inside it so F024 still passes. That leaves one search door, not two, and the trailing group becomes just `[layout] [Aa]`.

7. **Sessions and Progress at 1440 (`sessions-1440.png`, `progress-1440.png`): no voids and no duplicates.**
   - `/sessions` without `?id` lands on a 670 × 720 "Select a session" box. That is the wasted-space fault the audit condemned. Without `?id`, show the list alone, centred like Progress, and open the split only when a session is selected.
   - Progress shows both a "See all ›" header link and a "See all sessions ›" button. Keep the header link and cut the button.

8. **Plan housekeeping (`LAYOUT_PLAN.md`, `redesign-screens/wireframes/`).** Details nobody sees are still details.
   - F025's desktop placement contradicts itself: §1.3 says the trailing group, §2 says "leading". Pick trailing.
   - Restore F117's "opening the marks sheet dismisses the Marked capsule" in §1.4.
   - Update the F020 and F223 rows to match items 1 and 2.
   - Add the missing `redesign-screens/wireframes/INDEX.md`.
   - Demote the settings subtitle "Changes apply as you make them." to the sheet's accessible description. It stays in the DOM, but it is no longer a visible fourth header line (`settings-390.png`).

---

# Round 2

## APPROVED

All eight items are fixed, and I checked them on the rebuilt screens, not just in §7. The reader is now
a page, a title, two circles and one pill. That is the product.

1. **Parity is restored.** The F020 scroll edge now lives on the scroll container (`progress-scrolled-390.png`, `reader-verses-*.png`). The calendar has its month and weekday labels and a true range label: "Last 20 weeks" at 390, "Last 53 weeks" at 1440 (`progress-*.png`). The veto's cause is gone.
2. **Status line, long messages (`reader-storage-blocked-390.png`, `reader-session-newsession-390.png`).** Accepted. Both messages sit in the gap between the page (which ends at y 690) and the bottom row (which starts at y 776), so nothing crosses ayat. F123 appears once after a 30-minute idle. F127 appears once per load, and it means marking is impossible anyway. Swipe and the arrow keys still turn the page, so the chevrons yielding for 4 s or 12 s is the right trade. Short capsules now sit between the chevrons (`reader-session-undo-390.png`), which is exactly what I asked for.
3. **Map view: the unit control replaces the chips (`mistakes-map-*.png`).** Accepted. The chips filter *words*, and the baseline heatmap never had them. One row whose controls belong to the current view is the inevitable answer. The juz row labels and the Fewer/More swatches make the grid readable.
4. **Mistakes words (`mistakes-390.png`).** The first group header now lands at y ≈ 200. Content comes first.
5. **Desktop reader and 1440 lists (`reader-1440.png`, `reader-session-1440.png`, `sessions-1440.png`, `progress-1440.png`).**
   - The reader has three quiet clusters, and one search door with `⌘K` inside the title.
   - The empty detail pane is gone.
   - Progress has one "See all".
6. **Carry into Phase 2 (not blocking):**
   - The map toggle circle is now the only way between Words and Map, so it must have the accessible name "Map", `aria-pressed`, and an unmistakable pressed state.
   - The phone live pill is the only chrome mid-recitation, so its Finish target and timer must stay rock-steady as the count grows (F102).
