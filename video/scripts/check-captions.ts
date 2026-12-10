// Numeric caption-safety sweep (DESIGN §2 "No text over the ayat"): for every frame of every
// camera shot, the left edge of the Arabic column must stay right of x 700 while the caption
// column ends at x 650. Run: npm run check:captions
import { toScreen } from '../src/lib/PageCam';
import { PAGE, MISTAKE_ROW } from '../src/layout';
import { mushafCam } from '../src/shots/Mushaf';
import { rangeCam, reciteCam } from '../src/shots/Recite';
import { versesCam } from '../src/shots/Verses';
import { reviewCam, REVIEW_T } from '../src/shots/Review';
import { MACRO, P, PROG, SCRIPT } from '../src/cams';
import { SHOTS } from '../src/timeline';
import { CAPTION_W, CAPTION_X } from '../src/lib/Caption';

const fixed = (c: typeof P) => () => c;
const checks: [string, number, (f: number) => typeof P, (f: number) => number][] = [
  ['mushaf', SHOTS.mushaf.duration, mushafCam, () => PAGE.x],
  ['recite', SHOTS.recite.duration, reciteCam, () => PAGE.x],
  ['range', SHOTS.range.duration, rangeCam, () => PAGE.x],
  ['remember', SHOTS.remember.duration, fixed(P), () => PAGE.x],
  ['scripts', SHOTS.scripts.duration, fixed(SCRIPT), () => PAGE.x],
  ['verses', SHOTS.verses.duration, versesCam, () => PAGE.x],
  ['progress', SHOTS.progress.duration, fixed(PROG), () => 608],
  ['review', SHOTS.review.duration, reviewCam, (f) => (f < REVIEW_T.cut ? MISTAKE_ROW.x : PAGE.x)],
];
const captionRight = CAPTION_X + CAPTION_W;
let worst = Infinity;
let fail = 0;
for (const [name, dur, cam, left] of checks) {
  let min = Infinity;
  let at = 0;
  for (let f = 0; f < dur; f++) {
    const x = toScreen(cam(f), left(f), 0).x;
    if (x < min) [min, at] = [x, f];
  }
  worst = Math.min(worst, min);
  const ok = min >= 699.5; // sub-pixel tolerance
  if (!ok) fail++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(9)} content left ≥ ${min.toFixed(1)} px (frame ${at}); caption column ends at ${captionRight}`);
}
console.log(`MACRO page left: ${toScreen(MACRO, PAGE.x, 0).x.toFixed(1)} px`);
process.exit(fail ? 1 : 0);
