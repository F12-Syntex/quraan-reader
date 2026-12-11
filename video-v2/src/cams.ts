// Camera K(s, x0, y0) per film frame (DESIGN §6): s = output px per css px, (x0, y0) = the css point
// at the output's top-left. Moves interpolate s, x0, y0 with one ease-out-soft progress; between
// keys the camera is completely still. `fit` and word keys are resolved from the take's recorded boxes.
import { TAKES, type Box } from './takes';
import {
  CAM_KEYS, SHOTS, SHOT_LIST, VCAM_KEYS, VSHOTS, VSHOT_LIST, V_BLEED_S, V_FRAMED, V_WINDOW,
  type K, type ShotId, type TakeId, type VShotId,
} from './timeline';
import { EASE_SOFT } from './theme';

export const OUT_W = 1920;
export const OUT_H = 1080;

/** Native scale limit: never show a clip above its capture's device pixel ratio (3 for C, S, P). */
export const maxScale = (take: TakeId) => (take === 'W1' ? 2 : 3);

export const clampK = (k: K, take: TakeId): K => {
  const t = TAKES[take];
  const s = Math.min(k.s, maxScale(take));
  const x0 = Math.max(0, Math.min(t.w - OUT_W / s, k.x0));
  const y0 = Math.max(0, Math.min(t.h - OUT_H / s, k.y0));
  return { s, x0, y0 };
};

const union = (boxes: Box[]): Box => {
  const x1 = Math.min(...boxes.map((b) => b[0]));
  const y1 = Math.min(...boxes.map((b) => b[1]));
  const x2 = Math.max(...boxes.map((b) => b[0] + b[2]));
  const y2 = Math.max(...boxes.map((b) => b[1] + b[3]));
  return [x1, y1, x2 - x1, y2 - y1];
};

const namedBox = (take: TakeId, name: string): Box => {
  const fb = (TAKES[take].fitBoxes ?? {}) as Record<string, unknown>;
  if (name === 'chips') return union(fb.chipsList as Box[]);
  if (name === 'rows4') return union(fb.rowsList as Box[]);
  const b = fb[name] as Box | undefined;
  if (!b) throw new Error(`no recorded box ${name} in ${take}`);
  return b;
};

/** fit(box, pad): the largest K that shows the box plus pad on each side, centred, clamped. */
export const fitK = (take: TakeId, box: Box, pad: number, maxS: number): K => {
  const w = box[2] + 2 * pad;
  const h = box[3] + 2 * pad;
  const s = Math.min(OUT_W / w, OUT_H / h, maxS, maxScale(take));
  const cx = box[0] + box[2] / 2;
  const cy = box[1] + box[3] / 2;
  return clampK({ s, x0: cx - OUT_W / 2 / s, y0: cy - OUT_H / 2 / s }, take);
};

/** S10 jump target (REVIEW P2-5): s 2.5 with the target word at the frame centre horizontally and
 *  just above centre; y0 = word centre - 205 puts the top edge in the gap between two mushaf lines
 *  (line pitch 37.3 css) and keeps the bottom of the page in frame. */
export const WORD_S = 2.5;
const wordK = (take: TakeId): K => {
  const fb = (TAKES[take].fitBoxes ?? {}) as Record<string, unknown>;
  const f = fb.focus as Box | null;
  const cx = f ? f[0] + f[2] / 2 : 640;
  const cy = f ? f[1] + f[3] / 2 : 400;
  return clampK({ s: WORD_S, x0: cx - OUT_W / 2 / WORD_S, y0: cy - 205 }, take);
};

type FilmKey = { f: number; k: K };
const keysByTake = new Map<TakeId, FilmKey[]>();
for (const key of CAM_KEYS) {
  const shot = SHOTS[key.shot];
  const take = shot.take!;
  let k: K;
  if ('fit' in key.k) k = fitK(take, union(key.k.fit.map((n) => namedBox(take, n))), key.k.pad, key.k.maxS);
  else if ('word' in key.k) k = wordK(take);
  else k = clampK(key.k, take);
  const list = keysByTake.get(take) ?? [];
  list.push({ f: shot.from + key.t, k });
  keysByTake.set(take, list);
}
for (const l of keysByTake.values()) l.sort((a, b) => a.f - b.f);

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const interp = (keys: FilmKey[], f: number): K => {
  if (f <= keys[0].f) return keys[0].k;
  const last = keys[keys.length - 1];
  if (f >= last.f) return last.k;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (f >= a.f && f <= b.f) {
      const e = b.f === a.f ? 1 : EASE_SOFT((f - a.f) / (b.f - a.f));
      return { s: lerp(a.k.s, b.k.s, e), x0: lerp(a.k.x0, b.k.x0, e), y0: lerp(a.k.y0, b.k.y0, e) };
    }
  }
  return last.k;
};

