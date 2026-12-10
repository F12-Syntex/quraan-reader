// capture.mjs — final asset capture for the Hifz Reader promo (video-shotcraft stage 4).
// Based on $SKILL/assets/scripts/capture-template.mjs, ported to Playwright.
//
// Every state is captured ONCE at deviceScaleFactor 4 (a 7680×5200 "master" of the 1920×1300
// viewport). `process.py` then derives the 2x full textures (downscale) and the 4x cutouts (crop)
// from the same master, so a cutout always sits pixel-exactly on its texture.
//
// Clock: one fixed instant (CLOCK_ISO). seedDemo() dates are relative to Date.now(), and the
// session timer reads it too. The session set pauses the clock and steps it with runFor(), so
// timer texts are exact and the 2.5 s Undo toasts stay up while a master is taken.
//
// Run: (app preview on :4173) node capture/capture.mjs && python3 capture/process.py
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require('playwright');
} catch {
  playwright = require('/opt/node22/lib/node_modules/playwright');
}
const { chromium } = playwright;

const CONFIG = {
  BASE: process.env.BASE_URL ?? 'http://localhost:4173',
  CLOCK_ISO: '2026-12-10T10:30:00.000Z',
  VIEWPORT: { width: 1920, height: 1300 },
  DSF: 4,
  SETTLE_MS: 700,
};

const VERSE_VIEWPORT = { width: 400, height: 900 };
const here = path.dirname(fileURLToPath(import.meta.url));
const MASTERS = path.join(here, 'masters');
const CUT = path.resolve(here, '../public/cut');
const LAYOUT = path.resolve(here, '../src/layout.json');
fs.mkdirSync(MASTERS, { recursive: true });
fs.mkdirSync(CUT, { recursive: true });

const T0 = new Date(CONFIG.CLOCK_ISO).getTime();
const layout = {
  clock: CONFIG.CLOCK_ISO,
  timezone: 'UTC',
  locale: 'en-GB',
  viewport: CONFIG.VIEWPORT,
  masterScale: CONFIG.DSF,
  textures: {}, // name -> { boxes, cutouts: [{ name, box }] }
  elements: {}, // element cutouts taken directly at 4x
};

const browser = await chromium.launch();

const fail = (msg) => {
  console.error('ASSERTION FAILED:', msg);
  process.exitCode = 1;
  throw new Error(msg);
};
const expect = (cond, msg) => {
  if (!cond) fail(msg);
};

/** Rounds a CSS box outward to whole px, so 4x crops land on whole device pixels at 2x and 4x. */
const roundOut = (r) => {
  const x = Math.floor(r.x);
  const y = Math.floor(r.y);
  return { x, y, w: Math.ceil(r.x + r.w) - x, h: Math.ceil(r.y + r.h) - y };
};

const boxOf = (page, sel) =>
  page.$eval(sel, (e) => {
    const r = e.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
const boxesOf = (page, sel) =>
  page.$$eval(sel, (els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    }),
  );

async function newContext({ theme = 'light' } = {}) {
  const ctx = await browser.newContext({
    viewport: CONFIG.VIEWPORT,
    deviceScaleFactor: CONFIG.DSF,
    timezoneId: 'UTC',
    locale: 'en-GB',
    colorScheme: theme,
    reducedMotion: 'no-preference',
  });
  const page = await ctx.newPage();
  await page.clock.install({ time: T0 });
  return { ctx, page };
}

/** Writes settings + theme into localStorage and seeds (or clears) the database. */
async function prepare(page, { seed, settings, theme = 'light' }) {
  await page.goto(`${CONFIG.BASE}/progress`);
  await page.waitForFunction(() => !!window.__hifz);
  await page.evaluate(
    ({ settings, theme }) => {
      localStorage.setItem(
        'hifz-settings',
        JSON.stringify({
          state: {
            script: 'uthmani',
            layout: 'mushaf',
            fontScale: 1,
            showTranslation: true,
            showWordByWord: false,
            mistakeOverlay: 'full',
            lastPage: 1,
            ...settings,
          },
          version: 1,
        }),
      );
      localStorage.setItem('theme', theme);
    },
    { settings, theme },
  );
  if (seed) {
    const r = await page.evaluate(() => window.__hifz.seedDemo());
    expect(r.sessions === 45 && r.mistakes === 400, `seed gave ${JSON.stringify(r)}`);
  } else {
    await page.evaluate(() => window.__hifz.clearAll());
  }
}

async function settle(page, ms = CONFIG.SETTLE_MS) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(ms);
}

