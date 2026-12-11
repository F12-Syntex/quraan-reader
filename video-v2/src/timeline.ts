// The film's one timing table (DESIGN.md §8, §10, §11 as amended by the lead's decisions).
// Imported by the take scripts (capture/takes.mts, node type stripping) and by Remotion.
// No imports here, so both runtimes can load it. Every frame number in the film derives from it:
// takes are shot to these press frames, and the SFX, captions and dips are computed from them.

export const FPS = 30;

// ---------------------------------------------------------------------------------------------
// Main film 16:9
// ---------------------------------------------------------------------------------------------

export type ShotId = 's1' | 'before' | 's2' | 's3' | 's4' | 's5' | 's6' | 's7' | 's8' | 's9' | 's10' | 's11' | 's12';
export type TakeId = 'C0' | 'C1' | 'C2' | 'C3' | 'C4' | 'S1' | 'W1' | 'P0' | 'P1' | 'P2' | 'P3' | 'P4';

type ShotDef = {
  id: ShotId;
  label: string;
  duration: number;
  /** Take on screen, and the take frame shown at shot frame 0 (takes are never retimed). */
  take: TakeId | null;
  takeStart: number;
  /** The cut into this shot dips to canvas over t0-10 (t0-5 = outgoing take's handles). */
  dip?: boolean;
};

const MAIN: ShotDef[] = [
  { id: 's1', label: 'S1 Mushaf', duration: 130, take: 'C1', takeStart: 0 },
  { id: 'before', label: 'S1b Progress, before', duration: 124, take: 'C0', takeStart: 0, dip: true },
  { id: 's2', label: 'S2 Start', duration: 87, take: 'C1', takeStart: 130, dip: true },
  { id: 's3', label: 'S3 Core loop', duration: 312, take: 'C1', takeStart: 217 },
  { id: 's4', label: 'S4 Finish', duration: 86, take: 'C2', takeStart: 0, dip: true },
  { id: 's5', label: 'S5 Remember', duration: 166, take: 'C2', takeStart: 86 },
  { id: 's6', label: 'S6 Verses', duration: 208, take: 'C2', takeStart: 252 },
  { id: 's7', label: 'S7 Scripts', duration: 222, take: 'S1', takeStart: 0, dip: true },
  { id: 's8', label: 'S8 Progress, after', duration: 148, take: 'C3', takeStart: 0, dip: true },
  { id: 's9', label: 'S9 Map', duration: 112, take: 'C4', takeStart: 0, dip: true },
  { id: 's10', label: 'S10 Jump', duration: 180, take: 'C4', takeStart: 112 },
  { id: 's11', label: 'S11 Both', duration: 85, take: 'W1', takeStart: 0, dip: true },
  { id: 's12', label: 'S12 Title', duration: 64, take: null, takeStart: 0 },
];

export type Shot = ShotDef & { from: number };
const accumulate = (defs: ShotDef[]): Shot[] => {
  let f = 0;
  return defs.map((d) => {
    const s = { ...d, from: f };
    f += d.duration;
    return s;
  });
};
export const SHOT_LIST: Shot[] = accumulate(MAIN);
export const SHOTS = Object.fromEntries(SHOT_LIST.map((s) => [s.id, s])) as Record<ShotId, Shot>;
export const TOTAL = SHOT_LIST.reduce((a, s) => a + s.duration, 0);
export const DIP_HALF = 5; // 5 frames to canvas, 5 back

/** Take frame at a shot-relative frame (the inverse is how press frames are planned). */
export const takeFrame = (shot: ShotId, t: number) => SHOTS[shot].takeStart + t;

// ---------------------------------------------------------------------------------------------
// Presses and keys, in shot-relative frames. "at" = the frame the press goes down (DESIGN §10).
// The take scripts read these; the SFX and the pointer ring are then derived from the recorded
// events of each take and asserted equal to these.
// ---------------------------------------------------------------------------------------------

