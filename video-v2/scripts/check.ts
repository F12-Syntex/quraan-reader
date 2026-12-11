// Build-time asserts for the v2 film (DESIGN §6, §8 note 7, §13, §16, and the lead's decisions).
//   ../node_modules/.bin/tsx scripts/check.ts      (exit 1 on any failure)
// 1 camera limits on every frame   2 every press visible (24 px inside, no dip)   3 recorded = planned
// 4 caption check against the live protected boxes   5 key-state holds >= 30 frames, measured on the clips
// 6 ring never rests (gone within 10 frames of the last press or move)   7 SFX within 3 frames of events
import fs from 'node:fs';
import metrics from '../src/captionMetrics.json';
import takeDiff from '../src/takeDiff.json';
import { activeAt, camAt, maxScale, OUT_H, OUT_W, vActiveAt, vCamAt } from '../src/cams';
import { SFX, VSFX } from '../src/sfx';
import { protAt, ringAt, ringStates, TAKES, type Box } from '../src/takes';
import { CAPTION_IN, CAPTION_OUT, CAPTIONS, SHOT_LIST, SHOTS, TOTAL, VCAPTIONS, VSHOT_LIST, VSHOTS, VTOTAL, ACTS, VACTS, TITLE_IN, type TakeId } from '../src/timeline';

const fails: string[] = [];
const fail = (m: string) => { if (fails.length < 400) fails.push(m); };
const info: string[] = [];

// 1. camera limits -----------------------------------------------------------------------------
let camFrames = 0;
for (let F = 0; F < TOTAL; F++) {
  const a = activeAt(F);
  if (!a) { if (F < SHOTS.s11.from) fail(`F${F}: no footage`); continue; }
  if (a.take === 'W1') continue;
  const k = camAt(a.take, F);
  const t = TAKES[a.take];
  const e = 1e-6;
  if (k.s > maxScale(a.take) + e) fail(`F${F} ${a.take}: s ${k.s.toFixed(3)} above native`);
  if (k.x0 < -e || k.y0 < -e || k.x0 + OUT_W / k.s > t.w + e || k.y0 + OUT_H / k.s > t.h + e) fail(`F${F} ${a.take}: outside capture K(${k.s.toFixed(3)},${k.x0.toFixed(1)},${k.y0.toFixed(1)})`);
  if (a.tf >= t.frames) fail(`F${F} ${a.take}: take frame ${a.tf} beyond ${t.frames}`);
  camFrames++;
}
info.push(`camera: ${camFrames} footage frames inside limits`);

