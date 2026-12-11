/**
 * Final takes for the v2 film (DESIGN.md §10, §11), shot to src/timeline.ts with stepper.cjs.
 *
 *   node video-v2/capture/takes.mts <C|S|W|P> [--proxy] [--only C2,C3]
 *
 * --proxy   DPR 1 (same css layout, so track.json and boxes are valid), written under proxy/.
 * --only    shoot only these takes; the rig's other takes are replayed without screenshots, so the
 *           app state (the session recorded in C1/C2) is identical. This is how a rig is resumed.
 *
 * Each take: PNG frames -> mp4 (crf 12, -g 15 -bf 0, bt709) as soon as it ends, PNGs deleted,
 * track.json (pointer, events, live protected boxes per frame, theme per frame, asserts) kept.
 * Needs the static build served on :4190 (see video-v2/README.md).
 */
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {
  HANDLES, PROFILES, TAKE_LEN, TAKE_PROFILE, TODAY, W, actsForTake, vactsForTake, S11_PHONE_TOUCH,
  type TakeId,
} from '../src/timeline.ts';

const require = createRequire(import.meta.url);
const L = require('./stepper.cjs');

const ROOT = process.env.HIFZ_V2_ROOT ?? '/tmp/claude-0/s/281634926804/scratchpad/video2';
const args = process.argv.slice(2);
const RIG = args[0] as 'C' | 'S' | 'W' | 'P';
const PROXY = args.includes('--proxy');
const onlyIdx = args.indexOf('--only');
const RETRACK = args.includes('--retrack'); // replay every take without pictures; refresh perFrame in the existing tracks
const ONLY: string[] | null = RETRACK ? [] : onlyIdx >= 0 ? args[onlyIdx + 1].split(',') : null;
const OUT = path.join(ROOT, PROXY ? 'proxy' : 'final');
for (const d of ['frames', 'clips', 'tracks']) fs.mkdirSync(path.join(OUT, d), { recursive: true });

const T0 = Date.now();
const log = (...a: unknown[]) => console.log(`[${RIG} +${((Date.now() - T0) / 1000).toFixed(0)}s]`, ...a);
const READER = '[data-reader-ready="true"]';
const SCREEN = '[data-screen-ready="true"]';
const failures: string[] = [];
const expect = (ok: boolean, what: string) => { if (!ok) { failures.push(what); log('EXPECT FAILED:', what); } else log('ok:', what); };

/** Protected boxes (DESIGN §13) and theme, every frame, in one evaluate. */
const PROT: Record<string, string> = {
  paper: '[data-paper]', paperFrame: '[data-paper-frame]', verses: '[data-verse-view]', dialog: '[role="dialog"]',
  sheet: '[data-sheet]', popover: '[data-word-popover]', bar: '[data-session-bar]', status: '[data-status-line]',
  palette: '[data-palette]', tip: '[data-cell-tip-bubble]', recit: '[data-recitation-card]', hero: '[data-hero-stat]',
  tiles: '[data-stat-tile]', rows: '[data-mistake-row]', map: '[data-page-map]', chips: '[data-chip]',
  arrow: '[data-margin-arrow] > span',
};
const onFrame = (rig: any) => rig.page.evaluate((prot: Record<string, string>) => {
  const out: Record<string, number[][]> = {};
  for (const [k, s] of Object.entries(prot)) {
    const list: number[][] = [];
    for (const el of document.querySelectorAll(s)) {
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      const b = el.getBoundingClientRect();
      if (b.width < 1 || b.height < 1 || b.bottom < 0 || b.right < 0 || b.top > innerHeight || b.left > innerWidth) continue;
      list.push([b.x, b.y, b.width, b.height].map((v) => Math.round(v)));
    }
    if (list.length) out[k] = list;
  }
  return { dark: document.documentElement.classList.contains('dark') ? 1 : 0, prot: out };
}, PROT);