export type Act =
  | { kind: 'press'; shot: ShotId; at: number; sel: string; approach: number; hold?: number; sfx?: SfxName; note: string }
  | { kind: 'key'; shot: ShotId; at: number; key: string; sfx?: SfxName; note: string }
  | { kind: 'type'; shot: ShotId; at: number; text: string; gap: number; sfx?: SfxName; note: string }
  | { kind: 'hover'; shot: ShotId; at: number; sel: string; approach: number; note: string }
  | { kind: 'wheel'; shot: ShotId; at: number; dy: number; frames: number; note: string };

export type SfxName =
  | 'switch-tap'
  | 'switch-light'
  | 'switch-click-quick'
  | 'paper-move-quick'
  | 'paper-page-turn'
  | 'pencil-write-short-gain'
  | 'keyboard';

export const W = (k: string) => `main [data-word-key="${k}"]`;
export const TAB = (id: 'progress' | 'mistakes' | '') => `nav[aria-label="Main"] a[href="/${id}"]`;
export const TODAY = '[data-day="2026-03-14"]';

export const ACTS: Act[] = [
  // before (C0): Progress before the session. Hover only, no press.
  { kind: 'hover', shot: 'before', at: 54, sel: TODAY, approach: 30, note: "today's cell: 14 Mar · No activity" },
  // S2 (C1)
  { kind: 'press', shot: 's2', at: 18, sel: 'button[aria-label^="Start a recitation of a surah"]', approach: 18, sfx: 'paper-move-quick', note: 'start sheet opens' },
  { kind: 'press', shot: 's2', at: 66, sel: '[data-start-session-dialog] button:text-is("Start")', approach: 18, sfx: 'switch-tap', note: 'Start' },
  // S3 (C1)
  { kind: 'press', shot: 's3', at: 48, sel: W('17:5:6'), approach: 18, sfx: 'switch-tap', note: 'tap: Marked' },
  { kind: 'press', shot: 's3', at: 88, sel: W('17:5:6'), approach: 0, sfx: 'switch-tap', note: 'tap: Marked ×2' },
  { kind: 'press', shot: 's3', at: 128, sel: W('17:5:6'), approach: 0, sfx: 'switch-tap', note: 'tap: Marked ×3' },
  { kind: 'press', shot: 's3', at: 172, sel: W('17:7:2'), approach: 18, hold: 16, sfx: 'switch-light', note: 'long-press: range anchor' },
  { kind: 'press', shot: 's3', at: 224, sel: W('17:7:5'), approach: 16, sfx: 'pencil-write-short-gain', note: 'range end: Marked 4 words' },
  { kind: 'press', shot: 's3', at: 278, sel: '[data-status-line] [data-status-capsule] button', approach: 14, sfx: 'switch-click-quick', note: 'Undo' },
  // S4-S6 (C2)
  { kind: 'press', shot: 's4', at: 22, sel: 'role=button[name="Finish"]', approach: 18, sfx: 'paper-move-quick', note: 'Finish: summary' },
  { kind: 'press', shot: 's4', at: 72, sel: 'role=button[name="Done"]', approach: 12, sfx: 'switch-tap', note: 'Done' },
  { kind: 'key', shot: 's5', at: 20, key: 'Control+k', sfx: 'keyboard', note: 'palette' },
  { kind: 'type', shot: 's5', at: 40, text: 'imran', gap: 5, sfx: 'keyboard', note: 'typing' },
  { kind: 'key', shot: 's5', at: 94, key: 'Enter', sfx: 'paper-page-turn', note: 'jump to p. 50' },
  { kind: 'press', shot: 's6', at: 14, sel: '[data-icon-toggle] [data-option="verses"]', approach: 16, sfx: 'switch-click-quick', note: 'verses layout' },
  { kind: 'press', shot: 's6', at: 110, sel: W('3:2:2'), approach: 20, sfx: 'switch-tap', note: 'word popover' },
  { kind: 'press', shot: 's6', at: 150, sel: '[data-word-popover] button:has-text("Meaning of verse")', approach: 10, sfx: 'paper-move-quick', note: 'ayah inspector' },
  // S7 (S1)
  { kind: 'press', shot: 's7', at: 22, sel: 'role=button[name="Reading settings"]', approach: 16, sfx: 'paper-move-quick', note: 'settings inspector' },
  { kind: 'press', shot: 's7', at: 68, sel: '[data-setting="script"] [data-option="tajweed"]', approach: 16, sfx: 'switch-click-quick', note: 'Tajweed' },
  { kind: 'wheel', shot: 's7', at: 104, dy: 600, frames: 12, note: 'scroll inspector' },
  { kind: 'press', shot: 's7', at: 126, sel: '[data-setting="theme"] [data-option="dark"]', approach: 10, sfx: 'switch-click-quick', note: 'Dark' },
  { kind: 'wheel', shot: 's7', at: 162, dy: -600, frames: 12, note: 'scroll back' },
  { kind: 'press', shot: 's7', at: 186, sel: '[data-setting="script"] [data-option="indopak"]', approach: 12, sfx: 'switch-click-quick', note: 'IndoPak' },
  // S8 (C3)
  { kind: 'press', shot: 's8', at: 14, sel: TAB('progress'), approach: 12, sfx: 'switch-tap', note: 'Progress tab' },
  { kind: 'hover', shot: 's8', at: 76, sel: TODAY, approach: 24, note: "today's cell: 1 session" },
  // S9-S10 (C4)
  { kind: 'press', shot: 's9', at: 12, sel: TAB('mistakes'), approach: 10, sfx: 'switch-tap', note: 'Mistakes tab' },
  { kind: 'press', shot: 's9', at: 46, sel: 'role=button[name="Map"]', approach: 12, sfx: 'switch-click-quick', note: 'page map' },
  { kind: 'press', shot: 's10', at: 14, sel: 'role=button[name="Map"]', approach: 10, sfx: 'switch-click-quick', note: 'map off' },
  { kind: 'press', shot: 's10', at: 48, sel: '[data-chip="recurring"]', approach: 14, sfx: 'switch-click-quick', note: 'Recurring chip' },
  { kind: 'press', shot: 's10', at: 108, sel: '[data-mistake-row]', approach: 14, sfx: 'paper-page-turn', note: 'jump to the word' },
];

