// Shots 3a + 3b · recite, tap, range, undo. Card: input-trigger-moves · cursor-performance
// (demos/interaction/input-trigger-moves/CursorPerformancePunchIn.tsx).
// Kept: the push starts on the click frame (12 f out-cubic), holds, eases back (18 f in-out);
// ripple 60→380 px out-cubic over 22 f with opacity 0.9→0 linear over 26 f (decoupled); press
// 0.86. Changed (DESIGN §2): hollow touch ring instead of an arrow, no overshoot, push F→TAP lands
// on a caption-safe composition; 3b is the same hand at one calm zoom (no second punch-in).
// Every tint, outline, toast and timer comes from a real capture of one page load (session/*).
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { F, P, R, TAP, TOAST } from '../cams';
import { center, START_BTN, UNDO_BTN, WORD } from '../layout';
import { Caption } from '../lib/Caption';
import { fadeIn, Layers } from '../lib/Layers';
import { Feather, featherAt, pressAt, Ripple, TouchRing } from '../lib/Overlays';
import { Cam, camAt, PageCam, toScreen } from '../lib/PageCam';
import { keysAt, pathAt } from '../lib/path';
import { CAPTION_COPY } from '../timeline';
import { alpha, EASE, EASE_OUT, LIGHT, SANS, TINT_ALPHA } from '../theme';

const CL = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

const Pointer: React.FC<{ cam: Cam; p: { x: number; y: number }; opacity: number; press: number; hold?: number }> = ({ cam, p, opacity, press, hold = 0 }) => {
  const s = toScreen(cam, p.x, p.y);
  // DESIGN risk 5: diameter ≥ word width + 24 px on screen (words here are ~70 app px wide)
  const size = Math.max(104, 70 * cam.s + 24);
  return (
    <>
      <TouchRing x={s.x} y={s.y} opacity={opacity} press={press} size={size} />
      {hold > 0 && hold < 1 ? (
        // long-press progress: a thin arc around the ring (450 ms in the product = 14 f)
        <svg width={size + 20} height={size + 20} style={{ position: 'absolute', left: s.x - size / 2 - 10, top: s.y - size / 2 - 10, transform: 'rotate(-90deg)' }}>
          <circle cx={size / 2 + 10} cy={size / 2 + 10} r={size / 2 + 6} fill="none" stroke={alpha(LIGHT.ink, 0.55)} strokeWidth={2} pathLength={100} strokeDasharray={100} strokeDashoffset={100 - hold * 100} />
        </svg>
      ) : null}
    </>
  );
};

const Chips: React.FC<{ frame: number; taps: number[] }> = ({ frame, taps }) => (
  <div style={{ display: 'inline-flex', gap: 14, marginTop: 34 }}>
    {[1, 2, 3].map((n) => {
      const on = Math.min(fadeIn(frame, taps[n - 1], taps[n - 1] + 5), n < 3 ? 1 - fadeIn(frame, taps[n], taps[n] + 5) : 1);
      return (
        <span
          key={n}
          style={{
            fontFamily: SANS,
            fontSize: 34,
            fontWeight: 500,
            lineHeight: 1,
            padding: '12px 18px',
            borderRadius: 10,
            fontVariantNumeric: 'tabular-nums',
            color: on > 0.5 ? LIGHT.ink : alpha(LIGHT.mutedFg, 0.6),
            background: alpha(LIGHT.mistake, TINT_ALPHA[n] * on),
          }}
        >
          ×{n}
        </span>
      );
    })}
  </div>
);

/** 3b: what the product's toast says, at caption size (review round 2). The toast itself is dimmed
 *  to texture at R, where it would be ≈ 18 px; the texts are the product's own toast strings. */
const ToastChip: React.FC<{ frame: number }> = ({ frame }) => {
  const T = RANGE_T;
  const one = fadeIn(frame, T.stray, T.stray + 5) * (1 - fadeIn(frame, T.undo, T.undo + 5));
  const five = fadeIn(frame, T.end, T.end + 5);
  const chip = (label: string, o: number, level: number) => (
    <span
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        whiteSpace: 'nowrap',
        fontFamily: SANS,
        fontSize: 34,
        fontWeight: 500,
        lineHeight: 1,
        padding: '12px 18px',
        borderRadius: 10,
        color: LIGHT.ink,
        background: alpha(LIGHT.mistake, TINT_ALPHA[level]),
        opacity: o,
      }}
    >
      {label}
    </span>
  );
  return (
    <div style={{ position: 'relative', height: 58, marginTop: 34 }}>
      {chip('Marked', one, 1)}
      {chip('Marked 5 words', five, 1)}
    </div>
  );
};

