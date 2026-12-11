# CEO Final Gate: Hifz Reader Liquid Glass redesign

## VETO

This is close. The shell, the insights, the memorise flow, dark mode and reduced transparency are right, and nothing of the old app is left. But the **default reading view of the product**, the Uthmani glyph mushaf, is square-cropped through a line of Quran text, with no frame and no cue. This happens on short viewports. From 1024 to about 1200 wide, where the pill row sits under the page, it is cut below about 840 px of viewport height: a 1024x768 or 1112x834 iPad in landscape, and 1180x820. From 1280 wide, where the pill sits in the margin, it is cut below about 760 px: 1280x720, 1366x650 (a 1366x768 laptop with browser chrome) and 1536x730. It also happens on a 375x667 iPhone SE. That is the first thing a user sees. It is the round-1 B2 failure, fixed only for flowing pages. We don't ship a Quran reader that cuts the page in half on a laptop.

Gate 4 missed it, and so did I. Every after-shot is taken at 1440x900, 768x1024 or 390x844, all tall enough for the page to fit. The validator only checks horizontal overflow (VALIDATION.md, responsive section). I found it live at 1024x768.

Two required fixes. Fix 1 is the reason for the veto. Fix 2 is an unmet Gate 4 round-2 condition.

---

## Required fixes

### 1. The glyph mushaf page is cut square when it doesn't fit (blocks the gate)

**What's wrong.** The column floor is `clamp(min(22rem, width fit x 0.9), height fit, 34rem)` (`src/features/mushaf/geometry.ts:31`, comment at :15). At fontScale 1 it holds the QPC page at 655 px tall. `main` ends at the viewport height minus 120 px where the pill row sits under the page (1024 to about 1200 wide), and minus 40 px where the pill sits in the margin (1280 and up). The 655 px page ends at y 719. So below about 840 px of height in the first case, and about 760 px in the second, `main` scrolls the page, which the approved plan allows (LAYOUT_PLAN.md:35-39, "the page scrolls inside its own container"). The problem is how that looks. Glyph pages are excluded from the closed paper card (`ReaderScreen.tsx:273`, `framed = !(mushaf && glyph)`) and from the cue (`ContinuesCue.tsx:9`: "the exact glyph pages (which never scroll inside a card)", passed in as `enabled={framed}` at `ReaderScreen.tsx:344`). That assumption is false. The result:

- The paper page has no bottom edge. `main`'s bottom slices straight through a line of glyphs, with no rounded rim, no folio and no "continues" chevron.
- On the same viewport, IndoPak does it right: a closed card plus a chevron below the rim (`scratchpad gate4ceo/live/fit2-1024x768-indopak.png`). One script looks finished and the default one looks broken.
- LAYOUT_PLAN.md:35 applies the 22 rem floor to the laptop column too, and I approved that. But the same paragraph promises (F032) "whole page visible on laptop", and :38 expects the floor to bite only on "small phones, large fontScale". At fontScale 1 on a 1024x768 tablet or a 1280x720 laptop, the floor breaks that promise. The approved plan contradicts itself on short desktop viewports. Below, I amend it.

**Repro.** `/?p=50`, Uthmani, Mushaf, fontScale 1, light. Measured on HEAD bb91d0f, static build:

| Viewport | Page top to bottom (h) | `main` visible bottom (clientHeight) | Last glyph bottom | Result |
|---|---|---|---|---|
| 1024x768 | 64 to 719 (655) | 648 (584) | 703 | about 1.5 lines hidden, square cut |
| 1280x720 | 64 to 719 (655) | 680 (616) | 703 | last line sliced |
| 1366x650 | 64 to 719 (655) | 610 (546) | 703 | about 2 lines hidden |
| 1536x730 | 64 to 719 (655) | 690 (626) | 703 | last line sliced |
| 1180x820 | 64 to 719 (655) | 700 (636) | 703 | last line's foot and the page rim cut |
| 375x667 | 60 to 617 (557) | 551 (491) | 605 | last line sliced |
| 1440x900 | 82 to 842 (759) | 842 (759) | 824 | fits (height fit wins) |
| 390x844 | 60 to 703 (643) | 703 (643) | 691 | fits |
| 1024x768, IndoPak | 64 to 1685 (1621) | 648 (584) | n/a | closed card plus cue: correct |

