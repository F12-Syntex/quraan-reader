/**
 * Frame-stepped capture core for the Hifz Reader film (video-v2). Tested: see DESIGN.md §9.
 *
 * The real app runs in headless Chromium and is driven with real mouse, touch and keyboard input.
 * Time does not run on its own. Each output frame is exactly 1/30 s of app time:
 *   - JS time (Date, setTimeout, rAF, performance.now): Playwright page.clock, paused, moved by runFor().
 *   - CSS time (transitions, keyframes, linear() springs, vaul, Radix): CDP Animation.setPlaybackRate(0)
 *     freezes the document timeline; every animation's currentTime is then moved by hand (WAAPI).
 *     Animations still finish and fire their end events, so sheets unmount and capsules leave.
 *   - IndexedDB and React commits are not on any clock: quiesce() waits in real time until the DOM stops changing.
 * A frame is a CDP screenshot at the device pixel ratio (clip.scale is required, or CDP returns 1x).
 *
 * Usage: NODE_PATH must resolve `playwright` (it does in this environment). Never run `playwright install`.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { chromium } = require('playwright');

const FPS = 30;
const DT = 1000 / FPS;
/** The film's "now". seedDemo() dates, the session clock and "Today" all hang off it. */
const FIXED_NOW = new Date('2026-03-14T09:41:00Z');

const BASE_SETTINGS = { script: 'uthmani', layout: 'mushaf', fontScale: 1, showTranslation: true, showWordByWord: false, mistakeOverlay: 'full', lastPage: 282 };

