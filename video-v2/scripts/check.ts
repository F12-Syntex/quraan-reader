// Build-time asserts for the v2 film (DESIGN §6, §8 note 7, §13, §16, and the lead's decisions).
//   ../node_modules/.bin/tsx scripts/check.ts      (exit 1 on any failure)
// 1 camera limits on every frame   2 every press visible (24 px inside, no dip)   3 recorded = planned
// 4 caption check against the live protected boxes   5 key-state holds >= 30 frames
// 6 ring never rests (gone within 10 frames of the last press or move)   7 SFX within 3 frames of events
import metrics from '../src/captionMetrics.json';
import { activeAt, camAt, maxScale, OUT_H, OUT_W, vActiveAt, vCamAt } from '../src/cams';
import { SFX, VSFX } from '../src/sfx';
import { protAt, ringStates, TAKES, type Box } from '../src/takes';
import { CAPTION_IN, CAPTIONS, SHOT_LIST, SHOTS, TOTAL, VCAPTIONS, VSHOT_LIST, VSHOTS, VTOTAL, ACTS, VACTS, type TakeId } from '../src/timeline';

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

// 5. key-state holds ----------------------------------------------------------------------------
// Each state is visible from (appears) to (the next press that changes it, or the cut). >= 30 frames.
const pressAt = (note: string) => { const a = ACTS.find((x) => x.note === note)!; return SHOTS[a.shot].from + a.at; };
const endOf = (id: keyof typeof SHOTS) => SHOTS[id].from + SHOTS[id].duration;
const HOLDS: [string, number, number][] = [
  ['S1 page 282 at rest', SHOTS.s1.from + 115, endOf('s1')],
  ['before: streak 5 days', SHOTS.before.from + 10, SHOTS.before.from + 42],
  ['before: tip No activity (camera still)', SHOTS.before.from + 62, endOf('before')],
  ['S2 start sheet', pressAt('start sheet opens') + 6, pressAt('Start')],
  ['S3 Marked x3', pressAt('tap: Marked ×3') + 4, pressAt('long-press: range anchor')],
  ['S3 range hint', pressAt('long-press: range anchor') + 16, pressAt('range end: Marked 4 words')],
  ['S3 Marked 4 words', pressAt('range end: Marked 4 words') + 4, pressAt('Undo')],
  ['S3 after Undo', pressAt('Undo') + 4, endOf('s3')],
  ['S4 summary', pressAt('Finish: summary') + 8, pressAt('Done')],
  ['S5 palette: Ali \'Imran only result', SHOTS.s5.from + 44 + 2, pressAt('jump to p. 50')],
  ['S5 page 50 marks', pressAt('jump to p. 50') + 4, endOf('s5')],
  ['S6 verse list', pressAt('verses layout') + 4, pressAt('word popover')],
  ['S6 word popover', pressAt('word popover') + 4, pressAt('ayah inspector')],
  ['S6 ayah inspector', pressAt('ayah inspector') + 10, endOf('s6')],
  ['S7 Tajweed', pressAt('Tajweed') + 4, pressAt('Dark')],
  ['S7 Dark', pressAt('Dark') + 4, pressAt('IndoPak')],
  ['S7 IndoPak', pressAt('IndoPak') + 4, endOf('s7')],
  ['S8 streak 6 days', SHOTS.s8.from + 42, SHOTS.s8.from + 72],
  ['S8 tip 1 session (camera still)', SHOTS.s8.from + 92, endOf('s8')],
  ['S9 map (camera still) + S10 lead', SHOTS.s9.from + 56, pressAt('map off')],
  ['S10 Recurring list', pressAt('Recurring chip') + 4, pressAt('jump to the word')],
  ['S10 word after jump', pressAt('jump to the word') + 4, endOf('s10')],
  ['S11 both, still', SHOTS.s11.from + 40, endOf('s11')],
  ['S12 title', SHOTS.s12.from + 28, endOf('s12')],
];
// vertical cut
const vPressAt = (note: string) => { const a = VACTS.find((x) => x.note === note)!; return VSHOTS[a.shot].from + a.at; };
const vEndOf = (id: keyof typeof VSHOTS) => VSHOTS[id].from + VSHOTS[id].duration;
HOLDS.push(
  ['V1 page 282 framed, still', VSHOTS.v1.from, VSHOTS.v1.from + 55],
  ['V1b streak 5 days', VSHOTS.vb.from + 10, vEndOf('vb')],
  ['V2 start sheet', vPressAt('start sheet') + 6, vPressAt('Start')],
  ['V3 Marked x3', vPressAt('tap ×3') + 4, vPressAt('long-press')],
  ['V3 range hint', vPressAt('long-press') + 16, vPressAt('range end')],
  ['V3 Marked 4 words', vPressAt('range end') + 4, vPressAt('Undo')],
  ['V3 after Undo', vPressAt('Undo') + 4, vEndOf('v3')],
  ['V4 summary', vPressAt('Finish') + 8, vPressAt('Done')],
  ['V5 streak 6 days (camera still)', VSHOTS.v5.from + 40, vEndOf('v5')],
  ['V6 map (camera still)', VSHOTS.v6.from + 58, vPressAt('Map off')],
  ['V7 word after jump (camera still)', VSHOTS.v7.from + 64, vEndOf('v7')],
  ['V8 title', VSHOTS.v8.from + 28, vEndOf('v8')],
);
for (const [name, a, b] of HOLDS) {
  const n = b - a;
  if (n < 30) fail(`hold "${name}" is ${n} frames (< 30)`);
  info.push(`hold ${n.toString().padStart(3)} f  ${name}`);
}

// 5b. minimum text size (DESIGN §8 note 3, §16): css px x camera scale >= 32 through each hold that
// depends on that text. css sizes: measured with getComputedStyle on the capture build (marked m) or
// from DESIGN §8 (marked d).
const MIN_TEXT: [string, keyof typeof SHOTS, number, number, number][] = [
  ['S1b streak label "Current streak" (15 m)', 'before', 10, 42, 15],
  ['S1b tip bubble (13 m)', 'before', 62, 94, 13],
  ['S2 sheet body (17 d)', 's2', 54, 84, 17],
  ['S3 status capsule (15 d)', 's3', 24, 290, 15],
  ['S4 summary rows (15 d)', 's4', 58, 88, 15],
  ['S5 palette input (17 d)', 's5', 14, 84, 17],
  ['S6 translation (17 m), pushed hold', 's6', 122, 166, 17],
  ['S6 inspector body (16 m)', 's6', 194, 220, 16],
  ['S7 segment labels (15 m)', 's7', 52, 180, 15],
  ['S8 streak label (15 m)', 's8', 42, 72, 15],
  ['S8 tip bubble (13 m)', 's8', 92, 125, 13],
  ['S10 row titles (17 d)', 's10', 40, 84, 17],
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

info.push(`main ${TOTAL} f (${(TOTAL / 30).toFixed(2)} s), vertical ${VTOTAL} f (${(VTOTAL / 30).toFixed(2)} s)`);
for (const l of info) console.log(l);
console.log('takes:', (Object.keys(TAKES) as TakeId[]).map((k) => `${k}${TAKES[k].proxy ? '(proxy)' : ''}`).join(' '));
if (fails.length) { console.log(`\nFAIL (${fails.length})`); for (const f of fails) console.log(' - ' + f); process.exit(1); }
console.log('\nPASS');
