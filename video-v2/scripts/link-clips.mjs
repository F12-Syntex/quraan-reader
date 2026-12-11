// Copies the encoded takes into public/clips/ and their tracks into src/takes/ (hashes dropped).
//   node scripts/link-clips.mjs [--proxy] [C1 P3 ...]   (default: all takes)
// Remotion's static server does not follow symlinks, so the clips are copied.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = (process.env.HIFZ_V2_ROOT ?? '/tmp/claude-0/s/281634926804/scratchpad/video2') + '/' + (process.argv.includes('--proxy') ? 'proxy' : 'final');
const here = path.dirname(new URL(import.meta.url).pathname);
const pub = path.join(here, '..', 'public', 'clips');
const src = path.join(here, '..', 'src', 'takes');
fs.mkdirSync(pub, { recursive: true });
fs.mkdirSync(src, { recursive: true });
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const takes = only.length ? only : ['C0', 'C1', 'C2', 'C3', 'C4', 'S1', 'W1', 'P0', 'P1', 'P2', 'P3', 'P4'];
for (const t of takes) {
  const clip = path.join(ROOT, 'clips', t + '.mp4');
  const track = path.join(ROOT, 'tracks', t + '.json');
  if (!fs.existsSync(clip) || !fs.existsSync(track)) { console.log('missing', t); continue; }
  fs.copyFileSync(clip, path.join(pub, t + '.mp4'));
  const j = JSON.parse(fs.readFileSync(track, 'utf8'));
  const keep = { take: t, w: j.w, h: j.h, dpr: j.dpr, touch: j.touch, frames: j.frames, proxy: !!j.proxy, url: j.url ?? null,
    track: j.track, events: j.events, perFrame: j.perFrame, fitBoxes: j.fitBoxes ?? null, boxesAt: j.boxesAt ?? null };
  fs.writeFileSync(path.join(src, t + '.json'), JSON.stringify(keep));
  console.log(t, (fs.statSync(clip).size / 1e6).toFixed(1) + ' MB', j.frames, 'frames', j.proxy ? '(proxy)' : '');
}
