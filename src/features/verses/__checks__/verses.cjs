#!/usr/bin/env node
/**
 * T8 acceptance checks for the verse-by-verse view and the ayah sheet (CommonJS so the
 * preinstalled Playwright resolves).
 *
 *   node src/features/verses/__checks__/verses.cjs [--base http://localhost:3102]
 *
 * Exits 1 on any failed assertion, page error or console.error.
 */
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const baseAt = args.indexOf('--base');
const base = (baseAt >= 0 && args[baseAt + 1] ? args[baseAt + 1] : 'http://localhost:3102').replace(/\/$/, '');
const READY = '[data-reader-ready="true"]';
const TIMEOUT = 30000;

let failures = 0;
const ok = (cond, msg) => {
  console.log(`${cond ? 'PASS' : 'FAIL'} ${msg}`);
  if (!cond) failures++;
};

function settings(over) {
  return JSON.stringify({
    state: { script: 'uthmani', layout: 'verses', fontScale: 1, showTranslation: true, showWordByWord: false, mistakeOverlay: 'full', lastPage: 1, ...over },
    version: 1,
  });
}

async function open(browser, { width = 390, theme = 'light', ...over } = {}) {
  const context = await browser.newContext({
    viewport: { width, height: width < 768 ? 844 : 900 },
    deviceScaleFactor: 1,
    colorScheme: theme,
    hasTouch: width < 768,
    serviceWorkers: 'block', // route interception must see font/data requests (production SW caches them)
  });
  await context.addInitScript(
    ([s, t]) => {
      localStorage.setItem('hifz-settings', s);
      localStorage.setItem('theme', t);
    },
    [settings(over), theme],
  );
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
  });
  return { context, page, errors };
}

async function pageJson(page, n) {
  return page.evaluate(async (p) => (await fetch(`/data/page/${p}.json`)).json(), n);
}

async function noOverflow(page, width, label) {
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= width, `${label}: no horizontal overflow (scrollWidth ${sw} <= ${width})`);
}

