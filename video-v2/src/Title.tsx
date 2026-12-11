// S12 / V8: the real app icon file, the manifest name and the manifest description on canvas.
import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { EASE_SOFT, LIGHT, SANS, SHADOW } from './theme';
import { TITLE_IN } from './timeline';

export const TITLE = { name: 'Hifz Reader', description: 'A calm Quran reader for memorisation.' }; // public/manifest.webmanifest

export const Title: React.FC<{ layout: 'wide' | 'tall' }> = ({ layout }) => {
  const t = useCurrentFrame();
  const k = interpolate(t, [TITLE_IN, TITLE_IN + 20], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE_SOFT });
  const tall = layout === 'tall';
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', opacity: k, transform: `translateY(${12 * (1 - k)}px)` }}>
      <Img src={staticFile('brand/icon-512.png')} style={{ width: 192, height: 192, borderRadius: 44, boxShadow: SHADOW }} />
      <div style={{ marginTop: tall ? 56 : 44, fontFamily: SANS, fontWeight: 600, fontSize: 72, lineHeight: '84px', letterSpacing: '-0.012em', color: LIGHT.label }}>{TITLE.name}</div>
      <div style={{ marginTop: 10, fontFamily: SANS, fontWeight: 400, fontSize: 34, lineHeight: '44px', color: LIGHT.labelSecondary, textAlign: 'center', whiteSpace: 'pre' }}>
        {tall ? 'A calm Quran reader\nfor memorisation.' : TITLE.description}
      </div>
    </AbsoluteFill>
  );
};