Screens are in my scratchpad and not committed: `/tmp/claude-0/s/281634926804/scratchpad/gate4ceo/live/fit-1024x768.png`, `.../live/fit3-1280x720-uthmani.png`, `.../live/fit3-1366x650-uthmani.png`, `.../live/fit3-1536x730-uthmani-bot.png`, `.../live/fit2-1180x820-uthmani.png`, `.../live/fit2-1112x834-uthmani-bot.png`, `.../live/fit4-375x667-uthmani.png` and `.../live/1024-light-rt-01-reader.png`. I measured the light theme only. The geometry doesn't depend on the theme, and I saw the same cut live at 1024x768 under reduced transparency.

**Exact fix.**

1. **Let the page fit on tablets and laptops (an amendment to the approved plan).** At ≥1024 wide and fontScale 1, the height fit must win, so the whole 15-line page and its rim show between the top band and the status row or pill row. This changes the floor in LAYOUT_PLAN.md:35 for that range, and I'm approving the change here. Drop the floor at ≥1024, or lower it. My suggestion is about 17 rem, which fits 1366x650 by my arithmetic but is untested. Keep the 22 rem floor below 1024. Log the amendment in LAYOUT_PLAN.md and DESIGN_DECISIONS.md.
2. **Wherever a glyph page must still scroll** (phones under the floor, any width at fontScale above 1), give it the same treatment as flowing pages. That means a closed, rounded paper card with the bottom rim drawn and the content scrolling inside it, no fade over ayat, and `ContinuesCue` below the rim. Set `framed` / `enabled` from "this page overflows its scrollport", not from `!(mushaf && glyph)`, and update the comment at `ContinuesCue.tsx:9`. Never a square cut through glyphs.
3. **Close the hole in the validator** with a vertical-fit assertion, for the glyph script at fontScale 1:
   - At 1024x768, 1112x834, 1180x820, 1280x720, 1366x650 and 1536x730, the whole page fits: page bottom at or above the scrollport bottom.
   - At 375x667 and 320x568, and at any size with fontScale above 1, either the page fits or it has `data-paper-frame` with `data-continues="on"` until the end.
   - Flowing scripts keep the framed-with-cue rule at every size.
   - Add after-shots at 1024x768, 1366x650 and 375x667 to `capture-after.cjs` and the INDEX.
4. Log the change in DESIGN_DECISIONS.md, replacing "QPC glyph pages are unchanged".

### 2. "In progress" row still wraps "Free recitation" (Gate 4 round-2 condition 2, not fully met)

**What's wrong.** The sessions list and the 1440 split are now consistent. But in Recent sessions on Progress, the live row puts the live dot inside the title column (`src/features/progress/RecentSessions.tsx:62`, `size-2` plus `gap-2`, about 16 px). At 390, "Free recitation" breaks to "• Free / recitation" in that row, while the row below fits it on one line (`after/progress-with-live-session-390-light.jpg`, `after/progress-with-live-session-390-dark.jpg`). This is the exact row the condition named.

**Exact fix.** Move the dot out of the title column, either into the date column before "In progress" or as an absolutely positioned leading mark in the row's left padding. The title column then has the same width in every row, and "Free recitation" sits on one line in all of them. Re-shoot both shots.

---

## What is right (keep all of it)

