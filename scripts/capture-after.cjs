#!/usr/bin/env node
/**
 * Captures the "after" screenshots of the redesigned Hifz Reader (counterpart of
 * redesign-screens/baseline). Needs the static preview on :4173 (npm run build && npm run preview).
 *
 *   node scripts/capture-after.cjs [--base http://localhost:4173] [--out redesign-screens/after] [--only substr]
 *
 * JPEG quality 82, deviceScaleFactor 1. Phone 390x844 touch, tablet 768x1024, desktop 1440x900.
 * Names: <screen>-<state>-<width>-<theme>.jpg (same base names as the baseline). Also writes INDEX.md.
 * A state that cannot be reproduced is logged and listed as MISSING in INDEX.md; the run goes on.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const arg = (n, d) => (args.indexOf(n) >= 0 ? args[args.indexOf(n) + 1] : d);
const BASE = arg('--base', 'http://localhost:4173').replace(/\/$/, '');
const OUT = path.resolve(arg('--out', 'redesign-screens/after'));
const ONLY = arg('--only', null);
const T = 20000;
fs.mkdirSync(OUT, { recursive: true });

const SIZE = {
  390: { width: 390, height: 844 }, 768: { width: 768, height: 1024 }, 1440: { width: 1440, height: 900 },
  // short viewports (FINAL_GATE: vertical fit); keys are "WxH"
  '1024x768': { width: 1024, height: 768 }, '1366x650': { width: 1366, height: 650 },
  '375x667': { width: 375, height: 667 }, '320x568': { width: 320, height: 568 },
  '1100x800': { width: 1100, height: 800 }, '1180x820': { width: 1180, height: 820 },
};
const isTouch = (w) => w === 390 || w === '375x667' || w === '320x568';
const results = []; // { file, name, w, theme, ok, note }

async function ctxFor(browser, w, theme, extra = {}) {
  const touch = extra.touch !== undefined ? extra.touch : isTouch(w);
  return browser.newContext({
    viewport: SIZE[w],
    colorScheme: theme,
    hasTouch: touch,
    isMobile: touch,
    deviceScaleFactor: 1,
    serviceWorkers: 'block', // page.route must see every request
    reducedMotion: extra.reducedMotion || 'no-preference',
  });
}

const BASE_SETTINGS = { script: 'uthmani', layout: 'mushaf', fontScale: 1, showTranslation: true, showWordByWord: false, mistakeOverlay: 'full', lastPage: 50 };

/** A fresh tab in the shared context (shared IndexedDB), settings + theme applied before first paint. */
async function newTab(ctx, theme, settings = {}) {
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(`pageerror: ${e.message}`));
  await page.addInitScript(
    ([s, t]) => {
      try {
        if (!sessionStorage.getItem('cap-init')) {
          localStorage.setItem('hifz-settings', s);
          localStorage.setItem('theme', t);
          sessionStorage.setItem('cap-init', '1');
        }
      } catch {}
    },
    [JSON.stringify({ state: { ...BASE_SETTINGS, ...settings }, version: 1 }), theme],
  );
  return page;
}

const READER = '[data-reader-ready="true"]';
async function openReader(page, route = '/?p=50') {
  await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector(READER, { timeout: T, state: 'attached' }); // fonts-ready gate
  await page.waitForFunction(() => !!window.__hifz, null, { timeout: T });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
}
async function openScreen(page, route) {
  await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-screen-ready="true"]', { timeout: T, state: 'attached' });
  await page.waitForFunction(() => !!window.__hifz, null, { timeout: T });
  await page.waitForTimeout(500);
}
async function seed(ctx, theme) {
  const page = await newTab(ctx, theme);
  await page.goto(BASE + '/progress', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.__hifz, null, { timeout: T });
  await page.evaluate(() => window.__hifz.seedDemo());
  await page.close();
}

let CUR = { w: 0, theme: '' };
async function shot(page, name, note) {
  await page.waitForTimeout(300);
  const file = `${name}-${CUR.w}-${CUR.theme}.jpg`;
  await page.screenshot({ path: path.join(OUT, file), type: 'jpeg', quality: 82 });
  results.push({ file, name, w: CUR.w, theme: CUR.theme, ok: true, note });
  console.log('  shot', file);
}

