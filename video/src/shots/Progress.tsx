// Shot 7 · progress. Card: avatar-grid-radial-build-colorize
// (demos/data/avatar-grid-radial-build-colorize/AvatarGridRadialBuildColorize.tsx).
// Kept: cells build in rings from the block centre (opacity 3 f, scale 0.8→1 over 5 f out-quad,
// seeded jitter), all neutral first; then a minority turns colour at scattered seeded times with a
// short (~6 f) colourise window. Changed (DESIGN §2): the two real grids (368 days, 604 pages),
// the real share of hot cells (26 of 604), ~18 rings at 3 f per ring.
// Each cell is a crop of the real capture (background-image), under a level-0 neutral square that
// is removed in act 2, so the final frame is the product's own rendering.
import React from 'react';
import { AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { PROG } from '../cams';
import { PROGRESS } from '../layout';
import { Caption } from '../lib/Caption';
import { mulberry32 } from '../lib/helpers/rand';
import { PageCam, Tex } from '../lib/PageCam';
import { CAPTION_COPY } from '../timeline';
import { LIGHT } from '../theme';

const rand = (seed: number) => mulberry32(seed)();
const CL = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const PROGRESS_DEFAULTS = { kicker: CAPTION_COPY.progress!.kicker, text: CAPTION_COPY.progress!.text, sub: CAPTION_COPY.progress!.sub! };
const NEUTRAL = 'rgb(230, 223, 208)';
const TEX = staticFile('tex/progress.png');

type C = { x: number; y: number; w: number; h: number; r: number; build: number; ink: number | null };

const rings = (cells: { x: number; y: number; w: number; h: number }[]) => {
  const xs = cells.map((c) => c.x + c.w / 2);
  const ys = cells.map((c) => c.y + c.h / 2);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const d = xs.map((x, i) => Math.hypot(x - cx, ys[i] - cy));
  const max = Math.max(...d);
  return d.map((v) => Math.round((v / max) * 17)); // ~18 rings
};

const build = (() => {
  const dayRing = rings(PROGRESS.days);
  const cellRing = rings(PROGRESS.cells);
  const order = PROGRESS.days.map((d, i) => ({ k: d.k, i })).sort((a, b) => (a.k < b.k ? -1 : 1));
  const dayInk: Record<number, number> = {};
  order.forEach((o, rank) => (dayInk[o.i] = 78 + (rank / (order.length - 1)) * 36)); // chronological
  const out: C[] = [];
  PROGRESS.days.forEach((d, i) =>
    out.push({ ...d, r: 2, build: 14 + dayRing[i] * 3 + Math.floor(rand(i * 7 + 1) * 4), ink: d.level > 0 ? dayInk[i] : null }),
  );
  PROGRESS.cells.forEach((c, i) =>
    out.push({ ...c, r: 2, build: 14 + cellRing[i] * 3 + Math.floor(rand(i * 11 + 5) * 4), ink: c.n > 0 ? 78 + Math.floor(rand(c.p * 13 + 3) * 36) : null }),
  );
  return out;
})();

export const Progress: React.FC<Partial<typeof PROGRESS_DEFAULTS> & { duration?: number }> = ({
  kicker = PROGRESS_DEFAULTS.kicker,
  text = PROGRESS_DEFAULTS.text,
  sub = PROGRESS_DEFAULTS.sub,
  duration = 162,
}) => {
  const f = useCurrentFrame();
  const plate = interpolate(f, [6, 26], [0, 1], { ...CL, easing: Easing.out(Easing.quad) });
  return (
    <AbsoluteFill style={{ background: LIGHT.paper, overflow: 'hidden' }}>
      <PageCam cam={PROG}>
        <Tex name="progress-plate" opacity={plate} />
        {build.map((c, i) => {
          if (f < c.build) return null;
          const o = interpolate(f, [c.build, c.build + 3], [0, 1], CL);
          const sc = interpolate(f, [c.build, c.build + 5], [0.8, 1], { ...CL, easing: Easing.out(Easing.quad) });
          // Cells that stay neutral show the real crop from the start (juz numbers included);
          // cells that colour in act 2 are a plain level-0 square until their ink time.
          const neutral = c.ink === null ? 0 : 1 - interpolate(f, [c.ink, c.ink + 6], [0, 1], CL);
          const crop = c.ink === null || f >= c.ink;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: c.x,
                top: c.y,
                width: c.w,
                height: c.h,
                borderRadius: c.r,
                overflow: 'hidden',
                opacity: o,
                transform: sc < 1 ? `scale(${sc})` : undefined,
              }}
            >
              {crop ? (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundImage: `url(${TEX})`,
                    backgroundSize: '1920px 1300px',
                    backgroundPosition: `${-c.x}px ${-c.y}px`,
                  }}
                />
              ) : null}
              {neutral > 0 ? <div style={{ position: 'absolute', inset: 0, background: NEUTRAL, opacity: neutral }} /> : null}
            </div>
          );
        })}
      </PageCam>
      <Caption frame={f} from={CAPTION_COPY.progress!.from} duration={duration} kicker={kicker} text={text} sub={sub} />
    </AbsoluteFill>
  );
};