async function openReader(page, route) {
  await page.goto(`${CONFIG.BASE}${route}`);
  await page.waitForSelector('[data-reader-ready="true"]', { timeout: 30000 });
  await settle(page);
}

const mouseAway = (page) => page.mouse.move(60, 760);

/** Checks that fonts named like the QPC/tajweed/indopak faces are loaded (no fallback glyphs). */
async function assertFonts(page, needles) {
  const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family));
  for (const n of needles) expect(loaded.some((f) => f.includes(n)), `font ${n} not loaded (have ${loaded.join(',')})`);
  return loaded;
}

async function master(page, name, { cutouts = [], boxes = {} } = {}) {
  await mouseAway(page);
  const file = path.join(MASTERS, `${name}.png`);
  await page.screenshot({ path: file });
  layout.textures[name] = {
    master: `${name}.png`,
    boxes,
    cutouts: cutouts.map((c) => ({ name: c.name, box: roundOut(c.box) })),
  };
  console.log('master', name, cutouts.map((c) => c.name).join(' '));
}

async function readerBoxes(page, wordKeys) {
  const out = {
    page: await boxOf(page, '[data-glyph-page], .mushaf-flow'),
    rows: await boxesOf(page, '[data-row]'),
    words: {},
  };
  for (const k of wordKeys) {
    const el = await page.$(`[data-word-key="${k}"]`);
    if (el) out.words[k] = await boxOf(page, `[data-word-key="${k}"]`);
  }
  return out;
}

/** 4x region for the script / jump compositions: page column plus paper around it. */
const SCRIPT_CUT = { x: 600, y: 56, w: 800, h: 1190 };

const P50_WORDS = [
  '3:4:6', '3:6:5', '3:7:14', '3:7:15', '3:7:16', '3:7:17', '3:7:18', '3:7:29',
  '3:2:3', '3:2:5', '3:3:2', '3:3:7', '3:4:18', '3:5:4', '3:6:2', '3:6:9', '3:7:1', '3:7:11', '3:8:2',
];

