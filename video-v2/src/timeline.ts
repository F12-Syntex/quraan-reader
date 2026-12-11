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
  { id: 's1', label: 'S1 Mushaf', duration: 145, take: 'C1', takeStart: 0 },
  { id: 'before', label: 'S1b Progress, before', duration: 94, take: 'C0', takeStart: 0, dip: true },
  { id: 's2', label: 'S2 Start', duration: 105, take: 'C1', takeStart: 145, dip: true },
  { id: 's3', label: 'S3 Core loop', duration: 290, take: 'C1', takeStart: 250 },
  { id: 's4', label: 'S4 Finish', duration: 102, take: 'C2', takeStart: 0, dip: true },
  { id: 's5', label: 'S5 Remember', duration: 150, take: 'C2', takeStart: 102 },
  { id: 's6', label: 'S6 Verses', duration: 220, take: 'C2', takeStart: 252 },
  { id: 's7', label: 'S7 Scripts', duration: 220, take: 'S1', takeStart: 0, dip: true },
  { id: 's8', label: 'S8 Progress, after', duration: 125, take: 'C3', takeStart: 0, dip: true },
  { id: 's9', label: 'S9 Map', duration: 75, take: 'C4', takeStart: 0, dip: true },
  { id: 's10', label: 'S10 Jump', duration: 145, take: 'C4', takeStart: 75 },
  { id: 's11', label: 'S11 Both', duration: 70, take: 'W1', takeStart: 0, dip: true },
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
  { kind: 'hover', shot: 'before', at: 38, sel: TODAY, approach: 30, note: "today's cell: 14 Mar · No activity" },
  // S2 (C1)
  { kind: 'press', shot: 's2', at: 24, sel: 'button[aria-label^="Start a recitation of a surah"]', approach: 22, sfx: 'paper-move-quick', note: 'start sheet opens' },
  { kind: 'press', shot: 's2', at: 84, sel: '[data-start-session-dialog] button:text-is("Start")', approach: 18, sfx: 'switch-tap', note: 'Start' },
  // S3 (C1)
  { kind: 'press', shot: 's3', at: 48, sel: W('17:5:6'), approach: 18, sfx: 'switch-tap', note: 'tap: Marked' },
  { kind: 'press', shot: 's3', at: 74, sel: W('17:5:6'), approach: 0, sfx: 'switch-tap', note: 'tap: Marked ×2' },
  { kind: 'press', shot: 's3', at: 100, sel: W('17:5:6'), approach: 0, sfx: 'switch-tap', note: 'tap: Marked ×3' },
  { kind: 'press', shot: 's3', at: 152, sel: W('17:7:2'), approach: 18, hold: 16, sfx: 'switch-light', note: 'long-press: range anchor' },
  { kind: 'press', shot: 's3', at: 204, sel: W('17:7:5'), approach: 16, sfx: 'pencil-write-short-gain', note: 'range end: Marked 4 words' },
  { kind: 'press', shot: 's3', at: 254, sel: '[data-status-line] [data-status-capsule] button', approach: 14, sfx: 'switch-click-quick', note: 'Undo' },
  // S4-S6 (C2)
  { kind: 'press', shot: 's4', at: 28, sel: 'role=button[name="Finish"]', approach: 18, sfx: 'paper-move-quick', note: 'Finish: summary' },
  { kind: 'press', shot: 's4', at: 88, sel: 'role=button[name="Done"]', approach: 12, sfx: 'switch-tap', note: 'Done' },
  { kind: 'key', shot: 's5', at: 14, key: 'Control+k', sfx: 'keyboard', note: 'palette' },
  { kind: 'type', shot: 's5', at: 34, text: 'imran', gap: 5, sfx: 'keyboard', note: 'typing' },
  { kind: 'key', shot: 's5', at: 84, key: 'Enter', sfx: 'paper-page-turn', note: 'jump to p. 50' },
  { kind: 'press', shot: 's6', at: 20, sel: '[data-icon-toggle] [data-option="verses"]', approach: 16, sfx: 'switch-click-quick', note: 'verses layout' },
  { kind: 'press', shot: 's6', at: 130, sel: W('3:2:2'), approach: 20, sfx: 'switch-tap', note: 'word popover' },
  { kind: 'press', shot: 's6', at: 166, sel: '[data-word-popover] button:has-text("Meaning of verse")', approach: 10, sfx: 'paper-move-quick', note: 'ayah inspector' },
  // S7 (S1)
  { kind: 'press', shot: 's7', at: 22, sel: 'role=button[name="Reading settings"]', approach: 16, sfx: 'paper-move-quick', note: 'settings inspector' },
  { kind: 'press', shot: 's7', at: 68, sel: '[data-setting="script"] [data-option="tajweed"]', approach: 16, sfx: 'switch-click-quick', note: 'Tajweed' },
  { kind: 'wheel', shot: 's7', at: 100, dy: 600, frames: 12, note: 'scroll inspector' },
  { kind: 'press', shot: 's7', at: 122, sel: '[data-setting="theme"] [data-option="dark"]', approach: 10, sfx: 'switch-click-quick', note: 'Dark' },
  { kind: 'wheel', shot: 's7', at: 156, dy: -600, frames: 12, note: 'scroll back' },
  { kind: 'press', shot: 's7', at: 180, sel: '[data-setting="script"] [data-option="indopak"]', approach: 12, sfx: 'switch-click-quick', note: 'IndoPak' },
  // S8 (C3)
  { kind: 'press', shot: 's8', at: 14, sel: TAB('progress'), approach: 12, sfx: 'switch-tap', note: 'Progress tab' },
  { kind: 'hover', shot: 's8', at: 70, sel: TODAY, approach: 26, note: "today's cell: 1 session" },
  // S9-S10 (C4)
  { kind: 'press', shot: 's9', at: 12, sel: TAB('mistakes'), approach: 10, sfx: 'switch-tap', note: 'Mistakes tab' },
  { kind: 'press', shot: 's9', at: 32, sel: 'role=button[name="Map"]', approach: 12, sfx: 'switch-click-quick', note: 'page map' },
  { kind: 'press', shot: 's10', at: 14, sel: 'role=button[name="Map"]', approach: 10, sfx: 'switch-click-quick', note: 'map off' },
  { kind: 'press', shot: 's10', at: 44, sel: '[data-chip="recurring"]', approach: 14, sfx: 'switch-click-quick', note: 'Recurring chip' },
  { kind: 'press', shot: 's10', at: 84, sel: '[data-mistake-row]', approach: 14, sfx: 'paper-page-turn', note: 'jump to the word' },
];