/** App box of the Undo toast (with its shadow), dimmed to texture where it is too small to read. */
const TOAST_VEIL = { x: 772, y: 1148, w: 376, h: 80 };
const toastVeil = (s: number) => interpolate(s, [1.45, 1.9], [0.6, 0], CL);

// ---------------------------------------------------------------------------------------------
// 3a · recite
// ---------------------------------------------------------------------------------------------
/** 3a and 3b share one caption top so the kept kicker does not move at the seam. */
const RECITE_CAPTION_TOP = 334;

// After tap ×3 the tinted word holds 30 f still (ripple gone at 146), then the camera glides to the
// toast "Marked ×3 · Undo" and holds it at ≥ 32 px (review P1-4); 3b leaves from there.
export const RECITE_T = { start: 38, taps: [80, 100, 120], toastFrom: 176, toastAt: 204 };
export const reciteCam = (f: number) => {
  const [t1] = RECITE_T.taps;
  return camAt(
    [
      { ...P, frame: 0 },
      { ...F, frame: 24, ease: EASE },
      { ...F, frame: t1 },
      { ...TAP, frame: t1 + 12, ease: EASE_OUT }, // push starts on the click frame
      { ...TAP, frame: RECITE_T.toastFrom },
      { ...TOAST, frame: RECITE_T.toastAt, ease: EASE },
    ],
    f,
  );
};
export const rangeCam = (f: number) => camAt([{ ...TOAST, frame: 0 }, { ...R, frame: 24, ease: EASE }], f);
/** Top feather for the toast composition: solid over the last row (cut by the frame top). */
const toastFeather = (s: number) => interpolate(s, [1.9, 2.4], [0, 1], CL);
export const RECITE_DEFAULTS = { kicker: CAPTION_COPY.recite!.kicker, text: CAPTION_COPY.recite!.text, sub: CAPTION_COPY.recite!.sub! };

