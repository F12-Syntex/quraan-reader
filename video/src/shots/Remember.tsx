// Shot 4 · the page remembers. Card: before-after-slider-scrub
// (demos/data/before-after-slider-scrub/BeforeAfterSliderScrub.tsx).
// Precondition met: Past mistakes Off / Full are two captures of one page load (identical layout).
// Kept: fast whip then slow scan (speed ratio ≈ 7:1, card minimum 3:1), velocity-driven handle
// squish (peak 1.18), the "after" layer clipped at the bar. Changed (DESIGN §2): right-to-left
// (reading direction), no bounce past the settle point, the slow scan runs on to 100 %, the bar
// fades; the handle sits below the folio, never on the ayat.
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { P } from '../cams';
import { PAGE } from '../layout';
import { Caption } from '../lib/Caption';
import { Layers } from '../lib/Layers';
import { PageCam } from '../lib/PageCam';
import { CAPTION_COPY } from '../timeline';
import { EASE, LIGHT } from '../theme';

const CL = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const REMEMBER_DEFAULTS = { kicker: CAPTION_COPY.remember!.kicker, text: CAPTION_COPY.remember!.text, sub: CAPTION_COPY.remember!.sub! };

/** Slider progress p (0 = right page edge, 1 = left page edge). */
export const sliderAt = (f: number) => {
  if (f < 20) return 0.08;
  if (f < 36) return interpolate(f, [20, 36], [0.08, 0.76], { ...CL, easing: Easing.out(Easing.cubic) });
  if (f < 46) return interpolate(f, [36, 46], [0.76, 0.72], { ...CL, easing: EASE });
  if (f < 60) return 0.72;
  return interpolate(f, [60, 108], [0.72, 1], { ...CL, easing: EASE });
};

const LINE_TOP = 74; // app y: just above the surah frame
const HANDLE_Y = 1098; // app y: below the folio ("٥٠" sits at 1062–1078)

export const Remember: React.FC<Partial<typeof REMEMBER_DEFAULTS> & { duration?: number }> = ({
  kicker = REMEMBER_DEFAULTS.kicker,
  text = REMEMBER_DEFAULTS.text,
  sub = REMEMBER_DEFAULTS.sub,
  duration = 141,
}) => {
  const f = useCurrentFrame();
  const p = sliderAt(f);
  const x = PAGE.x + PAGE.w - p * PAGE.w; // app x of the bar
  const v = Math.abs(p - sliderAt(f - 1)) * PAGE.w; // app px per frame
  const squish = Math.min(1.18, 1 + v * 0.006);
  const barO = interpolate(f, [10, 16, 100, 110], [0, 1, 1, 0], CL);
  return (
    <AbsoluteFill style={{ background: LIGHT.paper, overflow: 'hidden' }}>
      <PageCam cam={P}>
        <Layers layers={[{ tex: 'seeded-off', opacity: 1 }]} s={P.s} />
        {/* "after": Past mistakes = Full, revealed to the right of the bar */}
        <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 0 0 ${x}px)` }}>
          <Layers layers={[{ tex: 'seeded-full', opacity: 1 }]} s={P.s} />
        </div>
        {barO > 0 ? (
          <div style={{ position: 'absolute', left: 0, top: 0, opacity: barO }}>
            <div style={{ position: 'absolute', left: x - 1, top: LINE_TOP, width: 2, height: HANDLE_Y - LINE_TOP - 11, background: LIGHT.ink }} />
            <div
              style={{
                position: 'absolute',
                left: x - 11,
                top: HANDLE_Y - 11,
                width: 22,
                height: 22,
                borderRadius: '50%',
                background: LIGHT.ink,
                transform: `scale(${squish}, ${1 / squish})`,
              }}
            />
          </div>
        ) : null}
      </PageCam>
      <Caption frame={f} from={CAPTION_COPY.remember!.from} duration={duration} kicker={kicker} text={text} sub={sub} />
    </AbsoluteFill>
  );
};