/** Run one state in its own tab; failures are recorded, not fatal. */
async function state(ctx, name, fn, settings = {}) {
  if (ONLY && !name.includes(ONLY)) return;
  const page = await newTab(ctx, CUR.theme, settings);
  try {
    await fn(page);
    if (page.errors.length) console.log(`  warn ${name}: ${page.errors.join(' | ')}`);
  } catch (e) {
    const msg = String(e.message || e).split('\n')[0];
    console.log(`  MISSING ${name} ${CUR.w}-${CUR.theme}: ${msg}`);
    results.push({ file: `${name}-${CUR.w}-${CUR.theme}.jpg`, name, w: CUR.w, theme: CUR.theme, ok: false, note: msg });
  } finally {
    await page.close().catch(() => {});
  }
}

const touch = () => isTouch(CUR.w);
const press = (loc) => (touch() ? loc.tap() : loc.click());
const wordKeys = (page) =>
  page.$$eval('main [data-reader-ready="true"] [data-word-key]:not([data-end])', (els) => [...new Set(els.map((e) => e.dataset.wordKey))]);
const word = (page, k) => page.locator(`main [data-word-key="${k}"]`).first();
async function tapWord(page, k) {
  const el = word(page, k);
  await el.scrollIntoViewIfNeeded();
  await press(el);
}
const marks = (page) => page.evaluate(() => window.__hifz.db.mistakes.count());
async function scrollAllToBottom(page) {
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('*')) {
      if (el.scrollHeight > el.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(el).overflowY)) el.scrollTop = el.scrollHeight;
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
  });
  await page.waitForTimeout(400);
}
async function openSettings(page) {
  await page.getByRole('button', { name: 'Reading settings' }).click();
  await page.waitForSelector('[data-settings-sheet]', { state: 'visible', timeout: T });
  await page.waitForTimeout(500);
}
async function openStartDialog(page) {
  const b = page.getByRole('button', { name: /Start a recitation of a surah/ });
  if (await b.isVisible().catch(() => false)) await press(b);
  else await page.evaluate(() => window.__hifz.stores.ui.getState().setStartSessionOpen(true));
  await page.waitForSelector('[data-start-session-dialog]', { timeout: T });
  await page.waitForTimeout(500);
}
async function startSessionViaBar(page) {
  await press(page.getByRole('button', { name: 'Start recitation', exact: true }));
  await page.waitForSelector('[data-session-bar="active"]', { timeout: T });
}
const statusCapsule = (page, text) => page.locator('[data-status-line] [data-status-capsule]', { hasText: text });

