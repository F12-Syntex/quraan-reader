// The film. SHOTS (timeline.ts) is the single source of truth: shots, dips and SFX derive from it.
import React from 'react';
import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Dip, dipOpacity } from './lib/Overlays';
import { Close } from './shots/Close';
import { Mushaf } from './shots/Mushaf';
import { Open } from './shots/Open';
import { Private } from './shots/Private';
import { Progress } from './shots/Progress';
import { Range, Recite } from './shots/Recite';
import { Remember } from './shots/Remember';
import { Review } from './shots/Review';
import { Scripts } from './shots/Scripts';
import { Verses } from './shots/Verses';
import { LIGHT } from './theme';
import { DIPS, SFX, SFX_FADE_F, SHOTS, ShotId } from './timeline';

export const SHOT_COMPONENTS: Record<ShotId, React.FC<{ duration?: number }>> = {
  open: Open,
  mushaf: Mushaf,
  recite: Recite,
  range: Range,
  remember: Remember,
  scripts: Scripts,
  verses: Verses,
  progress: Progress,
  review: Review,
  private: Private,
  close: Close,
};

/** Paper dips between shots (shot-transitions · black-card fade timings, paper colour, no card). */
export const Dips: React.FC = () => {
  const f = useCurrentFrame();
  const o = Math.max(0, ...DIPS.map((d) => dipOpacity(f, d.at, d.out, d.in)));
  return <Dip opacity={o} paper={LIGHT.paper} />;
};

export type MainProps = { sfx: boolean };

export const Main: React.FC<MainProps> = ({ sfx }) => (
  <AbsoluteFill style={{ background: LIGHT.paper }}>
    {(Object.keys(SHOTS) as ShotId[]).map((k) => {
      const C = SHOT_COMPONENTS[k];
      return (
        <Sequence key={k} name={k} from={SHOTS[k].from} durationInFrames={SHOTS[k].duration}>
          <C duration={SHOTS[k].duration} />
        </Sequence>
      );
    })}
    <Dips />
    {sfx
      ? SFX.map((s, i) => (
          <Sequence key={i} name={`sfx ${s.note}`} from={s.from} durationInFrames={s.durationInFrames}>
            <Audio
              src={staticFile(`audio/${s.src}`)}
              volume={(f) => s.volume * interpolate(f, [s.durationInFrames - SFX_FADE_F, s.durationInFrames], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}
              trimBefore={s.trimBefore || undefined}
            />
          </Sequence>
        ))
      : null}
  </AbsoluteFill>
);
