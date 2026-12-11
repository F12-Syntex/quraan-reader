// SFX (DESIGN §14): sparse real-object foley, one sound per real input event, no music.
// Every cue is derived from the take's RECORDED event frame (not from the plan), mapped to the film
// frame through the shot's take offset, so sound and picture share one source. The check script
// asserts each recorded frame equals the planned press frame.
// Sequence.from = target peak frame - the file's own peak lag - the output audio offset (sound-design §4.6).
import { TAKES } from './takes';
import { ACTS, SHOTS, VACTS, VSHOTS, type SfxName } from './timeline';

/** Measured on this pipeline (Remotion 4.0.484, AAC 48 kHz in mp4): see scripts/measure-av-offset.py. */
export const OUTPUT_AUDIO_OFFSET_F = 1.28;

type File = { src: string; lag: number; volume: number; dur: number };
// Levels: DESIGN §14 levels scaled by 7/6 so the loudest cue sits at the 0.35 cap. The sparse track is then
// about -27 LUFS; scripts/loudness.sh applies one fixed gain after the render (about -21 LUFS, true peak <= -1.5 dBTP).
// Peak lag in frames, measured with scripts/measure-sfx.py (48 kHz mono decode, highest sample).
// The pencil is a sustained scratch: its onset (0.2 f) goes on the press, not its peak.
export const FILES: Record<Exclude<SfxName, 'keyboard'> | 'key-a' | 'key-b', File> = {
  'switch-tap': { src: 'switch-tap.mp3', lag: 0.06, volume: 0.35, dur: 34 },
  'switch-light': { src: 'switch-light.mp3', lag: 1.9, volume: 0.35, dur: 8 },
  'switch-click-quick': { src: 'switch-click-quick.mp3', lag: 0.44, volume: 0.35, dur: 32 },
  'paper-move-quick': { src: 'paper-move-quick.mp3', lag: 12.67, volume: 0.26, dur: 28 },
  'paper-page-turn': { src: 'paper-page-turn.mp3', lag: 4.33, volume: 0.32, dur: 15 },
  // trimmed to its first stroke (0.4 s, 0.14 s fade; REVIEW P3-10): one sound per tap, not a scribble
  'pencil-write-short-gain': { src: 'pencil-write-trim.mp3', lag: 0.2, volume: 0.29, dur: 13 },
  'key-a': { src: 'key-a.mp3', lag: 0.33, volume: 0.25, dur: 4 },
  'key-b': { src: 'key-b.mp3', lag: 0.31, volume: 0.23, dur: 4 },
};

export type Cue = { at: number; from: number; src: string; volume: number; dur: number; note: string };

const cueFor = (at: number, name: keyof typeof FILES, note: string, vol?: number): Cue => {
  const f = FILES[name];
  return { at, from: Math.max(0, Math.round(at - f.lag - OUTPUT_AUDIO_OFFSET_F)), src: f.src, volume: vol ?? f.volume, dur: f.dur + 2, note };
};

type Sh = { from: number; take: string | null; takeStart: number };
const build = (acts: { kind: string; shot: string; at: number; sfx?: SfxName; note: string; text?: string; gap?: number }[], shots: Record<string, Sh>) => {
  const cues: Cue[] = [];
  for (const a of acts) {
    if (!a.sfx) continue;
    const shot = shots[a.shot];
    const take = TAKES[shot.take as keyof typeof TAKES];
    const planned = shot.takeStart + a.at;
    const toFilm = (tf: number) => shot.from + (tf - shot.takeStart);
    if (a.kind === 'press') {
      const ev = take.events.find((e) => e.type === 'down' && e.label === a.note) ?? take.events.find((e) => e.type === 'down' && e.f === planned);
      const tf = ev ? ev.f : planned;
      cues.push(cueFor(toFilm(tf), a.sfx as keyof typeof FILES, a.note));
    } else if (a.kind === 'key') {
      const ev = take.events.find((e) => e.type === 'key' && e.f === planned) ?? take.events.find((e) => e.type === 'key' && Math.abs(e.f - planned) <= 3);
      const tf = ev ? ev.f : planned;
      cues.push(cueFor(toFilm(tf), a.sfx === 'keyboard' ? 'key-a' : (a.sfx as keyof typeof FILES), a.note));
    } else if (a.kind === 'type') {
      // one real keystroke per typed letter, two samples alternating, slightly receding (sound-design §4.2)
      const n = (a.text ?? '').length;
      for (let i = 0; i < n; i++) {
        const p = planned + i * (a.gap ?? 5);
        const ev = take.events.find((e) => e.type === 'key' && e.f === p);
        cues.push(cueFor(toFilm(ev ? ev.f : p), i % 2 ? 'key-b' : 'key-a', `${a.note} ${a.text![i]}`, 0.25 - i * 0.015));
      }
    }
  }
  return cues;
};

export const SFX: Cue[] = build(ACTS, SHOTS as unknown as Record<string, Sh>);
export const VSFX: Cue[] = build(VACTS.map((a) => ({ ...a })), VSHOTS as unknown as Record<string, Sh>);