// ---------------------------------------------------------------------------------- per context
async function runMain(browser, w, theme) {
  CUR = { w, theme };
  console.log(`== ${w} ${theme}`);
  const ctx = await ctxFor(browser, w, theme);
  await seed(ctx, theme);

  // ---- reader, static
  for (const p of [1, 50, 604]) await state(ctx, `reader-mushaf-p${p}`, async (pg) => { await openReader(pg, `/?p=${p}`); await shot(pg, `reader-mushaf-p${p}`); });
  await state(ctx, 'reader-script-tajweed-p50', async (pg) => { await openReader(pg); await shot(pg, 'reader-script-tajweed-p50'); }, { script: 'tajweed' });
  await state(ctx, 'reader-script-indopak-p50', async (pg) => { await openReader(pg); await shot(pg, 'reader-script-indopak-p50'); }, { script: 'indopak' });
  await state(ctx, 'reader-verses-p50', async (pg) => { await openReader(pg); await shot(pg, 'reader-verses-p50'); }, { layout: 'verses' });
  await state(ctx, 'reader-verses-wbw-p50', async (pg) => { await openReader(pg); await shot(pg, 'reader-verses-wbw-p50'); }, { layout: 'verses', showWordByWord: true });
  await state(ctx, 'reader-mushaf-overlay-subtle-p50', async (pg) => { await openReader(pg); await shot(pg, 'reader-mushaf-overlay-subtle-p50'); }, { mistakeOverlay: 'subtle' });
  await state(ctx, 'reader-mushaf-overlay-off-p50', async (pg) => { await openReader(pg); await shot(pg, 'reader-mushaf-overlay-off-p50'); }, { mistakeOverlay: 'off' });
  await state(ctx, 'reader-deeplink-focus', async (pg) => {
    await pg.goto(BASE + '/?v=3:7&w=3', { waitUntil: 'domcontentloaded' });
    await pg.waitForSelector(READER, { timeout: T, state: 'attached' });
    await pg.waitForSelector('[data-focus]', { timeout: 6000, state: 'attached' });
    await shot(pg, 'reader-deeplink-focus', 'captured while the focus pulse is on');
  });
  await state(ctx, 'reader-idle-bar-p50', async (pg) => { await openReader(pg); await pg.waitForSelector('[data-session-bar="idle"]'); await shot(pg, 'reader-idle-bar-p50', 'same state as reader-mushaf-p50 (idle pill)'); });
  await state(ctx, 'word-popover', async (pg) => {
    await openReader(pg);
    const k = (await wordKeys(pg))[5];
    await tapWord(pg, k);
    await pg.locator(`[data-word-popover="${k}"]`).waitFor({ state: 'visible', timeout: T });
    await shot(pg, 'word-popover');
  });
  await state(ctx, 'ayah-sheet-mushaf', async (pg) => {
    await openReader(pg);
    const k = await pg.$eval('main [data-reader-ready="true"] [data-end]', (e) => e.dataset.wordKey);
    await tapWord(pg, k);
    await pg.waitForSelector('[role="dialog"]', { timeout: T });
    await pg.waitForSelector('[data-ayah-words]', { timeout: T });
    await shot(pg, 'ayah-sheet-mushaf');
  });
  await state(ctx, 'ayah-sheet-verses', async (pg) => {
    await openReader(pg);
    await press(pg.locator('[data-verse-key-button="3:2"]'));
    await pg.waitForSelector('[data-ayah-words]', { timeout: T });
    await shot(pg, 'ayah-sheet-verses');
  }, { layout: 'verses' });
  await state(ctx, 'start-session-dialog', async (pg) => { await openReader(pg); await openStartDialog(pg); await shot(pg, 'start-session-dialog'); });
  await state(ctx, 'settings-sheet-top', async (pg) => { await openReader(pg); await openSettings(pg); await shot(pg, 'settings-sheet-top'); });
  await state(ctx, 'settings-backup-section', async (pg) => {
    await openReader(pg); await openSettings(pg);
    await pg.locator('[data-section="backup"]').scrollIntoViewIfNeeded();
    await shot(pg, 'settings-backup-section', 'sheet scrolled to the Data group');
  });
  await state(ctx, 'settings-import-confirm', async (pg) => {
    await openReader(pg); await openSettings(pg);
    await pg.locator('[data-section="backup"]').scrollIntoViewIfNeeded();
    // export, then remove a few sessions and mistakes locally so the file holds entries that are new to this device
    const json = await pg.evaluate(async () => {
      const f = await window.__hifz.backup.exportBackup();
      const db = window.__hifz.db;
      await db.sessions.bulkDelete(f.sessions.slice(0, 3).map((x) => x.id));
      await db.mistakes.bulkDelete(f.mistakes.slice(0, 12).map((x) => x.id));
      return JSON.stringify(f);
    });
    const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'hifz-cap-'));
    const file = path.join(dir, 'hifz-backup-2026-12-11.json');
    fs.writeFileSync(file, json);
    try {
      await pg.locator('[data-backup-input]').setInputFiles(file);
      await pg.locator('[data-import-confirm]').waitFor({ state: 'visible', timeout: T });
      await shot(pg, 'settings-import-confirm', 'Settings > Data > import a valid backup file: the confirm dialog (counts) is open');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
      // put the removed rows back so later shots see the full demo data
      await pg.evaluate(async (j) => { const f = JSON.parse(j); await window.__hifz.db.sessions.bulkPut(f.sessions); await window.__hifz.db.mistakes.bulkPut(f.mistakes); }, json);
    }
  });
  await state(ctx, 'jump-palette-empty', async (pg) => {
    await openReader(pg);
    await pg.keyboard.press('Control+k');
    await pg.waitForSelector('[data-jump-palette]', { state: 'visible', timeout: T });
    await shot(pg, 'jump-palette-empty');
  });
  await state(ctx, 'jump-palette-query', async (pg) => {
    await openReader(pg);
    await pg.keyboard.press('Control+k');
    await pg.waitForSelector('[data-jump-palette]', { state: 'visible', timeout: T });
    await pg.keyboard.type('yas');
    await shot(pg, 'jump-palette-query');
  });

  // ---- insight screens (seeded)
  await state(ctx, 'progress', async (pg) => { await openScreen(pg, '/progress'); await shot(pg, 'progress'); });
  await state(ctx, 'progress-bottom', async (pg) => { await openScreen(pg, '/progress'); await scrollAllToBottom(pg); await shot(pg, 'progress-bottom', 'heatmap and By surah moved to Mistakes > Map; bottom is now Recent sessions'); });
  await state(ctx, 'mistakes', async (pg) => { await openScreen(pg, '/mistakes'); await shot(pg, 'mistakes'); });
  await state(ctx, 'mistakes-words', async (pg) => { await openScreen(pg, '/mistakes'); await shot(pg, 'mistakes-words', 'new: Words view (same screen as baseline mistakes)'); });
  for (const unit of ['pages', 'juz', 'surahs']) {
    await state(ctx, `mistakes-map-${unit === 'pages' ? 'page' : unit === 'surahs' ? 'surah' : 'juz'}`, async (pg) => {
      await openScreen(pg, '/mistakes?view=map');
      await pg.locator(`[aria-label="Heatmap unit"] [data-option="${unit}"]`).click();
      await pg.waitForTimeout(400);
      await pg.mouse.move(0, 0);
      await shot(pg, `mistakes-map-${unit === 'pages' ? 'page' : unit === 'surahs' ? 'surah' : 'juz'}`, 'new: Mistakes > Map, unit ' + unit);
    });
  }
  await state(ctx, 'sessions', async (pg) => { await openScreen(pg, '/sessions'); await shot(pg, 'sessions'); });
  await state(ctx, 'session-detail', async (pg) => {
    await openScreen(pg, '/sessions');
    const row = pg.locator('[data-session-row]').first();
    await row.click();
    await pg.waitForSelector('[data-session-detail]', { timeout: T });
    await pg.waitForTimeout(500);
    await shot(pg, 'session-detail', 'first row of the list');
  });

  // ---- error / loading
  await state(ctx, 'reader-error-p77', async (pg) => {
    await pg.route('**/data/page/77.json', (r) => r.abort());
    await pg.goto(BASE + '/?p=77', { waitUntil: 'domcontentloaded' });
    await pg.locator('main [role="alert"]').waitFor({ state: 'visible', timeout: T });
    await shot(pg, 'reader-error-p77');
  });
  await state(ctx, 'reader-loading-p88', async (pg) => {
    await pg.route('**/data/page/88.json', async (r) => { await new Promise((x) => setTimeout(x, 6000)); await r.continue().catch(() => {}); });
    await pg.goto(BASE + '/?p=88', { waitUntil: 'domcontentloaded' });
    await pg.waitForTimeout(1500);
    await shot(pg, 'reader-loading-p88', 'page data delayed 6 s');
  });

  // ---- session flows (these add data, so they run after the data views)
  await state(ctx, 'session-active-marks-toast', async (pg) => {
    await openReader(pg);
    await startSessionViaBar(pg);
    const keys = await wordKeys(pg);
    for (const k of [keys[10], keys[11], keys[12], keys[13]]) { await tapWord(pg, k); await pg.waitForTimeout(150); }
    await tapWord(pg, keys[10]);
    await statusCapsule(pg, 'Marked ×2').waitFor({ timeout: 4000 });
    await shot(pg, 'session-active-marks-toast', '5 marks (one x2); status line "Marked ×2 · Undo" under the page');
    await pg.waitForTimeout(3000);
    await pg.waitForFunction(() => !document.querySelector('[data-status-line] [data-status-capsule]'), null, { timeout: 5000 }).catch(() => {});
    // the marks stay; keep the session open for the next states
    await pg.evaluate(() => (window.__capKeys = null));
  });
  await state(ctx, 'session-range-in-progress', async (pg) => {
    await openReader(pg);
    await pg.waitForSelector('[data-session-bar="active"]', { timeout: T });
    const keys = await wordKeys(pg);
    await pg.evaluate((k) => window.__hifz.stores.ui.getState().setRangeAnchor(k), keys[20]);
    await pg.locator('[data-range-hint]').waitFor({ state: 'visible', timeout: T });
    await shot(pg, 'session-range-in-progress', 'anchor armed via ui store (same state as shift-click / long-press)');
  });
  await state(ctx, 'session-live-marks-panel', async (pg) => {
    await openReader(pg);
    await pg.waitForSelector('[data-session-bar="active"]', { timeout: T });
    await press(pg.locator('[data-session-toggle]'));
    await pg.locator('[data-live-panel]').waitFor({ state: 'visible', timeout: T });
    await shot(pg, 'session-live-marks-panel');
  });
  await state(ctx, 'progress-with-live-session', async (pg) => { await openScreen(pg, '/progress'); await shot(pg, 'progress-with-live-session'); });
  await state(ctx, 'session-summary-dialog', async (pg) => {
    await openReader(pg);
    await pg.waitForSelector('[data-session-bar="active"]', { timeout: T });
    await press(pg.getByRole('button', { name: 'Finish' }));
    await pg.waitForSelector('[data-session-summary]', { timeout: T });
    await shot(pg, 'session-summary-dialog');
    await press(pg.getByRole('button', { name: 'Done' }));
  });

  // ---- idle popover marks and the Clear-marks Undo
  await state(ctx, 'reader-idle-mark-undo', async (pg) => {
    await openReader(pg);
    const keys = await wordKeys(pg);
    await tapWord(pg, keys[40]);
    await press(pg.getByRole('button', { name: 'Mark mistake' }));
    await statusCapsule(pg, /Marked/).waitFor({ timeout: 4000 });
    await shot(pg, 'reader-idle-mark-undo', 'new: status line after Mark mistake from the popover, idle');
  });
  await state(ctx, 'reader-clear-marks-undo', async (pg) => {
    await openReader(pg);
    const keys = await wordKeys(pg);
    const k = keys[41];
    for (let i = 0; i < 2; i++) {
      await tapWord(pg, k);
      await press(pg.getByRole('button', { name: 'Mark mistake' }));
      await pg.waitForTimeout(500);
    }
    await tapWord(pg, k);
    await press(pg.getByRole('button', { name: 'Clear marks' }));
    await pg.getByRole('alertdialog').waitFor({ timeout: T });
    await shot(pg, 'reader-clear-marks-confirm', 'new: Clear marks confirmation');
    await press(pg.getByRole('alertdialog').getByRole('button', { name: 'Clear marks' }));
    await statusCapsule(pg, 'Cleared 2 marks').waitFor({ timeout: 4000 });
    await shot(pg, 'reader-clear-marks-undo', 'new: "Cleared 2 marks · Undo" (8 s) in the status line');
  });

  // ---- empty states (wipes data, so last)
  await state(ctx, 'wipe', async (pg) => { await openScreen(pg, '/progress'); await pg.evaluate(() => window.__hifz.clearAll()); });
  await state(ctx, 'progress-empty', async (pg) => { await openScreen(pg, '/progress'); await shot(pg, 'progress-empty'); });
  await state(ctx, 'mistakes-empty', async (pg) => { await openScreen(pg, '/mistakes'); await shot(pg, 'mistakes-empty'); });
  await state(ctx, 'sessions-empty', async (pg) => { await openScreen(pg, '/sessions'); await shot(pg, 'sessions-empty'); });
  await ctx.close();
}

