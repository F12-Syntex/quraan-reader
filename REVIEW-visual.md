# T13 — Visual / design review

Reviewer: independent, read-only. Target: production preview (`out/`, served at :4173), Chromium
(Playwright 1.63, preinstalled), deviceScaleFactor 1, viewports 390×844 and 1440×900.
Judged against the spec's goals and anti-goals: a calm reader, Quran.com-level Arabic, no clutter,
no fallback-font flash. Issues already listed in `REVIEW-contracts.md` are not repeated here
(UthmanicHafs dotted circles, touchSession idle check, juz grouping, apple-touch-icon, font hosting).

## Verdict

The reader is close to what the owner asked for. QPC V2 and Tajweed V4 pages render correctly on
every page checked (1, 2, 48, 50, 77, 300, 604), justified to the column with exact Madani lines
and no wrapped or overflowing rows. The paper and near-black themes are quiet. Chrome stays in the
background, and the surah headers (calligraphic name between two hairlines) are calmer than
Quran.com's frames without looking cheap. **No fallback-font flash was found.** On a throttled
40 KB/s network with the service worker blocked, both a cold load and fast multi-page turns show the
pulsing line skeleton and then the finished page. No frame showed glyph text in a wrong font
(header surah name included; see `flash/`).

What keeps it below "polished" is mostly at the edges:
- The text-size control does nothing in the default phone layout.
- The iOS tajweed path and the IndoPak flow pages have loose, gappy justification.
- The page number appears three times on mobile.
- Subtle overlay levels 1–2 can hardly be seen.
- A laptop screen cannot show a whole mushaf page.

No P0.

Counts: **P0 0 · P1 3 · P2 14**

## Screenshot index (`.screenshots/review/visual/`, git-ignored)

| Set | Files | What |
|---|---|---|
| Matrix (240) | `{mushaf,verses}-{uthmani,tajweed,indopak}-{light,dark}-{390,1440}-p{1,2,50,77,604}[-sess]-seed.png` | Every script × layout × theme × width × page, in and out of a session, with demo data seeded. Mushaf shots are full-page. Verse shots are the first viewport. |
| Overlay | `overlay-{uthmani,tajweed}-{full,subtle}-{light,dark}-390-p50.png` | Mistake tint levels 1, 2 and 4 on p50 (the seed has no level 3) |
| Font flash | `flash/u-m-390-*`, `flash/tj-m-390-*`, `flash/ip-m-390-*`, `flash/u-v-1440-*`, `flash/hdr-*.png`, `flash/*.webm` | 40 KB/s and 25 KB/s throttled cold load (p49), 3×3 fast page turns, far jump to p300. Videos included. |
| Tajweed CSS fallback (Safari/iOS path, forced) | `tajweed-css-fallback-*.png` | `CSS.supports('font-tech(color-COLRv1)')` forced to false |
| Font scale | `scale16-*.png` | fontScale 1.6 in mushaf/verses and phone/desktop |
| UI surfaces | `ui-{word-popover,ayah-sheet,settings,jump,start-dialog,session-marked,session-marked-after-toast,summary}-{light-390,dark-390,dark-1440}.png` | Popover, sheets, palette, dialogs, live session marks, summary |
| Other routes | `progress-*.png`, `mistakes-*.png`, `sessions-*.png` (incl. `*-empty-*`) | Seeded and empty states |
| Extras | `verses-wbw-*.png`, `verses-tajweed-dark-390-p48.png`, `mushaf-uthmani-light-390-p48.png`, `indopak-pua-specimen.png` | Word-by-word, single-long-verse page, IndoPak private-use waqf glyphs |

Automated checks over the whole matrix: no `pageerror` or `console.error`; `scrollWidth ==
clientWidth` in all 240 cases, so there is no horizontal overflow at either width.

## Findings

### P1

