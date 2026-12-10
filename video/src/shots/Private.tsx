// Shot 9 · private, offline, backup. Card: paper-title-card
// (demos/typography/paper-title-card/PaperTitleCard.tsx).
// Kept: words press onto paper one by one (start 4 + i·4 f, 9 f each, bezier(0.2,0.75,0.3,1),
// scale 1.28→1, blur 7→0), a rule drawn under the statement, a long static hold.
// No accent word here (nothing in this shot is a mistake). The Backup block is the real Settings
// section (4x capture, clipped above the headless-only storage notice), on the product's card colour.
// The film sub-line is empty by default: the Backup card already says it (review P2-11).
import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { BACKUP } from '../layout';
import { CAPTION_X } from '../lib/Caption';
import { TITLE_CARD } from '../timeline';
import { EASE, LIGHT, SANS } from '../theme';

const CL = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const PRIVATE_DEFAULTS = { lines: TITLE_CARD.lines.join('\n'), sub: TITLE_CARD.sub };

const PANEL_S = 2.3;
const PAD = 40;

export const Private: React.FC<Partial<typeof PRIVATE_DEFAULTS> & { duration?: number }> = ({ lines = PRIVATE_DEFAULTS.lines, sub = PRIVATE_DEFAULTS.sub }) => {
  const f = useCurrentFrame();
  let i = 0;
  const rows = lines.split('\n').map((l) => l.split(' ').map((w) => ({ w, i: i++ })));
  const rule = interpolate(f, [16, 34], [0, 1], { ...CL, easing: EASE });
  const subT = interpolate(f, [24, 36], [0, 1], { ...CL, easing: Easing.out(Easing.quad) });
  const bT = interpolate(f, [20, 32], [0, 1], { ...CL, easing: Easing.out(Easing.quad) });
  const bw = BACKUP.w * PANEL_S;
  const bh = BACKUP.h * PANEL_S;
  return (
    <AbsoluteFill style={{ background: LIGHT.paper, fontFamily: SANS, color: LIGHT.ink, WebkitFontSmoothing: 'antialiased' }}>
      <div style={{ position: 'absolute', left: CAPTION_X, top: '50%', transform: 'translateY(-50%)', width: 820 }}>
        {rows.map((r, ri) => (
          <div key={ri} style={{ fontSize: 96, fontWeight: 600, lineHeight: 1.12, letterSpacing: '-0.03em', whiteSpace: 'nowrap' }}>
            {r.map(({ w, i: wi }, k) => {
              const t = interpolate(f, [4 + wi * 4, 13 + wi * 4], [0, 1], { ...CL, easing: Easing.bezier(0.2, 0.75, 0.3, 1) });
              return (
                <React.Fragment key={k}>
                  <span
                    style={{
                      display: 'inline-block',
                      opacity: t,
                      transform: t < 1 ? `scale(${1.28 - 0.28 * t})` : undefined,
                      filter: t < 1 ? `blur(${(1 - t) * 7}px)` : undefined,
                    }}
                  >
                    {w}
                  </span>
                  {k < r.length - 1 ? ' ' : null}
                </React.Fragment>
              );
            })}
          </div>
        ))}
        <div style={{ width: 64, height: 1, background: LIGHT.ring, margin: '40px 0 30px', transform: `scaleX(${rule})`, transformOrigin: '0 50%' }} />
        {sub ? <div style={{ fontSize: 34, lineHeight: 1.32, color: LIGHT.mutedFg, width: 640, opacity: subT, transform: `translateY(${(1 - subT) * 14}px)` }}>{sub}</div> : null}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 1824 - bw - PAD * 2,
          top: 540 - bh / 2 - PAD,
          width: bw + PAD * 2,
          height: bh + PAD * 2,
          borderRadius: 14 * PANEL_S * 0.6,
          background: LIGHT.card,
          border: `1px solid ${LIGHT.border}`,
          boxSizing: 'border-box',
          opacity: bT,
          transform: `translateY(${(1 - bT) * 14}px)`,
        }}
      >
        <Img src={staticFile('cut/backup.png')} style={{ position: 'absolute', left: PAD, top: PAD, width: bw, height: bh }} />
      </div>
    </AbsoluteFill>
  );
};
