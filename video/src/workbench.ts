// Workbench manifest (video-shotcraft workbench.md §2). Every table is imported from the film's
// own sources (timeline.ts / Main.tsx); nothing is copied by hand.
import { Dips, Main, SHOT_COMPONENTS } from './Main';
import { CLOSE_DEFAULTS } from './shots/Close';
import { MUSHAF_DEFAULTS } from './shots/Mushaf';
import { OPEN_DEFAULTS } from './shots/Open';
import { PRIVATE_DEFAULTS } from './shots/Private';
import { PROGRESS_DEFAULTS } from './shots/Progress';
import { RANGE_DEFAULTS, RECITE_DEFAULTS } from './shots/Recite';
import { REMEMBER_DEFAULTS } from './shots/Remember';
import { REVIEW_DEFAULTS } from './shots/Review';
import { SCRIPTS_DEFAULTS } from './shots/Scripts';
import { VERSES_DEFAULTS } from './shots/Verses';
import { LIGHT } from './theme';
import { CAPTIONS, DIPS, SFX, SHOTS, ShotId, TOTAL } from './timeline';

const captionSchema = [
  { type: 'text', key: 'kicker', label: 'Kicker', default: '' },
  { type: 'textarea', key: 'text', label: 'Sentence (*word* = accent)', default: '' },
  { type: 'textarea', key: 'sub', label: 'Sub-line', default: '' },
];

const META: Record<ShotId, { label: string; props: Record<string, unknown>; schema: unknown[]; cardId: string; cardName: string }> = {
  open: { label: 'S1 Brand open', props: OPEN_DEFAULTS, schema: [{ type: 'text', key: 'wordmark', label: 'Wordmark', default: '' }, { type: 'text', key: 'tagline', label: 'Tagline', default: '' }], cardId: 'brand-ink-open', cardName: 'brand-ink-open' },
  mushaf: { label: 'S2 Mushaf page', props: MUSHAF_DEFAULTS, schema: captionSchema, cardId: 'crane-rise-reveal', cardName: 'crane-rise-reveal' },
  recite: { label: 'S3a Recite · tap ×1 ×2 ×3', props: RECITE_DEFAULTS, schema: captionSchema, cardId: 'cursor-performance', cardName: 'input-trigger-moves · cursor-performance' },
  range: { label: 'S3b Range · undo', props: RANGE_DEFAULTS, schema: captionSchema, cardId: 'cursor-performance-range', cardName: 'input-trigger-moves (continued)' },
  remember: { label: 'S4 The page remembers', props: REMEMBER_DEFAULTS, schema: captionSchema, cardId: 'none', cardName: 'overlay cross-fade (replaces before-after-slider-scrub, review)' },
  scripts: { label: 'S5 Scripts', props: SCRIPTS_DEFAULTS, schema: [captionSchema[0], captionSchema[1], { type: 'text', key: 'options', label: 'Segments (comma separated)', default: '' }], cardId: 'segmented-thumb-hero', cardName: 'segmented-thumb-hero' },
  verses: { label: 'S6 Verse by verse', props: VERSES_DEFAULTS, schema: captionSchema, cardId: 'doc-park-left-pill-deal', cardName: 'doc-park-left-pill-deal' },
  progress: { label: 'S7 Progress', props: PROGRESS_DEFAULTS, schema: captionSchema, cardId: 'avatar-grid-radial-build-colorize', cardName: 'avatar-grid-radial-build-colorize' },
  review: { label: 'S8 Mistakes → word', props: REVIEW_DEFAULTS, schema: captionSchema, cardId: 'flash-cut', cardName: 'shot-transitions · flash-cut' },
  private: { label: 'S9 Private · offline', props: PRIVATE_DEFAULTS, schema: [{ type: 'textarea', key: 'lines', label: 'Lines', default: '' }, { type: 'textarea', key: 'sub', label: 'Sub-line', default: '' }], cardId: 'paper-title-card', cardName: 'paper-title-card' },
  close: { label: 'S10 Close', props: CLOSE_DEFAULTS, schema: [{ type: 'text', key: 'wordmark', label: 'Wordmark', default: '' }, { type: 'text', key: 'tagline', label: 'Tagline', default: '' }], cardId: 'brand-close', cardName: 'brand lockup (close)' },
};

export const WORKBENCH = {
  name: 'Hifz Reader · promo',
  fps: 30,
  width: 1920,
  height: 1080,
  total: TOTAL,
  background: LIGHT.paper,
  shots: (Object.keys(SHOTS) as ShotId[]).map((id) => ({
    id,
    label: META[id].label,
    from: SHOTS[id].from,
    duration: SHOTS[id].duration,
    component: SHOT_COMPONENTS[id],
    props: META[id].props,
    schema: META[id].schema,
    durationProp: 'duration',
    cardId: META[id].cardId,
    cardName: META[id].cardName,
  })),
  transitions: [{ id: 'dips', label: 'Paper dips', from: 0, duration: TOTAL, component: Dips, cardId: 'shot-transitions-6', cardName: 'shot-transitions · dip to paper', meta: DIPS }],
  // Captions are drawn inside each shot (caption column); listed here for reference/timing.
  captions: CAPTIONS.map((c) => ({ id: `cap-${c.shot}`, label: `${c.kicker} · ${c.text}`, from: c.from, duration: c.duration })),
  overlays: [],
  sfx: SFX.map((s) => ({ from: s.from, duration: s.durationInFrames, src: `audio/${s.src}`, volume: s.volume, trimBefore: s.trimBefore, note: s.note })),
  bgm: [],
  order: ['transitions', 'captions', 'overlays'],
  original: Main,
};