// S11's phone clip (take P4) runs untouched: the review found its one touch unreadable at that size.

// ---------------------------------------------------------------------------------------------
// Camera K(s, x0, y0) keys in shot-relative frames (DESIGN §6). `fit` keys are resolved from the
// take's recorded boxes at build time (src/cams.ts).
// ---------------------------------------------------------------------------------------------

export type K = { s: number; x0: number; y0: number };
export type CamKey = { shot: ShotId; t: number; k: K | { fit: string[]; pad: number; maxS: number; dx?: number } | { word: true } };

export const C_FIT: K = { s: 1.5, x0: 0, y0: 0 };
export const S_FIT: K = { s: 1920 / 1100, x0: 0, y0: 0 };
/** One framing for both Progress visits, so only the streak and today's cell change. */
export const PROG_WIDE: K = { s: 2.15, x0: 150, y0: 110 }; // streak label 15 css -> 32.3 px (min text)
export const PROG_TIP: K = { s: 2.5, x0: 512, y0: 280 }; // heatmap card ends at output x 1520: captions sit right of it
/** S9 page map: the map and its button, with the right margin (output x >= 1535) free for the caption. */
export const MAP_K: K = { s: 2.41, x0: 483, y0: 102 };

export const CAM_KEYS: CamKey[] = [
  { shot: 's1', t: 0, k: { s: 3.0, x0: 320, y0: 70 } },
  { shot: 's1', t: 20, k: { s: 3.0, x0: 320, y0: 70 } },
  { shot: 's1', t: 105, k: C_FIT },
  { shot: 'before', t: 0, k: PROG_WIDE },
  { shot: 'before', t: 44, k: PROG_WIDE },
  { shot: 'before', t: 62, k: PROG_TIP },
  { shot: 's2', t: 0, k: C_FIT },
  { shot: 's2', t: 18, k: C_FIT },
  { shot: 's2', t: 48, k: { s: 1.95, x0: 147, y0: 83 } },
  { shot: 's2', t: 70, k: { s: 1.95, x0: 147, y0: 83 } },
  { shot: 's3', t: 24, k: { s: 2.4, x0: 112, y0: 270 } },
  { shot: 's4', t: 0, k: { s: 1.75, x0: 182, y0: 102 } },
  { shot: 's4', t: 22, k: { s: 1.75, x0: 182, y0: 102 } },
  { shot: 's4', t: 50, k: { s: 2.2, x0: 203, y0: 68 } },
  { shot: 's4', t: 86, k: { s: 2.2, x0: 203, y0: 68 } },
  { shot: 's5', t: 20, k: { s: 2.0, x0: 160, y0: 0 } },
  { shot: 's5', t: 94, k: { s: 2.0, x0: 160, y0: 0 } },
  { shot: 's5', t: 124, k: { s: 1.8, x0: 0, y0: 74 } },
  { shot: 's5', t: 166, k: { s: 1.84, x0: 0, y0: 80 } },
  { shot: 's6', t: 12, k: { s: 1.7, x0: 150, y0: 0 } },
  { shot: 's6', t: 84, k: { s: 1.7, x0: 150, y0: 0 } },
  // the "with meanings" hold: s 2.15 keeps both lines of 3:2's English in frame (REVIEW P2-4)
  { shot: 's6', t: 106, k: { s: 2.15, x0: 192, y0: 70 } },
  { shot: 's6', t: 150, k: { s: 2.15, x0: 192, y0: 70 } },
  // the inspector slides in over 22 frames (t153-175); it is then held still to t208
  { shot: 's6', t: 170, k: { s: 2.1, x0: 365, y0: 60 } },
  { shot: 's7', t: 0, k: S_FIT },
  { shot: 's7', t: 22, k: S_FIT },
  { shot: 's7', t: 52, k: { s: 2.14, x0: 180, y0: 66 } },
  { shot: 's7', t: 186, k: { s: 2.14, x0: 180, y0: 66 } },
  { shot: 's7', t: 206, k: { s: 1.85, x0: 40, y0: 36 } },
  { shot: 's8', t: 0, k: C_FIT },
  { shot: 's8', t: 20, k: C_FIT },
  { shot: 's8', t: 36, k: PROG_WIDE },
  { shot: 's8', t: 68, k: PROG_WIDE },
  { shot: 's8', t: 86, k: PROG_TIP },
  { shot: 's9', t: 0, k: C_FIT },
  { shot: 's9', t: 46, k: C_FIT },
  { shot: 's9', t: 70, k: MAP_K },
  { shot: 's10', t: 14, k: MAP_K },
  { shot: 's10', t: 40, k: { fit: ['chips', 'rows4'], pad: 16, maxS: 2.0 } },
  { shot: 's10', t: 82, k: { fit: ['chips', 'rows4'], pad: 16, maxS: 2.0 } },
  // REVIEW P2-5: the camera settles on the target word's framing before the jump, so the app's
  // 1.6 s focus pulse plays on a still frame (the clicked row is still in this framing). The
  // Recurring list is camera-still t51-82 first.
  { shot: 's10', t: 104, k: { word: true } },
];