- [P1] Settings / mushaf — **The Text size slider has no effect in Mushaf layout on phones, the
  default layout.** `COLUMN = min(100cqw − 2.5rem, 34rem × scale)` (`src/features/mushaf/MushafView.tsx:18`)
  is width-bound at 390 px, so every scale from 0.8 to 1.6 draws the same page. Compare
  `scale16-mushaf-390.png` with `mushaf-uthmani-light-390-p50-seed.png`: both are 929 px tall and
  look the same. The settings sheet still shows an active slider and a live "1.6×" preview.
  Expected: the control says what it does here. Either disable or annotate it in glyph mushaf on
  narrow screens ("Mushaf fills the width"), or give a real enlargement (e.g. allow the column to
  exceed the viewport with horizontal page pan). The spec lists font size as a reader setting.
  Resolved (T16): on narrow screens in the glyph mushaf the settings sheet says the mushaf fills the width and text size applies to verse view and laptops (`[data-size-note]`); on wider screens the size works, including the new height fit.
- [P1] Tajweed on Safari/iOS (CSS fallback) — **The mushaf becomes loosely justified prose with very
  large word gaps.** Examples: "لَا ··· إِلَٰهَ" and lines of 4–5 words stretched to the full width
  (`tajweed-css-fallback-mushaf-*-390-p50.png`). The page grows from 929 to 1411 px tall. The spec
  allows flowing lines here, but on an iPhone this is the owner's daily view, and it looks clearly
  worse than the glyph page. Cause: `textAlign: 'justify'` on short paragraphs of large Uthmanic text
  (`src/features/mushaf/FlowPage.tsx:74`). Expected: a typographic fix such as
  `text-align: start`/right with `text-align-last` unchanged, or a smaller fitted size so lines carry
  8–10 words. Kashida-free justification at 5 words per line always looks gappy.
  Resolved (T16): FlowPage is start-aligned in narrow columns and justified only from 36rem up (container query), with a no-break space before each ayah marker; checked with COLRv1 forced off at 390 and 1440.
- [P1] IndoPak flow — **Waqf/ruku signs detach from their word.** The IndoPak text carries
  private-use waqf glyphs (U+E01A–E022, U+E003/4) plus `U+2002` en-spaces inside the word string,
  e.g. `يَلِدۡ   ۙ` (112:3:2). In `IndoPak Nastaleeq` most of these are zero-advance marks
  drawn outside the word's box (`indopak-pua-specimen.png`, outlines are the word spans). Results:
  - a "لا" sign floats about one word-width after "يلد";
  - marks land in the gap or slightly past the column edge on line ends (`mushaf-indopak-light-1440-p604-seed.png`, line 1);
  - mistake tints miss them.

  The data has about 1,600 such characters (595 en-spaces). Expected: compare against Quran.com's
  IndoPak rendering. Either drop the en-spaces and attach each mark to its word with no gap, or
  give the word token end-padding equal to the mark's overhang.
  Resolved (T16): `indopakText` strips the en-spaces, ZWSP and RLM inside words so signs attach, and words ending in a waqf sign get end padding (`.waqf-end`) so the sign sits inside the token and its tint; mushaf and verse views. Vitest cases.

### P2

- [P2] Mushaf / desktop — At 1440×900 a page is about 1,290 px tall, so the bottom 4–5 lines need a
  scroll on every page (`mushaf-*-1440-*.png`). For hifz, seeing the whole page at once helps visual
  memory. Expected: a "fit page to screen" default on wide, short viewports, e.g. limit the column
  by `(100dvh − chrome) / (15 × 1.9 × fitEm)` as well as by width. fontScale 0.8 is the current
  workaround.
  Resolved (T16): the glyph column is min(width, height-based) with a 22rem floor, times the text size; a whole page fits at 1440×900 (checked p50, p604).
