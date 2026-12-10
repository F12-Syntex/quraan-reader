// Shot 1 · brand open. Card: brand-ink-open (demos/typography/brand-ink-open/BrandInkOpen.tsx).
// Kept: letterpress per letter (scale 1.6→1, blur 6→0, origin centre-bottom, 12 f, bezier
// 0.2,0.7,0.25,1), tagline typed at 0.7 f/char with a block cursor, the complete lockup static for
// ≥ 30 f, exit 7 f (rise 40, fade). Changed: the crosshair becomes the surah-header hairline drawn
// from the centre; no amber glint (the film's only accent is mistake red); the Arabic glyph only
// fades, and the exit has no scale (the card's 0.88 would scale the ح glyph; storyboard: rise + fade).
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { Lockup } from '../lib/Lockup';
import { LOCKUP } from '../timeline';
import { LIGHT } from '../theme';

const CL = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const OPEN_DEFAULTS = { ...LOCKUP.open };

export const Open: React.FC<Partial<typeof OPEN_DEFAULTS> & { duration?: number }> = ({ wordmark = OPEN_DEFAULTS.wordmark, tagline = OPEN_DEFAULTS.tagline, duration = 81 }) => {
  const f = useCurrentFrame();
  const TAG_START = 16;
  const PER_CHAR = 0.7;
  const tagDone = TAG_START + tagline.length * PER_CHAR;
  const exitAt = duration - 7;
  const out = interpolate(f, [exitAt, duration], [0, 1], { ...CL, easing: Easing.bezier(0.4, 0, 0.5, 1) });
  const cursor = f >= TAG_START && (f < tagDone || (f < exitAt - 6 && Math.floor((f - tagDone) / 6) % 2 === 0));
  return (
    <AbsoluteFill style={{ background: LIGHT.paper }}>
      <div style={{ position: 'absolute', inset: 0, opacity: 1 - out, transform: `translateY(${-40 * out}px)` }}>
        <Lockup
          wordmark={wordmark}
          tagline={tagline}
          anim={{
            glyph: interpolate(f, [8, 20], [0, 1], CL),
            letter: (i) => interpolate(f, [8 + i * 2.4, 20 + i * 2.4], [0, 1], { ...CL, easing: Easing.bezier(0.2, 0.7, 0.25, 1) }),
            rule: interpolate(f, [0, 16], [0, 1], { ...CL, easing: Easing.bezier(0.3, 0, 0.2, 1) }),
            tagChars: Math.floor(Math.max(0, f - TAG_START) / PER_CHAR),
            tagOpacity: 1,
            cursor,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