/** Boxes of the first match of each selector, now (no auto-wait: a missing element is null at once). */
const qboxes = (rig: any, sels: Record<string, string>) => rig.page.evaluate((m: Record<string, string>) => {
  const o: Record<string, number[] | null> = {};
  for (const [k, s] of Object.entries(m)) { const e = document.querySelector(s); if (!e) { o[k] = null; continue; } const b = e.getBoundingClientRect(); o[k] = [b.x, b.y, b.width, b.height].map((v) => Math.round(v * 10) / 10); }
  return o;
}, sels);
const serverUp = () => new Promise<boolean>((res) => {
  const r = http.get('http://localhost:4190/', (x) => { x.resume(); res(x.statusCode === 200); });
  r.on('error', () => res(false)); r.setTimeout(3000, () => { r.destroy(); res(false); });
});
/** Real-time wait for the server (app time is frozen, so this costs no film frames). */
const waitServer = async () => { for (let i = 0; i < 60; i++) { if (await serverUp()) return; await L.sleep(1000); } throw new Error('server :4190 down'); };

const encodes: Promise<void>[] = [];
function encode(take: TakeId, dir: string) {
  const mp4 = path.join(OUT, 'clips', take + '.mp4');
  const p = new Promise<void>((res, rej) => {
    const ff = spawn('nice', ['-n', '10', 'ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', path.join(dir, '%05d.png'),
      '-c:v', 'libx264', '-preset', PROXY ? 'veryfast' : 'slow', '-crf', '12', '-g', '15', '-bf', '0', '-pix_fmt', 'yuv420p',
      '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
      '-movflags', '+faststart', mp4 + '.part.mp4'], { stdio: 'inherit' });
    ff.on('exit', (code) => {
      if (code !== 0) return rej(new Error('ffmpeg failed for ' + take));
      fs.renameSync(mp4 + '.part.mp4', mp4);
      fs.rmSync(dir, { recursive: true, force: true });
      log('encoded', take, (fs.statSync(mp4).size / 1e6).toFixed(1) + ' MB');
      res();
    });
  });
  encodes.push(p);
}

const shoot = (take: TakeId) => !ONLY || ONLY.includes(take);
function begin(rig: any, take: TakeId) {
  rig.noShots = !shoot(take);
  rig.onFrame = onFrame;
  const dir = path.join(OUT, 'frames', take);
  L.beginTake(rig, rig.noShots ? null : dir);
  log(rig.noShots ? 'replay' : 'shoot', take, 'len', TAKE_LEN[take] + HANDLES);
  return dir;
}
function end(rig: any, take: TakeId, dir: string, extra: Record<string, unknown> = {}) {
  const len = TAKE_LEN[take] + HANDLES;
  if (rig.frame !== len) throw new Error(`${take}: wrote ${rig.frame} frames, planned ${len}`);
  if (RETRACK) {
    const p = path.join(OUT, 'tracks', take + '.json');
    const j = JSON.parse(fs.readFileSync(p, 'utf8'));
    const same = JSON.stringify(j.events.map((e: any) => [e.f, e.type])) === JSON.stringify(rig.events.map((e: any) => [e.f, e.type]));
    if (!same) throw new Error(`retrack ${take}: events differ from the shot take`);
    j.perFrame = rig.perFrame;
    fs.writeFileSync(p, JSON.stringify(j));
    log('retracked', take);
    return;
  }
  if (rig.noShots) return;
  L.endTake(rig, { take, profile: TAKE_PROFILE[take], proxy: PROXY, failures: [...failures], ...extra });
  fs.copyFileSync(path.join(dir, 'track.json'), path.join(OUT, 'tracks', take + '.json'));
  encode(take, dir);
}
/** Capture frames until the take's frame counter reaches n. */
async function to(rig: any, n: number) {
  if (rig.frame > n) throw new Error(`behind schedule: at ${rig.frame}, wanted ${n}`);
  await L.frame(rig, n - rig.frame);
}