// ---------------------------------------------------------------------------------------------
// Captions (DESIGN §13): at most 6 words, Inter SemiBold 56/64, never over the page or a panel.
// ---------------------------------------------------------------------------------------------

export type CaptionDef = { shot: ShotId; from: number; to: number; text: string; x: number; y: number; w: number; align?: 'left' | 'center'; size?: number };
export const CAPTION_IN = 12;
export const CAPTION_OUT = 10;

export const CAPTIONS: CaptionDef[] = [
  { shot: 's1', from: 56, to: 128, text: 'The Madani mushaf,\nline for line.', x: 96, y: 340, w: 560 },
  { shot: 'before', from: 56, to: 124, text: 'Today:\nnothing yet.', x: 1560, y: 452, w: 340 },
  { shot: 's3', from: 20, to: 150, text: 'Tap the word\nyou missed.', x: 96, y: 476, w: 470 },
  { shot: 's3', from: 160, to: 268, text: 'Long-press to\nmark a range.', x: 96, y: 476, w: 470 },
  { shot: 's5', from: 98, to: 166, text: 'Next time,\nthe page remembers.', x: 96, y: 340, w: 600 },
  { shot: 's6', from: 14, to: 83, text: 'Verse by verse,\nwith meanings.', x: 1424, y: 340, w: 440 },
  { shot: 's7', from: 50, to: 118, text: 'Same marks.\nEvery script.', x: 922 - 209, y: 760, w: 418, align: 'center' },
  { shot: 's8', from: 80, to: 148, text: 'Today:\nlogged.', x: 1560, y: 452, w: 340 },
  { shot: 's9', from: 58, to: 125, text: 'Every page,\nat a glance.', x: 1568, y: 600, w: 340 },
  { shot: 's10', from: 111, to: 179, text: 'Tap one.\nJump to the word.', x: 96, y: 476, w: 560 },
  { shot: 's11', from: 12, to: 80, text: 'Phone or desktop. Same reader.', x: 96, y: 60, w: 1200 },
];