// ---------------------------------------------------------------------------------------------
// Set 1 · clean page + live session (empty database)
// ---------------------------------------------------------------------------------------------
async function captureSession() {
  const { ctx, page } = await newContext();
  await prepare(page, { seed: false, settings: { script: 'uthmani', layout: 'mushaf', mistakeOverlay: 'full' } });
  await openReader(page, '/?p=50');
  await assertFonts(page, ['p50-v2', 'UthmanicHafs', 'SurahNames']);
  expect((await page.$$('.word-token[data-m]')).length === 0, 'clean page has marks');
  expect((await page.$$('[data-session-bar="idle"]')).length === 1, 'idle bar missing');

  const pageBox = await boxOf(page, '[data-glyph-page]');
  // page + toast zone (toast sits below the last line at this viewport)
  const pagePlus = { x: pageBox.x, y: pageBox.y, w: pageBox.w, h: 1216 - pageBox.y };
  const base = await readerBoxes(page, P50_WORDS);
  base.header = await boxOf(page, 'header');
  base.start = await boxOf(page, '[data-session-bar="idle"] button');
  base.barIdle = await boxOf(page, '[data-session-bar="idle"]');
  await master(page, 'clean', { cutouts: [{ name: 'clean-page', box: pagePlus }], boxes: base });

  // Pause the clock; from here fake time only moves with runFor (tracked in `fake`, ms after Start).
  const START = T0 + 120_000;
  await page.clock.pauseAt(START);
  let fake = 0;
  const advanceTo = async (ms) => {
    if (ms > fake) await page.clock.runFor(ms - fake);
    fake = Math.max(fake, ms);
  };
  // async writes (IndexedDB) finish in real time; sonner mounts via setTimeout -> nudge the clock
  const flush = async () => {
    for (let i = 0; i < 4; i++) {
      await page.waitForTimeout(120);
      await page.clock.runFor(10);
      fake += 10;
    }
    await page.clock.runFor(300); // unmount a replaced toast (sonner removes it on a 200 ms timer)
    fake += 300;
    await page.waitForTimeout(450); // CSS transitions (tint 160 ms, toast enter) run in real time
  };
  const barText = () => page.$eval('[data-session-bar]', (e) => e.textContent.replace(/\s+/g, ' '));
  const toastText = () => page.$$eval('[data-sonner-toast]', (es) => es.map((e) => e.textContent.trim()));
  const attrs = (k) =>
    page.$eval(`[data-word-key="${k}"]`, (e) => ({ m: e.getAttribute('data-m'), s: e.getAttribute('data-s'), a: e.getAttribute('data-anchor') }));
  const center = async (k) => {
    const b = await boxOf(page, `[data-word-key="${k}"]`);
    return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  };
  const tap = async (k) => {
    const c = await center(k);
    await page.mouse.click(c.x, c.y);
    await mouseAway(page);
  };

  // s1 · Start recitation (film: recite+38)
  await page.click('[data-session-bar="idle"] button >> nth=0');
  await flush();
  expect(await page.$('[data-session-bar="active"]'), 'session did not start');
  let bar = await barText();
  expect(/0:00/.test(bar) && /0 mistakes/.test(bar), `s1 bar: ${bar}`);
  const sessionBoxes = { bar: await boxOf(page, '[data-session-bar="active"]') };
  await master(page, 's1', { boxes: sessionBoxes });

  // taps on 3:4:6 at film recite+80/100/120 -> 1.40 s, 2.07 s, 2.73 s after Start
  const steps = [
    { name: 's2', at: 1400, m: '1', toast: 'Marked' },
    { name: 's3', at: 2067, m: '2', toast: 'Marked ×2' },
    { name: 's4', at: 2733, m: '3', toast: 'Marked ×3' },
  ];
  for (const s of steps) {
    await advanceTo(s.at);
    await tap('3:4:6');
    await flush();
    const a = await attrs('3:4:6');
    const t = await toastText();
    expect(a.m === s.m && a.s === '1', `${s.name} word attrs ${JSON.stringify(a)}`);
    expect(t.length === 1 && t[0].startsWith(s.toast) && t[0].includes('Undo'), `${s.name} toast ${JSON.stringify(t)}`);
    if (s.name === 's4') await advanceTo(3340); // timer reads 0:03 when the camera is back at F
    bar = await barText();
    const toastBox = await boxOf(page, '[data-sonner-toast]');
    await master(page, s.name, { cutouts: [{ name: `${s.name}-page`, box: pagePlus }], boxes: { bar: await boxOf(page, '[data-session-bar]'), toast: toastBox, word: await boxOf(page, '[data-word-key="3:4:6"]'), barText: bar, toastText: t[0] } });
    expect((await toastText()).length === 1, `${s.name} toast vanished during capture`);
  }
  expect(/3 mistakes/.test(bar) && /0:03/.test(bar), `s4 bar: ${bar}`);

  // s4b · timer ticks to 0:04 during the hold (film recite+158)
  await advanceTo(4010);
  await page.waitForTimeout(250);
  bar = await barText();
  expect(/0:04/.test(bar), `s4b bar: ${bar}`);
  expect((await toastText())[0]?.startsWith('Marked ×3'), 's4b toast gone');
  await master(page, 's4b', { boxes: { barText: bar } });

  // ---- 3b · range and undo; film times relative to the Start click (recite+38) ----
  const f2ms = (filmFrame) => Math.round(((filmFrame - (237 + 38)) / 30) * 1000);
  // s5 · stray tap on 3:6:5 (range+24)
  await advanceTo(f2ms(423 + 24));
  await tap('3:6:5');
  await flush();
  let a = await attrs('3:6:5');
  let t = await toastText();
  expect(a.m === '1' && a.s === '1', `s5 attrs ${JSON.stringify(a)}`);
  expect(t.length === 1 && t[0].startsWith('Marked') && !t[0].includes('×'), `s5 toast ${JSON.stringify(t)}`);
  const undoBox = await boxOf(page, '[data-sonner-toast] button');
  await master(page, 's5', { cutouts: [{ name: 's5-page', box: pagePlus }], boxes: { toast: await boxOf(page, '[data-sonner-toast]'), undo: undoBox, word: await boxOf(page, '[data-word-key="3:6:5"]'), toastText: t[0] } });

  // s6 · Undo (range+48)
  await advanceTo(f2ms(423 + 48));
  await page.click('[data-sonner-toast] button:has-text("Undo")');
  await mouseAway(page);
  await flush();
  await page.clock.runFor(600); // let the dismissed toast finish leaving
  fake += 600;
  await page.waitForTimeout(500);
  a = await attrs('3:6:5');
  expect(!a.m && !a.s, `s6 attrs ${JSON.stringify(a)}`);
  t = await toastText();
  expect(t.length === 0, `s6 toast still up ${JSON.stringify(t)}`);
  await master(page, 's6', { cutouts: [{ name: 's6-page', box: pagePlus }], boxes: {} });

  // s7 · long-press 3:7:14 (range+68..82); the product's long-press is 450 ms
  await advanceTo(f2ms(423 + 68));
  const c14 = await center('3:7:14');
  await page.mouse.move(c14.x, c14.y);
  await page.mouse.down();
  await page.clock.runFor(480);
  fake += 480;
  await page.mouse.up();
  await mouseAway(page);
  await flush();
  a = await attrs('3:7:14');
  expect(a.a === '1', `s7 anchor ${JSON.stringify(a)}`);
  const hint = await page.$$eval('*', (els) => els.filter((e) => /range/i.test(e.className?.toString?.() ?? '')).length);
  await master(page, 's7', { cutouts: [{ name: 's7-page', box: pagePlus }], boxes: { anchor: await boxOf(page, '[data-word-key="3:7:14"]'), hintNodes: hint } });

  // s8 · tap the last word 3:7:18 (range+98) -> five words, "Marked 5 words"
  await advanceTo(f2ms(423 + 98));
  await tap('3:7:18');
  await flush();
  const five = ['3:7:14', '3:7:15', '3:7:16', '3:7:17', '3:7:18'];
  for (const k of five) {
    const x = await attrs(k);
    expect(x.m === '1' && x.s === '1' && !x.a, `s8 ${k} ${JSON.stringify(x)}`);
  }
  t = await toastText();
  expect(t.length === 1 && t[0].startsWith('Marked 5 words'), `s8 toast ${JSON.stringify(t)}`);
  await master(page, 's8', { cutouts: [{ name: 's8-page', box: pagePlus }], boxes: { toast: await boxOf(page, '[data-sonner-toast]'), toastText: t[0], words: Object.fromEntries(await Promise.all(five.map(async (k) => [k, await boxOf(page, `[data-word-key="${k}"]`)]))) } });
  layout.sessionClock = { start: new Date(START).toISOString(), note: 'fake ms after Start = (filmFrame - recite.from - 38) / 30 * 1000' };
  await ctx.close();
}

