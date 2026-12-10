// Typed access to src/layout.json (written by capture/capture.mjs; app CSS px, viewport 1920×1300).
import raw from './layout.json';
import type { Box } from './lib/PageCam';

// The capture writes a different shape per set; typed accessors below narrow what the film reads.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const LAYOUT = raw as any;
const T = LAYOUT.textures;

export const center = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

/** Word boxes on page 50 per capture (same in every Uthmani state). */
export const WORD = T.clean.boxes.words as Record<string, Box>;
export const SEEDED_WORD = T['seeded-full'].boxes.words as Record<string, Box>;
export const PAGE = T.clean.boxes.page as Box;
export const START_BTN = T.clean.boxes.start as Box;
export const UNDO_BTN = T.s5.boxes.undo as Box;
export const TOAST = T.s2.boxes.toast as Box;
export const FOCUS_WORD = SEEDED_WORD['3:7:29'] as Box;
export const MISTAKE_ROW = T.mistakes.boxes.rows[0] as Box & { key: string };
export const PROGRESS = T.progress.boxes as {
  days: (Box & { k: string; level: number; bg: string })[];
  cells: (Box & { p: number; n: number; bg: string })[];
};
export const VERSES = LAYOUT.elements.verses as Record<
  '3:1' | '3:2',
  { block: Box; para: Box; words: (Box & { t: string })[]; text: string }
>;
export const BACKUP = LAYOUT.elements.backup.clip as Box;

/** 4x cutout for each texture state (states without their own cutout reuse an identical page). */
const CUT_OF: Record<string, string> = {
  clean: 'clean-page',
  s1: 'clean-page',
  s2: 's2-page',
  s3: 's3-page',
  s4: 's4-page',
  s4b: 's4-page',
  s5: 's5-page',
  s6: 's6-page',
  s7: 's7-page',
  s8: 's8-page',
  'seeded-full': 'seeded-full-page',
  'tajweed-light': 'tajweed-light-page',
  'tajweed-dark': 'tajweed-dark-page',
  'indopak-dark': 'indopak-dark-page',
  mistakes: 'mistakes-list',
};
export const cutFor = (tex: string): { name: string; box: Box } | undefined => {
  const name = CUT_OF[tex];
  if (!name) return undefined;
  for (const k of Object.keys(T)) {
    const c = (T[k].cutouts as { name: string; box: Box }[]).find((x) => x.name === name);
    if (c) return c;
  }
  return undefined;
};