- **Shell:** one material, one tab bar, compact band titles, the palette (focus returns to the title capsule), settings as a bottom sheet below 1024 and an inspector from 1024, and the backup and import confirm with the action on top on phones. Dark mode is correct throughout, and reduced transparency turns every bar and sheet solid (verified live at 1024 and in `settings-sheet-over-scrolled-verses-reduced-*`).
- **Reader:** three scripts switch live. Verses and IndoPak sit in a closed card with the below-rim cue. The ayah sheet and inspector work, the popover has a pointer, and the single status capsule with +1 and arrow-key and margin-arrow page turns all work. A deep link (2:255) lands on page 42.
- **Memorise:** start sheet, then session pill, then marks, then Finish (only on the pill at ≥768), then summary ("Pages / 1" plus "Read on page 50": round-2 condition 1 met), then View session, which opens the detail. No console errors on any path.
- **Insights:** no truncation anywhere. Juz 30's wrap row carries "↳", full surah names show in the desktop pane, Arabic boxes share a right edge, EmptyState cards have an icon disc and a filled primary, and the stronger heat ramp reads.
- **Old app:** none rendered. `src/components/ui` is gone, and `redesign-screens/validation/old-visuals-notes.md` with the DOM scan finds no shadcn slots or old semantic classes outside the mushaf word primitives.

## Earlier polish notes: status

Round 1 (18):

| # | Note | Status |
|---|---|---|
| 1 | ⌄ on the title capsule | Met |
| 2 | Empty state: card, icon, filled primary | Met |
| 3 | Title left edges | Met (TabColumn) |
| 4 | Script and Layout rows inconsistent in the settings inspector | Met |
| 5 | 768 inspector covers the page | Met (sheet below 1024) |
| 6 | Calendar doesn't fill its card | Met |
| 7 | Section header case | Met |
| 8 | By surah English meaning | Met on the phone list; the desktop pane omits it, which is fine |
| 9 | Heat ramp | Met |
| 10 | Finish shown twice | Met |
| 11 | Grey session-detail title | Met (secondary label, about 6.4:1 light) |
| 12 | Toast top-centre with the inspector | Logged; I did not re-shoot it |
| 13 | Scrolled title half under the band | Met (compact title) |
| 14 | Reduced evidence shots | Met |
| 15 | Import confirm shot | Met |
| 16 | Ragged Arabic boxes | Met |
| 17 | Faint folio in dark mode | Met (15 px, legible in `after/reader-mushaf-p50-390-dark.jpg`) |
| 18 | Sessions title tight under the band | Met |

Round 2 (4):

| Note | Status |
|---|---|
| Juz 30 wrap | Met (↳) |
| Continues cue | Met for flowing pages; not for glyph pages, see fix 1 |
| Page slide animated, instant under reduced motion | Logged decision; I did not re-check it |
| 768 inspector | Met |

## Non-blocking notes

- 390 Mistakes rows wrap the Arabic onto two lines more often now (for example 3:7), at word boundaries. That's acceptable, but give the Arabic box a little more of the row.
- Once fix 1 lands, re-check the 1024 inspector layout (settings open beside a now-smaller page) so the page stays centred under the tab bar.

---

# Round 2 (HEAD 29bc548)

## VETO

Both round-1 fixes are done, and done well. The glyph page now fits every tablet and laptop viewport I tried, and on small phones it sits in a closed card with the cue. The Recent sessions row is fixed too.

But the same walkthrough at larger text found a second open edge, in the same family as the first. On **IndoPak mushaf at fontScale 1.3 to 1.6, from 1024 to about 1199 wide**, the margin page-turn arrows are pushed off the screen and the whole app scrolls sideways. On a touch tablet, a normal page-turn swipe turns the page *and* pans the app 83 px left. That cuts the Quran text off the left edge and clips the title capsule. The Size slider reaches these values (0.8 to 1.6), and readers who turn the text up are exactly the people this app serves. It breaks the brief ("Quran text never covered", nothing clipped or overflowing) and VALIDATION.md's own rule (`scrollWidth <= innerWidth`, primary controls inside the viewport).

This is present at HEAD. Nothing in round 2 touched `FLOW_COLUMN` or `PageNav.tsx`, so it is older than round 2 and I missed it in every gate. Part of the blame is mine: my round-1 spec scoped the new vertical-fit checks to fontScale 1 (VALIDATION.md:443), so the validator was never asked about larger text.