// ---------------------------------------------------------------------------------------------
// Set 2 · seeded page 50: overlay off/full and the three scripts (one page load)
// ---------------------------------------------------------------------------------------------
async function captureSeededReader() {
  const { ctx, page } = await newContext();
  await prepare(page, { seed: true, settings: { script: 'uthmani', layout: 'mushaf', mistakeOverlay: 'full' } });
  await openReader(page, '/?p=50');
  await assertFonts(page, ['p50-v2']);
  const MARKED = ['3:2:3', '3:2:5', '3:3:2', '3:3:7', '3:4:18', '3:5:4', '3:6:2', '3:6:9', '3:7:1', '3:7:11', '3:7:29', '3:8:2'];
  const marked = await page.$$eval('.word-token[data-m]', (es) => es.map((e) => [e.getAttribute('data-word-key'), e.getAttribute('data-m')]));
  expect(marked.length === 12 && MARKED.every((k) => marked.some(([w]) => w === k)), `seeded marks ${JSON.stringify(marked)}`);
  const full = await readerBoxes(page, P50_WORDS);
  full.levels = Object.fromEntries(marked);
  full.header = await boxOf(page, 'header');
  await master(page, 'seeded-full', { cutouts: [{ name: 'seeded-full-page', box: SCRIPT_CUT }], boxes: full });

  const setStore = (k, v) => page.evaluate(([k, v]) => window.__hifz.stores.settings.getState().set(k, v), [k, v]);
  await setStore('mistakeOverlay', 'off');
  await settle(page, 600);
  expect((await page.$$('.word-token[data-m]')).length === 0, 'overlay off still shows marks');
  const off = await readerBoxes(page, ['3:2:3']);
  expect(Math.abs(off.page.y - full.page.y) < 0.01 && Math.abs(off.words['3:2:3'].x - full.words['3:2:3'].x) < 0.01, 'off/full layouts differ');
  await master(page, 'seeded-off', { boxes: off });
  await setStore('mistakeOverlay', 'full');
  await settle(page, 600);

  // scripts: Uthmani light (= seeded-full) -> Tajweed light -> Tajweed dark -> IndoPak dark
  await setStore('script', 'tajweed');
  await page.waitForSelector('[data-reader-ready="true"][data-render-mode="tajweed-colr"]', { timeout: 30000 });
  await settle(page, 1200);
  await assertFonts(page, ['p50-v4']);
  const tl = await readerBoxes(page, P50_WORDS);
  tl.levels = Object.fromEntries(await page.$$eval('.word-token[data-m]', (es) => es.map((e) => [e.getAttribute('data-word-key'), e.getAttribute('data-m')])));
  await master(page, 'tajweed-light', { cutouts: [{ name: 'tajweed-light-page', box: SCRIPT_CUT }], boxes: tl });

  // theme through the real Settings control
  await page.click('button[aria-label="Reading settings"]');
  await page.waitForSelector('[data-setting="theme"] [data-option="dark"]');
  await page.waitForTimeout(500);
  await page.click('[data-setting="theme"] [data-option="dark"]');
  await page.waitForTimeout(300);
  await page.keyboard.press('Escape');
  await page.waitForSelector('[role="dialog"]', { state: 'detached', timeout: 5000 }).catch(() => {});
  await settle(page, 1200);
  expect(await page.evaluate(() => document.documentElement.classList.contains('dark')), 'dark theme not applied');
  expect((await page.$$('[role="dialog"][data-state="open"]')).length === 0, 'settings sheet still open');
  const td = await readerBoxes(page, P50_WORDS);
  for (const k of Object.keys(tl.words)) {
    const A = tl.words[k], B = td.words[k];
    expect(Math.abs(A.x - B.x) < 0.01 && Math.abs(A.y - B.y) < 0.01 && Math.abs(A.w - B.w) < 0.01, `tajweed light/dark geometry differs at ${k}`);
  }
  await master(page, 'tajweed-dark', { cutouts: [{ name: 'tajweed-dark-page', box: SCRIPT_CUT }], boxes: td });

  await setStore('script', 'indopak');
  await page.waitForSelector('[data-reader-ready="true"][data-render-mode="indopak"]', { timeout: 30000 });
  await settle(page, 1500);
  const ip = await readerBoxes(page, P50_WORDS);
  ip.levels = Object.fromEntries(await page.$$eval('.word-token[data-m]', (es) => es.map((e) => [e.getAttribute('data-word-key'), e.getAttribute('data-m')])));
  ip.fonts = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family));
  await master(page, 'indopak-dark', { cutouts: [{ name: 'indopak-dark-page', box: SCRIPT_CUT }], boxes: ip });
  await ctx.close();
}

