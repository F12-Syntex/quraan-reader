// The 16:9 film. Every frame up to S12 is a recorded take of the real app under the camera K, plus at
// most a caption and the pointer ring. SHOTS (timeline.ts) is the single source of truth.
import React from 'react';
import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { activeAt, camAt } from './cams';
import { Caption } from './lib/Caption';
import { ClipCard } from './lib/ClipCard';
import { PageCam } from './lib/PageCam';
import { Ring } from './lib/Ring';
import { SFX } from './sfx';
import { isDark, ringAt, TAKES } from './takes';
import { DARK, EASE_SOFT, LIGHT, mix } from './theme';
import { Title } from './Title';
import { CAPTIONS, DIP_HALF, S11_DESK, S11_PHONE, SHOT_LIST, SHOTS, TOTAL, type Shot, type TakeId } from './timeline';

export type MainProps = { sfx: boolean };

const canvasOf = (take: TakeId | null, tf: number) => (take && isDark(take, tf) ? DARK.canvas : LIGHT.canvas);

/** One take on screen for one shot, under its camera (film frame drives the camera). */
const Footage: React.FC<{ take: TakeId; trimBefore: number; filmFrom: number }> = ({ take, trimBefore, filmFrom }) => {
  const r = useCurrentFrame();
  const F = filmFrom + r;
  return <PageCam take={take} trimBefore={trimBefore} k={camAt(take, F)} background={canvasOf(take, trimBefore + r)} />;
};

const S11_FADE_OUT = 12; // the cross-fade into S12
/** S11: the 1440 capture and the 390 capture side by side in plain rounded frames on canvas. */
export const Both: React.FC<{ startT: number }> = ({ startT }) => {
  const t = useCurrentFrame() + startT; // shot-relative
  const dur = SHOTS.s11.duration;
  const out = interpolate(t, [dur, dur + S11_FADE_OUT], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const deskIn = interpolate(t, [5, 30], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE_SOFT });
  const phoneIn = interpolate(t, [12, 40], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE_SOFT });
  const ps = S11_PHONE.w / TAKES.P4.w;
  const rise = 40 * (1 - phoneIn);
  const st = ringAt('P4', t);
  return (
    <AbsoluteFill style={{ background: LIGHT.canvas, opacity: out }}>
      <ClipCard
        src="clips/W1.mp4" trimBefore={startT} width={S11_DESK.w} height={S11_DESK.h} radius={S11_DESK.r}
        style={{ position: 'absolute', left: S11_DESK.x, top: S11_DESK.y, opacity: deskIn, transform: `scale(${1.03 - 0.03 * deskIn})`, transformOrigin: '50% 50%' }}
      />
      <ClipCard
        src="clips/P4.mp4" trimBefore={startT} width={S11_PHONE.w} height={S11_PHONE.h} radius={S11_PHONE.r}
        style={{ position: 'absolute', left: S11_PHONE.x, top: S11_PHONE.y + rise, opacity: phoneIn }}
      />
      <Ring st={st} dark={false} fade={phoneIn} toScreen={(x, y) => [S11_PHONE.x + x * ps, S11_PHONE.y + rise + y * ps]} />
    </AbsoluteFill>
  );
};

/** Dips (shot-transitions · flash-cut grammar as a 10-frame dip to the canvas colour, DESIGN §15.6). */
const dipColour = (i: number, t: number) => {
  const s = SHOT_LIST[i];
  const p = SHOT_LIST[i - 1];
  const left = p ? canvasOf(p.take, p.takeStart + p.duration + DIP_HALF - 1) : LIGHT.canvas;
  const entered = s.id === 's11' || !s.take ? LIGHT.canvas : canvasOf(s.take, s.takeStart + DIP_HALF);
  return mix(left, entered, t / (2 * DIP_HALF));
};

const darkAt = (F: number) => {
  const a = activeAt(F);
  return a && a.take !== 'W1' ? isDark(a.take, a.tf) : false;
};

