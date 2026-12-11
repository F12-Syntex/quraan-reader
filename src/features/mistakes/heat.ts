'use client';

import { HEAT_FILL, HEAT_INK } from '@/components/system/HeatmapShells';
import { JUZS, TOTAL_PAGES } from '@/lib/quran/meta';

export type Level = 0 | 1 | 2 | 3 | 4;

/** Page density level: 0, 1–2, 3–5, 6–10, >10. */
export function pageLevel(n: number): Level {
  return n <= 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : n <= 10 ? 3 : 4;
}

/** Relative level for juz/surah cells (counts are much larger than per page). */
export function relativeLevel(n: number, max: number): Level {
  if (n <= 0 || max <= 0) return 0;
  return Math.min(4, Math.max(1, Math.ceil((n / max) * 4))) as Level;
}

/**
 * The mistake heat ramp as classes, from the system heatmap (`HEAT_FILL`, `HEAT_INK`), so the map's
 * tiles, its page grid and its legend draw the same five steps. The labels on the Juz and Surah tiles
 * keep at least 4.5:1 on every step.
 */
export const MISTAKE_FILL: Record<Level, string> = { 0: HEAT_FILL[0], 1: HEAT_FILL[1], 2: HEAT_FILL[2], 3: HEAT_FILL[3], 4: HEAT_FILL[4] };
export const CELL_INK: Record<Level, string> = { 0: HEAT_INK[0], 1: HEAT_INK[1], 2: HEAT_INK[2], 3: HEAT_INK[3], 4: HEAT_INK[4] };

const JUZ_START = new Map(JUZS.map((j) => [j.page, j.id]));

/** The juz that begins on page `p`, if any (a juz can begin mid-page, so this is from JUZS). */
export function juzStartingOn(p: number): number | undefined {
  return JUZ_START.get(p);
}

/**
 * Rows of the page map, `columns` pages each, starting at page 1. A row is labelled by the juz whose
 * first page falls in it: at 20 columns one row is one juz ("Juz 3"), at 40 two ("Juz 3·4"). A row
 * in which no juz begins (pages 601-604, the end of Juz 30) is `continued`: it carries on the row
 * above, and the map marks it so rather than leaving it unlabelled.
 */
export function pageRows(columns: number): { marker: string; continued: boolean; pages: number[] }[] {
  const rows: { marker: string; continued: boolean; pages: number[] }[] = [];
  for (let start = 1; start <= TOTAL_PAGES; start += columns) {
    const pages = Array.from({ length: Math.min(columns, TOTAL_PAGES - start + 1) }, (_, i) => start + i);
    const juzs = pages.map(juzStartingOn).filter((j): j is number => j !== undefined);
    rows.push({ marker: juzs.length ? `Juz ${juzs.join('·')}` : '', continued: juzs.length === 0 && start > 1, pages });
  }
  return rows;
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}