// ---------------------------------------------------------------------------------------------
// Set 3 · jump target (records the focus word box only; texture = seeded-full)
// ---------------------------------------------------------------------------------------------
async function captureFocus() {
  const { ctx, page } = await newContext();
  await prepare(page, { seed: true, settings: { script: 'uthmani', layout: 'mushaf', mistakeOverlay: 'full' } });
  await openReader(page, '/?v=3:7&w=29');
  const b = await readerBoxes(page, ['3:7:29']);
  layout.elements.focus = { route: '/?v=3:7&w=29', page: b.page, word: b.words['3:7:29'], focused: await page.$eval('[data-word-key="3:7:29"]', (e) => e.hasAttribute('data-focus')) };
  await ctx.close();
}

// ---------------------------------------------------------------------------------------------
// Set 4 · verse-by-verse blocks 3:1, 3:2 (normal + English muted, for the word-by-word darkening)
// ---------------------------------------------------------------------------------------------
async function captureVerses() {
  // Phone-width reader (400 px): the product's own narrow layout, so a block shown at ×2.15 keeps
  // the English at ≥ 32 px on screen and still fits beside the parked page (DESIGN §12).
  const ctx = await browser.newContext({ viewport: VERSE_VIEWPORT, deviceScaleFactor: CONFIG.DSF, timezoneId: 'UTC', locale: 'en-GB', colorScheme: 'light', reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  await page.clock.install({ time: T0 });
  await prepare(page, { seed: true, settings: { script: 'uthmani', layout: 'verses', mistakeOverlay: 'full', showTranslation: true } });
  await openReader(page, '/?p=50');
  await assertFonts(page, ['UthmanicHafs']);
  layout.elements.verses = { viewport: VERSE_VIEWPORT };
  for (const k of ['3:1', '3:2']) {
    const sel = `[data-verse-block="${k}"]`;
    await page.$eval(sel, (e) => e.scrollIntoView({ block: 'center' }));
    await settle(page, 500);
    const blockBox = await boxOf(page, sel);
    // content box: union of every visible descendant (verse label, Arabic line, English), padded
    const content = await page.$eval(sel, (e) => {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const c of e.querySelectorAll('*')) {
        const r = c.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom);
      }
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    });
    const block = roundOut({ x: Math.max(0, Math.min(blockBox.x, content.x) - 12), y: content.y - 16, w: Math.max(blockBox.w, content.w) + 24, h: content.h + 32 });
    const para = await boxOf(page, `${sel} [data-translation]`);
    const words = await page.$eval(`${sel} [data-translation]`, (p) => {
      const out = [];
      const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walker.nextNode())) {
        const re = /\S+/g;
        let m;
        while ((m = re.exec(n.data))) {
          const r = document.createRange();
          r.setStart(n, m.index);
          r.setEnd(n, m.index + m[0].length);
          for (const rc of r.getClientRects()) out.push({ t: m[0], x: rc.x, y: rc.y, w: rc.width, h: rc.height });
        }
      }
      return out;
    });
    const fontSize = await page.$eval(`${sel} [data-translation]`, (p) => getComputedStyle(p).fontSize);
    const rel = (r) => ({ ...r, x: r.x - block.x, y: r.y - block.y });
    await page.mouse.move(VERSE_VIEWPORT.width - 4, 4);
    const clip = { x: block.x, y: block.y, width: block.w, height: block.h };
    await page.screenshot({ path: path.join(CUT, `verse-${k.replace(':', '-')}.png`), clip });
    await page.addStyleTag({ content: `${sel} [data-translation]{color:color-mix(in oklab, var(--foreground) 24%, transparent) !important}` });
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(CUT, `verse-${k.replace(':', '-')}-muted.png`), clip });
    await page.evaluate(() => document.querySelectorAll('style').forEach((s) => { if (s.textContent.includes('[data-translation]{color:color-mix')) s.remove(); }));
    const marked = await page.$$eval(`${sel} .word-token[data-m]`, (es) => es.map((e) => [e.getAttribute('data-word-key'), e.getAttribute('data-m')]));
    layout.elements.verses[k] = { block, para: rel(para), words: words.map(rel), marked, fontSize, text: await page.$eval(`${sel} [data-translation]`, (p) => p.textContent) };
    console.log('verse', k, block, words.length, 'words', fontSize);
  }
  await ctx.close();
}

