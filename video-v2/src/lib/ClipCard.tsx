// origin: video-shotcraft assets/lib/ClipCard.tsx. Adapted (DESIGN §15.8): width and height instead of
// a square size; the dark card styling is replaced by the app's tokens — a plain rounded frame with
// the app's umber shadow, no bezel, notch, caption bar or device art. The loop machinery is dropped
// (every clip here plays once, inside its shot).
import React from 'react';
import { OffthreadVideo, staticFile } from 'remotion';
import { SHADOW } from '../theme';

export const ClipCard: React.FC<{
  src: string; // path under public/
  width: number;
  height: number;
  radius: number;
  trimBefore?: number;
  shadow?: number; // 0-1, scales the app's shadow (the vertical cut fades it out at full bleed)
  /** Optional inner offset: draws the clip at (dx, dy) with this size inside the frame (vertical full bleed). */
  inner?: { dx: number; dy: number; w: number; h: number };
  style?: React.CSSProperties;
}> = ({ src, width, height, radius, trimBefore, shadow = 1, inner, style }) => (
  <div
    style={{
      width,
      height,
      borderRadius: radius,
      overflow: 'hidden',
      position: 'relative',
      boxShadow: shadow > 0.001 ? SHADOW.replace(/\/ \.(\d+)\)/g, (_, a) => `/ ${(Number('0.' + a) * shadow).toFixed(3)})`) : 'none',
      ...style,
    }}
  >
    <OffthreadVideo
      src={staticFile(src)}
      trimBefore={trimBefore || undefined}
      muted
      style={{ position: 'absolute', left: inner?.dx ?? 0, top: inner?.dy ?? 0, width: inner?.w ?? width, height: inner?.h ?? height, maxWidth: 'none', display: 'block' }}
    />
  </div>
);
