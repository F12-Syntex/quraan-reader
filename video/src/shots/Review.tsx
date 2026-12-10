// Shot 8 · Mistakes list → the word. Card: shot-transitions · flash-cut (assets/lib/FlashCut.tsx,
// usage template/src/aifl/Main.tsx); click-confirm rings from demos/interaction/type-and-filter.
// Kept: click → push through → cut under a short field over the seam; two confirm rings 3 f apart
// (10 f each, r 14→54 / 14→78, 2 px). Changed (DESIGN §2): the field is a paper dip, 6 f each side
// drawn here under the caption (the caption does not change, so it must not blink; review P2-4),
// not a white flash. The landing uses the product's own focus pulse
// (`hifz-focus-pulse`, 1.6 s ease-out: box-shadow spread 0 → 0.45 em, ink 35 % → 0 by 70 %),
// drawn outside the word box so it never covers the word.
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { J, LIST, LIST_PUSH } from '../cams';
import { center, FOCUS_WORD, MISTAKE_ROW } from '../layout';
import { Caption } from '../lib/Caption';
import { Layers } from '../lib/Layers';
import { ConfirmRings, Dip, dipOpacity, Feather, featherAt, pressAt, TouchRing } from '../lib/Overlays';
import { camAt, PageCam, toScreen } from '../lib/PageCam';
import { keysAt, pathAt } from '../lib/path';
import { CAPTION_COPY } from '../timeline';
import { alpha, EASE_OUT, LIGHT } from '../theme';

const CL = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const REVIEW_T = { click: 36, cut: 52, pulse: 58 };
export const reviewCam = (f: number) =>
  f < REVIEW_T.cut ? camAt([{ ...LIST, frame: REVIEW_T.click }, { ...LIST_PUSH, frame: REVIEW_T.click + 16, ease: EASE_OUT }], f) : J;
export const REVIEW_DEFAULTS = { kicker: CAPTION_COPY.review!.kicker, text: CAPTION_COPY.review!.text, sub: CAPTION_COPY.review!.sub! };
const EM = 34; // mushaf font-size at this viewport (ROW_EM 1.9 → 64.6 px rows)

export const Review: React.FC<Partial<typeof REVIEW_DEFAULTS> & { duration?: number }> = ({
  kicker = REVIEW_DEFAULTS.kicker,
  text = REVIEW_DEFAULTS.text,
  sub = REVIEW_DEFAULTS.sub,
  duration = 141,
}) => {
  const f = useCurrentFrame();
  const T = REVIEW_T;
  const list = f < T.cut;
  const cam = reviewCam(f);
  const row = { x: 960, y: center(MISTAKE_ROW).y };
  const ptr = pathAt([{ f: 10, x: 1180, y: 700 }, { f: 34, ...row }], f);
  const ptrO = keysAt([[10, 0], [16, 1], [44, 1], [50, 0]], f);
  const sRow = toScreen(cam, row.x, row.y);

  // focus pulse, keyframes copied from globals.css: 1.6 s (48 f), `ease-out` (= bezier 0,0,0.58,1)
  // applied per keyframe interval; 0 → 70 %: spread 0 → 0.45 em while ink 35 % → 0; then nothing.
  const pt = interpolate(f, [T.pulse, T.pulse + 48 * 0.7], [0, 1], { ...CL, easing: Easing.bezier(0, 0, 0.58, 1) });
  const spread = 0.45 * EM * pt;
  const pulseInk = f < T.pulse + 48 * 0.7 ? 0.35 * (1 - pt) : 0;
  const w = FOCUS_WORD;

  return (
    <AbsoluteFill style={{ background: LIGHT.paper, overflow: 'hidden' }}>
      <PageCam cam={cam}>
        {list ? (
          <Layers layers={[{ tex: 'mistakes', opacity: 1 }]} s={cam.s} />
        ) : (
          <>
            <Layers layers={[{ tex: 'seeded-full', opacity: 1 }]} s={cam.s} />
            {f >= T.pulse && pulseInk > 0 ? (
              <div
                style={{
                  position: 'absolute',
                  left: w.x,
                  top: w.y,
                  width: w.w,
                  height: w.h,
                  borderRadius: 0.3 * EM,
                  // an outer box-shadow paints only outside the border box: the word is never covered
                  boxShadow: `0 0 0 ${spread}px ${alpha(LIGHT.ink, pulseInk)}`,
                }}
              />
            ) : null}
          </>
        )}
      </PageCam>
      {/* during the push the list's last row reaches the bottom edge: feather it (review round 2 N3) */}
      <Feather paper={LIGHT.paper} top={featherAt(cam.s)} bottom={list ? interpolate(cam.s, [1.3, 1.4], [0, 1], CL) : featherAt(cam.s)} />
      {list ? (
        <>
          <ConfirmRings frame={f} at={T.click} x={sRow.x} y={sRow.y} />
          <TouchRing {...toScreen(cam, ptr.x, ptr.y)} opacity={ptrO} press={pressAt(f, T.click)} />
        </>
      ) : null}
      <Dip opacity={dipOpacity(f, T.cut, 6, 6)} paper={LIGHT.paper} />
      <Caption frame={f} from={CAPTION_COPY.review!.from} duration={duration} kicker={kicker} text={text} sub={sub} />
    </AbsoluteFill>
  );
};