// ---------------------------------------------------------------------------------------------
// Set 5 · Progress (full, backplate without grid cells, cell table)
// ---------------------------------------------------------------------------------------------
async function captureProgress() {
  const { ctx, page } = await newContext();
  await prepare(page, { seed: true, settings: {} });
  await page.goto(`${CONFIG.BASE}/progress`);
  await page.waitForSelector('[data-screen-ready="true"]');
  await settle(page);
  const stats = await page.$$eval('[data-stat]', (es) => Object.fromEntries(es.map((e) => [e.getAttribute('data-stat'), e.textContent.trim()])));
  expect(stats.sessions === '45' && stats.activeDays === '52' && stats.current === '5' && stats.longest === '8' && stats.mistakes === '400', `stats ${JSON.stringify(stats)}`);
  const days = await page.$$eval('[data-day]', (es) =>
    es.map((e) => {
      const r = e.getBoundingClientRect();
      return { k: e.getAttribute('data-day'), level: +e.getAttribute('data-level'), x: r.x, y: r.y, w: r.width, h: r.height, bg: getComputedStyle(e).backgroundColor };
    }),
  );
  const cells = await page.$$eval('[data-page-cell]', (es) =>
    es.map((e) => {
      const r = e.getBoundingClientRect();
      return { p: +e.getAttribute('data-page-cell'), n: +e.getAttribute('data-count'), x: r.x, y: r.y, w: r.width, h: r.height, bg: getComputedStyle(e).backgroundColor, radius: getComputedStyle(e).borderRadius };
    }),
  );
  expect(days.length === 368 && cells.length === 604 && cells.filter((c) => c.n !== 0).length === 26, `grid counts ${days.length} ${cells.length}`);
  const statBoxes = await page.$$eval('[data-stat]', (es) => es.map((e) => { const r = e.getBoundingClientRect(); return { k: e.getAttribute('data-stat'), x: r.x, y: r.y, w: r.width, h: r.height }; }));
  const content = await boxOf(page, '[data-screen-ready="true"]');
  await master(page, 'progress', { boxes: { stats, statBoxes, content, days, cells } });
  await page.addStyleTag({ content: '[data-day],[data-page-cell]{visibility:hidden !important}' });
  await page.waitForTimeout(200);
  await master(page, 'progress-plate', { boxes: {} });
  await ctx.close();
}

