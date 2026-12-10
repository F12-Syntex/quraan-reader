// Tokens read from the product (src/app/globals.css and computed styles in the captures).
import { Easing } from 'remotion';

export const LIGHT = {
  paper: '#f7f3ea',
  ink: '#1f1b16',
  card: '#fbf8f1',
  muted: '#efe9dc',
  mutedFg: '#756e61',
  border: '#e6dfd0',
  ring: '#b3aa98',
  mistake: '#c8472d',
  segTrack: '#f3eee2', // muted/70 over the sheet, sampled from the real control
  segThumb: '#f7f3ea',
};

export const DARK = {
  paper: '#0b0b0c',
  ink: '#ece8df',
  card: '#141416',
  muted: '#1b1b1e',
  mutedFg: '#8b877e',
  border: '#232326',
  ring: '#4a4740',
  mistake: '#e8674c',
  segTrack: '#19191b',
  segThumb: '#0b0b0c',
};

export type Palette = typeof LIGHT;

/** Mistake tint at word level 1–4 (color-mix in oklab, α = 14/24/32/40 %). */
export const TINT_ALPHA = [0, 0.14, 0.24, 0.32, 0.4];

/** Film-only font family name: the bundled Inter files, never the system copy. */
export const SANS = '"FilmInter", sans-serif';

// Motion personality "calm care": symmetric ease-in-out, 42 f main moves, no overshoot.
export const EASE = Easing.bezier(0.45, 0, 0.55, 1);
export const EASE_OUT = Easing.out(Easing.cubic);

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Linear mix of two hex colours (t = 0 → a, 1 → b). */
export const mix = (a: string, b: string, t: number) => {
  const A = hex(a);
  const B = hex(b);
  const k = Math.min(1, Math.max(0, t));
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`;
};
export const mixPalette = (t: number): Palette =>
  Object.fromEntries(Object.keys(LIGHT).map((k) => [k, mix(LIGHT[k as keyof Palette], DARK[k as keyof Palette], t)])) as Palette;

export const alpha = (h: string, a: number) => {
  const [r, g, b] = h.startsWith('#') ? hex(h) : h.replace(/[^\d,]/g, '').split(',').map(Number);
  return `rgba(${r},${g},${b},${a})`;
};