// 2+3. presses: recorded frame = planned, and visible ----------------------------------------
const filmOfTakeFrame = (take: TakeId, tf: number) => {
  for (const s of SHOT_LIST) if (s.take === take && tf >= s.takeStart && tf < s.takeStart + s.duration) return s.from + (tf - s.takeStart);
  return null;
};
let presses = 0;
for (const a of ACTS) {
  const s = SHOTS[a.shot];
  const take = TAKES[s.take!];
  const planned = s.takeStart + a.at;
  if (a.kind === 'press') {
    const ev = take.events.find((e) => e.type === 'down' && e.label === a.note);
    if (!ev) { fail(`${a.note}: no recorded down`); continue; }
    if (ev.f !== planned) fail(`${a.note}: recorded at take f${ev.f}, planned f${planned}`);
    const F = filmOfTakeFrame(s.take!, ev.f)!;
    const act = activeAt(F)!;
    const k = camAt(s.take!, F);
    const X = (ev.x - k.x0) * k.s;
    const Y = (ev.y - k.y0) * k.s;
    if (act.dip > 0) fail(`${a.note}: press under a dip at F${F}`);
    if (X < 24 || Y < 24 || X > OUT_W - 24 || Y > OUT_H - 24) fail(`${a.note}: press at (${X.toFixed(0)},${Y.toFixed(0)}) not 24 px inside the frame at F${F}`);
    presses++;
  } else if (a.kind === 'key' || a.kind === 'type') {
    const ev = take.events.find((e) => e.type === 'key' && e.f === planned);
    if (!ev) fail(`${a.note}: no key event at take f${planned}`);
  }
}
// vertical presses
for (const a of VACTS) {
  const s = VSHOTS[a.shot];
  const take = TAKES[s.take!];
  const planned = s.takeStart + a.at;
  const ev = take.events.find((e) => e.type === 'down' && e.label === a.note);
  if (!ev) { fail(`V ${a.note}: no recorded down`); continue; }
  if (ev.f !== planned) fail(`V ${a.note}: recorded f${ev.f}, planned f${planned}`);
  const F = s.from + (ev.f - s.takeStart);
  const act = vActiveAt(F)!;
  const c = vCamAt(s.take!, F);
  const X = c.x + ev.x * c.s;
  const Y = c.y + (ev.y - c.y0) * c.s;
  if (act.dip > 0) fail(`V ${a.note}: press under a dip`);
  const inside = X >= c.x + 24 && X <= c.x + c.w - 24 && Y >= c.y + 24 && Y <= c.y + c.h - 24 && X >= 24 && Y >= 24 && X <= 1056 && Y <= 1896;
  if (!inside) fail(`V ${a.note}: touch at (${X.toFixed(0)},${Y.toFixed(0)}) not 24 px inside the visible phone at F${F}`);
  presses++;
}
info.push(`presses: ${presses} recorded on plan and visible`);

// 4. caption check ------------------------------------------------------------------------------
const M = metrics as Record<string, number[]>;
const inflate = (b: Box, p: number): Box => [b[0] - p, b[1] - p, b[2] + 2 * p, b[3] + 2 * p];
const hit = (a: Box, b: Box) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
const inkBox = (text: string, x: number, y: number, w: number, align: string | undefined, size = 56): Box => {
  const ws = M[`${size}:${text.replace(/\n/g, '\\n')}`];
  if (!ws) throw new Error('no metrics for ' + text);
  const iw = Math.max(...ws);
  const x1 = align === 'center' ? x + (w - iw) / 2 : x;
  return [x1, y, iw, 64 * ws.length + 8]; // + the 8 px entrance rise
};
let capFrames = 0;
// fully visible >= 45 frames (REVIEW P2-3): the caption fades in over CAPTION_IN and out over CAPTION_OUT
for (const c of [...CAPTIONS, ...VCAPTIONS]) {
  const full = c.to - c.from - CAPTION_IN - CAPTION_OUT;
  if (full < 45) fail(`caption "${c.text.replace('\n', ' ')}" fully visible ${full} frames (< 45)`);
  if (c.text.split(/\s+/).length > 6) fail(`caption "${c.text}" has more than 6 words`);
}
for (const c of CAPTIONS) {
  const s = SHOTS[c.shot];
  const box = inflate(inkBox(c.text, c.x, c.y, c.w, c.align, c.size), 16);
  if (c.align === 'center' && box[2] - 32 > c.w) fail(`caption "${c.text}" ink ${box[2] - 32} wider than its gap ${c.w}`);
  for (let t = c.from; t <= c.to; t++) {
    const F = s.from + t;
    const a = activeAt(F);
    if (!a) continue;
    capFrames++;
    if (a.take === 'W1') {
      // S11: the caption must clear both framed clips
      const desk: Box = [96, 186, 1260, 709];
      const phone: Box = [1438, 112 - 0, 396, 857 + 40];
      if (hit(box, desk) || hit(box, phone)) fail(`caption "${c.text}" over an S11 clip at F${F}`);
      continue;
    }
    const k = camAt(a.take, F);
    for (const [name, list] of Object.entries(protAt(a.take, a.tf))) {
      if (name === 'verses') continue; // the scroll container (full width); the visible verses card is paperFrame
      for (const b of list) {
        const sb: Box = [(b[0] - k.x0) * k.s, (b[1] - k.y0) * k.s, b[2] * k.s, b[3] * k.s];
        if (hit(box, sb)) fail(`caption "${c.text.replace('\n', ' ')}" hits ${name} at F${F} (t${t}): ${sb.map((v) => v.toFixed(0)).join(',')}`);
      }
    }
  }
}
// vertical captions sit above the framed phone; they must clear the phone rect
for (const c of VCAPTIONS) {
  const s = VSHOTS[c.shot];
  const ws = M[`56:${c.text.replace(/\n/g, '\\n')}`];
  const box = inflate([540 - Math.max(...ws) / 2, 92, Math.max(...ws), 64 * ws.length + 8], 16);
  for (let t = c.from; t <= c.to; t++) {
    const a = vActiveAt(s.from + t);
    if (!a) continue;
    const v = vCamAt(a.take, s.from + t);
    if (hit(box, [v.x, v.y, v.w, v.h])) fail(`V caption "${c.text}" over the phone at F${s.from + t}`);
    capFrames++;
  }
}
info.push(`captions: ${capFrames} caption frames checked against live boxes`);

