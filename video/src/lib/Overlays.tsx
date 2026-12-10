// Small film-built overlays shared by several shots: touch ring, click ripple, confirm rings,
// edge feather, paper dip. None of them is ever drawn with a fill over Arabic text.
import React from 'react';
import { AbsoluteFill, Easing, interpolate } from 'remotion';
import { alpha, LIGHT, Palette } from '../theme';

const CL = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** Hollow "touch ring" pointer (screen px). Press = 0.86 scale (3 f down, 4 f back). */
export const TouchRing: React.FC<{ x: number; y: number; opacity: number; press?: number; size?: number; ink?: string }> = ({
  x,
  y,
  opacity,
  press = 1,
  size = 104,
  ink = LIGHT.ink,
}) =>
  opacity <= 0 ? null : (
    <div
      style={{
        position: 'absolute',
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        borderRadius: '50%',
        border: `3px solid ${alpha(ink, 0.55)}`,
        boxSizing: 'border-box',
        opacity,
        transform: `scale(${press})`,
      }}
    />
  );

/** Press curve for a click at `at`: 1 → 0.86 over 3 f, back over 4 f. */
export const pressAt = (frame: number, at: number) =>
  frame < at || frame > at + 7
    ? 1
    : frame <= at + 3
      ? interpolate(frame, [at, at + 3], [1, 0.86], { ...CL, easing: Easing.out(Easing.quad) })
      : interpolate(frame, [at + 3, at + 7], [0.86, 1], { ...CL, easing: Easing.inOut(Easing.quad) });

/**
 * Click ripple (input-trigger-moves · cursor-performance, kept values): diameter 60→380 out-cubic
 * over 22 f; opacity 0.9→0 *linear* over 26 f (decoupled from the spread); stroke 9→3 px.
 * Stroke only, so the glyphs under it are never filled over. `strength` scales the peak opacity.
 */
export const Ripple: React.FC<{ frame: number; at: number; x: number; y: number; ink?: string; strength?: number; maxD?: number }> = ({
  frame,
  at,
  x,
  y,
  ink = LIGHT.ink,
  strength = 0.5,
  maxD = 380,
}) => {
  if (frame < at || frame >= at + 26) return null;
  const d = interpolate(frame, [at, at + 22], [60, maxD], { ...CL, easing: Easing.out(Easing.cubic) });
  const o = interpolate(frame, [at, at + 26], [0.9, 0], CL) * strength;
  const bw = interpolate(frame, [at, at + 22], [9, 3], { ...CL, easing: Easing.out(Easing.cubic) });
  return (
    <div
      style={{
        position: 'absolute',
        left: x - d / 2,
        top: y - d / 2,
        width: d,
        height: d,
        borderRadius: '50%',
        border: `${bw}px solid ${ink}`,
        boxSizing: 'border-box',
        opacity: o,
      }}
    />
  );
};

/** Click confirm (type-and-filter, kept values): two rings 3 f apart, 10 f each, r 14→54 and 14→78, 2 px. */
export const ConfirmRings: React.FC<{ frame: number; at: number; x: number; y: number; ink?: string }> = ({ frame, at, x, y, ink = LIGHT.ink }) => (
  <>
    {[
      { d: 0, r: 54 },
      { d: 3, r: 78 },
    ].map(({ d, r }) => {
      const t0 = at + d;
      if (frame < t0 || frame > t0 + 10) return null;
      const rr = interpolate(frame, [t0, t0 + 10], [14, r], { ...CL, easing: Easing.out(Easing.quad) });
      const o = interpolate(frame, [t0, t0 + 10], [0.7, 0], CL);
      return (
        <div
          key={d}
          style={{
            position: 'absolute',
            left: x - rr,
            top: y - rr,
            width: rr * 2,
            height: rr * 2,
            borderRadius: '50%',
            border: `2px solid ${ink}`,
            boxSizing: 'border-box',
            opacity: o,
          }}
        />
      );
    })}
  </>
);

/** Top and bottom 84 px of the page zone (x ≥ 660) fade to paper, so partial lines dissolve. */
/** Paper feather at the top/bottom of the page zone. The outer `solid` part is fully opaque, so a
 *  text row cut by the frame edge disappears instead of reading as a sliced line (review P2-3). */
export const Feather: React.FC<{ paper: string; top?: number; bottom?: number; size?: number; solid?: number; topSize?: number; topSolid?: number }> = ({
  paper,
  top = 1,
  bottom = 1,
  size = 150,
  solid = 0.42,
  topSize = size,
  topSolid = solid,
}) => (
  <>
    {top > 0 ? (
      <div style={{ position: 'absolute', left: 660, right: 0, top: 0, height: topSize, opacity: top, background: `linear-gradient(${paper} 0%, ${paper} ${topSolid * 100}%, ${alpha(paper, 0)} 100%)` }} />
    ) : null}
    {bottom > 0 ? (
      <div style={{ position: 'absolute', left: 660, right: 0, bottom: 0, height: size, opacity: bottom, background: `linear-gradient(${alpha(paper, 0)} 0%, ${paper} ${(1 - solid) * 100}%, ${paper} 100%)` }} />
    ) : null}
  </>
);

/** Feather strength from the camera scale: none while the page is whole in frame. */
export const featherAt = (s: number) => interpolate(s, [1.0, 1.15], [0, 1], CL);

/**
 * Dip to paper (shot-transitions · BlackCardTransition fade timings, paper instead of black, no card).
 * Rises over `out` frames before `at`, falls over `inn` after.
 */
export const dipOpacity = (frame: number, at: number, out: number, inn: number) => {
  if (frame < at - out || frame >= at + inn) return 0;
  if (frame < at) return interpolate(frame, [at - out, at], [0, 1], { ...CL, easing: Easing.bezier(0.45, 0, 0.55, 1) });
  if (inn === 0) return 0;
  return interpolate(frame, [at, at + inn], [1, 0], { ...CL, easing: Easing.bezier(0.45, 0, 0.55, 1) });
};

export const Dip: React.FC<{ opacity: number; paper: string }> = ({ opacity, paper }) =>
  opacity <= 0 ? null : <AbsoluteFill style={{ background: paper, opacity }} />;

export const Stage: React.FC<{ palette?: Palette; children: React.ReactNode }> = ({ palette = LIGHT, children }) => (
  <AbsoluteFill style={{ background: palette.paper, overflow: 'hidden' }}>{children}</AbsoluteFill>
);