type Wait = string | null;
const WAIT: Record<string, Wait> = {
  'Start': null, 'jump to p. 50': READER + ' [data-word-key^="3:"]', 'verses layout': '[data-verse-key-button="3:2"]',
  'Tajweed': READER, 'IndoPak': READER, 'Progress tab': SCREEN, 'Mistakes tab': SCREEN, 'jump to the word': READER, 'jump': READER,
};

/** Run one act so that its press goes down exactly on take frame `at`. */
async function act(rig: any, a: any, boxesAt: Record<string, unknown>) {
  const approach = rig.touch ? 0 : (a.approach ?? 0);
  if (a.kind === 'press') {
    await waitServer();
    await to(rig, a.takeAt - approach);
    await L.press(rig, a.sel, { approach, hold: a.hold ?? 3, label: a.note });
    const ev = rig.events.filter((e: any) => e.type === 'down').at(-1);
    if (ev.f !== a.takeAt) throw new Error(`${a.note}: down at ${ev.f}, planned ${a.takeAt}`);
    const w = WAIT[a.note];
    if (w) await L.waitReal(rig, w, 30000);
  } else if (a.kind === 'hover') {
    await to(rig, a.takeAt - a.approach);
    const c = await L.centre(rig, a.sel);
    await L.moveTo(rig, c.x, c.y, a.approach);
  } else if (a.kind === 'key') {
    await waitServer();
    await to(rig, a.takeAt);
    await L.key(rig, a.key);
    const w = WAIT[a.note];
    if (w) await L.waitReal(rig, w, 30000);
  } else if (a.kind === 'type') {
    await to(rig, a.takeAt);
    await L.type(rig, a.text, { gap: a.gap });
  } else if (a.kind === 'wheel') {
    await to(rig, a.takeAt);
    await L.wheel(rig, a.dy, a.frames);
  }
  boxesAt[a.note] = { f: rig.frame, url: rig.page.url(), ...(await qboxes(rig, { paper: '[data-paper]', capsule: '[data-status-line] [data-status-capsule]', tip: '[data-cell-tip-bubble]', popover: '[data-word-popover]', inspector: '[role="dialog"][data-sheet-form="inspector"]', sheet: '[data-sheet]' })) };
}

async function seed(rig: any) {
  await rig.page.goto(rig.base + '/progress', { waitUntil: 'domcontentloaded' });
  await rig.page.waitForFunction(() => !!(window as any).__hifz);
  await rig.page.evaluate(() => (window as any).__hifz.seedDemo());
}
const park = async (rig: any, x: number, y: number) => { rig.ptr = { x, y, down: false }; if (!rig.touch) await rig.page.mouse.move(x, y); };
const text = (rig: any, sel: string) => rig.page.locator(sel).allInnerTexts().then((t: string[]) => t.join(' | ').replace(/\s+/g, ' '));
const exists = async (rig: any, sel: string) => (await rig.page.locator(sel).count()) > 0;
const attr = (rig: any, sel: string, a: string) => rig.page.evaluate(([s, n]: string[]) => document.querySelector(s)?.getAttribute(n) ?? null, [sel.startsWith('role=') ? '' : sel, a]);

/** Runs a take's acts in order, with asserts between them (callback per act note). */
async function runActs(rig: any, acts: any[], after: (note: string) => Promise<void> = async () => {}) {
  const boxesAt: Record<string, unknown> = {};
  for (const a of acts) { await act(rig, a, boxesAt); await after(a.note); }
  return boxesAt;
}