// 5. key-state holds, MEASURED on the recorded pictures ----------------------------------------
// src/takeDiff.json (scripts/take-diff.py) holds, per take frame, how many pixels of the real clip
// (1/8 scale, gray) moved by more than 10 from the frame before. The pointer is not in the clips, so
// this is the app's own picture. A "change" is a frame with >= STATE_T moved pixels (hovers, the
// session timer and carets stay below it); changes less than 4 frames apart are one change.
// A key state is visible from the first frame of the change that shows it to the first frame of the
// next change, or to the end of its run on screen (a cut or the start of a dip), whichever is first.
// Every key state must be visible >= 30 frames (REVIEW P1: this replaces the plan-based check).
const STATE_T = 150;
const SETTLED = 24;
const DIFF = takeDiff as Record<string, number[]>;
type Run = { a: number; b: number };
const changesOf = new Map<TakeId, Run[]>();
const changes = (take: TakeId): Run[] => {
  if (changesOf.has(take)) return changesOf.get(take)!;
  const d = DIFF[take];
  if (!d) throw new Error(`no takeDiff for ${take}: run python3 scripts/take-diff.py`);
  if (Math.abs(d.length - TAKES[take].frames) > 1) fail(`takeDiff ${take}: ${d.length} frames, clip track has ${TAKES[take].frames} (stale; re-run take-diff.py)`);
  const out: Run[] = [];
  for (let f = 1; f < d.length; f++) {
    if (d[f] < STATE_T) continue;
    const last = out[out.length - 1];
    if (last && f - last.b <= 3) last.b = f; else out.push({ a: f, b: f });
  }
  changesOf.set(take, out);
  return out;
};
type SL = { id: string; take: TakeId | null; takeStart: number; duration: number; dip?: boolean; from: number };
/** Last take frame on screen in the contiguous run (no dip, same take) that holds take frame tf. */
const runEnd = (list: SL[], take: TakeId, tf: number) => {
  let i = list.findIndex((s) => s.take === take && tf >= s.takeStart && tf < s.takeStart + s.duration);
  if (i < 0) return null;
  while (list[i + 1] && list[i + 1].take === take && !list[i + 1].dip && list[i + 1].takeStart === list[i].takeStart + list[i].duration) i++;
  return list[i].takeStart + list[i].duration;
};
type HoldDef = { name: string; film: 'm' | 'v'; take: TakeId; from: number; kind: 'change' | 'shown'; to?: number };
const HOLD_DEFS: HoldDef[] = [];
const recorded = (take: TakeId, note: string, planned: number) => TAKES[take].events.find((e) => e.type === 'down' && e.label === note)?.f ?? planned;
// state shown by a press/key/hover: starts at the first change within 24 frames of the event
const byAct = (film: 'm' | 'v', note: string, name: string) => {
  const a = film === 'm' ? ACTS.find((x) => x.note === note) : VACTS.find((x) => x.note === note);
  if (!a) throw new Error('no act ' + note);
  const s = film === 'm' ? SHOTS[a.shot as keyof typeof SHOTS] : VSHOTS[a.shot as keyof typeof VSHOTS];
  const planned = s.takeStart + a.at + (a.kind === 'type' ? (a.text.length - 1) * a.gap : 0);
  // a hover shows its state when the pointer enters the target (during the approach; the last change
  // up to 6 frames after arrival, since the path may cross a neighbouring cell first); typing shows its
  // final result with the last change from the first letter to 24 frames after the last one
  if (a.kind === 'hover') HOLD_DEFS.push({ name, film, take: s.take!, from: planned - a.approach, to: planned + 6, kind: 'change' });
  else if (a.kind === 'type') HOLD_DEFS.push({ name, film, take: s.take!, from: s.takeStart + a.at, to: planned + 24, kind: 'change' });
  else HOLD_DEFS.push({ name, film, take: s.take!, from: a.kind === 'press' ? recorded(s.take!, a.note, planned) : planned, kind: 'change' });
};
// state already on screen when a shot starts (first fully visible frame)
const byShot = (film: 'm' | 'v', id: string, name: string, t = 0) => {
  const s = film === 'm' ? SHOTS[id as keyof typeof SHOTS] : VSHOTS[id as keyof typeof VSHOTS];
  HOLD_DEFS.push({ name, film, take: s.take!, from: s.takeStart + (s.dip ? 10 : 0) + t, kind: 'shown' });
};
byShot('m', 's1', 'S1 page 282');
byShot('m', 'before', 'S1b streak 5 days');
byAct('m', "today's cell: 14 Mar · No activity", 'S1b tip: No activity');
byAct('m', 'start sheet opens', 'S2 start sheet');
byAct('m', 'Start', 'S2 session live');
byAct('m', 'tap: Marked', 'S3 Marked ×1');
byAct('m', 'tap: Marked ×2', 'S3 Marked ×2');
byAct('m', 'tap: Marked ×3', 'S3 Marked ×3');
byAct('m', 'long-press: range anchor', 'S3 range hint');
byAct('m', 'range end: Marked 4 words', 'S3 Marked 4 words');
byAct('m', 'Undo', 'S3 after Undo');
byAct('m', 'Finish: summary', 'S4 summary');
byAct('m', 'typing', "S5 palette: Ali 'Imran");
byAct('m', 'jump to p. 50', 'S5 page 50 marks');
byAct('m', 'verses layout', 'S6 verse list');
byAct('m', 'word popover', 'S6 word popover');
byAct('m', 'ayah inspector', 'S6 ayah inspector');
byAct('m', 'settings inspector', 'S7 settings');
byAct('m', 'Tajweed', 'S7 Tajweed');
byAct('m', 'Dark', 'S7 Dark');
byAct('m', 'IndoPak', 'S7 IndoPak');
byAct('m', 'Progress tab', 'S8 streak 6 days');
byAct('m', "today's cell: 1 session", 'S8 tip: 1 session');
byAct('m', 'Mistakes tab', 'S9 Mistakes list');
byAct('m', 'page map', 'S9 page map');
byAct('m', 'map off', 'S10 list again');
byAct('m', 'Recurring chip', 'S10 Recurring list');
byAct('m', 'jump to the word', 'S10 word after jump');
byShot('m', 's11', 'S11 desktop clip');
byShot('v', 'v1', 'V1 page 282');
byShot('v', 'vb', 'V1b streak 5 days');
byAct('v', 'start sheet', 'V2 start sheet');
byAct('v', 'Start', 'V2 session live');
byAct('v', 'tap ×1', 'V3 Marked ×1');
byAct('v', 'tap ×2', 'V3 Marked ×2');
byAct('v', 'tap ×3', 'V3 Marked ×3');
byAct('v', 'long-press', 'V3 range hint');
byAct('v', 'range end', 'V3 Marked 4 words');
byAct('v', 'Undo', 'V3 after Undo');
byAct('v', 'Finish', 'V4 summary');
byAct('v', 'Progress tab', 'V5 streak 6 days');
byAct('v', 'Mistakes tab', 'V6 Mistakes list');
byAct('v', 'Map', 'V6 page map');
byAct('v', 'Map off', 'V7 list again');
byAct('v', 'jump', 'V7 word after jump');
const holdRows: { name: string; film: string; F0: number; F1: number; E1: number; n: number }[] = [];
for (const h of HOLD_DEFS) {
  const list = (h.film === 'm' ? SHOT_LIST : VSHOT_LIST) as unknown as SL[];
  const ch = changes(h.take);
  let start = h.from;
  let after = h.from;
  if (h.kind === 'change') {
    const c = h.to !== undefined ? ch.filter((r) => r.a >= h.from && r.a <= h.to!).pop() : ch.find((r) => r.a >= h.from && r.a <= h.from + 24);
    if (!c) { fail(`hold "${h.name}": no visible change within 24 frames of its event (take ${h.take} f${h.from})`); continue; }
    start = c.a;
    after = c.b;
  }
  const next = ch.find((r) => r.a > after);
  const end = Math.min(next ? next.a : Infinity, runEnd(list, h.take, start) ?? -1);
  const n = end - start;
  const shot = list.find((s) => s.take === h.take && start >= s.takeStart && start < s.takeStart + s.duration)!;
  const F0 = shot.from + (start - shot.takeStart);
  // and settled: after its entrance animation ends, the state must still be on screen >= SETTLED frames
  const settled = end - after - 1;
  holdRows.push({ name: h.name, film: h.film, F0, F1: F0 + n, E1: F0 + (after - start), n });
  if (n < 30) fail(`hold "${h.name}" visible ${n} frames (< 30), ${h.film}${F0} to ${h.film}${F0 + n}`);
  if (settled < SETTLED) fail(`hold "${h.name}" settled only ${settled} frames (< ${SETTLED}) after its ${after - start + 1}-frame entrance`);
  info.push(`hold ${n.toString().padStart(3)} f (settled ${settled.toString().padStart(3)})  ${h.film}${F0}-${F0 + n}  ${h.name}`);
}
// composites (not a single take): S11 both clips still, and the titles (fade-in done to the end)
const COMPOSITE: [string, number, number][] = [
  ['S11 both clips in, still', SHOTS.s11.from + 40, SHOTS.s11.from + SHOTS.s11.duration],
  ['S12 title', SHOTS.s12.from + TITLE_IN + 20, TOTAL],
  ['V8 title', VSHOTS.v8.from + TITLE_IN + 20, VTOTAL],
];
for (const [name, a, b] of COMPOSITE) {
  if (b - a < 30) fail(`hold "${name}" is ${b - a} frames (< 30)`);
  info.push(`hold ${(b - a).toString().padStart(3)} f  ${a}-${b}  ${name}`);
}
// every other change on screen less than 30 frames before the next one (transitional states, listed)
for (const [film, list] of [['m', SHOT_LIST], ['v', VSHOT_LIST]] as const) {
  const short: string[] = [];
  for (const s of list as unknown as SL[]) {
    if (!s.take) continue;
    const ch = changes(s.take);
    for (let i = 0; i < ch.length; i++) {
      const c = ch[i];
      if (c.a < s.takeStart || c.a >= s.takeStart + s.duration) continue;
      const nx = ch[i + 1];
      const end = Math.min(nx ? nx.a : Infinity, runEnd(list as unknown as SL[], s.take, c.a)!);
      const F = s.from + c.a - s.takeStart;
      if (end - c.a < 30 && !holdRows.some((r) => r.film === film && r.F0 === F)) short.push(`${film}${F}:${end - c.a}`);
    }
  }
  info.push(`transitional changes < 30 f (${film}, not key states): ${short.join(' ') || 'none'}`);
}
fs.mkdirSync('.cache', { recursive: true });
fs.writeFileSync('.cache/holds.json', JSON.stringify(holdRows, null, 1));