One required fix.

## Round-1 fixes: verified

**Fix 1, glyph page vertical fit: met.** I swept 78 combinations of 13 viewports × Uthmani/Tajweed/IndoPak × fontScale 1 and 1.5, on my own build of 29bc548.
- At fontScale 1, the glyph page fits whole, rim and folio included, at:
  - 1024x768: page bottom 637 = `main` bottom 637
  - 1112x834
  - 1180x820
  - 1280x720
  - 1366x650: 596 = 596, glyph text 17.2 px
  - 1536x730
  - 1440x900
  - 1920x960
  - 768x1024
  - 390x844
  - 430x932
- At 375x667, 320x568 and any width at fontScale 1.5, the page is in `[data-paper-frame]` with `data-continues="on"` and a rounded rim. It is never square-cut.
- The settings inspector at 1024x768 sits beside a whole, centred page (`after/reader-settings-open-p50-1024x768-light.jpg`).
- Live runs at 1024x768 light with reduced transparency, 375x667 dark and 1366x650 dark all passed:
  - page turn by button and arrow keys
  - mark, then undo (400 → 401 → 400)
  - palette to 2:255
  - all three scripts
  - session through Finish, summary and View session
  - focus return
  - zero page errors
- IndoPak at fontScale 1.5 fails the same sweep only on the horizontal check: the 1024x768 and 1112x834 runs, which are part of the issue below.

**Fix 2, live row: met.** "• In progress" now sits in the date column, and "Free recitation" stays on one line in every row at 390 light and dark and at 320 (`after/progress-with-live-session-390-light.jpg`, `-390-dark.jpg`, `-320x568-light.jpg`). Sessions at 320 moves to a two-line row, which reads cleanly.

**Notes from round 1:**
- The Mistakes Arabic box is wider at 390, and 3:7 is on one line.
- At 320 the Arabic moves to its own line, and the segmented control no longer collides.
- 206 after-shots, all looked at on contact sheets: no regressions, dark mode consistent.

## Required fix

### 1. Margin arrows leave the screen and the app pans sideways (IndoPak mushaf, large text, 1024 to 1199 wide)

**Repro.** `/?p=50`, IndoPak, Mushaf, inspector closed, light. My sweep covered 133 combinations; these are the failures:

| Width | fontScale | `scrollWidth` / `innerWidth` | Arrow circles (left, right) |
|---|---|---|---|
| 1024 | 1.3 | 1026 / 1024 | 22-70, 954-1002 (visible, 2 px overflow) |
| 1024 | 1.4 | 1053 / 1024 | -5-43, 981-1029 |
| 1024 | 1.5 | 1080 / 1024 | -32-16, 1008-1056 |
| 1024 | 1.6 | 1107 / 1024 | -59 to -11 (fully off-screen), 1035-1083 (fully off-screen) |
| 1100 | 1.5 | 1118 / 1100 | 6-54, 1046-1094 |
| 1100 | 1.6 | 1145 / 1100 | -21-27, 1073-1121 |
| 1180 | 1.6 | 1185 / 1180 | 19-67, 1113-1161 |

The same failures happen with a live session running (1024 and 1180 at 1.6). Everything else in the sweep passes:
- 1200 to 1440 wide at every scale from 0.8 to 1.6
- every inspector-open case: settings or ayah, IndoPak, 1024 to 1366 wide, fontScale 1, 1.3 and 1.6. The arrows hide and the status chevrons take over.
- verse by verse, with and without word by word, at 1.6, from 320 to 1440 wide, in all three scripts
- glyph mushaf at 1.4 and 1.6, 1024 to 1279 wide

**What the user sees.** At rest, at 1024 and 1.5 or 1.6, both page-turn circles are half or fully off the screen. Then:
- A horizontal trackpad scroll shifts the app 83 px.
- On a touch tablet, a swipe (simulated through CDP touch events at 1024x768, fontScale 1.6) turns the page and leaves the visual viewport panned 83 px (`visualViewport.offsetLeft` 83).
- The result is ayat cut at the left edge and a clipped title capsule.