/** Camera of a take at a film frame (a take's keys run across its shots; dips hold the last key). */
export const camAt = (take: TakeId, filmFrame: number): K => {
  const keys = keysByTake.get(take);
  if (!keys || !keys.length) return clampK({ s: OUT_W / TAKES[take].w, x0: 0, y0: 0 }, take);
  return interp(keys, filmFrame);
};

/** Which take, at which take frame, fills the screen at a film frame (dips show the outgoing handles). */
export type Active = { shot: ShotId; take: TakeId; tf: number; dip: number };
export const activeAt = (F: number): Active | null => {
  const i = SHOT_LIST.findIndex((s) => F >= s.from && F < s.from + s.duration);
  if (i < 0) return null;
  const s = SHOT_LIST[i];
  const t = F - s.from;
  const dip = s.dip && t <= 10 ? 1 - Math.abs(t - 5) / 5 : 0;
  if (s.dip && t < 5 && i > 0) {
    const p = SHOT_LIST[i - 1];
    if (!p.take) return null;
    return { shot: p.id, take: p.take, tf: p.takeStart + (F - p.from), dip };
  }
  if (!s.take) return null;
  return { shot: s.id, take: s.take, tf: s.takeStart + t, dip };
};

// ---------------------------------------------------------------------------------------------
// Vertical: one eased transform of the phone clip between the framed card and full bleed.
// ---------------------------------------------------------------------------------------------

export type VCam = { s: number; x: number; y: number; w: number; h: number; r: number; y0: number; shadow: number };
const vFrom = (mode: 'framed' | 'bleed' | 'window', y0 = 0): VCam =>
  mode === 'framed'
    ? { s: V_FRAMED.s, x: V_FRAMED.x, y: V_FRAMED.y, w: V_FRAMED.w, h: V_FRAMED.h, r: V_FRAMED.r, y0: 0, shadow: 1 }
    : mode === 'window'
      ? { s: V_WINDOW.s, x: V_WINDOW.x, y: V_WINDOW.y, w: V_WINDOW.w, h: V_WINDOW.h, r: V_WINDOW.r, y0, shadow: 1 }
      : { s: V_BLEED_S, x: 0, y: 0, w: 1080, h: 1920, r: 0, y0, shadow: 0 };

const vKeysByTake = new Map<TakeId, { f: number; c: VCam }[]>();
for (const key of VCAM_KEYS) {
  const shot = VSHOTS[key.shot];
  const take = shot.take!;
  const list = vKeysByTake.get(take) ?? [];
  list.push({ f: shot.from + key.t, c: vFrom(key.mode, key.y0) });
  vKeysByTake.set(take, list);
}
for (const l of vKeysByTake.values()) l.sort((a, b) => a.f - b.f);

export const vCamAt = (take: TakeId, F: number): VCam => {
  const keys = vKeysByTake.get(take)!;
  if (F <= keys[0].f) return keys[0].c;
  const last = keys[keys.length - 1];
  if (F >= last.f) return last.c;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (F >= a.f && F <= b.f) {
      const e = b.f === a.f ? 1 : EASE_SOFT((F - a.f) / (b.f - a.f));
      const o = {} as VCam;
      for (const k of Object.keys(a.c) as (keyof VCam)[]) o[k] = lerp(a.c[k], b.c[k], e);
      return o;
    }
  }
  return last.c;
};

export type VActive = { shot: VShotId; take: TakeId; tf: number; dip: number };
export const vActiveAt = (F: number): VActive | null => {
  const i = VSHOT_LIST.findIndex((s) => F >= s.from && F < s.from + s.duration);
  if (i < 0) return null;
  const s = VSHOT_LIST[i];
  const t = F - s.from;
  const dip = s.dip && t <= 10 ? 1 - Math.abs(t - 5) / 5 : 0;
  if (s.dip && t < 5 && i > 0) {
    const p = VSHOT_LIST[i - 1];
    if (!p.take) return null;
    return { shot: p.id, take: p.take, tf: p.takeStart + (F - p.from), dip };
  }
  if (!s.take) return null;
  return { shot: s.id, take: s.take, tf: s.takeStart + t, dip };
};