// 5b. minimum text size (DESIGN §8 note 3, §16): css px x camera scale >= 32 through each hold that
// depends on that text. css sizes: measured with getComputedStyle on the capture build (marked m) or
// from DESIGN §8 (marked d).
const MIN_TEXT: [string, keyof typeof SHOTS, number, number, number][] = [
  ['S1b streak label "Current streak" (15 m)', 'before', 10, 44, 15],
  ['S1b tip bubble (13 m)', 'before', 62, 124, 13],
  ['S2 sheet body (17 d)', 's2', 48, 66, 17],
  ['S3 status capsule (15 d)', 's3', 24, 312, 15],
  ['S4 summary rows (15 d)', 's4', 50, 72, 15],
  ['S5 palette input (17 d)', 's5', 20, 94, 17],
  ['S6 translation (17 m), pushed hold', 's6', 106, 150, 17],
  ['S6 inspector body (16 m)', 's6', 170, 208, 16],
  ['S7 segment labels (15 m)', 's7', 52, 186, 15],
  ['S8 streak label (15 m)', 's8', 36, 68, 15],
  ['S8 tip bubble (13 m)', 's8', 86, 148, 13],
  ['S10 row titles (17 d)', 's10', 40, 82, 17],
];
for (const [name, id, t0, t1, css] of MIN_TEXT) {
  let min = Infinity;
  for (let t = t0; t < t1; t++) { const F = SHOTS[id].from + t; const a = activeAt(F); if (!a || a.take === 'W1') continue; min = Math.min(min, camAt(a.take, F).s * css); }
  if (min < 32) fail(`min text: ${name} is ${min.toFixed(1)} px (< 32)`);
  info.push(`text ${min.toFixed(1).padStart(5)} px  ${name}`);
}

