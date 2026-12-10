// Adapted from video-shotcraft assets/lib/PageCam.tsx (template/src/aifl/live/PageCam.tsx).
// Flat mode only: no rotation, perspective, DOF or blur anywhere in this film (reverence rule).
// Magnification goes through the CSS `zoom` property (layout-level), so textures rasterise at the
// enlarged device size and sample down from the 2x/4x sources (aesthetic rule Q2).
//
// Mapping: screen = (app − c) · s + (960, 540). Children are positioned in app CSS px, the same
// coordinate system as src/layout.json (viewport 1920×1300).
import React from 'react';
import { Img, interpolate, staticFile } from 'remotion';

export type Cam = { cx: number; cy: number; s: number };
export type CamKey = Cam & { frame: number; ease?: (t: number) => number };

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** One progress value drives aim and scale together (one camera, one move). */
export const camAt = (keys: CamKey[], frame: number): Cam => {
  if (frame <= keys[0].frame) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (frame <= b.frame) {
      const t = interpolate(frame, [a.frame, b.frame], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: b.ease,
      });
      return { cx: lerp(a.cx, b.cx, t), cy: lerp(a.cy, b.cy, t), s: lerp(a.s, b.s, t) };
    }
  }
  return keys[keys.length - 1];
};

export const toScreen = (cam: Cam, x: number, y: number) => ({
  x: (x - cam.cx) * cam.s + 960,
  y: (y - cam.cy) * cam.s + 540,
});

export const VIEW = { w: 1920, h: 1300 };

/** Camera layer. Everything inside is in app px. */
export const PageCam: React.FC<{ cam: Cam; children: React.ReactNode }> = ({ cam, children }) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      top: 0,
      width: VIEW.w,
      height: VIEW.h,
      zoom: cam.s,
      transform: `translate(${960 / cam.s - cam.cx}px, ${540 / cam.s - cam.cy}px)`,
      transformOrigin: '0 0',
    }}
  >
    {children}
  </div>
);

export type Box = { x: number; y: number; w: number; h: number };

/** A 2x full-viewport texture (public/tex/<name>.png), drawn at its CSS size. */
export const Tex: React.FC<{ name: string; opacity?: number; clip?: Box }> = ({ name, opacity = 1, clip }) =>
  opacity <= 0 ? null : (
    <Img
      src={staticFile(`tex/${name}.png`)}
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: VIEW.w,
        height: VIEW.h,
        opacity,
        clipPath: clip ? `inset(${clip.y}px ${VIEW.w - clip.x - clip.w}px ${VIEW.h - clip.y - clip.h}px ${clip.x}px)` : undefined,
      }}
    />
  );

/** A 4x cutout (public/cut/<name>.png) placed at its whole-px CSS box. */
export const Cut: React.FC<{ name: string; box: Box; opacity?: number }> = ({ name, box, opacity = 1 }) =>
  opacity <= 0 ? null : (
    <Img
      src={staticFile(`cut/${name}.png`)}
      style={{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, opacity }}
    />
  );

/** 4x cutouts are cross-faded in above 1.2× (band 1.12–1.24, i.e. a few frames of any push). */
export const hiresAt = (s: number) =>
  interpolate(s, [1.12, 1.24], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

/** A textured state: the 2x texture plus, when magnified, its 4x cutout on top. */
export const State: React.FC<{ tex: string; cut?: { name: string; box: Box }; s: number; opacity?: number }> = ({ tex, cut, s, opacity = 1 }) => {
  const hi = cut ? hiresAt(s) : 0;
  return (
    <div style={{ position: 'absolute', inset: 0, opacity }}>
      <Tex name={tex} />
      {cut && hi > 0 ? <Cut name={cut.name} box={cut.box} opacity={hi} /> : null}
    </div>
  );
};
