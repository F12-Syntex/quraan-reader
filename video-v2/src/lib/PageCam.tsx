// origin: video-shotcraft assets/lib/PageCam.tsx (template/src/aifl/live/PageCam.tsx), flat mode only.
// Adapted for real footage (DESIGN §6): the "page texture" is a recorded take (OffthreadVideo) and the
// camera is K(s, x0, y0) instead of (cx, cy, zoom) — the same flat transform, cx = x0 + 960/s.
// The 3D mode is not used: rotating the mushaf page resamples the Arabic at an angle (DESIGN §15.3).
import React from 'react';
import { AbsoluteFill, OffthreadVideo, staticFile } from 'remotion';
import { TAKES } from '../takes';
import type { K, TakeId } from '../timeline';

/** Draws a take so that css point (x0, y0) sits at the output's top-left at s output px per css px. */
export const PageCam: React.FC<{ take: TakeId; trimBefore: number; k: K; background?: string }> = ({ take, trimBefore, k, background }) => {
  const t = TAKES[take];
  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: background }}>
      <OffthreadVideo
        src={staticFile(`clips/${take}.mp4`)}
        trimBefore={trimBefore || undefined}
        muted
        style={{ position: 'absolute', left: -k.x0 * k.s, top: -k.y0 * k.s, width: t.w * k.s, height: t.h * k.s, maxWidth: 'none' }}
      />
    </AbsoluteFill>
  );
};