// S11 layout (DESIGN §8): desktop window and phone in plain rounded frames.
export const S11_DESK = { x: 96, y: 186, w: 1260, h: 709, r: 22 };
export const S11_PHONE = { x: 1438, y: 112, w: 396, h: 857, r: 44 };

// ---------------------------------------------------------------------------------------------
// Vertical cut 9:16 (DESIGN §11, plus the before beat)
// ---------------------------------------------------------------------------------------------

export type VShotId = 'v1' | 'vb' | 'v2' | 'v3' | 'v4' | 'v5' | 'v6' | 'v7' | 'v8';
type VShotDef = { id: VShotId; label: string; duration: number; take: TakeId | null; takeStart: number; dip?: boolean };
const VERT: VShotDef[] = [
  { id: 'v1', label: 'V1 Mushaf', duration: 105, take: 'P1', takeStart: 0 },
  { id: 'vb', label: 'V1b Progress, before', duration: 80, take: 'P0', takeStart: 0, dip: true },
  { id: 'v2', label: 'V2 Start', duration: 86, take: 'P1', takeStart: 105, dip: true },
  { id: 'v3', label: 'V3 Loop', duration: 265, take: 'P1', takeStart: 191 },
  { id: 'v4', label: 'V4 Finish', duration: 80, take: 'P2', takeStart: 0, dip: true },
  // V4 -> V5 is a straight cut: P3 starts on the same reader frame P2 ends on (REVIEW round 2, P3-1)
  { id: 'v5', label: 'V5 Progress, after', duration: 92, take: 'P3', takeStart: 0 },
  { id: 'v6', label: 'V6 Map', duration: 100, take: 'P3', takeStart: 92 },
  { id: 'v7', label: 'V7 Jump', duration: 128, take: 'P3', takeStart: 192 },
  { id: 'v8', label: 'V8 Title', duration: 64, take: null, takeStart: 0 },
];
export type VShot = VShotDef & { from: number };
export const VSHOT_LIST: VShot[] = (() => {
  let f = 0;
  return VERT.map((d) => {
    const s = { ...d, from: f };
    f += d.duration;
    return s;
  });
})();
export const VSHOTS = Object.fromEntries(VSHOT_LIST.map((s) => [s.id, s])) as Record<VShotId, VShot>;
export const VTOTAL = VSHOT_LIST.reduce((a, s) => a + s.duration, 0);

