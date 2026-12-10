// Shot 5 · scripts. Card: segmented-thumb-hero (demos/interaction/segmented-thumb-hero/SegmentedThumbHero.tsx).
// Kept: thumb slide exactly 8 f Easing.out(cubic); pointer press 0.86 (3 f down, 4 f back); a
// 12 f ripple ring, 4 px stroke, out-quad, from the clicked segment. Changed (DESIGN §2): the
// control is the product's Script control at ×1.7 (554 px) in the caption column, three segments,
// one adjacent step per click, no icon pop; the page beside it is the effect.
// Page changes are dips of the page to paper (never slides); the lights-down is a cross-dissolve of
// two captures with identical geometry (asserted at capture time).
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { SCRIPT } from '../cams';
import { Caption, CAPTION_X, CAPTION_W } from '../lib/Caption';
import { fadeIn, Layers } from '../lib/Layers';
import { Feather, featherAt, pressAt, TouchRing } from '../lib/Overlays';
import { PageCam } from '../lib/PageCam';
import { keysAt, pathAt } from '../lib/path';
import { CAPTION_COPY } from '../timeline';
import { EASE, mixPalette, Palette, SANS } from '../theme';

const CL = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const SCRIPTS_T = { click1: 32, lightsFrom: 92, lightsTo: 118, click2: 164 };
/** Content fades to the ground over these frames before the end; the dip then runs on an empty frame. */
const EXIT_F = 18;
const EXIT_GAP = 10;
export const SCRIPTS_DEFAULTS = {
  kicker: CAPTION_COPY.scripts!.kicker,
  text: CAPTION_COPY.scripts!.text,
  options: 'Uthmani,Tajweed,IndoPak',
};

// Segmented control geometry (product Segmented at the caption-column width; labels 32 px, review P1-3).
export const SEG = { top: 742, w: CAPTION_W, h: 80, pad: 4, rTrack: 19, rThumb: 16 };
const segW = (SEG.w - SEG.pad * 2) / 3;
export const segCenter = (i: number) => ({ x: CAPTION_X + SEG.pad + segW * (i + 0.5), y: SEG.top + SEG.h / 2 });

const Segmented: React.FC<{ frame: number; palette: Palette; options: string[]; thumb: number; ripple?: { at: number; i: number }[]; opacity: number; rise: number }> = ({
  frame,
  palette,
  options,
  thumb,
  ripple = [],
  opacity,
  rise,
}) => (
  <div
    style={{
      position: 'absolute',
      left: CAPTION_X,
      top: SEG.top,
      width: SEG.w,
      height: SEG.h,
      padding: SEG.pad,
      boxSizing: 'border-box',
      borderRadius: SEG.rTrack,
      background: palette.segTrack,
      opacity,
      transform: `translateY(${rise}px)`,
      fontFamily: SANS,
    }}
  >
    <div
      style={{
        position: 'absolute',
        left: SEG.pad + thumb * segW,
        top: SEG.pad,
        width: segW,
        height: SEG.h - SEG.pad * 2,
        borderRadius: SEG.rThumb,
        background: palette.segThumb,
        boxShadow: '0 1px 3px rgba(0,0,0,.10), 0 1px 2px -1px rgba(0,0,0,.10)',
      }}
    />
    {options.map((o, i) => {
      const on = Math.max(0, 1 - Math.abs(thumb - i));
      return (
        <div
          key={o}
          style={{
            position: 'absolute',
            left: SEG.pad + i * segW,
            top: SEG.pad,
            width: segW,
            height: SEG.h - SEG.pad * 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 32,
            fontWeight: 500,
            color: on > 0.5 ? palette.ink : palette.mutedFg,
            WebkitFontSmoothing: 'antialiased',
          }}
        >
          {o}
        </div>
      );
    })}
    {ripple.map(({ at, i }) => {
      const t = interpolate(frame, [at, at + 12], [0, 1], { ...CL, easing: Easing.out(Easing.quad) });
      if (frame < at || t >= 1) return null;
      const d = 260 * t;
      return (
        <div
          key={at}
          style={{
            position: 'absolute',
            left: SEG.pad + segW * (i + 0.5) - d / 2,
            top: SEG.h / 2 - d / 2,
            width: d,
            height: d,
            borderRadius: '50%',
            border: `4px solid ${palette.mutedFg}`,
            boxSizing: 'border-box',
            opacity: 1 - t,
          }}
        />
      );
    })}
  </div>
);