// 6. ring never rests --------------------------------------------------------------------------
for (const take of Object.keys(TAKES) as TakeId[]) {
  const st = ringStates(take);
  const t = TAKES[take];
  const downs = t.events.filter((e) => e.type === 'down').map((e) => ({ d: e.f, u: t.events.find((u) => u.type === 'up' && u.f > e.f)?.f ?? e.f + 3 }));
  let lastMove = -1000;
  for (let f = 0; f < st.length; f++) {
    if (f > 0 && !t.touch && (t.track[f][0] !== t.track[f - 1][0] || t.track[f][1] !== t.track[f - 1][1])) lastMove = f;
    if (st[f].op <= 0.001) continue;
    const pressActive = downs.some((p) => f >= p.d - 4 && f <= (p.u - p.d >= 10 ? p.u : p.d) + 10);
    if (!pressActive && f - lastMove > 10) fail(`${take} f${f}: ring visible ${f - lastMove} frames after the last move`);
  }
}
info.push('ring: never visible more than 10 frames after a press or the last move');

// 7. SFX within 3 frames of their events ---------------------------------------------------------
for (const [list, acts, shots, tag] of [[SFX, ACTS, SHOTS, ''], [VSFX, VACTS, VSHOTS, 'V ']] as const) {
  for (const a of acts as readonly { shot: string; at: number; sfx?: string; note: string; kind: string }[]) {
    if (!a.sfx) continue;
    const planned = (shots as Record<string, { from: number }>)[a.shot].from + a.at;
    const cue = (list as readonly { at: number; note: string }[]).find((c) => c.note === a.note || c.note.startsWith(a.note + ' '));
    if (!cue) { fail(`${tag}sfx for ${a.note} missing`); continue; }
    if (Math.abs(cue.at - planned) > 3) fail(`${tag}sfx ${a.note} at F${cue.at}, event F${planned}`);
  }
}
for (const c of [...SFX, ...VSFX]) if (c.volume > 0.35) fail(`sfx ${c.note} volume ${c.volume} above 0.35`);
info.push(`sfx: ${SFX.length} + ${VSFX.length} cues on their events (recorded frames)`);