// S11's phone clip (take P4, frame = shot frame): one real touch on a word in the middle of the page.
export const S11_PHONE_TOUCH = 42;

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
export const PROG_TIP: K = { s: 2.5, x0: 480, y0: 280 };

export const CAM_KEYS: CamKey[] = [
  { shot: 's1', t: 0, k: { s: 3.0, x0: 320, y0: 70 } },
  { shot: 's1', t: 20, k: { s: 3.0, x0: 320, y0: 70 } },
  { shot: 's1', t: 115, k: C_FIT },
  { shot: 'before', t: 0, k: PROG_WIDE },
  { shot: 'before', t: 42, k: PROG_WIDE },
  { shot: 'before', t: 62, k: PROG_TIP },
  { shot: 's2', t: 0, k: C_FIT },
  { shot: 's2', t: 24, k: C_FIT },
  { shot: 's2', t: 54, k: { s: 1.95, x0: 147, y0: 83 } },
  { shot: 's2', t: 88, k: { s: 1.95, x0: 147, y0: 83 } },
  { shot: 's3', t: 24, k: { s: 2.4, x0: 112, y0: 270 } },
  { shot: 's4', t: 0, k: { s: 1.75, x0: 182, y0: 102 } },
  { shot: 's4', t: 28, k: { s: 1.75, x0: 182, y0: 102 } },
  { shot: 's4', t: 58, k: { s: 2.2, x0: 203, y0: 68 } },
  { shot: 's4', t: 102, k: { s: 2.2, x0: 203, y0: 68 } },
  { shot: 's5', t: 14, k: { s: 2.0, x0: 160, y0: 0 } },
  { shot: 's5', t: 84, k: { s: 2.0, x0: 160, y0: 0 } },
  { shot: 's5', t: 114, k: { s: 1.8, x0: 0, y0: 74 } },
  { shot: 's5', t: 150, k: { s: 1.84, x0: 0, y0: 80 } },
  { shot: 's6', t: 18, k: { s: 1.7, x0: 150, y0: 0 } },
  { shot: 's6', t: 92, k: { s: 1.7, x0: 150, y0: 0 } },
  { shot: 's6', t: 122, k: { s: 2.3, x0: 222, y0: 68 } },
  { shot: 's6', t: 166, k: { s: 2.3, x0: 222, y0: 68 } },
  { shot: 's6', t: 194, k: { s: 2.1, x0: 365, y0: 60 } },
  { shot: 's7', t: 0, k: S_FIT },
  { shot: 's7', t: 22, k: S_FIT },
  { shot: 's7', t: 52, k: { s: 2.14, x0: 180, y0: 66 } },
  { shot: 's7', t: 180, k: { s: 2.14, x0: 180, y0: 66 } },
  { shot: 's7', t: 200, k: { s: 1.85, x0: 40, y0: 36 } },
  { shot: 's8', t: 0, k: C_FIT },
  { shot: 's8', t: 20, k: C_FIT },
  { shot: 's8', t: 42, k: PROG_WIDE },
  { shot: 's8', t: 72, k: PROG_WIDE },
  { shot: 's8', t: 92, k: PROG_TIP },
  { shot: 's9', t: 0, k: C_FIT },
  { shot: 's9', t: 32, k: C_FIT },
  { shot: 's9', t: 56, k: { fit: ['pageMap', 'mapButton'], pad: 20, maxS: 3 } },
  { shot: 's10', t: 14, k: { fit: ['pageMap', 'mapButton'], pad: 20, maxS: 3 } },
  { shot: 's10', t: 40, k: { fit: ['chips', 'rows4'], pad: 16, maxS: 2.0 } },
  { shot: 's10', t: 84, k: { fit: ['chips', 'rows4'], pad: 16, maxS: 2.0 } },
  { shot: 's10', t: 112, k: { word: true } },
];

