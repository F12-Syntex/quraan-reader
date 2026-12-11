/*
 * Reader geometry (LAYOUT_PLAN §0.1, §3.1). Pure CSS expressions, set as custom properties on the
 * reader root by ReaderScreen and read by the mushaf page, the desktop margin arrows and the dock
 * probe. Nothing here measures the DOM.
 *
 * The page is sized between reserved bands: the top band (measured, `--reader-top`), the status
 * line (`--status-h`, 40 px) and the bottom band (`--band-b`, per breakpoint and pill dock). The
 * paper's own padding sits outside the glyph column, so the column (`--mushaf-col`) stays the exact
 * width the QPC lines are justified to.
 *
 * Glyph column = min(width fit, clamp(floor, height fit, 34 rem) x fontScale):
 *  - width fit: the reader width (`100cqw` of `main`, scrollbar excluded) less gutters and padding;
 *  - height fit: a 15-row page is about 1.81-1.85 x its column tall (widest line 15.4-16 em, row
 *    1.9 em), so 0.54 x the free height always fits, whatever the page;
 *  - floor (`--glyph-floor`): 22 rem, but never above 90 % of the width fit, so a short phone keeps
 *    a readable page and scrolls inside `main` instead of shrinking it further. From 1024 px the
 *    reader root lowers it to 17 rem (FINAL_GATE fix 1, LAYOUT_PLAN §0.1 amended): the height fit
 *    wins on tablets in landscape and short laptops (1024x768 to 1366x650), so the whole page, its
 *    rim and the folio show. Under the floor the page scrolls inside the closed paper card with the
 *    continues cue (ReaderScreen), never square-cut;
 *  - fontScale multiplies the fitted size; the width fit still caps it (phones are width-limited,
 *    F047).
 */

/** Free height for the paper, given the bottom band expression. */
function heightFit(band: string): string {
  return `((100svh - var(--reader-top, 64px) - var(--status-h, 40px) - ${band} - 2 * var(--page-pad-y) - var(--page-top)) * 0.54)`;
}

/** Width available to the glyph column. `100cqw` resolves against `main` (or the viewport outside it). */
export const WIDTH_FIT = '(100cqw - 2 * (var(--page-gutter) + var(--page-pad-x)))';

/** The glyph column for a given bottom band height expression. */
export function glyphColumn(band = 'var(--band-b, 0px)'): string {
  return `min(${WIDTH_FIT}, clamp(min(var(--glyph-floor, 22rem), ${WIDTH_FIT} * 0.9), ${heightFit(band)}, 34rem) * var(--mushaf-scale, 1))`;
}

/**
 * Flowing scripts (IndoPak, CSS tajweed) have no exact page height: width only. `--flow-max` caps
 * the column beside an open inspector (ReaderScreen), so the page reflows into the room left of it
 * at the same text size instead of running under it (FINAL_GATE r2).
 */
export const FLOW_COLUMN = `min(${WIDTH_FIT}, 34rem * var(--mushaf-scale, 1), var(--flow-max, 100cqw))`;

/** Paper width around a column. */
export function paperWidth(column: string): string {
  return `calc(${column} + 2 * var(--page-pad-x))`;
}

/** The verse column's paper: full width less gutters on phones, 600 on tablets, 640 on desktop. */
export const VERSE_PAPER = 'min(100cqw - 2 * var(--page-gutter), var(--verse-max))';

/** The session pill docks in the desktop right margin when it fits (pill 340 + inset 24 + 16 air). */
export const DOCK_MIN_MARGIN = 340 + 24 + 16;

/** Smallest width with the desktop form (margin arrows, no status chevrons). */
export const DESKTOP_MIN = 1024;