/** profile: { w, h, dpr, touch }. One context = one IndexedDB, so takes that share data share a rig. */
async function open({ w, h, dpr, touch = false, theme = 'light', settings = {}, base = 'http://localhost:4190' }) {
  const browser = await chromium.launch({ args: ['--force-color-profile=srgb', '--font-render-hinting=none', '--hide-scrollbars'] });
  const ctx = await browser.newContext({
    viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch,
    colorScheme: theme, timezoneId: 'UTC', locale: 'en-GB', serviceWorkers: 'block', reducedMotion: 'no-preference',
  });
  const page = await ctx.newPage();
  await page.addInitScript(([s, t]) => {
    try {
      if (!sessionStorage.getItem('cap-init')) { localStorage.setItem('hifz-settings', s); localStorage.setItem('theme', t); sessionStorage.setItem('cap-init', '1'); }
    } catch {}
  }, [JSON.stringify({ state: { ...BASE_SETTINGS, ...settings }, version: 1 }), theme]);
  // install() alone lets time run; pauseAt() is what stops it. Start 10 min early so go() can land exactly on FIXED_NOW.
  await page.clock.install({ time: new Date(FIXED_NOW.getTime() - 600000) });
  await page.clock.pauseAt(new Date(FIXED_NOW.getTime() - 599000));
  const cdp = await ctx.newCDPSession(page);
  return { browser, ctx, page, cdp, base, w, h, dpr, touch, frame: 0, out: null, track: [], events: [], hashes: [], ptr: { x: -100, y: -100, down: false }, t0: FIXED_NOW.getTime(), perFrame: [], onFrame: null, noShots: false };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Real-time wait until the DOM has been still for `quiet` polls. */
async function quiesce(rig, { quiet = 2, step = 25, max = 1500 } = {}) {
  const read = () => rig.page.evaluate(() => {
    if (!window.__mutObs) {
      window.__mut = 0;
      window.__mutObs = new MutationObserver((l) => { window.__mut += l.length; });
      window.__mutObs.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
    }
    return window.__mut;
  });
  let last = await read(), same = 0;
  const t0 = Date.now();
  while (same < quiet && Date.now() - t0 < max) { await sleep(step); const n = await read(); if (n === last) same++; else { same = 0; last = n; } }
}

async function freezeCss(rig) { await rig.cdp.send('Animation.enable'); await rig.cdp.send('Animation.setPlaybackRate', { playbackRate: 0 }); }

/** Move app time forward by ms without capturing (JS timers, then every CSS animation). */
async function advance(rig, ms) {
  await rig.page.clock.runFor(ms);
  await rig.page.evaluate((dt) => { for (const a of document.getAnimations()) { try { a.currentTime = (Number(a.currentTime) || 0) + dt; } catch {} } }, ms);
}

/** Real-time wait for a selector while app time stands still (page data, fonts, route changes). */
async function waitReal(rig, selector, timeout = 20000) {
  const t0 = Date.now();
  for (;;) {
    if (await rig.page.evaluate((s) => !!document.querySelector(s), selector)) return;
    if (Date.now() - t0 > timeout) throw new Error('waitReal timed out: ' + selector);
    await rig.page.clock.runFor(16); // lets fetch().then timers and rAF-gated readiness resolve
    await sleep(30);
  }
}

/**
 * Navigate (off camera), wait for a ready selector, then put JS time and CSS time in a known state:
 * the clock lands on a fixed instant (one hour after the previous go()), looping animations restart at 0,
 * one-shot entrances are finished, and `lead` ms then pass before the first frame.
 */
async function go(rig, route, readySel, { lead = 2000 } = {}) {
  const { page } = rig;
  await page.goto(rig.base + route, { waitUntil: 'domcontentloaded' });
  let ok = false;
  for (let i = 0; i < 250 && !ok; i++) { await page.clock.runFor(100); await sleep(40); ok = await page.evaluate((s) => !!document.querySelector(s), readySel); }
  if (!ok) throw new Error('never ready: ' + readySel);
  await page.evaluate(() => document.fonts.ready);
  await freezeCss(rig);
  await page.clock.pauseAt(new Date(rig.t0));
  rig.t0 += 3600000;
  await page.evaluate(() => { for (const a of document.getAnimations()) { try { const it = a.effect && a.effect.getComputedTiming().iterations; if (it === Infinity) a.currentTime = 0; else a.finish(); } catch {} } });
  await sleep(80);
  await advance(rig, lead);
}

/** Start writing frames for a take. Frame numbers restart at 0. */
function beginTake(rig, dir) {
  if (dir) { fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); }
  rig.out = dir; rig.frame = 0; rig.track = []; rig.events = []; rig.hashes = []; rig.perFrame = [];
}
function endTake(rig, extra = {}) {
  if (rig.out) fs.writeFileSync(path.join(rig.out, 'track.json'), JSON.stringify({ fps: FPS, w: rig.w, h: rig.h, dpr: rig.dpr, touch: rig.touch, frames: rig.frame, track: rig.track, events: rig.events, hashes: rig.hashes, perFrame: rig.perFrame, ...extra }));
}

/** Capture n frames. Each one: settle, screenshot, record the pointer, move app time on by 1/30 s. */
async function frame(rig, n = 1) {
  for (let i = 0; i < n; i++) {
    await quiesce(rig);
    // A one-shot animation shorter than one frame (the app's route-entrance fade runs 0.24 ms) cannot be
    // seen at 30 fps, but with the timeline frozen a new one would be captured at its first keyframe
    // (opacity 0), giving a one-frame blank screen. Finish those before the picture.
    await rig.page.evaluate((dt) => { for (const a of document.getAnimations()) { try { const c = a.effect && a.effect.getComputedTiming(); if (c && c.endTime !== Infinity && c.endTime < dt && (Number(a.currentTime) || 0) < c.endTime) a.finish(); } catch {} } }, DT);
    // Optional per-frame probe (live protected boxes, theme), recorded next to the pointer track.
    if (rig.onFrame) rig.perFrame.push(await rig.onFrame(rig));
    if (rig.noShots) {
      // Replay without pictures (resuming a rig whose earlier takes are already encoded): same input, same app time.
      rig.hashes.push('-');
    } else {
      const { data } = await rig.cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, optimizeForSpeed: true, clip: { x: 0, y: 0, width: rig.w, height: rig.h, scale: rig.dpr } });
      const buf = Buffer.from(data, 'base64');
      if (rig.out) fs.writeFileSync(path.join(rig.out, String(rig.frame).padStart(5, '0') + '.png'), buf);
      rig.hashes.push(crypto.createHash('md5').update(buf).digest('hex'));
    }
    rig.track.push([Math.round(rig.ptr.x * 10) / 10, Math.round(rig.ptr.y * 10) / 10, rig.ptr.down ? 1 : 0]);
    rig.frame++;
    await advance(rig, DT);
  }
}

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const note = (rig, type, extra = {}) => rig.events.push({ f: rig.frame, type, x: rig.ptr.x, y: rig.ptr.y, ...extra });