// ---------------------------------------------------------------------------------- 768 light
async function run768(browser) {
  CUR = { w: 768, theme: 'light' };
  console.log('== 768 light');
  const ctx = await ctxFor(browser, 768, 'light');
  await seed(ctx, 'light');
  await state(ctx, 'reader-mushaf-p50', async (pg) => { await openReader(pg); await shot(pg, 'reader-mushaf-p50'); });
  await state(ctx, 'reader-verses-p50', async (pg) => { await openReader(pg); await shot(pg, 'reader-verses-p50'); }, { layout: 'verses' });
  await state(ctx, 'progress', async (pg) => { await openScreen(pg, '/progress'); await shot(pg, 'progress'); });
  await state(ctx, 'mistakes-words', async (pg) => { await openScreen(pg, '/mistakes'); await shot(pg, 'mistakes-words'); });
  await state(ctx, 'mistakes-map-page', async (pg) => { await openScreen(pg, '/mistakes?view=map'); await shot(pg, 'mistakes-map-page'); });
  await state(ctx, 'sessions-detail', async (pg) => {
    await openScreen(pg, '/sessions');
    await pg.locator('[data-session-row]').first().click();
    await pg.waitForSelector('[data-session-detail]', { timeout: T });
    await pg.waitForTimeout(500);
    await shot(pg, 'sessions-detail');
  });
  await state(ctx, 'settings-sheet', async (pg) => { await openReader(pg); await openSettings(pg); await shot(pg, 'settings-sheet'); });
  await ctx.close();
}