export type VAct =
  | { kind: 'press'; shot: VShotId; at: number; sel: string; hold?: number; sfx?: SfxName; note: string };

export const VACTS: VAct[] = [
  { kind: 'press', shot: 'v2', at: 18, sel: 'button[aria-label^="Start a recitation of a surah"]', sfx: 'paper-move-quick', note: 'start sheet' },
  { kind: 'press', shot: 'v2', at: 62, sel: '[data-start-session-dialog] button:text-is("Start")', sfx: 'switch-tap', note: 'Start' },
  { kind: 'press', shot: 'v3', at: 20, sel: W('17:5:6'), sfx: 'switch-tap', note: 'tap ×1' },
  { kind: 'press', shot: 'v3', at: 60, sel: W('17:5:6'), sfx: 'switch-tap', note: 'tap ×2' },
  { kind: 'press', shot: 'v3', at: 100, sel: W('17:5:6'), sfx: 'switch-tap', note: 'tap ×3' },
  { kind: 'press', shot: 'v3', at: 140, sel: W('17:7:2'), hold: 16, sfx: 'switch-light', note: 'long-press' },
  { kind: 'press', shot: 'v3', at: 196, sel: W('17:7:5'), sfx: 'pencil-write-short-gain', note: 'range end' },
  { kind: 'press', shot: 'v3', at: 230, sel: '[data-status-line] [data-status-capsule] button', sfx: 'switch-click-quick', note: 'Undo' },
  { kind: 'press', shot: 'v4', at: 16, sel: 'role=button[name="Finish"]', sfx: 'paper-move-quick', note: 'Finish' },
  { kind: 'press', shot: 'v4', at: 64, sel: 'role=button[name="Done"]', sfx: 'switch-tap', note: 'Done' },
  { kind: 'press', shot: 'v5', at: 18, sel: TAB('progress'), sfx: 'switch-tap', note: 'Progress tab' },
  { kind: 'press', shot: 'v6', at: 22, sel: TAB('mistakes'), sfx: 'switch-tap', note: 'Mistakes tab' },
  { kind: 'press', shot: 'v6', at: 60, sel: 'role=button[name="Map"]', sfx: 'switch-click-quick', note: 'Map' },
  { kind: 'press', shot: 'v7', at: 36, sel: 'role=button[name="Map"]', sfx: 'switch-click-quick', note: 'Map off' },
  { kind: 'press', shot: 'v7', at: 74, sel: '[data-mistake-row]', sfx: 'paper-page-turn', note: 'jump' },
];

// Vertical framings (DESIGN §11). Phone take is 390x844 css.
export const V_FRAMED = { s: 1.867, x: 176, y: 268, w: 728, h: 1576, r: 72 };
export const V_BLEED_S = 1080 / 390;
/** V3 'window': the phone clip at 1008 px wide (s 2.585), top at 275, so captions fit above it. With
 *  y0 239 the top edge sits in the gap between two mushaf lines (css 236-244) and the bottom shows the
 *  phone's last css px (844), so the session bar is whole: h = (844 - 239) * 2.585. */
export const V_WINDOW = { s: 1008 / 390, x: 36, y: 275, w: 1008, h: Math.round((844 - 239) * (1008 / 390)), r: 48 };
export type VCamKey = { shot: VShotId; t: number; mode: 'framed' | 'bleed' | 'window'; y0?: number };
export const VCAM_KEYS: VCamKey[] = [
  { shot: 'v1', t: 0, mode: 'framed' },
  { shot: 'v1', t: 72, mode: 'framed' },
  { shot: 'v1', t: 102, mode: 'bleed', y0: 151 },
  // V1b and V5 are framed, so their captions sit above the phone (REVIEW round 2, P2-A)
  { shot: 'vb', t: 0, mode: 'framed' },
  { shot: 'v2', t: 0, mode: 'bleed', y0: 151 },
  { shot: 'v2', t: 66, mode: 'bleed', y0: 151 },
  { shot: 'v3', t: 0, mode: 'window', y0: 239 },
  { shot: 'v4', t: 0, mode: 'bleed', y0: 151 },
  { shot: 'v5', t: 0, mode: 'bleed', y0: 151 },
  { shot: 'v5', t: 16, mode: 'framed' },
  { shot: 'v6', t: 60, mode: 'framed' },
  { shot: 'v6', t: 76, mode: 'bleed', y0: 0 },
  // the map holds in full bleed on a still camera for 38 f; the camera is back to framed before Map off, so the
  // Mistakes list then holds on a still camera through the jump (REVIEW round 2)
  { shot: 'v7', t: 14, mode: 'bleed', y0: 0 },
  { shot: 'v7', t: 32, mode: 'framed' },
];