Screens (scratchpad, not committed):
- `/tmp/claude-0/s/281634926804/scratchpad/gate4ceo/r2/swipe-1024-f1.6.png`: after the swipe
- `/tmp/claude-0/s/281634926804/scratchpad/gate4ceo/r2/hsw-1024-1.5.png`: at rest
- `/tmp/claude-0/s/281634926804/scratchpad/gate4ceo/r2/hsw3-1024-f16-scrolled-false.png`: after a horizontal wheel scroll

**Cause.**
- The flowing page column is `min(width fit, 34rem × scale)` (`src/features/mushaf/geometry.ts:39`). At 1.6 that is about 934 px of paper.
- The arrows are placed at `50% + paper/2 + 32px` with a 96 px strip (`src/components/shell/PageNav.tsx:117-118, 139, 147`). Nothing checks whether they fit.
- The no-room fallback already exists, but only while an inspector is open. `useInspectorShift` returns `arrowsHidden: false` whenever `!open` (`src/components/shell/ReaderScreen.tsx:217-219`).

**Exact fix.**
1. Apply the existing no-room rule with the inspector closed as well. At ≥1024, if `cx - paper/2 - (ARROW_GAP + ARROW_STRIP) < 0`, or the mirror on the right, set `arrowsHidden: true`. `MarginArrows` then unmounts its strips (they're `hidden`), and the status-line chevrons take over, as they already do with an inspector open. The text stays at the size the reader chose.
   - Do not "fix" it with `overflow-x: hidden` or `clip` on `html`/`body` alone. That would remove the sideways pan but leave the arrows unreachable.
   - Do not shrink the IndoPak column below the chosen fontScale to make room for the arrows. The reader asked for bigger text.
2. Add one criterion to the validator: no sideways scroll, and both page-turn controls (margin arrows or status chevrons) fully inside the viewport. Cover:
   - every script and both layouts
   - widths 1024, 1100, 1180, 1200, 1279, 1280, 1366, 1440 and the phone widths
   - fontScale 0.8, 1, 1.3, 1.6
   - inspector open and closed
   Record it in VALIDATION.md, replacing the fontScale-1-only scope note at :443.
3. Add after-shots: IndoPak mushaf at 1024x768, fontScale 1.6, at rest and after a horizontal swipe.

## Polish notes (not blocking)

- At 1024x768 with settings open, IndoPak's paper sits 16 px from the left edge (`scratchpad gate4ceo/r2/sweep-indopak-mushaf-1024-f1-settings.png`). It's correct, but tight. Consider a 24 px minimum.
- The continues chevron under a framed glyph page on phones is very quiet against the paper-coloured background (`after/reader-uthmani-mushaf-p50-375x667-light.jpg`). It's legible, but could use one step more contrast.

---

# Round 3 (HEAD e8e298f)

## APPROVED

Ship it. It's one product now. The glass recedes and the page leads, at every width, at every text size, in every script. Nothing covers, crops or slides the Quran text. Every rule I set at Gate 1 holds, and every veto I issued since is closed with evidence I reproduced myself, not evidence I was handed.

## What I verified (own build of e8e298f, served on :4180, now stopped)

**Round-2 fix: met.** I re-ran my 133-case horizontal sweep:
- IndoPak mushaf at 1024, 1100, 1180, 1200, 1240, 1279, 1280, 1366 and 1440 wide, fontScale 0.8 to 1.6
- settings or ayah inspector open
- with a live session running
- glyph mushaf at 1.4 and 1.6

I also re-ran the 50-case verse-by-verse sweep: all three scripts, with and without word by word, at 1.6, 320 to 1440 wide.

**0 failures in either sweep.**
- At 1024 and 1.6, the margin arrows step aside and the status-line chevrons take over: `scrollWidth` is 1024 and both controls are on screen.
- From 1200 wide the arrows come back, fully inside the viewport (29-77 and 1123-1171 at 1200).
- A real CDP touch swipe at 1024x768 and 1.6 turns the page with `scrollX` 0 and `visualViewport.offsetLeft` 0 (it was 83 in round 2).
- `after/reader-indopak-f1.6-after-swipe-touch-p50-1024x768-light.jpg` and `-rest-touch-` match what I saw live.

**Round-1 fixes still hold.** I re-ran the 78-case vertical sweep: 13 viewports × three scripts × fontScale 1 and 1.5. **0 failures.** The glyph page fits whole on tablets and laptops, and sits in a closed card with the cue on small phones and at large text.

**Non-modal inspector (new in this round): right.** I checked it at 1440x900 mushaf and 1024x768 verses, with mouse and keyboard.
- **Opening it:**
  - It's `role=dialog`, not `aria-modal`, labelled "Settings".
  - Focus lands on Close.
  - ArrowLeft doesn't turn the page while it's open.
- **Keyboard:**
  - After 10 stops, Tab leaves it to "Skip to page controls" and then the words.
  - Shift+Tab from its first control returns to the opener.
  - Esc from the page closes it and returns focus to "Reading settings".
- **Mouse:**
  - With the inspector open, a click on a word opens the word popover. Esc closes only the popover and leaves the inspector open.
  - The Next page chevron turns the page (50 → 51) with the inspector staying open.
  - The mouse wheel scrolls the verse column (0 → 300).
  - Picking Tajweed applies live.
- **Ayah inspector (IndoPak, verses with word by word, 1.6):** Tab goes Close, verse, Go to verse, Copy translation, and on to the next verse's words. Esc returns focus to "Verse 3:2: meaning and words". `scrollWidth` equals the viewport at 1440 and 1024.
- **Below 1024:** the sheet stays a modal bottom sheet, with focus trapped, which is correct. Esc closes it from the slider, a switch and a segment at 390, 768 and 1440 (9 of 9), and from 14 tab positions at 768 and 390.
  - One early 768 run left the sheet open after Esc. I couldn't reproduce it in 23 later tries, so I treat it as a timing artifact of my script.

**Live walkthroughs:** 1024x768 light with reduced transparency, 390x844 dark, and 1440x900 dark.
- page turn
- mark, then undo (400 → 401 → 400)
- palette to 2:255
- all three scripts
- session through Finish, summary and View session
- focus return
- **zero page or console errors**

**Polish notes from round 2: met.**
- Beside the inspector, the page now has 24 px of air: paper 24-624 against the inspector at 640 (`after/reader-indopak-inspector-open-p50-1024x768-light.jpg`, `after/reader-verses-inspector-open-p50-1024x768-light.jpg`).
- The continues cue is in label-secondary. It's present under the rim with the inspector open and closed (measured at 1024 and 1440).

**After-shots:** 214, with the 8 new ones viewed full size. No regressions against the 206 I reviewed last round.

## What makes it right

- **The page is the product.** One glass layer of chrome: a title capsule, a tab bar, a pill. The paper page always sits whole or in a closed card, and it never shrinks the text the reader chose.
- **One rule everywhere.** When there's no room, the same fallback steps in: arrows give way to chevrons, an inspector moves the page instead of covering it, a phone gets a sheet.
- **The memorise loop is the primary action, and it's unbroken.** Start, mark, undo, finish, summary, session. Every step is one gesture, with focus always where you left it.
- **The insights read like Apple Health, not a dashboard.** No truncation, sentence-case headers, the heat ramp readable in both themes, real empty states.
- **Dark mode, reduced transparency and reduced motion are first-class,** not afterthoughts.

## Non-blocking notes (for after ship)

- In verse layout with the inspector open, the last visible Arabic line meets the card's rounded rim (`scratchpad gate4ceo/r3/cue-1024-true.png`). That's the approved closed-card behaviour, with the cue present. A few px more bottom padding inside the card would let the last line end cleanly more often.
- The 390 Mistakes list still wraps longer ayat (3:51, 3:3) onto two lines. It's fine; keep an eye on it if the Arabic box grows.