/** The pointer ring and the dips, from the active take at each film frame (absolute film frames). */
export const RingAndDips: React.FC = () => {
  const F = useCurrentFrame();
  const a = activeAt(F);
  const i = SHOT_LIST.findIndex((s) => F >= s.from && F < s.from + s.duration);
  const shot: Shot | undefined = SHOT_LIST[i];
  const showRing = a && a.take !== 'W1';
  const k = showRing ? camAt(a!.take, F) : null;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {showRing && k ? (
        <Ring st={ringAt(a!.take, a!.tf)} dark={darkAt(F)} fade={1 - a!.dip} toScreen={(x, y) => [(x - k.x0) * k.s, (y - k.y0) * k.s]} />
      ) : null}
      {a && a.dip > 0 && shot ? <AbsoluteFill style={{ background: dipColour(i, F - shot.from), opacity: a.dip }} /> : null}
    </AbsoluteFill>
  );
};

/** One caption as a unit (frame 0 = its first frame); colour follows the footage under it. */
export const CaptionUnit: React.FC<{ text: string; x: number; y: number; w: number; align?: 'left' | 'center'; size?: number; duration: number; filmFrom: number }> = ({
  text, x, y, w, align, size, duration, filmFrom,
}) => {
  const t = useCurrentFrame();
  return <Caption text={text} t={t} dur={duration} x={x} y={y} w={w} align={align} size={size} dark={darkAt(filmFrom + t)} />;
};

/** One shot of footage as a unit (frame 0 = the shot's first drawn frame). */
export const ShotUnit: React.FC<{ take: TakeId; trimBefore: number; filmFrom: number }> = (p) => <Footage {...p} />;

/** Shot spans as drawn (dips start the footage 5 frames in and let it run 5 frames into the next shot). */
export const SHOT_SPANS = SHOT_LIST.filter((s) => s.take && s.id !== 's11').map((s) => {
  const i = SHOT_LIST.indexOf(s);
  const next = SHOT_LIST[i + 1];
  const lead = s.dip ? DIP_HALF : 0;
  const start = s.from + lead;
  const end = s.from + s.duration + (next?.dip ? DIP_HALF : 0);
  return { shot: s, start, end, trimBefore: s.takeStart + lead };
});
export const S11_SPAN = { start: SHOTS.s11.from + DIP_HALF, duration: SHOTS.s11.duration - DIP_HALF + S11_FADE_OUT };

export const Main: React.FC<MainProps> = ({ sfx }) => (
  <AbsoluteFill style={{ background: LIGHT.canvas }}>
    {SHOT_SPANS.map(({ shot, start, end, trimBefore }) => (
      <Sequence key={shot.id} name={shot.label} from={start} durationInFrames={end - start}>
        <Footage take={shot.take!} trimBefore={trimBefore} filmFrom={start} />
      </Sequence>
    ))}
    <Sequence name="S11 Both" from={S11_SPAN.start} durationInFrames={S11_SPAN.duration}>
      <Both startT={DIP_HALF} />
    </Sequence>
    <Sequence name="S12 Title" from={SHOTS.s12.from} durationInFrames={SHOTS.s12.duration}>
      <Title layout="wide" />
    </Sequence>
    <RingAndDips />
    {CAPTIONS.map((c, j) => {
      const from = SHOTS[c.shot].from + c.from;
      return (
        <Sequence key={`c${j}`} name={`caption ${c.text.split('\n')[0]}`} from={from} durationInFrames={c.to - c.from + 1} layout="none">
          <CaptionUnit text={c.text} x={c.x} y={c.y} w={c.w} align={c.align} size={c.size} duration={c.to - c.from} filmFrom={from} />
        </Sequence>
      );
    })}
    {sfx
      ? SFX.map((c, j) => (
          <Sequence key={j} name={`sfx ${c.note}`} from={c.from} durationInFrames={c.dur}>
            <Audio src={staticFile(`audio/${c.src}`)} volume={c.volume} />
          </Sequence>
        ))
      : null}
  </AbsoluteFill>
);

export const MAIN_TOTAL = TOTAL;