async function rigC() {
  const rig = await L.open({ ...PROFILES.C, dpr: PROXY ? 1 : PROFILES.C.dpr });
  await seed(rig);
  // C0: Progress before the session
  await L.go(rig, '/progress', SCREEN);
  let dir = begin(rig, 'C0');
  await park(rig, 1180, 620);
  let bx = await runActs(rig, actsForTake('C0'));
  await to(rig, rig.frame + 2);
  expect((await text(rig, '[data-cell-tip-bubble]')).includes('14 Mar · No activity'), 'C0 tip: 14 Mar · No activity');
  expect(/Current streak\s*5\s*days/.test(await text(rig, '[data-hero-stat]')), 'C0 streak 5 days');
  const tipFont = await rig.page.evaluate(() => { const e = document.querySelector('[data-cell-tip-bubble]'); return e ? getComputedStyle(e).fontSize : null; });
  log('tip font', tipFont);
  await to(rig, TAKE_LEN.C0 + HANDLES);
  end(rig, 'C0', dir, { boxesAt: bx, tipFont });

  // C1: S1-S3 in one take
  await L.go(rig, '/?p=282', READER);
  dir = begin(rig, 'C1');
  await park(rig, 1010, 560);
  bx = await runActs(rig, actsForTake('C1'), async (n) => {
    const cap = () => text(rig, '[data-status-line] [data-status-capsule]');
    if (n === 'start sheet opens') { await L.frame(rig, 0); }
    if (n === 'Start') { await to(rig, rig.frame + 12); expect(await exists(rig, '[data-session-bar="active"]'), 'C1 session live'); } // the bar swaps on the stepped clock, not in real time
    if (n.startsWith('tap')) { await L.quiesce(rig); log(n, 'level', await attr(rig, W('17:5:6'), 'data-m'), await cap()); }
    if (n === 'long-press: range anchor') expect(await exists(rig, '[data-range-hint]'), 'C1 range hint');
    if (n === 'range end: Marked 4 words') { await L.quiesce(rig); const c = await cap(); log('range capsule', c); expect(/Marked 4 words/.test(c), 'C1 capsule Marked 4 words'); }
    if (n === 'Undo') { await L.quiesce(rig); expect((await attr(rig, W('17:7:2'), 'data-m')) === null, 'C1 undo cleared 17:7:2'); }
  });
  expect((await attr(rig, W('17:5:6'), 'data-m')) === '3', 'C1 17:5:6 at level 3');
  await to(rig, TAKE_LEN.C1 + HANDLES);
  end(rig, 'C1', dir, { boxesAt: bx });

  // off camera: 7 minutes of recitation pass
  await L.advance(rig, 7 * 60000);

  // C2: S4-S6
  dir = begin(rig, 'C2');
  bx = await runActs(rig, actsForTake('C2'), async (n) => {
    if (n === 'Finish: summary') { await to(rig, rig.frame + 12); const s = await text(rig, '[data-session-summary]'); log('summary', s); expect(/Mistakes\s*3/.test(s) && /7 min/.test(s), 'C2 summary: Mistakes 3, 7 min'); }
    if (n === 'typing') log('palette', await text(rig, '[data-palette]'));
    if (n === 'jump to p. 50') log('url', rig.page.url());
    if (n === 'word popover') expect(await exists(rig, '[data-word-popover]'), 'C2 word popover');
    if (n === 'ayah inspector') { await L.quiesce(rig); expect(await exists(rig, '[role="dialog"][data-sheet-form="inspector"]'), 'C2 ayah inspector'); }
  });
  const sizes = await rig.page.evaluate(() => {
    const fs = (s: string) => { const e = document.querySelector(s); return e ? getComputedStyle(e).fontSize : null; };
    return { translation: fs('[data-verse-block] p'), inspectorBody: fs('[role="dialog"][data-sheet-form="inspector"] p') };
  });
  log('sizes', sizes);
  await to(rig, TAKE_LEN.C2 + HANDLES);
  end(rig, 'C2', dir, { boxesAt: bx, sizes });

  // off camera: close the inspector, back to the mushaf layout by a real click, settle
  await rig.page.keyboard.press('Escape'); await L.advance(rig, 1000); await L.quiesce(rig);
  const mushafBtn = await L.centre(rig, '[data-icon-toggle] [data-option="mushaf"]');
  await rig.page.mouse.click(mushafBtn.x, mushafBtn.y); await L.waitReal(rig, READER); await L.advance(rig, 1500); await L.quiesce(rig);
  const prog = await L.centre(rig, 'nav[aria-label="Main"] a[href="/progress"]');
  await park(rig, prog.x, prog.y + 60); await L.advance(rig, 1000);

  // C3: S8 Progress after
  dir = begin(rig, 'C3');
  bx = await runActs(rig, actsForTake('C3'));
  await to(rig, rig.frame + 2);
  const tip3 = await text(rig, '[data-cell-tip-bubble]');
  log('C3 tip', tip3);
  expect(/14 Mar · 1 session · 7 min · 3 mistakes/.test(tip3), 'C3 tip: 14 Mar · 1 session · 7 min · 3 mistakes');
  expect(/Current streak\s*6\s*days/.test(await text(rig, '[data-hero-stat]')), 'C3 streak 6 days');
  await to(rig, TAKE_LEN.C3 + HANDLES);
  end(rig, 'C3', dir, { boxesAt: bx });

  // off camera: cursor parked 60 px below the Mistakes tab
  const mis = await L.centre(rig, 'nav[aria-label="Main"] a[href="/mistakes"]');
  await rig.page.mouse.move(mis.x, mis.y + 60); await park(rig, mis.x, mis.y + 60); await L.advance(rig, 1000); await L.quiesce(rig);

  // C4: S9-S10
  dir = begin(rig, 'C4');
  const fitBoxes: Record<string, unknown> = {};
  bx = await runActs(rig, actsForTake('C4'), async (n) => {
    if (n === 'page map') {
      await L.quiesce(rig);
      Object.assign(fitBoxes, await L.boxes(rig, { mapButton: 'role=button[name="Map"]' }), await qboxes(rig, { pageMap: '[data-page-map]' }));
    }
    if (n === 'Recurring chip') {
      await L.quiesce(rig);
      fitBoxes.chipsList = await rig.page.evaluate(() => [...document.querySelectorAll('[data-chip]')].map((e) => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; }));
      fitBoxes.rowsList = await rig.page.evaluate(() => [...document.querySelectorAll('[data-mistake-row]')].slice(0, 4).map((e) => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; }));
    }
    if (n === 'jump to the word') {
      await L.quiesce(rig);
      fitBoxes.url = rig.page.url();
      fitBoxes.focus = (await qboxes(rig, { f: '[data-focus]' })).f;
      log('C4 jumped to', fitBoxes.url, 'focus', fitBoxes.focus);
    }
  });
  await to(rig, TAKE_LEN.C4 + HANDLES);
  end(rig, 'C4', dir, { boxesAt: bx, fitBoxes, url: fitBoxes.url });
  await rig.browser.close();
}

