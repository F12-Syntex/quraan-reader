// Camera compositions (DESIGN §5). screen = (app − c) · s + (960, 540).
import type { Cam } from './lib/PageCam';

export const MACRO: Cam = { cx: 797.5, cy: 308.1, s: 2.1 };
export const P: Cam = { cx: 848, cy: 578, s: 1 };
export const F: Cam = { cx: 790, cy: 690, s: 0.8308 }; // Start button clear of the bottom edge (review P2-6)
export const TAP: Cam = { cx: 798.3, cy: 422.1, s: 1.45 };
/** 3a end hold: the Undo toast alone at ≥ 32 px (toast text 13.7 app px × 2.4 ≈ 33 px); page left edge at x 700,
 *  the last row above the frame (hidden by the top feather), the session bar off frame right. */
export const TOAST: Cam = { cx: 796, cy: 1225, s: 2.4 };
export const R: Cam = { cx: 770, cy: 885, s: 1.3 };
export const SCRIPT: Cam = { cx: 810.3, cy: 400.1, s: 1.636 };
export const PROG: Cam = { cx: 703.2, cy: 581.7, s: 1.05 };
export const LIST: Cam = { cx: 731, cy: 495, s: 1.3 };
export const LIST_PUSH: Cam = { cx: 781, cy: 420, s: 1.5 };
export const J: Cam = { cx: 770, cy: 757, s: 1.3 };
/** Shot 6: the page parked whole at the left of the page zone (screen x 700–1005, y 268–811). */
export const PARK: Cam = { cx: 1152.3, cy: 566.7, s: 0.56 };