export type VCaptionDef = { shot: VShotId; from: number; to: number; text: string };
export const VCAPTIONS: VCaptionDef[] = [
  { shot: 'v1', from: 4, to: 71, text: 'The Madani mushaf,\nline for line.' },
  { shot: 'vb', from: 8, to: 76, text: 'Today:\nnothing yet.' },
  { shot: 'v3', from: 8, to: 118, text: 'Tap the word\nyou missed.' },
  { shot: 'v3', from: 124, to: 226, text: 'Long-press to\nmark a range.' },
  { shot: 'v5', from: 24, to: 92, text: 'Today:\nlogged.' },
  { shot: 'v7', from: 58, to: 126, text: 'Tap one.\nJump to the word.' },
];

// ---------------------------------------------------------------------------------------------
// Take lengths (frames written, before the 15 handles) and the profile each take is shot on.
// ---------------------------------------------------------------------------------------------

/** S12 / V8: the title starts after the outgoing footage has fully faded (a clean dip, REVIEW P3-7). */
export const TITLE_IN = 12;

export const HANDLES = 15;
const span = (list: { take: TakeId | null; takeStart: number; duration: number }[], take: TakeId) =>
  Math.max(0, ...list.filter((s) => s.take === take).map((s) => s.takeStart + s.duration));
export const TAKE_LEN: Record<TakeId, number> = {
  C0: span(SHOT_LIST, 'C0'),
  C1: span(SHOT_LIST, 'C1'),
  C2: span(SHOT_LIST, 'C2'),
  C3: span(SHOT_LIST, 'C3'),
  C4: span(SHOT_LIST, 'C4'),
  S1: span(SHOT_LIST, 'S1'),
  W1: SHOTS.s11.duration,
  P4: SHOTS.s11.duration,
  P0: span(VSHOT_LIST, 'P0'),
  P1: span(VSHOT_LIST, 'P1'),
  P2: span(VSHOT_LIST, 'P2'),
  P3: span(VSHOT_LIST, 'P3'),
};
export const PROFILES = {
  C: { w: 1280, h: 720, dpr: 3 },
  S: { w: 1100, h: 620, dpr: 3 },
  W: { w: 1440, h: 810, dpr: 2 },
  P: { w: 390, h: 844, dpr: 3, touch: true },
} as const;
export const TAKE_PROFILE: Record<TakeId, keyof typeof PROFILES> = {
  C0: 'C', C1: 'C', C2: 'C', C3: 'C', C4: 'C', S1: 'S', W1: 'W', P0: 'P', P1: 'P', P2: 'P', P3: 'P', P4: 'P',
};

/** Take-frame of every act in a take, in order (used by the take scripts and the asserts). */
export const actsForTake = (take: TakeId) =>
  ACTS.filter((a) => SHOTS[a.shot].take === take).map((a) => ({ ...a, takeAt: SHOTS[a.shot].takeStart + a.at }));
export const vactsForTake = (take: TakeId) =>
  VACTS.filter((a) => VSHOTS[a.shot].take === take).map((a) => ({ ...a, takeAt: VSHOTS[a.shot].takeStart + a.at }));