async function rigS() {
  const rig = await L.open({ ...PROFILES.S, dpr: PROXY ? 1 : PROFILES.S.dpr });
  await seed(rig);
  await L.go(rig, '/?p=50', READER);
  const dir = begin(rig, 'S1');
  await park(rig, 640, 560);
  const bx = await runActs(rig, actsForTake('S1'), async (n) => {
    if (n === 'settings inspector') { await L.quiesce(rig); expect(await exists(rig, '[role="dialog"][data-sheet-form="inspector"]'), 'S1 inspector open'); }
    if (n === 'Dark') { await L.quiesce(rig); expect(await rig.page.evaluate(() => document.documentElement.classList.contains('dark')), 'S1 dark'); }
  });
  const marks = await rig.page.locator('main [data-m]').count();
  log('marked words on IndoPak page', marks);
  await to(rig, TAKE_LEN.S1 + HANDLES);
  end(rig, 'S1', dir, { boxesAt: bx, marks });
  await rig.browser.close();
}

const c4url = () => {
  const p = path.join(OUT, 'tracks', 'C4.json');
  const u = JSON.parse(fs.readFileSync(p, 'utf8')).url as string;
  return u.replace(/^https?:\/\/[^/]+/, '');
};

async function rigW() {
  const rig = await L.open({ ...PROFILES.W, dpr: PROXY ? 1 : PROFILES.W.dpr });
  await seed(rig);
  await L.go(rig, c4url(), READER);
  const dir = begin(rig, 'W1');
  await to(rig, TAKE_LEN.W1 + HANDLES);
  end(rig, 'W1', dir, { url: c4url() });
  await rig.browser.close();
}