export const Recite: React.FC<Partial<typeof RECITE_DEFAULTS> & { duration?: number }> = ({
  kicker = RECITE_DEFAULTS.kicker,
  text = RECITE_DEFAULTS.text,
  sub = RECITE_DEFAULTS.sub,
  duration = 244,
}) => {
  const f = useCurrentFrame();
  const [t1, t2, t3] = RECITE_T.taps;
  const cam = reciteCam(f);
  const word = center(WORD['3:4:6']);
  const start = center(START_BTN);
  const ptr = pathAt(
    [
      { f: 14, x: 1560, y: 1130 },
      { f: RECITE_T.start, ...start },
      { f: 48, ...start },
      { f: 78, ...word },
    ],
    f,
  );
  const ptrOpacity = keysAt([[14, 0], [22, 1], [128, 1], [138, 0]], f);
  const press = Math.min(pressAt(f, RECITE_T.start), pressAt(f, t1), pressAt(f, t2), pressAt(f, t3));
  const layers = [
    { tex: 'clean', opacity: 1 },
    { tex: 's1', opacity: fadeIn(f, 40, 48) }, // bar idle → active
    { tex: 's2', opacity: fadeIn(f, t1, t1 + 5) }, // tint level 1 (5 f, as the product)
    { tex: 's3', opacity: fadeIn(f, t2, t2 + 5) },
    { tex: 's4', opacity: fadeIn(f, t3, t3 + 5) },
    { tex: 's4b', opacity: f >= 158 ? 1 : 0 }, // the session timer ticks 0:03 → 0:04 (bar off frame here)
  ];
  const at = (p: { x: number; y: number }) => toScreen(cam, p.x, p.y);
  const sStart = at(start);
  const sWord = at(word);
  return (
    <AbsoluteFill style={{ background: LIGHT.paper, overflow: 'hidden' }}>
      <PageCam cam={cam}>
        <Layers layers={layers} s={cam.s} />
      </PageCam>
      {/* top feather from the start of the glide to the toast: no row is cut hard at y 0 (round 2 N1) */}
      <Feather paper={LIGHT.paper} top={Math.max(toastFeather(cam.s), fadeIn(f, RECITE_T.toastFrom, RECITE_T.toastFrom + 4))} topSize={300} topSolid={0.45} bottom={featherAt(cam.s)} />
      <Ripple frame={f} at={RECITE_T.start} x={sStart.x} y={sStart.y} strength={0.6} />
      {RECITE_T.taps.map((t) => (
        <Ripple key={t} frame={f} at={t} x={sWord.x} y={sWord.y} strength={0.35} />
      ))}
      <Pointer cam={cam} p={ptr} opacity={ptrOpacity} press={press} />
      <Caption frame={f} from={CAPTION_COPY.recite!.from} duration={duration} kicker={kicker} text={text} sub={sub} keepKicker="out" top={RECITE_CAPTION_TOP}>
        <Chips frame={f} taps={RECITE_T.taps} />
      </Caption>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------------
// 3b · range and undo
// ---------------------------------------------------------------------------------------------
export const RANGE_T = { stray: 28, undo: 52, pressFrom: 72, anchor: 86, end: 102 };
export const RANGE_DEFAULTS = { kicker: CAPTION_COPY.range!.kicker, text: CAPTION_COPY.range!.text, sub: CAPTION_COPY.range!.sub! };

export const Range: React.FC<Partial<typeof RANGE_DEFAULTS> & { duration?: number }> = ({
  kicker = RANGE_DEFAULTS.kicker,
  text = RANGE_DEFAULTS.text,
  sub = RANGE_DEFAULTS.sub,
  duration = 172,
}) => {
  const f = useCurrentFrame();
  const T = RANGE_T;
  const cam = rangeCam(f);
  const stray = center(WORD['3:6:5']);
  const undo = center(UNDO_BTN);
  const first = center(WORD['3:7:14']);
  const last = center(WORD['3:7:18']);
  const ptr = pathAt(
    [
      { f: 10, x: 1270, y: 820 },
      { f: T.stray - 2, ...stray },
      { f: T.stray + 2, ...stray },
      { f: T.undo - 2, ...undo },
      { f: T.undo + 4, ...undo },
      { f: T.pressFrom, ...first },
      { f: T.anchor + 2, ...first },
      { f: T.end - 2, ...last },
    ],
    f,
  );
  // the hand leaves before the ripple ends (T.end + 26): from there 3b is still until the dip
  const ptrOpacity = keysAt([[10, 0], [16, 1], [T.end + 8, 1], [T.end + 18, 0]], f);
  const longPress =
    f < T.pressFrom || f > T.anchor + 4
      ? 1
      : f <= T.pressFrom + 3
        ? interpolate(f, [T.pressFrom, T.pressFrom + 3], [1, 0.86], { ...CL, easing: Easing.out(Easing.quad) })
        : f <= T.anchor
          ? 0.86
          : interpolate(f, [T.anchor, T.anchor + 4], [0.86, 1], { ...CL, easing: Easing.inOut(Easing.quad) });
  const press = Math.min(pressAt(f, T.stray), pressAt(f, T.undo), pressAt(f, T.end), longPress);
  const hold = interpolate(f, [T.pressFrom, T.anchor], [0, 1], CL) * (f <= T.anchor ? 1 : 0);
  const layers = [
    { tex: 's4b', opacity: 1 },
    { tex: 's5', opacity: fadeIn(f, T.stray, T.stray + 5) }, // stray mark + toast "Marked"
    { tex: 's6', opacity: fadeIn(f, T.undo, T.undo + 5) }, // undone: mark and toast gone
    { tex: 's7', opacity: fadeIn(f, T.anchor, T.anchor + 5) }, // dashed range anchor
    { tex: 's8', opacity: fadeIn(f, T.end, T.end + 5) }, // five words, toast "Marked 5 words"
  ];
  const at = (p: { x: number; y: number }) => toScreen(cam, p.x, p.y);
  return (
    <AbsoluteFill style={{ background: LIGHT.paper, overflow: 'hidden' }}>
      <PageCam cam={cam}>
        <Layers layers={layers} s={cam.s} />
        <div style={{ position: 'absolute', left: TOAST_VEIL.x, top: TOAST_VEIL.y, width: TOAST_VEIL.w, height: TOAST_VEIL.h, background: LIGHT.paper, opacity: toastVeil(cam.s) }} />
      </PageCam>
      <Feather paper={LIGHT.paper} top={Math.max(featherAt(cam.s), toastFeather(cam.s))} topSize={cam.s > 1.9 ? 300 : 150} topSolid={0.45} bottom={0} />
      <Ripple frame={f} at={T.stray} {...at(stray)} strength={0.35} />
      <Ripple frame={f} at={T.undo} {...at(undo)} strength={0.6} />
      <Ripple frame={f} at={T.end} {...at(last)} strength={0.35} />
      <Pointer cam={cam} p={ptr} opacity={ptrOpacity} press={press} hold={hold} />
      <Caption frame={f} from={CAPTION_COPY.range!.from} duration={duration} kicker={kicker} text={text} sub={sub} keepKicker="in" top={RECITE_CAPTION_TOP}>
        <ToastChip frame={f} />
      </Caption>
    </AbsoluteFill>
  );
};
