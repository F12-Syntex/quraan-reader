// Shot 6 · verse by verse. Card: doc-park-left-pill-deal
// (demos/ui-entrance/doc-park-left-pill-deal/DocParkLeftPillDeal.tsx).
// Kept: the source parks on one ease-in-out curve and stays on screen; items are dealt one at a
// time ~34 f apart; opacity leads position (opacity done in 6 f, rise 14 px over 12 f); each
// item's line darkens word by word (stagger st = 0.78 / n, window = st × 1.5).
// Changed (DESIGN §2): the page parks fully visible (0.56) and does not scroll; the items are the
// app's own verse blocks (real 4x captures), landing with ease-out and no overshoot.
// Review P1-1: the blocks are captured from the reader at phone width (400 px, layout.json
// elements.verses.viewport) and shown at ×2.15, so the English (15.2 px in the app) reads at ≈ 33 px.
import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { P, PARK } from '../cams';
import { PAGE, VERSES } from '../layout';
import { Caption } from '../lib/Caption';
import { Layers } from '../lib/Layers';
import { PageCam, toScreen } from '../lib/PageCam';
import { CAPTION_COPY } from '../timeline';
import { EASE, LIGHT } from '../theme';

const CL = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
/** The park move interpolates the page's on-screen top-left corner and the scale (not the camera
 *  centre), so the page edge travels straight to x 700 and never crosses into the caption column. */
export const versesCam = (f: number) => {
  const t = interpolate(f, [10, 40], [0, 1], { ...CL, easing: EASE });
  const s = P.s + (PARK.s - P.s) * t;
  const a = toScreen(P, PAGE.x, PAGE.y);
  const b = toScreen(PARK, PAGE.x, PAGE.y);
  const L = a.x + (b.x - a.x) * t;
  const T = a.y + (b.y - a.y) * t;
  return { cx: PAGE.x - (L - 960) / s, cy: PAGE.y - (T - 540) / s, s };
};
export const VERSES_DEFAULTS = { kicker: CAPTION_COPY.verses!.kicker, text: CAPTION_COPY.verses!.text, sub: CAPTION_COPY.verses!.sub! };

const BLOCK_X = 1050;
const BLOCK_S = 2.15;
const GAP = 46;
const H1 = VERSES['3:1'].block.h * BLOCK_S;
const TOP = Math.round((1080 - H1 - GAP - VERSES['3:2'].block.h * BLOCK_S) / 2);
const DEAL = [
  { key: '3:1' as const, img: 'verse-3-1', y: TOP, at: 44, dark: [58, 74] as const },
  { key: '3:2' as const, img: 'verse-3-2', y: Math.round(TOP + H1 + GAP), at: 78, dark: [92, 114] as const },
];
/** Page clip: the page and its folio only (header, arrows and bar stay out at 0.56). */
const PAGE_CLIP = { x: 676, y: 64, w: 568, h: 1026 };

const VerseBlock: React.FC<{ frame: number; d: (typeof DEAL)[number] }> = ({ frame, d }) => {
  const v = VERSES[d.key];
  const w = v.block.w * BLOCK_S;
  const h = v.block.h * BLOCK_S;
  const o = interpolate(frame, [d.at, d.at + 6], [0, 1], CL);
  const rise = interpolate(frame, [d.at, d.at + 12], [14, 0], { ...CL, easing: Easing.out(Easing.cubic) });
  const p = interpolate(frame, [d.dark[0], d.dark[1]], [0, 1], CL);
  const n = v.words.length;
  const st = 0.78 / n;
  const win = st * 1.5;
  if (o <= 0) return null;
  return (
    <div style={{ position: 'absolute', left: BLOCK_X, top: d.y, width: w, height: h, opacity: o, transform: `translateY(${rise}px)` }}>
      <Img src={staticFile(`cut/${d.img}-muted.png`)} style={{ position: 'absolute', inset: 0, width: w, height: h }} />
      {v.words.map((wd, i) => {
        const t = interpolate(p, [i * st, i * st + win], [0, 1], CL);
        if (t <= 0) return null;
        // the dark capture, shown only inside this word's box (+2 px so antialiased edges are kept)
        const x0 = (wd.x - 2) * BLOCK_S;
        const y0 = (wd.y - 3) * BLOCK_S;
        const x1 = (wd.x + wd.w + 2) * BLOCK_S;
        const y1 = (wd.y + wd.h + 3) * BLOCK_S;
        return (
          <Img
            key={i}
            src={staticFile(`cut/${d.img}.png`)}
            style={{ position: 'absolute', inset: 0, width: w, height: h, opacity: t, clipPath: `inset(${y0}px ${w - x1}px ${h - y1}px ${x0}px)` }}
          />
        );
      })}
    </div>
  );
};

export const Verses: React.FC<Partial<typeof VERSES_DEFAULTS> & { duration?: number }> = ({
  kicker = VERSES_DEFAULTS.kicker,
  text = VERSES_DEFAULTS.text,
  sub = VERSES_DEFAULTS.sub,
  duration = 165,
}) => {
  const f = useCurrentFrame();
  const cam = versesCam(f);
  return (
    <AbsoluteFill style={{ background: LIGHT.paper, overflow: 'hidden' }}>
      <PageCam cam={cam}>
        <Layers layers={[{ tex: 'seeded-full', opacity: 1 }]} s={cam.s} clip={PAGE_CLIP} />
      </PageCam>
      {DEAL.map((d) => (
        <VerseBlock key={d.key} frame={f} d={d} />
      ))}
      <Caption frame={f} from={CAPTION_COPY.verses!.from} duration={duration} kicker={kicker} text={text} sub={sub} />
    </AbsoluteFill>
  );
};