// ---------------------------------------------------------------------------------------------
// Set 6 · Mistakes list (default sort "Most repeated")
// ---------------------------------------------------------------------------------------------
async function captureMistakes() {
  const { ctx, page } = await newContext();
  await prepare(page, { seed: true, settings: {} });
  await page.goto(`${CONFIG.BASE}/mistakes`);
  await page.waitForSelector('[data-screen-ready="true"]');
  await settle(page);
  const rows = await page.$$eval('a[data-mistake-row]', (es) =>
    es.slice(0, 12).map((e) => {
      const r = e.getBoundingClientRect();
      return { key: e.getAttribute('data-mistake-row'), href: e.getAttribute('href'), text: e.textContent.replace(/\s+/g, ' ').trim(), x: r.x, y: r.y, w: r.width, h: r.height };
    }),
  );
  expect(rows[0].href === '/?v=3:7&w=29' && /×\s*8/.test(rows[0].text), `first row ${JSON.stringify(rows[0])}`);
  const content = await boxOf(page, '[data-screen-ready="true"]');
  const listCut = { x: content.x, y: 0, w: content.w, h: 1300 };
  await master(page, 'mistakes', { cutouts: [{ name: 'mistakes-list', box: listCut }], boxes: { rows, content, header: await boxOf(page, 'header') } });
  await ctx.close();
}