async function main() {
  const browser = await chromium.launch();
  try {
    // 1. Word-by-word off/on, overflow at 390 for every script.
    for (const script of ['uthmani', 'tajweed', 'indopak']) {
      for (const wbw of [false, true]) {
        const { context, page, errors } = await open(browser, { script, showWordByWord: wbw });
        await page.goto(`${base}/?p=50`);
        await page.waitForSelector(READY, { timeout: TIMEOUT, state: 'attached' });
        const glosses = await page.locator('[data-gloss]').count();
        if (wbw) {
          const data = await pageJson(page, 50);
          const expected = data.words.filter((w) => !w.e).length;
          const first = (await page.locator('[data-gloss]').first().textContent()).trim();
          ok(glosses === expected, `${script} wbw on: ${glosses} glosses = ${expected} non-end words`);
          ok(first === data.words[0].t.trim(), `${script} wbw on: first gloss is "${first}"`);
          ok(await page.locator('[data-gloss]').first().isVisible(), `${script} wbw on: gloss visible`);
        } else {
          ok(glosses === 0, `${script} wbw off: no glosses`);
        }
        await noOverflow(page, 390, `${script} wbw ${wbw ? 'on' : 'off'} p50`);
        ok(errors.length === 0, `${script} wbw ${wbw}: no console errors ${errors.join(' | ')}`);
        await context.close();
      }
    }

    // 2. Page 48: the single verse 2:282, every word key exactly once.
    {
      const { context, page, errors } = await open(browser, { showWordByWord: true });
      await page.goto(`${base}/?p=48`);
      await page.waitForSelector(READY, { timeout: TIMEOUT, state: 'attached' });
      const data = await pageJson(page, 48);
      const keys = await page.$$eval('[data-word-key]', (els) => els.map((e) => e.getAttribute('data-word-key')));
      const counts = new Map();
      for (const k of keys) counts.set(k, (counts.get(k) || 0) + 1);
      const missing = data.words.filter((w) => counts.get(w.k) !== 1).map((w) => w.k);
      ok(data.verses.length === 1 && data.verses[0].k === '2:282', 'p48 data holds only 2:282');
      ok(keys.length === data.words.length && missing.length === 0, `p48: ${keys.length} word keys, each of ${data.words.length} exactly once`);
      ok((await page.locator('[data-verse-block]').count()) === 1, 'p48: one verse block');
      ok((await page.locator('[data-word-key][data-page="48"]').count()) === data.words.length, 'p48: every word carries data-page=48');
      await noOverflow(page, 390, 'p48 wbw');
      ok(errors.length === 0, `p48: no console errors ${errors.join(' | ')}`);
      await context.close();
    }

    // 3. Surah openings: page 1 (no separate basmala) and page 50 (Al Imran + basmala).
    {
      const { context, page, errors } = await open(browser, { width: 1440 });
      await page.goto(`${base}/?p=1`);
      await page.waitForSelector(READY, { timeout: TIMEOUT, state: 'attached' });
      ok((await page.locator('[data-surah-heading="1"]').count()) === 1, 'p1: Al-Fatihah heading');
      ok((await page.locator('[data-surah-heading="1"] p[lang="ar"]').count()) === 0, 'p1: no extra basmala (it is verse 1:1)');
      ok((await page.locator('[data-verse-block]').count()) === 7, 'p1: 7 verse blocks');
      await page.goto(`${base}/?p=50`);
      await page.waitForSelector(READY, { timeout: TIMEOUT, state: 'attached' });
      ok((await page.locator('[data-surah-heading="3"] p[lang="ar"]').count()) === 1, 'p50: Al Imran heading with basmala');
      ok(errors.length === 0, `headings: no console errors ${errors.join(' | ')}`);
      await context.close();
    }

    // 4. Ayah sheet: drawer (390) and side sheet (1440).
    for (const width of [390, 1440]) {
      const { context, page, errors } = await open(browser, { width });
      await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base });
      await page.goto(`${base}/?p=50`);
      await page.waitForSelector(READY, { timeout: TIMEOUT, state: 'attached' });
      const data = await pageJson(page, 50);
      const v32 = data.verses.find((v) => v.k === '3:2');
      const tr = v32.tr;
      const nWords = data.words.slice(v32.from, v32.to).filter((w) => !w.e).length;
      await page.click('[data-verse-key-button="3:2"]');
      const dialog = page.locator('[role="dialog"]');
      await dialog.waitFor({ state: 'visible', timeout: 5000 });
      await page.waitForSelector('[data-ayah-words]', { timeout: TIMEOUT });
      const text = await dialog.innerText();
      ok(text.includes(tr), `${width}: sheet shows the Saheeh translation of 3:2`);
      ok(/saheeh international/i.test(text), `${width}: sheet credits Saheeh International`);
      ok((await dialog.locator('[data-ayah-words] tbody tr').count()) === nWords, `${width}: word table has ${nWords} words for 3:2`);
      ok((await dialog.locator('[data-word-key]').count()) === 0, `${width}: sheet adds no WordToken`);
      await page.getByRole('button', { name: 'Copy translation' }).click();
      const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
      ok(clip.startsWith(tr), `${width}: copy puts the translation on the clipboard`);
      await noOverflow(page, width, `${width} sheet open`);
      await page.getByRole('button', { name: 'Go to verse' }).click();
      await page.waitForURL(/[?&]v=3:2/, { timeout: 5000 }).catch(() => {});
      ok(/[?&]v=3:2/.test(page.url()), `${width}: "Go to verse" navigates to ${page.url().replace(base, '')}`);
      await dialog.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
      ok(!(await dialog.isVisible().catch(() => false)), `${width}: sheet closes after navigating`);
      ok(errors.length === 0, `${width} sheet: no console errors ${errors.join(' | ')}`);
      await context.close();
    }

    // 5. A delayed page font: no glyph text is shown until it arrives.
    {
      const { context, page, errors } = await open(browser, {});
      await page.route('**/fonts/qpc-v2/p50.woff2', async (route) => {
        await new Promise((r) => setTimeout(r, 2000));
        await route.continue();
      });
      await page.goto(`${base}/?p=50`);
      await page.waitForSelector('[data-verse-view]', { timeout: TIMEOUT, state: 'attached' });
      await page.waitForTimeout(800);
      const early = await page.evaluate(() => ({
        ready: document.querySelector('[data-verse-view]')?.getAttribute('data-reader-ready'),
        visibleWords: [...document.querySelectorAll('[data-word-key]')].filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden').length,
        skeleton: !!document.querySelector('[data-verse-view] [data-skeleton]'),
      }));
      ok(early.ready === 'false' && early.visibleWords === 0 && early.skeleton, `font pending: no glyph text, skeleton shown (${JSON.stringify(early)})`);
      await page.waitForSelector(READY, { timeout: TIMEOUT, state: 'attached' });
      ok((await page.locator('[data-word-key]').count()) > 0, 'font arrived: words rendered');
      ok(await page.evaluate(() => document.fonts.check('20px "p50-v2"')), 'font arrived: p50-v2 loaded');
      ok(errors.length === 0, `delayed font: no console errors ${errors.join(' | ')}`);
      await context.close();
    }

    // 6. A failed page fetch or font load shows the retry state (never glyph text) and recovers.
    for (const [label, pattern] of [
      ['data', '**/data/page/51.json'],
      ['font', '**/fonts/qpc-v2/p51.woff2'],
    ]) {
      const { context, page } = await open(browser, {});
      await page.route(pattern, (route) => route.abort());
      await page.goto(`${base}/?p=51`);
      const alert = page.locator('main [role="alert"]');
      await alert.waitFor({ state: 'visible', timeout: TIMEOUT }).catch(() => {});
      ok(await alert.isVisible(), `${label} failure: retry message shown`);
      ok((await page.locator('[data-word-key]').count()) === 0, `${label} failure: no words rendered`);
      await page.unroute(pattern);
      await page.getByRole('button', { name: 'Try again' }).click().catch(() => {});
      const recovered = await page
        .waitForSelector(READY, { timeout: TIMEOUT, state: 'attached' })
        .then(() => true)
        .catch(() => false);
      ok(recovered, `${label} failure: "Try again" loads the page`);
      await context.close();
    }
  } finally {
    await browser.close();
  }
  console.log(failures ? `${failures} check(s) failed` : 'All verse checks passed');
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