// ---------------------------------------------------------------------------------- short viewports (vertical fit)
async function runShort(browser) {
  const theme = 'light';
  for (const w of ['1024x768', '1366x650', '375x667']) {
    CUR = { w, theme };
    console.log(`== ${w} ${theme}`);
    const ctx = await ctxFor(browser, w, theme);
    await seed(ctx, theme);
    await state(ctx, 'reader-uthmani-mushaf-p50', async (pg) => { await openReader(pg); await shot(pg, 'reader-uthmani-mushaf-p50', 'glyph mushaf must show the whole page or a closed card with the cue'); }, { script: 'uthmani' });
    await state(ctx, 'reader-tajweed-mushaf-p50', async (pg) => { await openReader(pg); await shot(pg, 'reader-tajweed-mushaf-p50'); }, { script: 'tajweed' });
    await state(ctx, 'reader-indopak-mushaf-p50', async (pg) => { await openReader(pg); await shot(pg, 'reader-indopak-mushaf-p50'); }, { script: 'indopak' });
    await state(ctx, 'reader-settings-open-p50', async (pg) => { await openReader(pg); await openSettings(pg); await shot(pg, 'reader-settings-open-p50', 'settings inspector (from 1024) or bottom sheet over the reader'); });
    await state(ctx, 'progress', async (pg) => { await openScreen(pg, '/progress'); await shot(pg, 'progress'); });
    await state(ctx, 'mistakes', async (pg) => { await openScreen(pg, '/mistakes'); await shot(pg, 'mistakes'); });
    await ctx.close();
  }
  CUR = { w: '320x568', theme };
  console.log(`== 320x568 ${theme}`);
  const ctx = await ctxFor(browser, '320x568', theme);
  await seed(ctx, theme);
  await state(ctx, 'reader-uthmani-mushaf-p50', async (pg) => { await openReader(pg); await shot(pg, 'reader-uthmani-mushaf-p50'); });
  await state(ctx, 'mistakes', async (pg) => { await openScreen(pg, '/mistakes'); await shot(pg, 'mistakes'); });
  await state(ctx, 'sessions', async (pg) => { await openScreen(pg, '/sessions'); await shot(pg, 'sessions'); });
  await state(ctx, 'progress', async (pg) => { await openScreen(pg, '/progress'); await shot(pg, 'progress'); });
  // a live session in the shared store, then Progress shows the in-progress row
  await state(ctx, 'progress-with-live-session', async (pg) => {
    await openReader(pg);
    await pg.evaluate(() => window.__hifz.actions.startSession());
    await pg.waitForSelector('[data-session-bar="active"]', { timeout: T });
    await openScreen(pg, '/progress');
    await shot(pg, 'progress-with-live-session', 'live (In progress) row at 320x568');
  });
  await ctx.close();
}

