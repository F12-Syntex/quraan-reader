'use client';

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
 * The mistake scale as classes: the same fills as the page overlay (`--mistake-1..4`), and a quiet
 * fill for an empty cell. The legend (system `Legend scale="mistake"`) draws the same swatches.
 */
export const MISTAKE_FILL: Record<Level, string> = {
  0: 'bg-fill-tertiary',
  1: 'bg-mistake-1',
  2: 'bg-mistake-2',
  3: 'bg-mistake-3',
  4: 'bg-mistake-4',
};

/** Ink for a label printed on a cell. Every level keeps ink above 8:1 (DESIGN_SYSTEM §1). */
export const CELL_INK: Record<Level, string> = {
  0: 'text-label-secondary',
  1: 'text-label',
  2: 'text-label',
  3: 'text-label',
  4: 'text-label',
};

const JUZ_START = new Map(JUZS.map((j) => [j.page, j.id]));

/** The juz that begins on page `p`, if any (a juz can begin mid-page, so this is from JUZS). */
export function juzStartingOn(p: number): number | undefined {
  return JUZ_START.get(p);
}

/**
 * Rows of the page map, `columns` pages each, starting at page 1. A row is labelled by the juz whose
 * first page falls in it: at 20 columns one row is one juz ("Juz 3"), at 40 two ("Juz 3·4").
 */
export function pageRows(columns: number): { marker: string; pages: number[] }[] {
  const rows: { marker: string; pages: number[] }[] = [];
  for (let start = 1; start <= TOTAL_PAGES; start += columns) {
    const pages = Array.from({ length: Math.min(columns, TOTAL_PAGES - start + 1) }, (_, i) => start + i);
    const juzs = pages.map(juzStartingOn).filter((j): j is number => j !== undefined);
    rows.push({ marker: juzs.length ? `Juz ${juzs.join('·')}` : '', pages });
  }
  return rows;
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}
