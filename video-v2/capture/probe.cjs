/**
 * Proof of the capture method (DESIGN.md §9). Runs the hardest interactions with real input under stepped time
 * and prints what the app did. Not a film take: the implementer writes the takes in §10 on top of stepper.cjs.
 *
 *   node video-v2/capture/probe.cjs <desktop|close|phone> <outDir|-> [short]
 *
 * outDir "-" captures nothing to disk but still hashes every frame (use two runs to compare track.json hashes).
 */
const path = require('path');
const L = require('./stepper.cjs');
const PROFILES = { desktop: { w: 1440, h: 810, dpr: 2 }, close: { w: 1280, h: 720, dpr: 3 }, phone: { w: 390, h: 844, dpr: 3, touch: true } };

(async () => {
  const mode = process.argv[2] || 'close';
  const out = process.argv[3] && process.argv[3] !== '-' ? path.resolve(process.argv[3]) : null;
  const short = process.argv[4] === 'short';
  const rig = await L.open(PROFILES[mode]);
  const { page } = rig;
  const T0 = Date.now();
  const log = (...a) => console.log(`[f${rig.frame} +${((Date.now() - T0) / 1000).toFixed(1)}s]`, ...a);
  const READER = '[data-reader-ready="true"]';

  // off camera: demo data only
  await page.goto(rig.base + '/progress', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.__hifz);
  await page.evaluate(() => window.__hifz.seedDemo());
  await L.go(rig, '/?p=282', READER);
  L.beginTake(rig, out);
  if (!rig.touch) { rig.ptr = { x: rig.w * 0.62, y: rig.h * 0.62, down: false }; await page.mouse.move(rig.ptr.x, rig.ptr.y); }
  await L.frame(rig, 10);

  // start sheet opens from a real click, closes on Escape / its close circle, and unmounts
  await L.press(rig, 'button[aria-label^="Start a recitation of a surah"]', { approach: 20, after: 30 });
  log('start sheet mounted:', await page.locator('[data-start-session-dialog]').count());
  await L.press(rig, '[data-start-session-dialog] button:text-is("Start")', { approach: 14, after: 30 });
  log('sheet unmounted:', (await page.locator('[data-start-session-dialog]').count()) === 0, '| session live:', await page.locator('[data-session-bar="active"]').count());

  const keys = await page.$$eval('main [data-reader-ready="true"] [data-word-key]:not([data-end])', (els) => [...new Set(els.map((e) => e.dataset.wordKey))]);
  const w = (k) => `main [data-word-key="${k}"]`;
  for (let i = 0; i < 3; i++) {
    await L.press(rig, w(keys[30]), { approach: i ? 0 : 18, after: 16 });
    log('tap', i + 1, 'level', await page.locator(w(keys[30])).first().getAttribute('data-m'), await page.locator('[data-status-line] [data-status-capsule]').allInnerTexts());
  }
  // long-press (16 frames = 533 ms > 450 ms) arms the range; a tap four words on completes it
  await L.press(rig, w(keys[44]), { approach: 18, hold: 16, after: 12 });
  log('range anchor:', await page.evaluate(() => window.__hifz.stores.ui.getState().rangeAnchor), '| hint:', await page.locator('[data-range-hint]').count());
  await L.press(rig, w(keys[48]), { approach: 16, after: 20 });
  log('range:', await page.locator('[data-status-line] [data-status-capsule]').allInnerTexts());
  await L.press(rig, '[data-status-line] [data-status-capsule] button', { approach: 14, after: 20 });
  log('after Undo, levels:', await Promise.all([44, 48].map((i) => page.locator(w(keys[i])).first().getAttribute('data-m'))));
  if (!short) {
    await L.frame(rig, 100); // the 2.5 s Undo capsule must leave on app time
    log('capsules left:', await page.locator('[data-status-line] [data-status-capsule]').count());
    await L.advance(rig, 7 * 60000); // a time lapse across a cut
    await L.press(rig, 'role=button[name="Finish"]', { approach: 14, after: 40 });
    log('summary:', (await page.locator('[data-session-summary]').innerText()).replace(/\n+/g, ' | '));
    await L.press(rig, 'role=button[name="Done"]', { approach: 12, after: 20 });
    if (!rig.touch) {
      await L.key(rig, 'Control+k', { after: 20 });
      await L.type(rig, 'imran');
      await L.frame(rig, 20);
      await L.key(rig, 'Enter');
      await L.waitReal(rig, '[data-reader-ready="true"] [data-word-key^="3:"]');
      await L.frame(rig, 30);
      log('jumped to', page.url());
    }
  }
  L.endTake(rig);
  log('frames', rig.frame, '| s/frame', ((Date.now() - T0) / 1000 / rig.frame).toFixed(2));
  await rig.browser.close();
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
