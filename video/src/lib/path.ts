// Keyframed 2D point paths (pointer travel). Every leg eases with the film's symmetric curve.
import { interpolate } from 'remotion';
import { EASE } from '../theme';

export type PathKey = { f: number; x: number; y: number };

export const pathAt = (keys: PathKey[], frame: number) => {
  if (frame <= keys[0].f) return { x: keys[0].x, y: keys[0].y };
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (frame <= b.f) {
      const t = interpolate(frame, [a.f, b.f], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE });
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
  }
  const l = keys[keys.length - 1];
  return { x: l.x, y: l.y };
};

/** Piecewise-linear opacity from [frame, value] pairs. */
export const keysAt = (pairs: [number, number][], frame: number) =>
  interpolate(
    frame,
    pairs.map((p) => p[0]),
    pairs.map((p) => p[1]),
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
