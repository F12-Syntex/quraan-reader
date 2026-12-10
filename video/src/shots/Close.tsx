// Shot 10 · close. No card (minimal, new): the lockup fades in as one piece (24 f ease-in-out),
// the hairline draws under it (10–26), then static to the last frame. Ends on paper, in silence.
import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { Lockup } from '../lib/Lockup';
import { LOCKUP } from '../timeline';
import { EASE, LIGHT } from '../theme';

const CL = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const CLOSE_DEFAULTS = { ...LOCKUP.close };

export const Close: React.FC<Partial<typeof CLOSE_DEFAULTS> & { duration?: number }> = ({ wordmark = CLOSE_DEFAULTS.wordmark, tagline = CLOSE_DEFAULTS.tagline }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 24], [0, 1], { ...CL, easing: EASE });
  return (
    <AbsoluteFill style={{ background: LIGHT.paper }}>
      <div style={{ position: 'absolute', inset: 0, opacity: o }}>
        <Lockup
          wordmark={wordmark}
          tagline={tagline}
          anim={{
            glyph: 1,
            letter: () => 1,
            rule: interpolate(f, [10, 26], [0, 1], { ...CL, easing: EASE }),
            tagChars: Infinity,
            tagOpacity: 1,
            cursor: false,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
