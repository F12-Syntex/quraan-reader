#!/usr/bin/env node
/**
 * Mushaf renderer checks (T7). Needs a running server.
 *
 *   node src/features/mushaf/__checks__/mushaf.cjs [--base http://localhost:3101]
 *
 * - page 50: 15 rows, row 1 = surah slot, row 2 = basmala; [data-word-key] count = words.length
 * - glyph modes (uthmani, tajweed) x widths 390/1440: every text row has scrollWidth <= clientWidth + 1,
 *   non-centred rows span the column within 2 px, centred rows are centred
 * - pages 1, 2, 77, 604: one row per line slot, rows fit
 * - live resize 1440 -> 390 re-fits without overflow; ArrowLeft page turn lands ready on page 51
 * - 1440: one visible Next / Previous page (margin arrows); arrow keys turn pages with the marks card open
 * - seeded data: at least one [data-m]
 * - page font delayed 2 s: no glyph text visible and the reader is not ready meanwhile
 * - text modes (IndoPak; Tajweed without COLRv1 -> tajweed-css): flowing page, every word once, no overflow
 * - page font fails on a page turn: retry message, no word tokens; "Try again" recovers
 * Exits 1 on any failure, pageerror or console.error.
 */
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const baseIdx = args.indexOf('--base');
const base = (baseIdx >= 0 && args[baseIdx + 1] ? args[baseIdx + 1] : 'http://localhost:3101').replace(/\/$/, '');
const HEIGHT = { 390: 844, 1440: 900 };
let failures = 0;

function check(cond, msg) {
  if (cond) console.log(`  ok   ${msg}`);
  else {
    failures++;
    console.log(`  FAIL ${msg}`);
  }
}

async function open(browser, { width = 390, script = 'uthmani', theme = 'light', route = '/?p=50', beforeGoto, noColr = false } = {}) {
  // Service workers would serve fonts behind page.route's back (production build): block them.
  const context = await browser.newContext({ viewport: { width, height: HEIGHT[width] }, colorScheme: theme, serviceWorkers: 'block' });
  if (noColr) {
    // A browser without COLRv1 (iOS Safari): tajweed must fall back to rule-coloured text.
    await context.addInitScript(() => {
      const orig = CSS.supports.bind(CSS);
      CSS.supports = (...a) => (a.some((x) => String(x).includes('COLRv1')) ? false : orig(...a));
    });
  }
  const settings = { state: { script, layout: 'mushaf', fontScale: 1, showTranslation: true, showWordByWord: false, mistakeOverlay: 'full', lastPage: 1 }, version: 1 };
  await context.addInitScript(
    ([s, t]) => {
      localStorage.setItem('hifz-settings', s);
      localStorage.setItem('theme', t);
    },
    [JSON.stringify(settings), theme],
  );
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`console.error: ${m.text()}`));
  if (beforeGoto) await beforeGoto(page);
  await page.goto(base + route, { waitUntil: 'domcontentloaded' });
  return { context, page, errors };
}

const ready = (page) => page.waitForSelector('[data-reader-ready="true"]', { timeout: 20000, state: 'attached' });

/** Row geometry of the rendered glyph page. */
function rowReport(page) {
  return page.evaluate(() => {
    const root = document.querySelector('[data-glyph-page]');
    if (!root) return null;
    const rows = [...root.children].map((r) => {
      const kind = r.getAttribute('data-row');
      const rect = r.getBoundingClientRect();
      const tokens = [...r.querySelectorAll('[data-word-key]')].map((t) => t.getBoundingClientRect());
      const left = tokens.length ? Math.min(...tokens.map((t) => t.left)) : rect.left;
      const right = tokens.length ? Math.max(...tokens.map((t) => t.right)) : rect.right;
      return {
        kind,
        line: Number(r.getAttribute('data-line')),
        centered: r.hasAttribute('data-centered'),
        scrollWidth: r.scrollWidth,
        clientWidth: r.clientWidth,
        span: right - left,
        leftGap: left - rect.left,
        rightGap: rect.right - right,
      };
    });
    return { rows, words: root.querySelectorAll('[data-word-key]').length };
  });
}

function checkRows(report, label) {
  const text = report.rows.filter((r) => r.kind === 'text');
  const overflow = text.filter((r) => r.scrollWidth > r.clientWidth + 1);
  check(overflow.length === 0, `${label}: no text row overflows (${overflow.map((r) => r.line).join(',') || 'none'})`);
  const loose = text.filter((r) => !r.centered && Math.abs(r.span - r.clientWidth) > 2);
  check(loose.length === 0, `${label}: non-centred rows span the column within 2px${loose.length ? ` (bad: ${loose.map((r) => `${r.line}:${(r.clientWidth - r.span).toFixed(1)}`).join(' ')})` : ''}`);
  const offCentre = text.filter((r) => r.centered && Math.abs(r.leftGap - r.rightGap) > 2);
  check(offCentre.length === 0, `${label}: centred rows are centred`);
}