// ---------------------------------------------------------------------------------- horizontal fit (round 2)
async function runHfit(browser) {
  const theme = 'light';
  const big = { script: 'indopak', layout: 'mushaf', fontScale: 1.6 };
  for (const w of ['1024x768', '1100x800', '1180x820']) {
    CUR = { w, theme };
    console.log(`== ${w} ${theme} (indopak 1.6)`);
    const ctx = await ctxFor(browser, w, theme);
    await seed(ctx, theme);
    await state(ctx, 'reader-indopak-f1.6-p50', async (pg) => { await openReader(pg); await shot(pg, 'reader-indopak-f1.6-p50', 'IndoPak mushaf at fontScale 1.6: margin arrows on screen, no sideways scroll'); }, big);
    await ctx.close();
  }
  // 1024x768 on a touch tablet: at rest, then after a horizontal swipe (the app must not pan)
  CUR = { w: '1024x768', theme };
  console.log('== 1024x768 touch (indopak 1.6 rest + swipe)');
  const tctx = await ctxFor(browser, '1024x768', theme, { touch: true });
  await seed(tctx, theme);
  await state(tctx, 'reader-indopak-f1.6-rest-touch-p50', async (pg) => { await openReader(pg); await shot(pg, 'reader-indopak-f1.6-rest-touch-p50', 'touch tablet, at rest'); }, big);
  await state(tctx, 'reader-indopak-f1.6-after-swipe-touch-p50', async (pg) => {
    await openReader(pg);
    const cdp = await tctx.newCDPSession(pg);
    const t = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: 400 }] });
    await t('touchStart', 300);
    for (let x = 320; x <= 760; x += 40) await t('touchMove', x);
    await t('touchEnd', 760);
    await pg.waitForTimeout(900);
    const pan = await pg.evaluate(() => ({ x: scrollX, vv: Math.round(visualViewport.offsetLeft), doc: document.scrollingElement.scrollWidth, vw: innerWidth }));
    if (pan.x !== 0 || pan.vv !== 0 || pan.doc > pan.vw) throw new Error(`app panned sideways ${JSON.stringify(pan)}`);
    await shot(pg, 'reader-indopak-f1.6-after-swipe-touch-p50', `after a horizontal swipe: ${JSON.stringify(pan)}`);
  }, big);
  await tctx.close();
  // settings inspector open at 1024x768: IndoPak mushaf, and verse view
  CUR = { w: '1024x768', theme };
  console.log('== 1024x768 inspector open');
  const ictx = await ctxFor(browser, '1024x768', theme);
  await seed(ictx, theme);
  await state(ictx, 'reader-indopak-inspector-open-p50', async (pg) => { await openReader(pg); await openSettings(pg); await shot(pg, 'reader-indopak-inspector-open-p50', 'settings inspector open over IndoPak mushaf'); }, { script: 'indopak', layout: 'mushaf', fontScale: 1 });
  await state(ictx, 'reader-verses-inspector-open-p50', async (pg) => { await openReader(pg); await openSettings(pg); await shot(pg, 'reader-verses-inspector-open-p50', 'settings inspector open over the verse view'); }, { layout: 'verses' });
  await ictx.close();
}

