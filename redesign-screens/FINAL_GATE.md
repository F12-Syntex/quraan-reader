# CEO Final Gate: Hifz Reader Liquid Glass redesign

## VETO

This is close. The shell, the insights, the memorise flow, dark mode and reduced transparency are right, and nothing of the old app is left. But the **default reading view of the product**, the Uthmani glyph mushaf, is square-cropped through a line of Quran text, with no frame and no cue. This happens on any screen shorter than about 790 px of viewport: a 1024x768 iPad in landscape, a 1280x720 or 1366x768 laptop with browser chrome, and a 375x667 iPhone SE. That is the first thing a user sees. It is the round-1 B2 failure, fixed only for flowing pages. We don't ship a Quran reader that cuts the page in half on a laptop.

Gate 4 missed it, and so did I. Every after-shot is taken at 1440x900, 768x1024 or 390x844, all tall enough for the page to fit. The validator only checks horizontal overflow (VALIDATION.md, responsive section). I found it live at 1024x768.

Two required fixes. Fix 1 is the reason for the veto. Fix 2 is an unmet Gate 4 round-2 condition.

---

## Required fixes

### 1. The glyph mushaf page is cut square when it doesn't fit (blocks the gate)

**What's wrong.** The column floor is `clamp(min(22rem, width fit x 0.9), height fit, 34rem)` (`src/features/mushaf/geometry.ts:31`, comment at :15). At fontScale 1 it holds the QPC page at 655 px tall. On viewports below about 790 px, `main` scrolls the page, which the approved plan allows (LAYOUT_PLAN.md:35-39, "the page scrolls inside its own container"). The problem is how that looks. Glyph pages are excluded from the closed paper card (`ReaderScreen.tsx:273`, `framed = !(mushaf && glyph)`) and from the cue (`ContinuesCue.tsx:9`: "the exact glyph pages (which never scroll inside a card)", passed in as `enabled={framed}` at `ReaderScreen.tsx:344`). That assumption is false. The result:

- The paper page has no bottom edge. `main`'s bottom slices straight through a line of glyphs, with no rounded rim, no folio and no "continues" chevron.
- On the same viewport, IndoPak does it right: a closed card plus a chevron below the rim (`scratchpad gate4ceo/live/fit2-1024x768-indopak.png`). One script looks finished and the default one looks broken.
- LAYOUT_PLAN.md:38 scopes the floor to "small phones, large fontScale". F032 promises "whole page visible on laptop". At fontScale 1 on a 1024x768 tablet or a 1280x720 laptop, neither holds.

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

Screens (my scratchpad, not committed): `gate4ceo/live/fit-1024x768.png`, `fit3-1280x720-uthmani.png`, `fit3-1366x650-uthmani.png`, `fit3-1536x730-uthmani-bot.png`, `fit2-1180x820-uthmani.png`, `fit4-375x667-uthmani.png`, `1024-light-rt-01-reader.png`. The same happens in dark mode and under reduced transparency.

**Exact fix.**

1. **Let the page fit where the plan says it fits.** From 1024 wide, at fontScale 1, the height fit must win. Drop the 22 rem floor at ≥1024, or lower it to about 17 rem, so the whole 15-line page plus its rim shows between the top band and the status row. The floor is a phone rule (LAYOUT_PLAN.md:38), so keep it below 1024. A 1024x768 tablet and a 1366x650 laptop then show a complete page, slightly smaller, like 1440x900 does now.
2. **Wherever a glyph page must still scroll** (phones under the floor, any width at fontScale above 1), give it the same treatment as flowing pages. That means a closed, rounded paper card with the bottom rim drawn and the content scrolling inside it, no fade over ayat, and `ContinuesCue` below the rim. Set `framed` / `enabled` from "this page overflows its scrollport", not from `!(mushaf && glyph)`, and update the comment at `ContinuesCue.tsx:9`. Never a square cut through glyphs.
3. **Close the hole in the validator.** Add a vertical-fit assertion to the validation suite at 1024x768, 1280x720, 1366x650, 1536x730, 1180x820 and 375x667, for all three scripts. The test: the page bottom must be at or above the scrollport bottom, or the page must have `data-paper-frame` with the cue on. Add after-shots at 1024x768 and 375x667 to `capture-after.cjs` and the INDEX.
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
| 17 | Faint folio in dark mode | Met (15 px) |
| 18 | Sessions title tight under the band | Met |

Round 2 (4):

| Note | Status |
|---|---|
| Juz 30 wrap | Met (↳) |
| Continues cue | Met for flowing pages; not for glyph pages, see fix 1 |
| Page slide animated, instant under reduced motion | Logged decision |
| 768 inspector | Met |

## Non-blocking notes

- 390 Mistakes rows wrap the Arabic onto two lines more often now (for example 3:7), at word boundaries. That's acceptable, but give the Arabic box a little more of the row.
- Once fix 1 lands, re-check the 1024 inspector layout (settings open beside a now-smaller page) so the page stays centred under the tab bar.
