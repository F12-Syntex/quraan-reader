// The 9:16 cut (DESIGN §11): made only from the phone takes (390 css wide, real touch). One eased
// transform moves the same clip between a plain rounded frame on canvas and full bleed.
import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { vActiveAt, vCamAt } from './cams';
import { Caption } from './lib/Caption';
import { ClipCard } from './lib/ClipCard';
import { Ring } from './lib/Ring';
import { VSFX } from './sfx';
import { isDark, ringAt, TAKES } from './takes';
import { DARK, LIGHT, mix } from './theme';
import { Title } from './Title';
import { DIP_HALF, VCAPTIONS, VSHOT_LIST, VSHOTS, VTOTAL, type TakeId } from './timeline';

export type VerticalProps = { sfx: boolean };

const VFootage: React.FC<{ take: TakeId; trimBefore: number; filmFrom: number }> = ({ take, trimBefore, filmFrom }) => {
  const r = useCurrentFrame();
  const c = vCamAt(take, filmFrom + r);
  const t = TAKES[take];
  return (
    <AbsoluteFill style={{ background: LIGHT.canvas }}>
      <ClipCard
        src={`clips/${take}.mp4`} trimBefore={trimBefore} width={c.w} height={c.h} radius={c.r} shadow={c.shadow}
        inner={{ dx: 0, dy: -c.y0 * c.s, w: t.w * c.s, h: t.h * c.s }}
        style={{ position: 'absolute', left: c.x, top: c.y }}
      />
    </AbsoluteFill>
  );
};

const canvasOf = (take: TakeId | null, tf: number) => (take && isDark(take, tf) ? DARK.canvas : LIGHT.canvas);

const VOverlays: React.FC = () => {
  const F = useCurrentFrame();
  const a = vActiveAt(F);
  const i = VSHOT_LIST.findIndex((s) => F >= s.from && F < s.from + s.duration);
  const shot = VSHOT_LIST[i];
  const c = a ? vCamAt(a.take, F) : null;
  const dark = a ? isDark(a.take, a.tf) : false;
  let dipBg = LIGHT.canvas;
  if (a && a.dip > 0 && shot) {
    const p = VSHOT_LIST[i - 1];
    dipBg = mix(canvasOf(p?.take ?? null, (p?.takeStart ?? 0) + (p?.duration ?? 0)), canvasOf(shot.take, shot.takeStart + DIP_HALF), (F - shot.from) / (2 * DIP_HALF));
  }
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {a && c ? <Ring st={ringAt(a.take, a.tf)} dark={dark} fade={1 - a.dip} toScreen={(x, y) => [c.x + x * c.s, c.y + (y - c.y0) * c.s]} /> : null}
      {VCAPTIONS.map((cp, j) => {
        const from = VSHOTS[cp.shot].from + cp.from;
        return <Caption key={j} text={cp.text} t={F - from} dur={cp.to - cp.from} x={0} y={92} w={1080} align="center" dark={false} />;
      })}
      {a && a.dip > 0 ? <AbsoluteFill style={{ background: dipBg, opacity: a.dip }} /> : null}
    </AbsoluteFill>
  );
};

export const Vertical: React.FC<VerticalProps> = ({ sfx }) => (
  <AbsoluteFill style={{ background: LIGHT.canvas }}>
    {VSHOT_LIST.map((s, i) => {
      if (!s.take) return null;
      const next = VSHOT_LIST[i + 1];
      const lead = s.dip ? DIP_HALF : 0;
      const start = s.from + lead;
      const end = s.from + s.duration + (next?.dip ? DIP_HALF : 0) + (next && !next.take ? 12 : 0);
      return (
        <Sequence key={s.id} name={s.label} from={start} durationInFrames={end - start}>
          <VFootage take={s.take} trimBefore={s.takeStart + lead} filmFrom={start} />
        </Sequence>
      );
    })}
    <Sequence name="V8 Title" from={VSHOTS.v8.from} durationInFrames={VSHOTS.v8.duration}>
      <TitleFade />
    </Sequence>
    <VOverlays />
    {sfx
      ? VSFX.map((c, j) => (
          <Sequence key={j} name={`sfx ${c.note}`} from={c.from} durationInFrames={c.dur}>
            <Audio src={staticFile(`audio/${c.src}`)} volume={c.volume} />
          </Sequence>
        ))
      : null}
  </AbsoluteFill>
);

/** V8: cross-fade from the last phone frame to canvas over 12 frames, then the stacked title. */
const TitleFade: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: LIGHT.canvas, opacity: Math.min(1, t / 12) }} />
      <Title layout="tall" />
    </AbsoluteFill>
  );
};

export const V_TOTAL = VTOTAL;