// ---------------------------------------------------------------------------------- reduced media
async function runReduced(browser) {
  CUR = { w: 1440, theme: 'light' };
  console.log('== reduced 1440 light');
  for (const mode of ['reduced-motion', 'reduced-transparency']) {
    const ctx = await ctxFor(browser, 1440, 'light', { reducedMotion: mode === 'reduced-motion' ? 'reduce' : 'no-preference' });
    await seed(ctx, 'light');
    for (const [screen, route, reader] of [['reader-mushaf-p50', '/?p=50', true], ['progress', '/progress', false]]) {
      await state(ctx, `${screen}-${mode}`, async (pg) => {
        if (mode === 'reduced-transparency') {
          // Chromium has no Playwright option for it: emulate the media feature through CDP.
          const cdp = await ctx.newCDPSession(pg);
          await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] });
        }
        if (reader) await openReader(pg, route); else await openScreen(pg, route);
        const mq = await pg.evaluate(() => ({ rt: matchMedia('(prefers-reduced-transparency: reduce)').matches, rm: matchMedia('(prefers-reduced-motion: reduce)').matches }));
        const effective = mode === 'reduced-motion' ? mq.rm : mq.rt;
        if (!effective) throw new Error(`${mode} media query did not apply (${JSON.stringify(mq)})`);
        await shot(pg, `${screen}-${mode}`, `media emulation ${mode}: ${JSON.stringify(mq)}`);
      });
    }
    await ctx.close();
  }
  // a sheet open over scrolled content, under each media preference, phone and desktop
  for (const w of [390, 1440]) {
    CUR = { w, theme: 'light' };
    console.log(`== reduced sheets ${w} light`);
    for (const mode of ['reduced-motion', 'reduced-transparency']) {
      const ctx = await ctxFor(browser, w, 'light', { reducedMotion: mode === 'reduced-motion' ? 'reduce' : 'no-preference' });
      await seed(ctx, 'light');
      await state(ctx, `settings-sheet-over-scrolled-verses-${mode}`, async (pg) => {
        if (mode === 'reduced-transparency') {
          const cdp = await ctx.newCDPSession(pg);
          await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] });
        }
        await openReader(pg, '/?p=50');
        await pg.evaluate(() => {
          for (const el of document.querySelectorAll('*')) if (el.scrollHeight > el.clientHeight + 40 && /(auto|scroll)/.test(getComputedStyle(el).overflowY)) el.scrollTop = el.scrollHeight / 2;
          window.scrollTo(0, document.documentElement.scrollHeight / 2);
        });
        await pg.waitForTimeout(300);
        await openSettings(pg);
        const mq = await pg.evaluate(() => ({ rt: matchMedia('(prefers-reduced-transparency: reduce)').matches, rm: matchMedia('(prefers-reduced-motion: reduce)').matches }));
        if (!(mode === 'reduced-motion' ? mq.rm : mq.rt)) throw new Error(`${mode} media query did not apply (${JSON.stringify(mq)})`);
        await shot(pg, `settings-sheet-over-scrolled-verses-${mode}`, `settings sheet over a scrolled verse view, ${mode}: ${JSON.stringify(mq)}`);
      }, { layout: 'verses' });
      await ctx.close();
    }
  }
}