/** Centre of the first match, in CSS px. */
async function centre(rig, selector) {
  const b = await rig.page.locator(selector).first().boundingBox();
  if (!b) throw new Error('no box: ' + selector);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2, box: [b.x, b.y, b.width, b.height] };
}
/** Boxes of several selectors right now (for layout.json). */
async function boxes(rig, selectors) {
  const out = {};
  for (const [k, s] of Object.entries(selectors)) { const b = await rig.page.locator(s).first().boundingBox().catch(() => null); out[k] = b ? [b.x, b.y, b.width, b.height].map((v) => Math.round(v * 10) / 10) : null; }
  return out;
}

/** Mouse: real moves along an eased path, one per frame (hover states are real). Touch: the finger just lands. */
async function moveTo(rig, x, y, frames) {
  const { x: x0, y: y0 } = rig.ptr;
  if (rig.touch || frames <= 0) { rig.ptr.x = x; rig.ptr.y = y; if (!rig.touch) await rig.page.mouse.move(x, y); return; }
  for (let i = 1; i <= frames; i++) {
    const t = ease(i / frames);
    rig.ptr.x = x0 + (x - x0) * t; rig.ptr.y = y0 + (y - y0) * t;
    await rig.page.mouse.move(rig.ptr.x, rig.ptr.y);
    await frame(rig);
  }
}
async function down(rig, label) {
  rig.ptr.down = true; note(rig, 'down', { label });
  if (rig.touch) await rig.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: rig.ptr.x, y: rig.ptr.y }] });
  else await rig.page.mouse.down();
}
async function up(rig) {
  rig.ptr.down = false; note(rig, 'up');
  if (rig.touch) await rig.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  else await rig.page.mouse.up();
}
/** Travel to a target, press for `hold` frames (3 = a tap, 16 = the 450 ms long-press), release, wait `after` frames. */
async function press(rig, selector, { approach = 18, hold = 3, after = 0, label } = {}) {
  const c = await centre(rig, selector);
  await moveTo(rig, c.x, c.y, approach);
  await down(rig, label || selector);
  await frame(rig, hold);
  await up(rig);
  if (after) await frame(rig, after);
}
/** Real key press (e.g. 'Meta+k', 'Enter', 'Escape'). */
async function key(rig, combo, { after = 0 } = {}) { note(rig, 'key', { key: combo }); await rig.page.keyboard.press(combo); if (after) await frame(rig, after); }
/** Real typing, one character every `gap` frames. */
async function type(rig, text, { gap = 5 } = {}) { for (const ch of text) { note(rig, 'key', { key: ch }); await rig.page.keyboard.type(ch); await frame(rig, gap); } }
/** Real wheel scroll at the pointer, split over `frames` frames. */
async function wheel(rig, dy, frames = 10) { note(rig, 'wheel', { dy }); for (let i = 0; i < frames; i++) { await rig.page.mouse.wheel(0, dy / frames); await frame(rig); } }

module.exports = { FPS, DT, FIXED_NOW, open, go, beginTake, endTake, frame, advance, quiesce, waitReal, freezeCss, centre, boxes, moveTo, down, up, press, key, type, wheel, sleep };