async function rigP() {
  const rig = await L.open({ ...PROFILES.P, dpr: PROXY ? 1 : PROFILES.P.dpr });
  await seed(rig);
  // P0: Progress before the session (no touch; touch never opens the tip)
  await L.go(rig, '/progress', SCREEN);
  let dir = begin(rig, 'P0');
  expect(/Current streak\s*5\s*days/.test(await text(rig, '[data-hero-stat]')), 'P0 streak 5 days');
  log('P0 today', await attr(rig, TODAY, 'aria-label'), await qboxes(rig, { today: TODAY, hero: '[data-hero-stat]' }));
  await to(rig, TAKE_LEN.P0 + HANDLES);
  end(rig, 'P0', dir);

  await L.go(rig, '/?p=282', READER);
  dir = begin(rig, 'P1');
  let bx = await runActs(rig, vactsForTake('P1'), async (n) => {
    if (n === 'Start') { await to(rig, rig.frame + 12); expect(await exists(rig, '[data-session-bar="active"]'), 'P1 session live'); }
    if (n === 'range end') { await L.quiesce(rig); log('P1 range capsule', await text(rig, '[data-status-line] [data-status-capsule]')); }
  });
  await to(rig, TAKE_LEN.P1 + HANDLES);
  end(rig, 'P1', dir, { boxesAt: bx });

  await L.advance(rig, 7 * 60000);
  dir = begin(rig, 'P2');
  bx = await runActs(rig, vactsForTake('P2'), async (n) => {
    if (n === 'Finish') { await L.quiesce(rig); log('P2 summary', await text(rig, '[data-session-summary]')); }
  });
  await to(rig, TAKE_LEN.P2 + HANDLES);
  end(rig, 'P2', dir, { boxesAt: bx });

  dir = begin(rig, 'P3');
  bx = await runActs(rig, vactsForTake('P3'), async (n) => {
    if (n === 'Progress tab') { expect(/Current streak\s*6\s*days/.test(await text(rig, '[data-hero-stat]')), 'P3 streak 6 days'); log('P3 today', await attr(rig, TODAY, 'aria-label'), await qboxes(rig, { today: TODAY })); }
    if (n === 'jump') log('P3 jumped to', rig.page.url());
  });
  await to(rig, TAKE_LEN.P3 + HANDLES);
  end(rig, 'P3', dir, { boxesAt: bx, url: rig.page.url() });

  // P4: the phone clip in S11, on the page C4 jumped to
  await L.go(rig, c4url(), READER);
  dir = begin(rig, 'P4');
  const target = await rig.page.evaluate(() => {
    const words = [...document.querySelectorAll('main [data-reader-ready="true"] [data-word-key]:not([data-end])')] as HTMLElement[];
    const mid = innerHeight * 0.45;
    words.sort((a, b) => Math.abs(a.getBoundingClientRect().top - mid) - Math.abs(b.getBoundingClientRect().top - mid));
    return words[0]?.dataset.wordKey;
  });
  log('P4 touch word', target);
  await runActs(rig, [{ kind: 'press', takeAt: S11_PHONE_TOUCH, sel: W(target), note: 'S11 phone word' }], async () => {
    await L.quiesce(rig); expect(await exists(rig, '[data-word-popover]'), 'P4 word popover');
  });
  await to(rig, TAKE_LEN.P4 + HANDLES);
  end(rig, 'P4', dir, { word: target });
  await rig.browser.close();
}

(async () => {
  await waitServer();
  if (RIG === 'C') await rigC();
  else if (RIG === 'S') await rigS();
  else if (RIG === 'W') await rigW();
  else if (RIG === 'P') await rigP();
  else throw new Error('rig?');
  await Promise.all(encodes);
  log('done', failures.length ? 'WITH FAILURES: ' + failures.join('; ') : 'all expectations met');
  process.exit(failures.length ? 2 : 0);
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