// ---------------------------------------------------------------------------------- INDEX.md
const WF = {
  'reader-mushaf-p1': 'reader', 'reader-mushaf-p50': 'reader', 'reader-mushaf-p604': 'reader', 'reader-idle-bar-p50': 'reader',
  'reader-script-tajweed-p50': 'reader', 'reader-script-indopak-p50': 'reader', 'reader-mushaf-overlay-subtle-p50': 'reader', 'reader-mushaf-overlay-off-p50': 'reader',
  'reader-verses-p50': 'reader-verses', 'reader-verses-wbw-p50': 'reader-verses', 'reader-deeplink-focus': 'reader',
  'word-popover': 'word-popover', 'ayah-sheet-mushaf': 'ayah-sheet', 'ayah-sheet-verses': 'ayah-sheet',
  'session-active-marks-toast': 'reader-session-undo', 'session-range-in-progress': 'reader-session-range', 'session-live-marks-panel': 'reader-live-marks',
  'session-summary-dialog': 'session-summary', 'start-session-dialog': 'start-session', 'settings-sheet-top': 'settings', 'settings-backup-section': 'settings-data', 'settings-import-confirm': 'settings-data',
  'jump-palette-empty': 'jump-palette', 'jump-palette-query': 'jump-palette-query', progress: 'progress', 'progress-bottom': 'progress-scrolled',
  'progress-with-live-session': 'progress-live', 'progress-empty': 'progress-empty', mistakes: 'mistakes', 'mistakes-words': 'mistakes', 'mistakes-empty': 'mistakes-empty',
  'mistakes-map-page': 'mistakes-map', 'mistakes-map-juz': 'mistakes-map', 'mistakes-map-surah': 'mistakes-map', sessions: 'sessions', 'sessions-empty': 'sessions-empty',
  'session-detail': 'session-detail', 'reader-error-p77': 'reader-error', 'reader-loading-p88': 'reader-loading',
  'reader-idle-mark-undo': 'reader-idle-undo', 'reader-clear-marks-undo': 'reader-clear-undo', 'reader-clear-marks-confirm': 'confirm-clear-marks',
};
const BASELINE_DIR = path.resolve(__dirname, '../redesign-screens/baseline');
const WF_DIR = path.resolve(__dirname, '../redesign-screens/wireframes');

function writeIndex() {
  const rows = [];
  for (const r of results) {
    const baseFile = r.file.replace(/\.jpg$/, '.png');
    const hasBase = fs.existsSync(path.join(BASELINE_DIR, baseFile));
    const wf = WF[r.name];
    const wfFile = wf && (r.w === 390 || r.w === 1440) ? `${wf}-${r.w}.png` : '';
    const wfOk = wfFile && fs.existsSync(path.join(WF_DIR, wfFile));
    rows.push(
      `| ${hasBase ? '`' + baseFile + '`' : '(new)'} | ${wfOk ? '`' + wfFile + '`' : ''} | ${r.ok ? '`' + r.file + '`' : '**MISSING** `' + r.file + '`'} | ${(r.ok ? r.note || '' : 'could not reproduce: ' + r.note).replace(/\|/g, '/')} |`,
    );
  }
  const missing = results.filter((r) => !r.ok).length;
  const md = [
    '# After screenshots (redesigned app)',
    '',
    `Captured by \`scripts/capture-after.cjs\` from the production build (\`npm run build\`, preview on :4173) with \`window.__hifz.seedDemo()\` data. Playwright Chromium, deviceScaleFactor 1, JPEG quality 82. Phone 390x844 touch, tablet 768x1024, desktop 1440x900. Naming \`<screen>-<state>-<width>-<theme>.jpg\`; baseline files are PNG with the same base names. Baseline = \`redesign-screens/baseline\`, wireframes = \`redesign-screens/wireframes\` (390 and 1440 only).`,
    '',
    `${results.length - missing} shots, ${missing} missing.`,
    '',
    '| baseline file | wireframe file | after file | note |',
    '|---|---|---|---|',
    ...rows,
    '',
  ].join('\n');
  fs.writeFileSync(path.join(OUT, 'INDEX.md'), md);
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const w of [390, 1440]) for (const theme of ['light', 'dark']) await runMain(browser, w, theme);
    await run768(browser);
    await runReduced(browser);
    await runShort(browser);
    await runHfit(browser);
  } finally {
    await browser.close();
  }
  writeIndex();
  const missing = results.filter((r) => !r.ok);
  console.log(`done: ${results.length - missing.length} shots, ${missing.length} missing`);
  process.exit(0);
})();