- [P2] Reader / clutter — The page number appears three times on mobile: header "Page 50", the
  Arabic footer "٥٠" (`MushafView.tsx:87`) and the pager "‹ 50 / 604 ›" (`PageNav.tsx:71`), all
  above the session pill (`mushaf-uthmani-light-390-p50-sess-seed.png`). Expected: keep the header
  and the quiet Arabic folio, and make the pager arrows-only or drop its number.
  Resolved (T16): the pager is arrows-only (number kept for screen readers); in mushaf layout the header shows only the juz, so the printed folio under the page is the one page number (verse view, which has no folio, keeps it in the header).
- [P2] Session bar / desktop — The floating pill sits centred over the Arabic column, so while
  scrolling it covers words in the bottom lines (`mushaf-uthmani-light-1440-p604-sess-seed.png`,
  `mushaf-tajweed-dark-1440-p77-sess-seed.png`). The `pb-28` lets the last line scroll clear, but
  mid-page reading is still covered. Expected on ≥1024 px: dock it in the empty side margin or the
  header, or fade it while scrolling.
  Resolved (T16): from 1024 px the session bar, range chip and live mark list dock at the bottom right, clear of the column.
- [P2] Overlay "Subtle" — The dot row uses `--m-alpha` of 14% / 26% at 0.9 px radius
  (`src/app/globals.css:238–258`). Levels 1–2 are nearly invisible at DPR 1 and barely visible in
  dark mode, and levels can't be told apart (`overlay-uthmani-subtle-{light,dark}-390-p50.png`).
  Expected: a floor for subtle, e.g. a minimum alpha of about 45% with a level-scaled dot size or
  underline thickness.
  Resolved (T16): subtle dot alpha 50–100% by level with a level-scaled dot size (0.9–1.5 px); levels are told apart in both themes.
- [P2] Overlay "Full" — Level 4 (56%) gives saturated, row-tall rounded blocks that pull the eye
  more than the text, especially when 3–4 sit on adjacent lines (`mushaf-uthmani-light-1440-p50-seed.png`).
  Boxes also crop glyph overhangs, e.g. "يخفى" at the column edge and "لما". Expected: cap level 4
  at about 40% and inset the tint vertically (e.g. `background-clip` with a 0.25em inset or
  `box-decoration` padding) so it reads as a highlight, not a sticker.
  Resolved (T16): full tint alphas 14/24/32/40% and an inset gradient covering 74% of the line height, so overhangs are not boxed.
