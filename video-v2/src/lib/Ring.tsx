// Pointer ring (DESIGN §12, lead's decision): hollow while approaching, becomes the touch ripple on the
// press and is gone within 10 frames. Timings are input-trigger-moves · cursor-performance's two separate
// ripple clocks, shortened by the lead (spread and fade both 10 frames). It never has a fill or shadow.
import React from 'react';
import { DARK, LIGHT } from '../theme';
import type { RingState } from '../takes';

export const RING_STROKE = 2.5;

/** `toScreen` maps a css point of the take to output px; `fade` multiplies (dips, card fades). */
export const Ring: React.FC<{ st: RingState; dark: boolean; toScreen: (x: number, y: number) => [number, number]; fade?: number }> = ({ st, dark, toScreen, fade = 1 }) => {
  const P = dark ? DARK : LIGHT;
  const [x, y] = toScreen(st.x, st.y);
  const [rx, ry] = toScreen(st.rx, st.ry);
  const op = st.op * fade;
  const circ = (d: number) => Math.PI * (d - RING_STROKE);
  return (
    <>
      {st.ripple && st.ripple.op * fade > 0.005 ? (
        <div style={{ position: 'absolute', left: rx - st.ripple.d / 2, top: ry - st.ripple.d / 2, width: st.ripple.d, height: st.ripple.d, borderRadius: '50%', border: `${RING_STROKE}px solid ${P.ring}`, opacity: st.ripple.op * fade, boxSizing: 'border-box' }} />
      ) : null}
      {op > 0.005 ? (
        <svg width={st.d} height={st.d} style={{ position: 'absolute', left: x - st.d / 2, top: y - st.d / 2, opacity: op, overflow: 'visible' }}>
          <circle cx={st.d / 2} cy={st.d / 2} r={(st.d - RING_STROKE) / 2} fill="none" stroke={P.ring} strokeWidth={RING_STROKE} />
          {st.arc !== null ? (
            <circle
              cx={st.d / 2}
              cy={st.d / 2}
              r={(st.d - RING_STROKE) / 2}
              fill="none"
              stroke={P.tint}
              strokeWidth={RING_STROKE}
              strokeDasharray={`${circ(st.d) * st.arc} ${circ(st.d)}`}
              transform={`rotate(-90 ${st.d / 2} ${st.d / 2})`}
              strokeLinecap="round"
            />
          ) : null}
        </svg>
      ) : null}
    </>
  );
};
