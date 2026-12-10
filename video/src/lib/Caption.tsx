// Caption column (x 96–650), the film's narration. Adapted from video-shotcraft assets/lib/Caption.tsx:
// the 22 px mono info-strip is replaced by the DESIGN §4 type scale (Q11: sentence 66 px, sub 34 px,
// kicker 32 px), and the strip moves from the bottom of the frame to the left margin so it can
// never sit over Arabic text.
import React from 'react';
import { Easing, interpolate } from 'remotion';
import { LIGHT, Palette, SANS } from '../theme';

const CL = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const rise = (frame: number, at: number) => interpolate(frame, [at, at + 12], [0, 1], { ...CL, easing: Easing.out(Easing.quad) });

/** `*word*` marks the single accent word (mistake red). */
export const Accented: React.FC<{ text: string; accent: string }> = ({ text, accent }) => (
  <>
    {text.split(/(\*[^*]+\*)/).map((part, i) =>
      part.startsWith('*') ? (
        <span key={i} style={{ color: accent }}>
          {part.slice(1, -1)}
        </span>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      ),
    )}
  </>
);

export const CAPTION_X = 96;
export const CAPTION_W = 554;

export const Caption: React.FC<{
  frame: number; // shot-local
  from: number; // entrance start (shot-local)
  duration: number; // shot duration (exit over the last 8 f)
  kicker: string;
  text: string;
  sub?: string;
  palette?: Palette;
  keepKicker?: 'in' | 'out' | 'both'; // kicker + rule already on screen / stay for the next shot
  top?: number; // fixed block top; default: block centred on the frame
  children?: React.ReactNode; // chips / segmented control, under the sentence
}> = ({ frame, from, duration, kicker, text, sub, palette = LIGHT, keepKicker, top, children }) => {
  const exit = interpolate(frame, [duration - 8, duration], [1, 0], CL);
  const kIn = keepKicker === 'in' || keepKicker === 'both';
  const kOut = keepKicker === 'out' || keepKicker === 'both';
  const k = kIn ? 1 : rise(frame, from);
  const ruleT = kIn ? 1 : interpolate(frame, [from + 3, from + 17], [0, 1], { ...CL, easing: Easing.bezier(0.45, 0, 0.55, 1) });
  const s = rise(frame, from + 4);
  const b = rise(frame, from + 10);
  const x = rise(frame, from + 14);
  const kExit = kOut ? 1 : exit;
  const item = (t: number, ex = exit): React.CSSProperties => ({ opacity: t * ex, transform: `translateY(${(1 - t) * 14}px)` });

  return (
    <div
      style={{
        position: 'absolute',
        left: CAPTION_X,
        width: CAPTION_W,
        top: top ?? '50%',
        transform: top === undefined ? 'translateY(-50%)' : undefined,
        fontFamily: SANS,
        color: palette.ink,
        WebkitFontSmoothing: 'antialiased',
      }}
    >
      <div
        style={{
          ...item(k, kExit),
          fontSize: 32,
          fontWeight: 500,
          lineHeight: 1,
          letterSpacing: '0.2em',
          textTransform: 'uppercase',
          color: palette.mutedFg,
        }}
      >
        {kicker}
      </div>
      <div style={{ width: 64, height: 1, margin: '30px 0', background: palette.ring, transform: `scaleX(${ruleT})`, transformOrigin: '0 50%', opacity: kExit }} />
      <div
        style={{
          ...item(s),
          filter: s < 1 ? `blur(${(1 - s) * 6}px)` : undefined,
          fontSize: 66,
          fontWeight: 600,
          lineHeight: 1.1,
          letterSpacing: '-0.022em',
        }}
      >
        <Accented text={text} accent={palette.mistake} />
      </div>
      {sub ? (
        <div style={{ ...item(b), marginTop: 30, fontSize: 34, fontWeight: 400, lineHeight: 1.32, letterSpacing: '-0.005em', color: palette.mutedFg }}>
          <Accented text={sub} accent={palette.mistake} />
        </div>
      ) : null}
      {children ? <div style={item(x)}>{children}</div> : null}
    </div>
  );
};