- [P2] Tajweed + mistakes — The mistake accent (#c8472d / #e8674c) is in the same hue family as
  tajweed madd reds/oranges. On a tinted tajweed word the red letters lose contrast and the two
  meanings blur together (`overlay-tajweed-full-*-390-p50.png`). Expected: in tajweed mode, use an
  outline or underline style for mistakes instead of a fill, or a non-red tint.
  Deferred: a design choice for the owner (outline vs another hue in tajweed mode); Subtle mode already avoids the clash.
- [P2] Basmala typography — In glyph mushaf the basmala is set in UthmanicHafs (`SlotHeaders.tsx:33`).
  It looks visibly lighter and differently proportioned than the QPC page glyphs around it
  (`mushaf-uthmani-dark-1440-p77-seed.png`). IndoPak pages also get the Uthmani basmala. Expected:
  the QPC basmala glyph (Quran.com uses a dedicated bismillah glyph font) for glyph pages, and an
  IndoPak basmala in IndoPak mode.
  Deferred: needs another font asset (bismillah glyph font) and its licence check; current basmala is correct text in a QPC font.
- [P2] IndoPak flow spacing — Same justification issue as the CSS-tajweed fallback, milder: phone
  lines of 4–6 words have wide gaps (`mushaf-indopak-light-390-p50-seed.png`), and the generous
  `lineHeight: 2.55` plus justify makes the page sparse (1,540 px for p50).
  Resolved (T16), partly: start-aligned on phones (no gaps); line height unchanged because IndoPak marks need it.
- [P2] Settings / sheets — Every sheet and dialog overlay blurs the page (`backdrop-blur-xs`,
  `src/components/ui/sheet.tsx:40`). Text size, script and overlay changes "apply as you make them"
  but cannot be seen behind the blur (`ui-settings-dark-1440.png`, `ui-settings-light-390.png`).
  Expected: no blur and a lighter scrim for the settings sheet, or keep the reader visible beside the
  desktop side sheet.
  Resolved (T16): sheets and drawers no longer blur the page (dialogs still do), so settings changes are visible as they are made.
- [P2] Tap targets — Chrome below the STACK's 40 px minimum on phones:
  - Mistakes filter chips and selects are 28 px tall (`MistakesScreen.tsx:85–123`).
  - Progress Pages/Juz/Surahs tabs are 28 px (`QuranHeatmap.tsx:139`).
  - The header Navigate button is 38 px wide.
  - Quran heatmap cells are 15×15 px at 390, so tapping a specific page is fiddly (`progress-light-390.png`).
  Deferred: these are on secondary screens; enlarging them changes their layout and needs its own visual pass. The reader's own controls meet 40 px.
- [P2] Contrast (light) — `--muted-foreground` #8a8274 on #f7f3ea is 3.4:1, below 4.5:1 for the
  small text that uses it: header "Juz · Page", 3:1 labels, translation attribution, and the
  heatmap legend. The footer folio uses `/80` of that. Dark mode is 5.5:1 and fine. Expected: darken
  it to about #756e61.
  Resolved (T16): light `--muted-foreground` is #756e61.
- [P2] Cold load — The static HTML is an empty paper page until JS hydrates (`ClientOnly`,
  `src/app/page.tsx:8`). At 40 KB/s that was about 7–9 s of blank screen before the header and
  skeleton appeared (`flash/u-m-390-load-00..06.png`). Expected: render the header shell and
  `PageSkeleton` in the static HTML.
  Deferred: needs the shell rendered outside `ClientOnly` (hydration of theme and settings); larger than a fix pass. The service worker makes repeat loads instant.
- [P2] Header surah name is not gated on its font — `SurahName` relies on `font-display: block`
  only. If `sura_names.woff2` (88 KB) took more than about 3 s, the header would briefly show the raw
  ligature digits "002". This did not happen in testing (fonts loaded within the block period even at
  25 KB/s), but the reader body is gated while the header is not. Expected: same `visibility`
  gate on `usePageFont`'s SurahNames status.
  Deferred: not reproduced even at 25 KB/s; `font-display: block` covers it in practice.
- [P2] `theme-color` follows `prefers-color-scheme`, not the in-app theme. With Dark chosen in
  settings and a light OS, the mobile browser bar stays paper-coloured above a black page. Expected:
  update `<meta name="theme-color">` from next-themes' resolved theme.
  Resolved (T16): `ThemeColorSync` in Providers points the theme-color tags at the in-app theme.

### Checked and fine (no finding)

- QPC V2 line justification: no wrapped or overflowing rows. Pages 1–2 are centred and pages 48,
  50, 77 and 604 are exact. Surah header and basmala slots come from data (p76 ends with the
  An-Nisa header; p77 starts with the basmala).
- Tajweed V4 COLR in dark mode: base ink is pinned to the foreground, rule colours stay legible on
  near-black, and the ayah ornaments use the dark palette (`mushaf-tajweed-dark-*`). Light tajweed
  rule colours are low-contrast (about 2.2–2.6:1), but that is the standard tajweed palette, the
  same as Quran.com.
- Session marks: the 1.5 px outline plus the level tint is clear in both themes. The "Marked ·
  Undo" toast sits above the pill and does not cover the text column.
- Word popover, ayah sheet (bottom on phone, right on desktop), ⌘K palette, start dialog and summary
  dialog are calm, use one accent and have no shadows or gradients.
- Progress, Mistakes and Sessions screens are quiet and do not overshadow the reader. Empty states
  are short and link back to the reader.
- Safe area: `viewport-fit=cover`, the header pads `safe-area-inset-top`, and the session bar uses
  `max(0.75rem, env(safe-area-inset-bottom))`.
