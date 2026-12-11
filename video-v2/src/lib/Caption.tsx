// Captions (DESIGN §3, §13): Inter SemiBold 56/64, -0.012em, the app's label colour for the frame's
// theme. In: 12 frames, opacity and 8 px rise, ease-out-soft. Out: 10 frames, opacity only.
// Lines are broken by hand (\n) so the measured ink box in the caption check is exact.
import React from 'react';
import { interpolate } from 'remotion';
import { DARK, EASE_SOFT, LIGHT, SANS } from '../theme';
import { CAPTION_IN, CAPTION_OUT } from '../timeline';

export const CAPTION_SIZE = 56;
export const CAPTION_LH = 64;

export const captionOpacity = (t: number, dur: number) =>
  Math.min(
    interpolate(t, [0, CAPTION_IN], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE_SOFT }),
    interpolate(t, [dur - CAPTION_OUT, dur], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
  );

export const Caption: React.FC<{ text: string; t: number; dur: number; x: number; y: number; w: number; align?: 'left' | 'center'; dark: boolean; size?: number }> = ({
  text, t, dur, x, y, w, align = 'left', dark, size = CAPTION_SIZE,
}) => {
  if (t < 0 || t > dur) return null;
  const rise = interpolate(t, [0, CAPTION_IN], [8, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE_SOFT });
  return (
    <div
      style={{
        position: 'absolute', left: x, top: y + rise, width: w, opacity: captionOpacity(t, dur),
        fontFamily: SANS, fontWeight: 600, fontSize: size, lineHeight: `${CAPTION_LH}px`, letterSpacing: '-0.012em',
        color: (dark ? DARK : LIGHT).label, whiteSpace: 'pre', textAlign: align,
      }}
    >
      {text}
    </div>
  );
};
