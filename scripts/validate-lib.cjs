/* Shared helpers for the scripts/validate-*.cjs validation scripts (verify only, never edits src/). */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const arg = (n, d) => {
  const i = args.indexOf(n);
  return i >= 0 && args[i + 1] ? args[i + 1] : d;
};
const BASE = arg('--base', 'http://localhost:4173').replace(/\/$/, '');
const OUT = path.resolve(arg('--out', 'redesign-screens/validation'));
fs.mkdirSync(OUT, { recursive: true });

const READER = '[data-reader-ready="true"]';
const SCREEN = '[data-screen-ready="true"]';
const SETTINGS_KEY = 'hifz-settings';
const DEF = { script: 'uthmani', layout: 'mushaf', fontScale: 1, showTranslation: true, showWordByWord: false, mistakeOverlay: 'full', lastPage: 1 };

/** New context. opts: width, height, touch, theme, settings (partial), sw ('block'|'allow'), reducedMotion, init (fn string) */
async function newCtx(browser, o = {}) {
  const width = o.width || 1440;
  const touch = !!o.touch;
  const context = await browser.newContext({
    viewport: { width, height: o.height || (width < 768 ? 844 : 900) },
    colorScheme: o.theme || 'light',
    hasTouch: touch,
    isMobile: touch,
    deviceScaleFactor: touch ? 2 : 1,
    serviceWorkers: o.sw || 'block',
    reducedMotion: o.reducedMotion || 'no-preference',
    permissions: o.permissions,
  });
  if (o.settings !== null) {
    const s = JSON.stringify({ state: { ...DEF, ...(o.settings || {}) }, version: 1 });
    await context.addInitScript(
      ([s, t, once]) => {
        try {
          if (once && sessionStorage.getItem('v-init')) return;
          localStorage.setItem('hifz-settings', s);
          localStorage.setItem('theme', t);
          sessionStorage.setItem('v-init', '1');
        } catch {}
      },
      [s, o.theme || 'light', o.once !== false],
    );
  }
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push('console.error: ' + m.text());
  });
  page.__errors = errors;
  return { context, page, errors };
}

async function openReader(page, route = '/?p=50', timeout = 25000) {
  await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector(READER, { timeout, state: 'attached' });
  await page.waitForFunction(() => !!window.__hifz, null, { timeout });
  await page.waitForSelector('[data-session-bar]', { timeout });
}
async function openScreen(page, route, timeout = 25000) {
  await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector(SCREEN, { timeout, state: 'attached' });
  await page.waitForFunction(() => !!window.__hifz, null, { timeout });
}
const seed = (page) => page.evaluate(() => window.__hifz.seedDemo());
const clear = (page) => page.evaluate(() => window.__hifz.clearAll());
const settle = (page, ms = 450) => page.waitForTimeout(ms);

class Fail extends Error {}
function assert(c, m) {
  if (!c) throw new Fail(m);
}

module.exports = { chromium, BASE, OUT, READER, SCREEN, DEF, args, arg, newCtx, openReader, openScreen, seed, clear, settle, assert, Fail, fs, path };