// ---------------------------------------------------------------------------------------------
// Captions (DESIGN §13): at most 6 words, Inter SemiBold 56/64, never over the page or a panel.
// ---------------------------------------------------------------------------------------------

export type CaptionDef = { shot: ShotId; from: number; to: number; text: string; x: number; y: number; w: number; align?: 'left' | 'center'; size?: number };
export const CAPTION_IN = 12;
export const CAPTION_OUT = 10;

export const CAPTIONS: CaptionDef[] = [
  { shot: 's1', from: 60, to: 138, text: 'The Madani mushaf,\nline for line.', x: 96, y: 340, w: 560 },
  { shot: 's3', from: 20, to: 122, text: 'Tap the word\nyou missed.', x: 96, y: 476, w: 470 },
  { shot: 's3', from: 150, to: 242, text: 'Long-press to\nmark a range.', x: 96, y: 476, w: 470 },
  { shot: 's5', from: 100, to: 150, text: 'Next time,\nthe page remembers.', x: 96, y: 340, w: 600 },
  { shot: 's6', from: 38, to: 90, text: 'Verse by verse,\nwith meanings.', x: 1424, y: 340, w: 440 },
  { shot: 's7', from: 62, to: 118, text: 'Same marks.\nEvery script.', x: 922 - 209, y: 760, w: 418, align: 'center' },
  { shot: 's10', from: 100, to: 145, text: 'Tap one.\nJump to the word.', x: 96, y: 476, w: 560 },
  { shot: 's11', from: 30, to: 70, text: 'Phone or desktop. Same reader.', x: 96, y: 60, w: 1200 },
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
  { id: 'v1', label: 'V1 Mushaf', duration: 95, take: 'P1', takeStart: 0 },
  { id: 'vb', label: 'V1b Progress, before', duration: 60, take: 'P0', takeStart: 0, dip: true },
  { id: 'v2', label: 'V2 Start', duration: 90, take: 'P1', takeStart: 95, dip: true },
  { id: 'v3', label: 'V3 Loop', duration: 210, take: 'P1', takeStart: 185 },
  { id: 'v4', label: 'V4 Finish', duration: 100, take: 'P2', takeStart: 0, dip: true },
  { id: 'v5', label: 'V5 Progress, after', duration: 80, take: 'P3', takeStart: 0, dip: true },
  { id: 'v6', label: 'V6 Map', duration: 85, take: 'P3', takeStart: 80 },
  { id: 'v7', label: 'V7 Jump', duration: 95, take: 'P3', takeStart: 165 },
  { id: 'v8', label: 'V8 Title', duration: 60, take: null, takeStart: 0 },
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
  { kind: 'press', shot: 'v2', at: 20, sel: 'button[aria-label^="Start a recitation of a surah"]', sfx: 'paper-move-quick', note: 'start sheet' },
  { kind: 'press', shot: 'v2', at: 65, sel: '[data-start-session-dialog] button:text-is("Start")', sfx: 'switch-tap', note: 'Start' },
  { kind: 'press', shot: 'v3', at: 20, sel: W('17:5:6'), sfx: 'switch-tap', note: 'tap ×1' },
  { kind: 'press', shot: 'v3', at: 40, sel: W('17:5:6'), sfx: 'switch-tap', note: 'tap ×2' },
  { kind: 'press', shot: 'v3', at: 60, sel: W('17:5:6'), sfx: 'switch-tap', note: 'tap ×3' },
  { kind: 'press', shot: 'v3', at: 94, sel: W('17:7:2'), hold: 16, sfx: 'switch-light', note: 'long-press' },
  { kind: 'press', shot: 'v3', at: 140, sel: W('17:7:5'), sfx: 'pencil-write-short-gain', note: 'range end' },
  { kind: 'press', shot: 'v3', at: 174, sel: '[data-status-line] [data-status-capsule] button', sfx: 'switch-click-quick', note: 'Undo' },
  { kind: 'press', shot: 'v4', at: 16, sel: 'role=button[name="Finish"]', sfx: 'paper-move-quick', note: 'Finish' },
  { kind: 'press', shot: 'v4', at: 84, sel: 'role=button[name="Done"]', sfx: 'switch-tap', note: 'Done' },
  { kind: 'press', shot: 'v5', at: 14, sel: TAB('progress'), sfx: 'switch-tap', note: 'Progress tab' },
  { kind: 'press', shot: 'v6', at: 22, sel: TAB('mistakes'), sfx: 'switch-tap', note: 'Mistakes tab' },
  { kind: 'press', shot: 'v6', at: 36, sel: 'role=button[name="Map"]', sfx: 'switch-click-quick', note: 'Map' },
  { kind: 'press', shot: 'v7', at: 8, sel: 'role=button[name="Map"]', sfx: 'switch-click-quick', note: 'Map off' },
  { kind: 'press', shot: 'v7', at: 34, sel: '[data-mistake-row]', sfx: 'paper-page-turn', note: 'jump' },
];

