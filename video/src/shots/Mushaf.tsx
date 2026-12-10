// Shot 2 · the Madani page. Card: crane-rise-reveal (demos/opening/crane-rise-reveal/CraneRiseReveal.tsx).
// Kept: one progress value drives aim and scale together; Easing.out(quad) pull-back; a hold on
// the opening frame and on the whole page. Changed (DESIGN §2): scale 2.1→1.0 (caption-column
// cap), starts on the top rows (reading order), and no row pulse/overlay over the text.
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { MACRO, P } from '../cams';
import { Caption } from '../lib/Caption';
import { Layers } from '../lib/Layers';
import { Feather, featherAt } from '../lib/Overlays';
import { camAt, PageCam } from '../lib/PageCam';
import { CAPTION_COPY } from '../timeline';
import { LIGHT } from '../theme';

const CL = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
/** One progress value drives aim and scale (crane-rise-reveal). */
export const mushafCam = (f: number) =>
  camAt(
    [
      { ...MACRO, frame: 28 },
      { ...P, frame: 124, ease: Easing.out(Easing.quad) },
    ],
    f,
  );
export const MUSHAF_DEFAULTS = { kicker: CAPTION_COPY.mushaf!.kicker, text: CAPTION_COPY.mushaf!.text, sub: CAPTION_COPY.mushaf!.sub! };

export const Mushaf: React.FC<Partial<typeof MUSHAF_DEFAULTS> & { duration?: number }> = ({
  kicker = MUSHAF_DEFAULTS.kicker,
  text = MUSHAF_DEFAULTS.text,
  sub = MUSHAF_DEFAULTS.sub,
  duration = 156,
}) => {
  const f = useCurrentFrame();
  const cam = mushafCam(f);
  const pageIn = interpolate(f, [0, 8], [0, 1], CL);
  return (
    <AbsoluteFill style={{ background: LIGHT.paper, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, opacity: pageIn }}>
        <PageCam cam={cam}>
          <Layers layers={[{ tex: 'clean', opacity: 1 }]} s={cam.s} />
        </PageCam>
        <Feather paper={LIGHT.paper} top={0} bottom={featherAt(cam.s)} />
      </div>
      <Caption frame={f} from={CAPTION_COPY.mushaf!.from} duration={duration} kicker={kicker} text={text} sub={sub} />
    </AbsoluteFill>
  );
};
