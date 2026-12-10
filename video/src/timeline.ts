// Single source of truth for the film's time. Captions, dips and SFX pins are derived from SHOTS
// and exported for Main.tsx and the workbench manifest (src/workbench.ts).

export const FPS = 30;

export const SHOTS = {
  open: { from: 0, duration: 81 }, //       0:00.0 brand open
  mushaf: { from: 81, duration: 156 }, //   0:02.7 the Madani page (crane pull-back)
  recite: { from: 237, duration: 186 }, //  0:07.9 start a session, tap ×1 ×2 ×3 (punch-in)
  range: { from: 423, duration: 128 }, //   0:14.1 stray tap + undo, long-press range
  remember: { from: 551, duration: 141 }, // 0:18.4 past mistakes, slider
  scripts: { from: 692, duration: 204 }, // 0:23.1 Uthmani → Tajweed → dark → IndoPak
  verses: { from: 896, duration: 142 }, //  0:29.9 verse by verse with the meaning
  progress: { from: 1038, duration: 156 }, // 0:34.6 heatmaps and streaks
  review: { from: 1194, duration: 141 }, // 0:39.8 mistakes list → the word
  private: { from: 1335, duration: 84 }, // 0:44.5 offline, private, backup
  close: { from: 1419, duration: 81 }, //   0:47.3 lockup, silence
} as const;

export type ShotId = keyof typeof SHOTS;
export const SHOT_ORDER = Object.keys(SHOTS) as ShotId[];
export const TOTAL = SHOT_ORDER.reduce((n, k) => n + SHOTS[k].duration, 0); // 1500
export const end = (k: ShotId) => SHOTS[k].from + SHOTS[k].duration;

// ---------------------------------------------------------------------------------------------
// Captions (caption column x 96–650). `*word*` = the one accent word (mistake red).
// `from`/`to` are shot-local frames; the caption enters at `from`, leaves over the last 8 f.
// ---------------------------------------------------------------------------------------------
export type CaptionCopy = { kicker: string; text: string; sub?: string; from: number; keepKicker?: 'in' | 'out' | 'both' };
export const CAPTION_COPY: Partial<Record<ShotId, CaptionCopy>> = {
  mushaf: { kicker: 'Mushaf', text: 'The Madani mushaf, line for line.', sub: '604 pages · 15 lines · the King Fahd Complex glyph fonts', from: 4 },
  recite: { kicker: 'Recite', text: 'Tap the word you *missed.*', sub: 'Tap it again and the tint deepens.', from: 6, keepKicker: 'out' },
  range: { kicker: 'Recite', text: 'Mark a whole run. Undo a slip.', sub: 'Long-press the first word, tap the last.', from: 6, keepKicker: 'in' },
  remember: { kicker: 'Next time', text: 'The page remembers.', sub: 'A deeper tint means missed more often, more recently.', from: 6 },
  scripts: { kicker: 'Scripts', text: 'Change the script. Your *marks* stay on the same words.', from: 6 },
  verses: { kicker: 'Meaning', text: 'Verse by verse, with the meaning.', sub: 'English: Saheeh International', from: 6 },
  progress: { kicker: 'Progress', text: 'Your streak, and a map of all 604 pages.', sub: 'The redder the square, the more *mistakes* on that page.', from: 6 },
  review: { kicker: 'Review', text: 'Every *mistake,* one tap from its word.', sub: 'Most repeated first.', from: 6 },
};

/** Absolute caption windows (for the workbench and for reviewers). */
export const CAPTIONS = SHOT_ORDER.filter((k) => CAPTION_COPY[k]).map((k) => ({
  ...CAPTION_COPY[k]!,
  shot: k,
  from: SHOTS[k].from + CAPTION_COPY[k]!.from,
  duration: SHOTS[k].duration - CAPTION_COPY[k]!.from,
}));

export const TITLE_CARD = {
  lines: ['No account.', 'No server.', 'Works offline.'],
  sub: 'Your marks stay in this browser. Export a backup any time.',
};
export const LOCKUP = {
  open: { wordmark: 'Hifz Reader', tagline: 'A quiet Quran reader for memorisation' },
  close: { wordmark: 'Hifz Reader', tagline: 'Memorise, one word at a time.' },
};

// ---------------------------------------------------------------------------------------------
// Dips to paper between shots (shot-transitions, black-card fade timings, paper colour).
// `at` = cut frame; overlay rises over `out` frames before it and falls over `in` after.
// ---------------------------------------------------------------------------------------------
export const DIPS = [
  { at: SHOTS.remember.from, out: 10, in: 10 },
  { at: SHOTS.scripts.from, out: 10, in: 10 },
  { at: SHOTS.verses.from, out: 10, in: 10 }, // dark → light paper
  { at: SHOTS.progress.from, out: 10, in: 10 },
  { at: SHOTS.review.from, out: 10, in: 10 },
  { at: SHOTS.review.from + 52, out: 6, in: 6 }, // click-through: list → the word
  { at: SHOTS.private.from, out: 10, in: 8 },
  { at: SHOTS.close.from, out: 8, in: 0 }, // the lockup fades in by itself
];