export const Scripts: React.FC<Partial<typeof SCRIPTS_DEFAULTS> & { duration?: number }> = ({
  kicker = SCRIPTS_DEFAULTS.kicker,
  text = SCRIPTS_DEFAULTS.text,
  options = SCRIPTS_DEFAULTS.options,
  duration = 242,
}) => {
  const f = useCurrentFrame();
  const T = SCRIPTS_T;
  const dark = interpolate(f, [T.lightsFrom, T.lightsTo], [0, 1], { ...CL, easing: EASE });
  const pal = mixPalette(dark);
  const thumb =
    interpolate(f, [T.click1, T.click1 + 8], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) }) +
    interpolate(f, [T.click2, T.click2 + 8], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });

  // Page: Uthmani light → (dip) Tajweed light → (lights down) Tajweed dark → (dip) IndoPak dark.
  const uthmani = 1 - fadeIn(f, 36, 46);
  const tajweed = fadeIn(f, 46, 60) * (1 - fadeIn(f, T.click2 + 4, T.click2 + 14));
  const indopak = fadeIn(f, T.click2 + 14, T.click2 + 28);
  // Before the dip the page, caption and control fade to the (dark) ground, so the dip to paper
  // runs over an empty frame instead of greying the page (review P2-5).
  const exitFade = 1 - fadeIn(f, duration - EXIT_F, duration - EXIT_GAP);
  // One glyph group; its opacity is the dip. Inside it, only the current phase's captures.
  const pageOpacity = (f < 46 ? uthmani : f < T.click2 + 14 ? tajweed : indopak) * exitFade;
  const layers =
    f < 46
      ? [{ tex: 'seeded-full', opacity: 1 }]
      : f < T.click2 + 14
        ? [
            { tex: 'tajweed-light', opacity: 1 },
            { tex: 'tajweed-dark', opacity: dark },
          ]
        : [{ tex: 'indopak-dark', opacity: 1 }];

  const c1 = segCenter(1);
  const c2 = segCenter(2);
  // After each click the hand drops below the control, so no label is covered during the holds...
  const rest = (c: { x: number; y: number }) => ({ x: c.x, y: SEG.top + SEG.h + 74 });
  const ptr = pathAt(
    [
      { f: 10, x: 40, y: 1120 },
      { f: 30, ...c1 },
      { f: T.click1 + 6, ...c1 },
      { f: T.click1 + 20, ...rest(c1) },
      { f: T.click2 - 14, ...rest(c1) },
      { f: T.click2 - 2, ...c2 },
      { f: T.click2 + 6, ...c2 },
      { f: T.click2 + 20, ...rest(c2) },
    ],
    f,
  );
  // ...and fades while it drops: the holds show the control and the page alone.
  const ptrO = keysAt([[10, 0], [18, 1], [T.click1 + 8, 1], [T.click1 + 20, 0], [T.click2 - 16, 0], [T.click2 - 8, 1], [T.click2 + 8, 1], [T.click2 + 20, 0]], f);
  const press = Math.min(pressAt(f, T.click1), pressAt(f, T.click2));
  const ctrlIn = interpolate(f, [20, 32], [0, 1], { ...CL, easing: Easing.out(Easing.quad) });
  const exit = exitFade;

  return (
    <AbsoluteFill style={{ background: pal.paper, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0 }}>
        <PageCam cam={SCRIPT}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1300, opacity: pageOpacity }}>
            <Layers layers={layers} s={SCRIPT.s} />
          </div>
        </PageCam>
      </div>
      <Feather paper={pal.paper} top={0} bottom={featherAt(SCRIPT.s)} />
      <Caption frame={f} from={CAPTION_COPY.scripts!.from} duration={duration - EXIT_GAP} kicker={kicker} text={text} palette={pal} top={250} />
      <Segmented
        frame={f}
        palette={pal}
        options={options.split(',')}
        thumb={thumb}
        ripple={[
          { at: T.click1, i: 1 },
          { at: T.click2, i: 2 },
        ]}
        opacity={ctrlIn * exit}
        rise={(1 - ctrlIn) * 14}
      />
      <TouchRing x={ptr.x} y={ptr.y} opacity={ptrO} press={press} ink={pal.ink} />
    </AbsoluteFill>
  );
};