// 8. film-frame map for scripts/measure-holds.py (verifies the holds on the RENDERED mp4s):
// per film frame, is the camera still (same K or VCam as the frame before, no dip, a take on screen),
// and which output rects to ignore (the pointer ring and ripple, the captions).
{
  const ringRect = (st: ReturnType<typeof ringAt>, toScreen: (x: number, y: number) => [number, number], s: number): Box | null => {
    if (!st || (st.op <= 0.001 && !(st.ripple && st.ripple.op > 0.001))) return null;
    const [x, y] = toScreen(st.x, st.y);
    const r = 60; // RIPPLE_TO / 2 + stroke + margin, in output px
    void s;
    return [x - r, y - r, 2 * r, 2 * r];
  };
  const mOut: { still: number[]; masks: Box[][] } = { still: [], masks: [] };
  let prevK = '';
  for (let F = 0; F < TOTAL; F++) {
    const a = activeAt(F);
    const masks: Box[] = [];
    let still = 0;
    if (a && a.take !== 'W1' && a.dip === 0) {
      const k = camAt(a.take, F);
      const key = `${a.take}:${k.s.toFixed(5)},${k.x0.toFixed(3)},${k.y0.toFixed(3)}`;
      still = key === prevK ? 1 : 0;
      prevK = key;
      const rr = ringRect(ringAt(a.take, a.tf), (x, y) => [(x - k.x0) * k.s, (y - k.y0) * k.s], k.s);
      if (rr) masks.push(rr);
    } else prevK = '';
    for (const c of CAPTIONS) {
      const f0 = SHOTS[c.shot].from + c.from;
      if (F >= f0 - 1 && F <= SHOTS[c.shot].from + c.to + 1) masks.push(inflate(inkBox(c.text, c.x, c.y, c.w, c.align, c.size), 24));
    }
    mOut.still.push(still);
    mOut.masks.push(masks);
  }
  const vOut: { still: number[]; masks: Box[][] } = { still: [], masks: [] };
  prevK = '';
  for (let F = 0; F < VTOTAL; F++) {
    const a = vActiveAt(F);
    const masks: Box[] = [];
    let still = 0;
    if (a && a.dip === 0) {
      const c = vCamAt(a.take, F);
      const key = `${a.take}:` + Object.values(c).map((v) => v.toFixed(3)).join(',');
      still = key === prevK ? 1 : 0;
      prevK = key;
      const rr = ringRect(ringAt(a.take, a.tf), (x, y) => [c.x + x * c.s, c.y + (y - c.y0) * c.s], c.s);
      if (rr) masks.push(rr);
    } else prevK = '';
    for (const cp of VCAPTIONS) {
      const f0 = VSHOTS[cp.shot].from + cp.from;
      const ws = M[`56:${cp.text.replace(/\n/g, '\\n')}`];
      if (F >= f0 - 1 && F <= VSHOTS[cp.shot].from + cp.to + 1) masks.push(inflate([540 - Math.max(...ws) / 2, 92, Math.max(...ws), 64 * ws.length + 8], 24));
    }
    vOut.still.push(still);
    vOut.masks.push(masks);
  }
  fs.writeFileSync('.cache/film-m.json', JSON.stringify(mOut));
  fs.writeFileSync('.cache/film-v.json', JSON.stringify(vOut));
}

info.push(`main ${TOTAL} f (${(TOTAL / 30).toFixed(2)} s), vertical ${VTOTAL} f (${(VTOTAL / 30).toFixed(2)} s)`);
for (const l of info) console.log(l);
console.log('takes:', (Object.keys(TAKES) as TakeId[]).map((k) => `${k}${TAKES[k].proxy ? '(proxy)' : ''}`).join(' '));
if (fails.length) { console.log(`\nFAIL (${fails.length})`); for (const f of fails) console.log(' - ' + f); process.exit(1); }
console.log('\nPASS');
