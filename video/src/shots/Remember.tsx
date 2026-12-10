// Shot 4 · the page remembers. Replaces the before-after-slider-scrub card (review P1/lead
// decision): no line or wipe may cross the ayat, so the past-mistakes overlay cross-fades from Off
// to Full over the whole page. Off / Full are two captures of one page load (identical layout), so
// only the tints change; the glyphs never move or fade.
// Timing: 36 f ease-in-out fade, then a still hold of ≥ 40 f (the slider card's own end-hold
// pitfall, kept as the minimum) before the dip.
import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { P } from '../cams';
import { Caption } from '../lib/Caption';
import { Layers } from '../lib/Layers';
import { PageCam } from '../lib/PageCam';
import { CAPTION_COPY } from '../timeline';
import { EASE, LIGHT } from '../theme';

const CL = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const REMEMBER_DEFAULTS = { kicker: CAPTION_COPY.remember!.kicker, text: CAPTION_COPY.remember!.text, sub: CAPTION_COPY.remember!.sub! };
export const REMEMBER_T = { fadeFrom: 22, fadeTo: 58 };

export const Remember: React.FC<Partial<typeof REMEMBER_DEFAULTS> & { duration?: number }> = ({
  kicker = REMEMBER_DEFAULTS.kicker,
  text = REMEMBER_DEFAULTS.text,
  sub = REMEMBER_DEFAULTS.sub,
  duration = 126,
}) => {
  const f = useCurrentFrame();
  const full = interpolate(f, [REMEMBER_T.fadeFrom, REMEMBER_T.fadeTo], [0, 1], { ...CL, easing: EASE });
  return (
    <AbsoluteFill style={{ background: LIGHT.paper, overflow: 'hidden' }}>
      <PageCam cam={P}>
        <Layers
          layers={[
            { tex: 'seeded-off', opacity: 1 },
            { tex: 'seeded-full', opacity: full },
          ]}
          s={P.s}
        />
      </PageCam>
      <Caption frame={f} from={CAPTION_COPY.remember!.from} duration={duration} kicker={kicker} text={text} sub={sub} />
    </AbsoluteFill>
  );
};