async function main() {
  const browser = await chromium.launch();
  const pageData = async (p) => (await fetch(`${base}/data/page/${p}.json`)).json();
  try {
    const p50 = await pageData(50);

    for (const script of ['uthmani', 'tajweed']) {
      for (const width of [390, 1440]) {
        const label = `p50 ${script} ${width}`;
        console.log(label);
        const { context, page, errors } = await open(browser, { width, script, theme: width === 390 ? 'dark' : 'light' });
        await ready(page);
        const report = await rowReport(page);
        check(!!report, `${label}: glyph page rendered`);
        if (report) {
          check(report.rows.length === 15, `${label}: 15 rows (got ${report.rows.length})`);
          check(report.rows[0].kind === 'surah' && report.rows[1].kind === 'basmala', `${label}: row 1 surah slot, row 2 basmala`);
          check(report.words === p50.words.length, `${label}: [data-word-key] count ${report.words} = words.length ${p50.words.length}`);
          checkRows(report, label);
        }
        check(errors.length === 0, `${label}: no console errors ${errors.join(' | ')}`);
        await context.close();
      }
    }

    for (const p of [1, 2, 77, 604]) {
      const label = `p${p} uthmani 390`;
      console.log(label);
      const data = await pageData(p);
      const { context, page, errors } = await open(browser, { route: `/?p=${p}` });
      await ready(page);
      const report = await rowReport(page);
      check(report && report.rows.length === data.lines.length, `${label}: ${data.lines.length} rows`);
      check(report && report.words === data.words.length, `${label}: every word rendered once`);
      if (report) checkRows(report, label);
      check(errors.length === 0, `${label}: no console errors ${errors.join(' | ')}`);
      await context.close();
    }

    {
      const label = 'resize + page turn';
      console.log(label);
      const { context, page, errors } = await open(browser, { width: 1440 });
      await ready(page);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      checkRows(await rowReport(page), `${label}: after resize to 390`);
      await page.keyboard.press('ArrowLeft');
      await page.waitForFunction(() => document.querySelector('[data-reader-ready="true"]')?.getAttribute('data-page') === '51', null, { timeout: 20000 });
      checkRows(await rowReport(page), `${label}: page 51`);
      check(errors.length === 0, `${label}: no console errors ${errors.join(' | ')}`);
      await context.close();
    }

    {
      const label = 'seeded overlay';
      console.log(label);
      const { context, page, errors } = await open(browser);
      await page.waitForFunction(() => !!window.__hifz, null, { timeout: 20000 });
      await page.evaluate(() => window.__hifz.seedDemo());
      await page.reload({ waitUntil: 'domcontentloaded' });
      await ready(page);
      await page.waitForSelector('[data-m]', { timeout: 5000, state: 'attached' }).catch(() => {});
      const marked = await page.locator('[data-m]').count();
      check(marked > 0, `${label}: [data-m] present (${marked})`);
      await page.evaluate(() => window.__hifz.clearAll());
      check(errors.length === 0, `${label}: no console errors ${errors.join(' | ')}`);
      await context.close();
    }

    {
      // Desktop page turn (LAYOUT_PLAN §1.5): caption-free margin arrows named "Next page" /
      // "Previous page"; the status-line chevrons give way; the arrow keys still turn the page
      // while the live marks card (a non-modal sheet beside the page) is open.
      const label = 'desktop arrows + marks card';
      console.log(label);
      const { context, page, errors } = await open(browser, { width: 1440 });
      await ready(page);
      const names = await page.evaluate(() =>
        [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length > 0).map((b) => b.getAttribute('aria-label')).filter((n) => /page$/.test(n || '')),
      );
      check(names.filter((n) => n === 'Next page').length === 1 && names.filter((n) => n === 'Previous page').length === 1, `${label}: one visible Next and one Previous page button (${names.join(', ')})`);
      await page.getByRole('button', { name: 'Next page' }).click();
      await page.waitForFunction(() => document.querySelector('[data-reader-ready="true"]')?.getAttribute('data-page') === '51', null, { timeout: 20000 });
      check(true, `${label}: margin arrow turns to page 51`);
      await page.waitForFunction(() => !!window.__hifz, null, { timeout: 20000 });
      await page.evaluate(() => window.__hifz.actions.startSession());
      await page.waitForSelector('[data-session-toggle]', { timeout: 20000 });
      await page.click('[data-session-toggle]');
      await page.waitForSelector('[data-sheet-form="anchored"]', { timeout: 5000 }).catch(() => {});
      check(await page.locator('[data-sheet-form="anchored"]').isVisible().catch(() => false), `${label}: marks card open`);
      await page.keyboard.press('ArrowLeft');
      await page.waitForFunction(() => document.querySelector('[data-reader-ready="true"]')?.getAttribute('data-page') === '52', null, { timeout: 20000 }).catch(() => {});
      const now = await page.evaluate(() => document.querySelector('[data-reader-ready]')?.getAttribute('data-page'));
      check(now === '52', `${label}: ArrowLeft turns the page with the marks card open (page ${now})`);
      await page.evaluate(() => window.__hifz.clearAll());
      check(errors.length === 0, `${label}: no console errors ${errors.join(' | ')}`);
      await context.close();
    }

    for (const script of ['uthmani', 'tajweed']) {
      const label = `delayed font ${script}`;
      console.log(label);
      const dir = script === 'uthmani' ? 'qpc-v2' : 'tajweed-v4';
      let released = false;
      const { context, page, errors } = await open(browser, {
        script,
        beforeGoto: (pg) =>
          pg.route(`**/fonts/${dir}/p50.woff2`, async (route) => {
            await new Promise((r) => setTimeout(r, 2000));
            released = true;
            await route.continue();
          }),
      });
      const samples = [];
      const t0 = Date.now();
      while (!released && Date.now() - t0 < 4000) {
        samples.push(
          await page.evaluate(() => {
            const tokens = [...document.querySelectorAll('[data-glyph-page] [data-word-key]')];
            const visible = tokens.filter((t) => getComputedStyle(t).visibility !== 'hidden').length;
            return {
              tokens: tokens.length,
              visible,
              mounted: !!document.querySelector('[data-reader-ready]'),
              ready: !!document.querySelector('[data-reader-ready="true"]'),
              skeleton: !!document.querySelector('[data-skeleton]'),
            };
          }),
        );
        await page.waitForTimeout(150);
      }
      check(samples.length >= 5, `${label}: sampled ${samples.length} times during the delay`);
      check(samples.every((s) => s.visible === 0), `${label}: no glyph text visible while the font loads`);
      check(samples.every((s) => !s.ready), `${label}: reader not ready while the font loads`);
      const mounted = samples.filter((s) => s.mounted);
      check(mounted.length >= 3 && mounted.every((s) => s.skeleton), `${label}: skeleton shown while the font loads (${mounted.length} samples after mount)`);
      await ready(page);
      const after = await page.evaluate(() => [...document.querySelectorAll('[data-glyph-page] [data-word-key]')].every((t) => getComputedStyle(t).visibility === 'visible'));
      check(after, `${label}: glyphs visible once ready`);
      check(errors.length === 0, `${label}: no console errors ${errors.join(' | ')}`);
      await context.close();
    }
    for (const c of [
      { label: 'text mode indopak 390', script: 'indopak', mode: 'indopak' },
      { label: 'text mode tajweed without COLRv1 390', script: 'tajweed', mode: 'tajweed-css', noColr: true },
    ]) {
      console.log(c.label);
      const { context, page, errors } = await open(browser, { script: c.script, noColr: c.noColr, theme: 'dark' });
      await ready(page);
      const r = await page.evaluate(() => ({
        mode: document.querySelector('[data-reader-ready]')?.getAttribute('data-render-mode'),
        flow: !!document.querySelector('[data-flow-page]'),
        glyph: !!document.querySelector('[data-glyph-page]'),
        words: document.querySelectorAll('[data-word-key]').length,
        tj: document.querySelectorAll('[data-flow-page] [class*="tj-"]').length,
        scrollWidth: document.documentElement.scrollWidth,
      }));
      check(r.mode === c.mode, `${c.label}: render mode ${r.mode}`);
      check(r.flow && !r.glyph, `${c.label}: flowing page, no glyph page`);
      check(r.words === p50.words.length, `${c.label}: [data-word-key] count ${r.words} = words.length ${p50.words.length}`);
      if (c.mode === 'tajweed-css') check(r.tj > 0, `${c.label}: tajweed rule spans present (${r.tj})`);
      check(r.scrollWidth <= 390, `${c.label}: no horizontal overflow (${r.scrollWidth})`);
      check(errors.length === 0, `${c.label}: no console errors ${errors.join(' | ')}`);
      await context.close();
    }

    {
      const label = 'font failure on page turn';
      console.log(label);
      let fail = true;
      const { context, page } = await open(browser, {
        beforeGoto: (pg) => pg.route('**/fonts/qpc-v2/p51.woff2', (route) => (fail ? route.abort() : route.continue())),
      });
      await ready(page);
      await page.keyboard.press('ArrowLeft');
      const retryButton = page.locator('[data-page="51"] [role="alert"]').getByRole('button', { name: 'Try again' });
      await retryButton.waitFor({ timeout: 20000 });
      const tokens = await page.evaluate(() => document.querySelectorAll('[data-word-key]').length);
      check(tokens === 0, `${label}: error shown with no word tokens (${tokens})`);
      fail = false;
      await retryButton.click();
      await page.waitForFunction(() => document.querySelector('[data-reader-ready="true"]')?.getAttribute('data-page') === '51', null, { timeout: 20000 });
      check(true, `${label}: "Try again" recovers page 51`);
      await context.close();
    }
  } finally {
    await browser.close();
  }
  console.log(failures ? `${failures} check(s) failed` : 'all mushaf checks passed');
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