// ---------------------------------------------------------------------------------------------
// Set 7 · Settings sheet: Backup block (fresh seeded context) + Script control reference
// ---------------------------------------------------------------------------------------------
async function captureSettings() {
  for (const theme of ['light', 'dark']) {
    const { ctx, page } = await newContext({ theme });
    await prepare(page, { seed: true, settings: { script: 'uthmani' }, theme });
    await openReader(page, '/?p=50');
    await page.click('button[aria-label="Reading settings"]');
    await page.waitForSelector('[data-setting="script"]');
    await settle(page, 800);
    await mouseAway(page);
    if (theme === 'light') {
      const sec = await boxOf(page, '[data-section="backup"]');
      const persist = await boxOf(page, '[data-persist]');
      const txt = await page.$eval('[data-section="backup"]', (e) => e.textContent.replace(/\s+/g, ' '));
      expect(/45 sessions/.test(txt) && /400 mistakes/.test(txt), `backup text ${txt}`);
      const clip = roundOut({ x: sec.x, y: sec.y, w: sec.w, h: persist.y - 6 - sec.y });
      await page.screenshot({ path: path.join(CUT, 'backup.png'), clip: { x: clip.x, y: clip.y, width: clip.w, height: clip.h } });
      layout.elements.backup = { section: sec, persist, clip, text: txt };
    }
    const ctl = await page.$('[data-setting="script"]');
    const ctlBox = await boxOf(page, '[data-setting="script"]');
    const opts = await page.$$eval('[data-setting="script"] [data-option]', (es) => es.map((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return { o: e.getAttribute('data-option'), x: r.x, y: r.y, w: r.width, h: r.height, bg: cs.backgroundColor, color: cs.color, fontWeight: cs.fontWeight, shadow: cs.boxShadow, radius: cs.borderRadius }; }));
    const track = await page.$eval('[data-setting="script"]', (e) => { const cs = getComputedStyle(e); return { bg: cs.backgroundColor, radius: cs.borderRadius, padding: cs.padding }; });
    layout.elements[`scriptControl-${theme}`] = { box: ctlBox, opts, track };
    for (const o of ['uthmani', 'tajweed', 'indopak']) {
      await page.click(`[data-setting="script"] [data-option="${o}"]`);
      await mouseAway(page);
      await page.waitForTimeout(400);
      await ctl.screenshot({ path: path.join(CUT, `script-control-${theme}-${o}.png`) });
    }
    await ctx.close();
  }
}

// ONLY=verses,... re-captures the named sets and merges them into the existing layout.json.
const SETS = { session: captureSession, seeded: captureSeededReader, focus: captureFocus, verses: captureVerses, progress: captureProgress, mistakes: captureMistakes, settings: captureSettings };
const only = process.env.ONLY ? process.env.ONLY.split(',') : Object.keys(SETS);
if (process.env.ONLY) {
  const prev = JSON.parse(fs.readFileSync(LAYOUT, 'utf8'));
  layout.textures = prev.textures;
  layout.elements = prev.elements;
  layout.sessionClock = prev.sessionClock;
}
try {
  for (const k of only) await SETS[k]();
  fs.writeFileSync(LAYOUT, JSON.stringify(layout, null, 1));
  console.log('wrote', LAYOUT);
} finally {
  await browser.close();
}
