// Workbench manifest (video-shotcraft references/workbench.md §2–3). Every table is imported from the
// film's own sources (timeline.ts, Main.tsx, sfx.ts); nothing here is a second copy.
// Footage shots are real captures of the app: they take no editable props. Captions are editable text.
import { CaptionUnit, Main, RingAndDips, S11_SPAN, SHOT_SPANS, ShotUnit, Both } from './Main';
import { SFX } from './sfx';
import { LIGHT } from './theme';
import { Title } from './Title';
import { CAPTIONS, DIP_HALF, FPS, SHOTS, TOTAL } from './timeline';

export const WORKBENCH = {
  name: 'Hifz Reader · promo v2',
  fps: FPS,
  width: 1920,
  height: 1080,
  total: TOTAL,
  background: LIGHT.canvas,
  shots: [
    ...SHOT_SPANS.map(({ shot, start, end, trimBefore }) => ({
      id: shot.id,
      label: shot.label,
      from: start,
      duration: end - start,
      component: ShotUnit,
      props: { take: shot.take!, trimBefore, filmFrom: start },
      cardId: `take-${shot.take}`,
      cardName: `Take ${shot.take}`,
    })),
    { id: 's11', label: SHOTS.s11.label, from: S11_SPAN.start, duration: S11_SPAN.duration, component: Both, props: { startT: DIP_HALF } },
    { id: 's12', label: SHOTS.s12.label, from: SHOTS.s12.from, duration: SHOTS.s12.duration, component: Title, props: { layout: 'wide' } },
  ],
  transitions: [
    { id: 'ring-dips', label: 'Pointer ring + dips', from: 0, duration: TOTAL, component: RingAndDips },
  ],
  captions: CAPTIONS.map((c, i) => {
    const from = SHOTS[c.shot].from + c.from;
    return {
      id: `cap${i}`,
      label: c.text.replace('\n', ' '),
      from,
      duration: c.to - c.from + 1,
      component: CaptionUnit,
      props: { text: c.text, x: c.x, y: c.y, w: c.w, align: c.align ?? 'left', duration: c.to - c.from, filmFrom: from },
      schema: [
        { type: 'textarea', key: 'text', label: 'Text (6 words max, \\n breaks lines)', default: c.text },
        { type: 'number', key: 'x', label: 'x', min: 0, max: 1920, step: 1, unit: 'px', default: c.x },
        { type: 'number', key: 'y', label: 'y', min: 0, max: 1080, step: 1, unit: 'px', default: c.y },
      ],
      durationProp: 'duration',
      cardId: 'caption',
      cardName: 'Caption',
    };
  }),
  overlays: [],
  sfx: SFX.map((s) => ({ from: s.from, duration: s.dur, src: `audio/${s.src}`, volume: s.volume })),
  bgm: [], // no music by design
  order: ['transitions', 'captions', 'overlays'],
  original: Main,
};
