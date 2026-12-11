// The recorded takes: pointer track, input events and live protected boxes per frame, written by
// capture/takes.mts and copied here by scripts/link-clips.mjs. The film reads input from these
// recordings, never from the storyboard, so the ring and the SFX land where the app was pressed.
import C0 from './takes/C0.json';
import C1 from './takes/C1.json';
import C2 from './takes/C2.json';
import C3 from './takes/C3.json';
import C4 from './takes/C4.json';
import S1 from './takes/S1.json';
import W1 from './takes/W1.json';
import P0 from './takes/P0.json';
import P1 from './takes/P1.json';
import P2 from './takes/P2.json';
import P3 from './takes/P3.json';
import P4 from './takes/P4.json';
import type { TakeId } from './timeline';

export type Box = [number, number, number, number];
export type TakeEvent = { f: number; type: 'down' | 'up' | 'key' | 'wheel'; x: number; y: number; label?: string; key?: string; dy?: number };
export type TakeData = {
  take: TakeId;
  w: number;
  h: number;
  dpr: number;
  touch: boolean;
  frames: number;
  proxy: boolean;
  url: string | null;
  track: [number, number, number][];
  events: TakeEvent[];
  perFrame: { dark: 0 | 1; prot: Record<string, Box[]> }[];
  fitBoxes: Record<string, unknown> | null;
};

export const TAKES = { C0, C1, C2, C3, C4, S1, W1, P0, P1, P2, P3, P4 } as unknown as Record<TakeId, TakeData>;

const at = <T,>(arr: T[], f: number) => arr[Math.max(0, Math.min(arr.length - 1, Math.round(f)))];
export const isDark = (take: TakeId, f: number) => at(TAKES[take].perFrame, f)?.dark === 1;
export const protAt = (take: TakeId, f: number) => at(TAKES[take].perFrame, f)?.prot ?? {};

// ---------------------------------------------------------------------------------------------
// Pointer ring (DESIGN §12 as decided by the lead): a thin hollow ring while the pointer travels;
// on the press it becomes the touch ripple and is gone within 10 frames, so it never rests on the
// ayahs. A long-press keeps the ring (with the tint arc over the 450 ms threshold) until release.
// ---------------------------------------------------------------------------------------------

export const RING_D = 44;
export const RING_PRESSED_D = 34;
export const RING_FADE = 10; // frames: press -> gone, and idle -> gone
export const RING_IN = 4; // frames: fade in before a touch / at the start of a move
export const RIPPLE_TO = 96;
export const LONG_PRESS_F = 13.5; // 450 ms

export type RingState = { x: number; y: number; op: number; d: number; arc: number | null; ripple: { d: number; op: number } | null; rx: number; ry: number };
type Press = { d: number; u: number; x: number; y: number; long: boolean };

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

const pressesOf = (t: TakeData): Press[] => {
  const out: Press[] = [];
  for (const e of t.events) {
    if (e.type !== 'down') continue;
    const up = t.events.find((u) => u.type === 'up' && u.f > e.f);
    const u = up ? up.f : e.f + 3;
    out.push({ d: e.f, u, x: e.x, y: e.y, long: u - e.f >= 10 });
  }
  return out;
};

const cache = new Map<TakeId, RingState[]>();
export const ringStates = (take: TakeId): RingState[] => {
  const hit = cache.get(take);
  if (hit) return hit;
  const t = TAKES[take];
  const presses = pressesOf(t);
  const n = t.track.length;
  const moving: boolean[] = t.track.map((p, i) => !t.touch && i > 0 && (p[0] !== t.track[i - 1][0] || p[1] !== t.track[i - 1][1]));
  const out: RingState[] = [];
  let lastMove = -1;
  let runStart = -1;
  for (let f = 0; f < n; f++) {
    if (moving[f]) {
      if (!(f > 0 && moving[f - 1])) runStart = f;
      lastMove = f;
    }
    // press component: the latest press whose fade-in window has started
    let pr: Press | null = null;
    for (const p of presses) if (f >= p.d - RING_IN) pr = p;
    let pressOp = 0;
    let d = RING_D;
    let arc: number | null = null;
    let ripple: RingState['ripple'] = null;
    if (pr) {
      const end = pr.long ? pr.u : pr.d; // the ripple starts on the press (tap) or on release (long-press)
      if (f < pr.d) pressOp = clamp01((f - (pr.d - RING_IN)) / RING_IN);
      else if (f < end) pressOp = 1;
      else pressOp = clamp01(1 - (f - end) / RING_FADE);
      if (f >= pr.d) d = RING_D - (RING_D - RING_PRESSED_D) * clamp01((f - pr.d) / 3);
      if (pr.long && f >= pr.d && f < pr.u) arc = clamp01((f - pr.d) / LONG_PRESS_F);
      if (f >= end && f < end + RING_FADE) {
        const k = (f - end) / RING_FADE;
        ripple = { d: RING_D + (RIPPLE_TO - RING_D) * easeOut(k), op: 0.9 * (1 - k) };
      }
    }
    // motion component (mouse only): only movement that started after the last press counts
    const lastPressD = presses.filter((p) => p.d <= f).reduce((a, p) => Math.max(a, p.d), -1);
    let motionOp = 0;
    if (lastMove >= 0 && lastMove > lastPressD && runStart > lastPressD) {
      motionOp = Math.min(clamp01((f - runStart + 1) / RING_IN), clamp01(1 - (f - lastMove) / RING_FADE));
    }
    const usePress = pr && pressOp >= motionOp;
    const x = usePress ? pr!.x : t.track[f][0];
    const y = usePress ? pr!.y : t.track[f][1];
    out.push({ x, y, op: Math.max(motionOp, pressOp), d: usePress ? d : RING_D, arc: usePress ? arc : null, ripple, rx: pr ? pr.x : 0, ry: pr ? pr.y : 0 });
  }
  cache.set(take, out);
  return out;
};
export const ringAt = (take: TakeId, f: number) => at(ringStates(take), f);
