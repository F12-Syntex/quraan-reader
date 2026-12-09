# Font notes (T2 discoveries, used by T5/T7/T8)

Source read: `quran/quran.com-frontend-next@master` — `src/utils/fontFaceHelper.ts`,
`src/components/Verse/TajweedFontPalettes.tsx`, `src/components/Verse/pageUtils.ts`,
`src/components/chapters/ChapterIcon/index.tsx`, `src/styles/fonts.scss`,
`src/styles/themes/_{light,dark}.scss`. Font tables inspected with fontTools; rendering checked in
Chromium (Playwright 1.63).

## Files (all self-hosted, `scripts/fetch-fonts.ts`)

| Family (our name) | File | Notes |
|---|---|---|
| `p{N}-v2` | `/fonts/qpc-v2/p{N}.woff2` | QPC V2 page font (internal name `QCF2{NNN}`), ~40–300 KB each, all `glyf` outlines (no hinting to strip) |
| `p{N}-v4` | `/fonts/tajweed-v4/p{N}.woff2` | Tajweed V4 COLRv1 (`QCF4{NNN}_COLOR`), 6 CPAL palettes |
| `UthmanicHafs` | `/fonts/uthmanic-hafs/UthmanicHafs1Ver18.woff2` | same family name as quran.com |
| `IndoPak` | `/fonts/indopak/indopak-nastaleeq-waqf-lazim-v4.2.1.woff2` | same family name as quran.com |
| `SurahNames` | `/fonts/surah-names/sura_names.woff2` | quran.com calls it `surahnames` |

Family names `p{N}-v2` / `p{N}-v4` match quran.com's `getFontFaceNameForPage`.

Size: the 604 V2 fonts total ~94 MB and the 604 V4 fonts ~49 MB (the spec's 15–40 KB/page
estimate was low). `public/` is ~160 MB. No single file exceeds 5 MB.

## 1. V4 uses the same `code_v2` codepoints as V2 — confirmed

Rendering page 1 and page 50 rows of `word.c` in `p1-v4` / `p50-v4` gives the same words, same
line breaks, coloured by tajweed rule (`.screenshots` not kept; checked visually in Chromium).
So `word.c` is the text for both `qpc` and `tajweed-colr` modes; only the family changes.

## 2. V4 colours in dark mode (`font-palette`)

quran.com uses the palettes embedded in the font: base palette **0 = light**, **1 = dark**,
2 = sepia (3–5 are monochrome variants). It defines, per page family,

```css
@font-palette-values --Light { font-family: 'p50-v4'; base-palette: 0; }
@font-palette-values --Dark  { font-family: 'p50-v4'; base-palette: 1; }
```

and sets `font-palette: --Light | --Dark` on the theme root. For Firefox in dark mode it does not
use COLRv1 at all (it serves an OT-SVG build per theme, which we do not host) — here that case
renders `tajweed-css` instead (see `useRenderMode`).

CPAL (identical in 599 fonts; 5 fonts differ only in near-black/grey entries):

| idx | light (0) | dark (1) | used for |
|---|---|---|---|
| 0, 13, 14 | `#000000` / `#040000` | `#ffffff` / `#fbffff` | base ink |
| 1, 2, 15 | `#a5a5a5` `#a3a5a5` `#9fa5a5` | `#9d9999` `#999999` `#919999` | silent letters, hamzat wasl |
| 3 | `#b50000` | `#e30000` | madda_necessary |
| 4 | `#ff7b00` | `#ff8e3b` | madda_permissible |
| 5 | `#ce9e00` | `#ffc1e0` | madda_normal |
| 6 | `#09b000` | `#26b55d` | ghunnah / ikhfa / iqlab / idgham with ghunnah |
| 7 | `#3f48e6` | `#3c84d5` | heavy letters (tafkhim; not an API rule class) |
| 8 | `#2fadff` | `#00deff` | qalqalah |
| 9 | `#f40000` | `#ff5e8e` | madda obligatory (muttasil + munfasil) |
| 10–12 | teal / pink / pale green | | ayah-number marker |

**CSS for T5** (ours: keep the palettes but pin the base ink to our `--foreground`, so glyph ink
matches the UI ink; `override-colors` cannot use `var()`, so literal hex):

