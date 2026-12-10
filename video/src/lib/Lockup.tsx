// Brand lockup (styleframe E): icon glyph, wordmark, hairline, tagline. Layout values are the
// styleframe's: icon 168 px, wordmark 124/600/−0.035em with 34 px margins, hairline 544×1 in the
// ring colour (the surah-header rule), tagline 36/400 muted.
import React from 'react';
import { Img, staticFile } from 'remotion';
import { LIGHT, SANS } from '../theme';

export type LockupAnim = {
  glyph: number; // icon opacity (the Arabic glyph only fades)
  letter: (i: number) => number; // per-letter press progress 0..1 (Latin only)
  rule: number; // hairline draw 0..1 from the centre outwards
  tagChars: number; // typed characters (Infinity = whole line)
  tagOpacity: number;
  cursor: boolean;
};

export const Lockup: React.FC<{ wordmark: string; tagline: string; anim: LockupAnim }> = ({ wordmark, tagline, anim }) => {
  const shown = tagline.slice(0, Math.max(0, Math.min(tagline.length, anim.tagChars)));
  const rest = tagline.slice(shown.length);
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: SANS,
        color: LIGHT.ink,
        WebkitFontSmoothing: 'antialiased',
      }}
    >
      <Img src={staticFile('brand/icon-512.png')} style={{ width: 168, height: 168, display: 'block', opacity: anim.glyph }} />
      <div
        style={{
          fontSize: 124,
          fontWeight: 600,
          lineHeight: 1,
          letterSpacing: '-0.035em',
          margin: '34px 0',
          whiteSpace: 'pre',
          display: 'inline-flex',
          alignItems: 'flex-end',
        }}
      >
        {wordmark.split('').map((ch, i) => {
          const t = anim.letter(i);
          return (
            <span
              key={i}
              style={{
                display: 'inline-block',
                opacity: t,
                transform: t < 1 ? `scale(${1.6 - 0.6 * t})` : undefined,
                transformOrigin: 'center bottom',
                filter: t < 1 ? `blur(${(1 - t) * 6}px)` : undefined,
              }}
            >
              {ch}
            </span>
          );
        })}
      </div>
      <div style={{ width: 544, height: 1, background: LIGHT.ring, opacity: 0.8, transform: `scaleX(${anim.rule})` }} />
      <div
        style={{
          marginTop: 34,
          fontSize: 36,
          lineHeight: 1,
          fontWeight: 400,
          letterSpacing: '0.01em',
          color: LIGHT.mutedFg,
          whiteSpace: 'pre',
          position: 'relative',
          opacity: anim.tagOpacity,
        }}
      >
        <span>{shown}</span>
        <span style={{ position: 'relative' }}>
          <span
            style={{
              position: 'absolute',
              left: 3,
              top: 2,
              width: 16,
              height: 34,
              background: LIGHT.ink,
              opacity: anim.cursor ? 0.75 : 0,
            }}
          />
        </span>
        <span style={{ opacity: 0 }}>{rest}</span>
      </div>
    </div>
  );
};