// ---------------------------------------------------------------------------------------------
// Sound: foley only (no music). One table, relative pins (SHOTS.x.from + n).
// from = target peak frame − source peak lag − output offset   (sound-design §4.6)
// volume = level / source peak (levels are "start values against measured peaks", DESIGN §3)
// ---------------------------------------------------------------------------------------------
/** Output audio offset of this render pipeline (Remotion 4.0.484, AAC 48 kHz mp4), in frames.
 *  Measured on out/hifz-reader-promo.mp4: 10 of the 11 impulsive cues (switch-tap, click, light,
 *  page-turn) peak 1.24–1.33 f after `from + lag` (median 1.26), so 1.28 is kept. The outlier,
 *  'Start recitation' at 1.77 f, is excluded (half a frame, inaudible). */
export const OUTPUT_AUDIO_OFFSET_F = 1.28;

/** Measured per file (48 kHz decode): peak in dBFS, peak lag in frames from file start. */
export const SOURCE = {
  'paper-slide.mp3': { peakDb: -0.7, lagF: 10.7 },
  'paper-move-quick.mp3': { peakDb: -1.5, lagF: 12.7 },
  'paper-page-turn.mp3': { peakDb: -3.4, lagF: 4.3 },
  'pencil-write-short-gain.mp3': { peakDb: -3.8, lagF: 0.2 }, // +19.6 dB copy (source peaks at about -20 dB); sustained scratch: align its onset
  'switch-tap.mp3': { peakDb: -0.6, lagF: 0.1 },
  'switch-light.mp3': { peakDb: -10.8, lagF: 1.9 },
  'switch-click-quick.mp3': { peakDb: -0.1, lagF: 0.4 },
} as const;
export type SfxSrc = keyof typeof SOURCE;

type Cue = { at: number; src: SfxSrc; level: number; dur: number; trim?: number; note: string };
const CUES: Cue[] = [
  { at: SHOTS.open.from + 2, src: 'pencil-write-short-gain.mp3', level: 0.18, dur: 16, note: 'hairline draws' },
  { at: SHOTS.mushaf.from + 4, src: 'paper-page-turn.mp3', level: 0.22, dur: 14, note: 'page appears' },
  { at: SHOTS.recite.from + 38, src: 'switch-click-quick.mp3', level: 0.26, dur: 20, note: 'Start recitation' },
  { at: SHOTS.recite.from + 80, src: 'switch-tap.mp3', level: 0.3, dur: 18, note: 'tap ×1' },
  { at: SHOTS.recite.from + 100, src: 'switch-tap.mp3', level: 0.24, dur: 18, note: 'tap ×2' },
  { at: SHOTS.recite.from + 120, src: 'switch-tap.mp3', level: 0.2, dur: 18, note: 'tap ×3' },
  { at: SHOTS.range.from + 24, src: 'switch-tap.mp3', level: 0.24, dur: 18, note: 'stray tap' },
  { at: SHOTS.range.from + 48, src: 'switch-light.mp3', level: 0.22, dur: 8, note: 'Undo' },
  { at: SHOTS.range.from + 98, src: 'switch-tap.mp3', level: 0.26, dur: 18, note: 'range end, five words' },
  { at: SHOTS.remember.from + 22, src: 'paper-slide.mp3', level: 0.2, dur: 26, trim: 8, note: 'fast sweep (head trimmed 8 f)' },
  { at: SHOTS.scripts.from + 32, src: 'switch-click-quick.mp3', level: 0.24, dur: 20, note: 'click Tajweed' },
  { at: SHOTS.scripts.from + 144, src: 'switch-click-quick.mp3', level: 0.24, dur: 20, note: 'click IndoPak' },
  { at: SHOTS.verses.from + 50, src: 'paper-move-quick.mp3', level: 0.22, dur: 20, trim: 8, note: 'verse 3:1 lands' },
  { at: SHOTS.verses.from + 84, src: 'paper-move-quick.mp3', level: 0.16, dur: 20, trim: 8, note: 'verse 3:2 lands' },
  { at: SHOTS.review.from + 36, src: 'switch-tap.mp3', level: 0.26, dur: 18, note: 'row click' },
  { at: SHOTS.review.from + 52, src: 'paper-page-turn.mp3', level: 0.2, dur: 14, note: 'jump to the page (cut)' },
];

export const sfxFrom = (targetPeakF: number, src: SfxSrc, trim = 0) =>
  Math.max(0, Math.round(targetPeakF - (SOURCE[src].lagF - trim) - OUTPUT_AUDIO_OFFSET_F));

/** Samples longer than their slot fade out over the slot's last 4 frames (no hard cut). */
export const SFX_FADE_F = 4;

export const SFX = CUES.map((c) => ({
  from: sfxFrom(c.at, c.src, c.trim ?? 0),
  target: c.at,
  src: c.src,
  volume: +(c.level / Math.pow(10, SOURCE[c.src].peakDb / 20)).toFixed(3),
  durationInFrames: c.dur,
  trimBefore: c.trim ?? 0,
  note: c.note,
}));