```css
@font-palette-values --hifz-v4-light { font-family: <families>; base-palette: 0;
  override-colors: 0 #1f1b16, 13 #1f1b16, 14 #1f1b16; }
@font-palette-values --hifz-v4-dark  { font-family: <families>; base-palette: 1;
  override-colors: 0 #ece8df, 13 #ece8df, 14 #ece8df; }
[data-script="tajweed"]       { font-palette: --hifz-v4-light; }
.dark [data-script="tajweed"] { font-palette: --hifz-v4-dark; }
```

`@font-palette-values` only applies to the families named in its `font-family` descriptor; T5
decides between one rule listing all 604 `p{N}-v4` families and per-family injection at load.

## 3. Surah-name font

quran.com renders the **zero-padded id** (`String(id).padStart(3, '0')`, e.g. `001`, `114`) in
font-family `surahnames`. Verified in the font's GSUB: lookup 0 is a ligature table mapping every
3-digit sequence `001`…`114` to `U+E001`…`U+E114` (the calligraphic surah name), plus the
ligature `surah` → `U+E000` (the word "سورة" as a prefix glyph). No suffix ligature. So:
`<span style="font-family:SurahNames">002</span>` shows "البقرة"; prefix with `surah` to get
"سورة البقرة". The font also covers the digits and the letters `a h r s u` (for these ligatures only).

## 4. Centre-aligned mushaf lines — verified

`src/components/Verse/pageUtils.ts` (quran.com): pages 1 and 2 are fully centred
(`CENTER_ALIGNED_PAGES = [1, 2]`), and these lines (not applied to IndoPak):

```
255:[2] 528:[9] 534:[6] 545:[6] 586:[1] 593:[2] 594:[5] 600:[10] 602:[5,15] 603:[10,15] 604:[4,9,14,15]
```

This equals the expected list in PLAN.md exactly. Cross-check in Chromium (natural width of each
text row in its V2 font vs the page's widest row): every listed line is narrow (0.55–0.84 of the
widest), and every other line on all 604 pages is ≥ 0.8 except 400:6 (0.77) and 443:13 (0.70),
which quran.com still justifies (pages with one unusually wide line); we follow quran.com.
All listed lines are `text` slots in our data. Exported as `CENTERED_LINES` in
`src/lib/quran/meta.ts` (`{1:'all', 2:'all', 255:[2], …}`).

## Tajweed rule classes in `text_uthmani_tajweed` (for `.tj-<rule>` CSS)

Markup is only `<rule class=NAME>…</rule>` (unquoted, never nested). Classes and counts:

```
ham_wasl 13252  madda_normal 9028  ikhafa 8532  idgham_ghunnah 7866  ghunnah 4919
madda_permissible 4543  slnt 4159  qalaqah 3834  madda_obligatory_mottasel 2678
laam_shamsiyah 2608  madda_obligatory_monfasel 2488  idgham_wo_ghunnah 2072
idgham_shafawi 1664  custom-alef-maksora 1377  iqlab 1053  ikhafa_shafawi 992
madda_necessary 143  idgham_mutajanisayn 58  idgham_mutaqaribayn 13
```

quran.com no longer ships CSS for these classes (it renders V4). The colours below were measured
by rendering V4 glyphs of words that carry exactly one rule and counting palette pixels, so the
CSS fallback matches what the V4 font shows (light = palette 0, dark = palette 1):

| class | palette idx | light | dark |
|---|---|---|---|
| `ham_wasl` | 15 | `#9fa5a5` | `#919999` |
| `slnt`, `laam_shamsiyah`, `idgham_wo_ghunnah`, `idgham_mutajanisayn`, `idgham_mutaqaribayn` | 2 | `#a3a5a5` | `#999999` |
| `madda_normal` | 5 | `#ce9e00` | `#ffc1e0` |
| `madda_permissible` | 4 | `#ff7b00` | `#ff8e3b` |
| `madda_obligatory_mottasel`, `madda_obligatory_monfasel` | 9 | `#f40000` | `#ff5e8e` |
| `madda_necessary` | 3 | `#b50000` | `#e30000` |
| `ghunnah`, `ikhafa`, `ikhafa_shafawi`, `iqlab`, `idgham_ghunnah`, `idgham_shafawi` | 6 | `#09b000` | `#26b55d` |
| `qalaqah` | 8 | `#2fadff` | `#00deff` |
| `custom-alef-maksora` | — | inherit (shape marker, not a colour rule) | inherit |

(`laam_shamsiyah` never occurs alone in a word, so it was not measured; it is the silent lam and
takes the silent grey.)