// Vertical framings (DESIGN §11). Phone take is 390x844 css.
export const V_FRAMED = { s: 1.867, x: 176, y: 268, w: 728, h: 1576, r: 72 };
export const V_BLEED_S = 1080 / 390;
export type VCamKey = { shot: VShotId; t: number; mode: 'framed' | 'bleed'; y0?: number };
export const VCAM_KEYS: VCamKey[] = [
  { shot: 'v1', t: 0, mode: 'framed' },
  { shot: 'v1', t: 55, mode: 'framed' },
  { shot: 'v1', t: 88, mode: 'bleed', y0: 151 },
  { shot: 'vb', t: 0, mode: 'bleed', y0: 0 },
  { shot: 'v2', t: 0, mode: 'bleed', y0: 151 },
  { shot: 'v4', t: 0, mode: 'bleed', y0: 151 },
  { shot: 'v5', t: 0, mode: 'bleed', y0: 151 },
  { shot: 'v5', t: 18, mode: 'bleed', y0: 151 },
  { shot: 'v5', t: 40, mode: 'bleed', y0: 0 },
  { shot: 'v6', t: 0, mode: 'bleed', y0: 0 },
  { shot: 'v6', t: 18, mode: 'framed' },
  { shot: 'v6', t: 40, mode: 'framed' },
  { shot: 'v6', t: 58, mode: 'bleed', y0: 0 },
  { shot: 'v7', t: 40, mode: 'bleed', y0: 0 },
  { shot: 'v7', t: 64, mode: 'framed' },
];

export type VCaptionDef = { shot: VShotId; from: number; to: number; text: string };
export const VCAPTIONS: VCaptionDef[] = [
  { shot: 'v1', from: 10, to: 55, text: 'The Madani mushaf,\nline for line.' },
  { shot: 'v7', from: 58, to: 95, text: 'Tap one.\nJump to the word.' },
];

// ---------------------------------------------------------------------------------------------
// Take lengths (frames written, before the 15 handles) and the profile each take is shot on.
// ---------------------------------------------------------------------------------------------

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
