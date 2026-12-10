// Stacked texture states inside a PageCam. Each later layer is drawn over the earlier ones at its
// own opacity, so a cross-fade between two captures of one page load (pixel-identical geometry)
// only changes what actually changed (a tint, a toast, a timer digit).
import React from 'react';
import { Box, State } from './PageCam';
import { cutFor } from '../layout';

export type Layer = { tex: string; opacity: number };

/** The app header (y < 49) is never part of the film's picture. */
const NO_HEADER: Box = { x: 0, y: 49, w: 1920, h: 1251 };

export const Layers: React.FC<{ layers: Layer[]; s: number; clip?: Box }> = ({ layers, s, clip = NO_HEADER }) => {
  // Skip layers fully covered by a later opaque one.
  let first = 0;
  layers.forEach((l, i) => {
    if (l.opacity >= 1) first = i;
  });
  const clipPath = `inset(${clip.y}px ${1920 - clip.x - clip.w}px ${1300 - clip.y - clip.h}px ${clip.x}px)`;
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1300, clipPath }}>
      {layers.slice(first).map((l, i) =>
        l.opacity > 0 ? <State key={`${l.tex}-${i}`} tex={l.tex} cut={cutFor(l.tex)} s={s} opacity={l.opacity} /> : null,
      )}
    </div>
  );
};

/** Opacity of a state that fades in over [a, b]. */
export const fadeIn = (frame: number, a: number, b: number) => (frame <= a ? 0 : frame >= b ? 1 : (frame - a) / (b - a));
