// Tokens from the app (DESIGN_SYSTEM.md, DESIGN.md §3). Nothing here is invented: canvas, label,
// label-secondary, tint and the umber shadow are the app's own values.
import { Easing } from 'remotion';

export const LIGHT = { canvas: '#f7f3ea', label: '#1f1b16', labelSecondary: '#5f584d', tint: '#2956c0', ring: 'rgba(31,27,22,0.55)' };
export const DARK = { canvas: '#0b0b0c', label: '#ece8df', labelSecondary: '#a9a498', tint: '#82a8ff', ring: 'rgba(236,232,223,0.6)' };
export const SHADOW = '0 1px 2px rgb(48 36 16 / .06), 0 8px 24px rgb(48 36 16 / .10)';

/** The app's ease-out-soft, cubic-bezier(.16,1,.3,1): every camera move and caption. */
export const EASE_SOFT = Easing.bezier(0.16, 1, 0.3, 1);

/** Film-only family name for the bundled Inter (SIL OFL), so a render never falls back to a system copy. */
export const SANS = '"FilmInter", sans-serif';

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) => {
  const A = hex(a);
  const B = hex(b);
  const k = Math.min(1, Math.max(0, t));
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`;
};
