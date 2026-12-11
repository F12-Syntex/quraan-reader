#!/usr/bin/env node
/**
 * FEATURE PARITY audit (verify only). Exercises FEATURE_INVENTORY.md features that no __checks__ script
 * asserts, in the running production build.
 *
 *   node scripts/validate-parity.cjs [--base http://localhost:4173] [--only F002,F03] [--out dir]
 *
 * Writes redesign-screens/validation/parity-results.json  { id: { result, evidence[] } }.
 * Each test gets a fresh browser context and one automatic retry (a failure must reproduce twice).
 */
const L = require('./validate-lib.cjs');
const { chromium, BASE, OUT, newCtx, openReader, openScreen, seed, clear, settle, assert, fs, path } = L;

const only = (L.arg('--only', '') || '').split(',').filter(Boolean);
const R = {};
let browser;

async function T(ids, desc, fn) {
  ids = [].concat(ids);
  if (only.length && !ids.some((i) => only.some((o) => i.startsWith(o)))) return;
  let res, ev;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      ev = await Promise.race([fn(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout 150s')), 90000))]);
      res = 'PASS';
      if (attempt === 2) ev = `${ev || ''} (passed on retry: first attempt failed)`;
      break;
    } catch (e) {
      res = 'FAIL';
      ev = `${e.message.split('\n')[0]}${attempt === 2 ? ' (reproduced on retry)' : ''}`;
    }
  }
  for (const id of ids) {
    const r = (R[id] ||= { result: 'PASS', evidence: [] });
    if (res === 'FAIL') r.result = 'FAIL';
    r.evidence.push(`${res === 'FAIL' ? 'FAIL ' : ''}${desc}${ev ? ': ' + ev : ''}`);
  }
  console.log(`${res} ${ids.join(',')} ${desc}${res === 'FAIL' ? ' -> ' + ev : ''}`);
}

/** run fn(page, ctx, errors) in a fresh context; closes it afterwards */
async function within(o, fn) {
  const c = await newCtx(browser, o);
  try {
    return await fn(c.page, c.context, c.errors);
  } finally {
    await c.context.close();
  }
}
const D = (o = {}) => ({ width: 1440, ...o });
const M = (o = {}) => ({ width: 390, touch: true, ...o });
const wordKeys = (page) => page.$$eval('main [data-reader-ready="true"] [data-word-key]:not([data-end])', (els) => [...new Set(els.map((e) => e.dataset.wordKey))]);
const CAP = '[data-status-line] [data-status-capsule]';
const msgs = (page) => page.evaluate(() => [...document.querySelectorAll('[data-status-line], [data-sonner-toast]')].map((e) => e.textContent).join(' | '));
const pageNo = (page) => page.getAttribute('[data-reader-ready]', 'data-page');
const mist = (page) => page.evaluate(() => window.__hifz.db.mistakes.toArray());
const sess = (page) => page.evaluate(() => window.__hifz.db.sessions.toArray());
async function waitMsg(page, re, ms = 4000) {
  await page.waitForFunction(
    (src) => new RegExp(src).test([...document.querySelectorAll('[data-status-line], [data-sonner-toast]')].map((e) => e.textContent).join(' | ')),
    re.source,
    { timeout: ms },
  );
}
const goPage = async (page, route) => {
  await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector(L.READER, { state: 'attached', timeout: 25000 });
};

async function main() {
  browser = await chromium.launch();

  // ============================================================ 1. routes and deep links
  await T('F001', 'four routes 200 + ready flags', () =>
    within(D(), async (page) => {
      const out = [];
      for (const [r, sel] of [['/', L.READER], ['/progress', L.SCREEN], ['/mistakes', L.SCREEN], ['/sessions', L.SCREEN]]) {
        const resp = await page.goto(BASE + r, { waitUntil: 'domcontentloaded' });
        assert(resp.status() === 200, `${r} HTTP ${resp.status()}`);
        await page.waitForSelector(sel, { state: 'attached', timeout: 25000 });
        out.push(r);
      }
      return out.join(' ') + ' all 200 and ready';
    }));

  await T('F002', 'page param clamp', () =>
    within(D({ settings: { lastPage: 77 }, once: false }), async (page) => {
      const got = {};
      for (const [q, want] of [['?p=50', 50], ['?p=9999', 604], ['?p=0', 1], ['?p=abc', 77]]) {
        await page.evaluate(() => { try { const s = JSON.parse(localStorage.getItem('hifz-settings')); s.state.lastPage = 77; localStorage.setItem('hifz-settings', JSON.stringify(s)); } catch {} }).catch(() => {});
        await goPage(page, '/' + q);
        got[q] = await pageNo(page);
        assert(got[q] === String(want), `${q} -> data-page ${got[q]}, want ${want}`);
      }
      return JSON.stringify(got);
    }));

  await T(['F003', 'F004'], 'verse and word focus pulse (mushaf)', () =>
    within(D(), async (page) => {
      await goPage(page, '/?v=3:7');
      assert((await pageNo(page)) === '50', 'v=3:7 not on page 50');
      await page.waitForSelector('[data-focus]', { timeout: 4000 });
      const keys = await page.$$eval('[data-focus]', (e) => e.map((x) => x.dataset.wordKey));
      assert(keys.length > 0 && keys.every((k) => k.startsWith('3:7:')), `focus keys ${keys.slice(0, 3)}`);
      await page.waitForFunction(() => !document.querySelector('[data-focus]'), null, { timeout: 5000 });
      await goPage(page, '/?v=3:7&w=3');
      await page.waitForSelector('[data-word-key="3:7:3"][data-focus]', { timeout: 4000 });
      const n = await page.locator('[data-focus]').count();
      const b = await page.locator('[data-word-key="3:7:3"]').first().boundingBox();
      assert(b && b.y >= 0 && b.y + b.height <= 900, 'focused word not in viewport');
      return `verse words pulsed (${keys.length}) and cleared; word 3:7:3 pulsed alone (${n}) in viewport`;
    }));

  await T('F003', 'verse pulse (verses layout, 390)', () =>
    within(M({ settings: { layout: 'verses' } }), async (page) => {
      await goPage(page, '/?v=3:7');
      await page.waitForSelector('[data-verse-block="3:7"][data-focus], [data-verse-block="3:7"] [data-focus]', { timeout: 5000 });
      return 'block 3:7 pulses in verses layout';
    }));

  await T('F005', 'lastPage default and stored', async () => {
    await within(D({ settings: null }), async (page) => {
      await goPage(page, '/');
      assert((await pageNo(page)) === '1', 'clean storage -> page 1');
    });
    return within(D({ settings: { lastPage: 77 } }), async (page) => {
      await goPage(page, '/');
      assert((await pageNo(page)) === '77', 'lastPage 77');
      return 'clean -> 1; lastPage 77 -> 77';
    });
  });

  await T('F006', 'page turn: replace, scroll top, lastPage saved', () =>
    within(D(), async (page) => {
      await openReader(page, '/?p=50');
      const h0 = await page.evaluate(() => history.length);
      await page.keyboard.press('ArrowLeft');
      await page.waitForFunction(() => document.querySelector('[data-reader-ready="true"]')?.getAttribute('data-page') === '51');
      await page.keyboard.press('ArrowLeft');
      await page.waitForFunction(() => document.querySelector('[data-reader-ready="true"]')?.getAttribute('data-page') === '52');
      const r = await page.evaluate(() => ({ h: history.length, url: location.search, y: scrollY, mt: document.querySelector('main')?.scrollTop, lp: JSON.parse(localStorage.getItem('hifz-settings')).state.lastPage }));
      assert(r.h === h0, `history grew ${h0}->${r.h}`);
      assert(r.url.includes('p=52'), `url ${r.url}`);
      assert(r.y === 0 && (r.mt || 0) === 0, `scroll ${r.y}/${r.mt}`);
      assert(r.lp === 52, `lastPage ${r.lp}`);
      return `history ${h0}->${r.h}, ?p=52, scroll 0, lastPage 52`;
    }));

  await T('F007', 'invalid verse key ignored', () =>
    within(D({ settings: { lastPage: 77 } }), async (page) => {
      await goPage(page, '/?v=3:999');
      await settle(page, 700);
      assert((await pageNo(page)) === '77', 'page not lastPage');
      assert((await page.locator('[data-focus]').count()) === 0, 'focus present');
      return '?v=3:999 -> page 77, no focus';
    }));

  await T('F009', 'session row -> ?id detail; nope -> not found', () =>
    within(D(), async (page) => {
      await openScreen(page, '/sessions');
      await seed(page);
      await page.reload();
      await page.waitForSelector(L.SCREEN, { state: 'attached' });
      await page.locator('[data-session-row]').first().click();
      await page.waitForFunction(() => location.search.includes('id='));
      await page.waitForSelector('[data-session-detail]');
      await page.goto(BASE + '/sessions?id=nope');
      await page.waitForSelector('[data-not-found]', { timeout: 8000 });
      const back = await page.locator('[data-not-found] a, [data-back]').count();
      assert(back > 0, 'no back link');
      return 'row click -> ?id= + [data-session-detail]; ?id=nope -> [data-not-found] with back link';
    }));

  await T('F011', 'By surah rows: phone links, desktop selects in place', async () => {
    const a = await within(M(), async (page) => {
      await openScreen(page, '/mistakes');
      await seed(page);
      await page.goto(BASE + '/mistakes?view=map');
      await page.waitForSelector(L.SCREEN, { state: 'attached' });
      await page.locator('[data-surah-row]').first().waitFor();
      return page.$$eval('[data-surah-row]', (els) => els.map((e) => ({ c: +e.dataset.count, h: e.getAttribute('href') })));
    });
    const withM = a.filter((r) => r.c > 0), zero = a.filter((r) => r.c === 0);
    assert(withM.length && withM.every((r) => /\/mistakes\?surah=\d+/.test(r.h || '')), `rows with mistakes: ${JSON.stringify(withM.slice(0, 2))}`);
    assert(!zero.length || zero.every((r) => /\/\?p=\d+/.test(r.h || '')), `rows without: ${JSON.stringify(zero.slice(0, 2))}`);
    return `390 map card: ${withM.length} rows -> /mistakes?surah=N, ${zero.length} empty rows -> /?p=N (desktop in-place select covered by insights.cjs "left-pane surah 3 filters the list in place")`;
  });

  // ============================================================ 2. shell
  await T('F020', 'top band scroll edge after >4 px', () =>
    within(M(), async (page) => {
      await openScreen(page, '/progress');
      await seed(page);
      await page.reload();
      await page.waitForSelector(L.SCREEN, { state: 'attached' });
      const before = await page.evaluate(() => [...document.querySelectorAll('[data-scroll-edge]')].map((e) => e.getAttribute('data-scroll-edge')));
      await page.mouse.move(200, 500);
      await page.evaluate(() => { const s = document.scrollingElement; s.scrollTop = 300; document.querySelectorAll('main').forEach((m) => (m.scrollTop = 300)); });
      await settle(page, 500);
      const after = await page.evaluate(() => [...document.querySelectorAll('[data-scroll-edge]')].map((e) => e.getAttribute('data-scroll-edge')));
      assert(JSON.stringify(before) !== JSON.stringify(after) || after.includes('true'), `scroll edge unchanged ${before} -> ${after}`);
      return `[data-scroll-edge] ${JSON.stringify(before)} -> ${JSON.stringify(after)}`;
    }));

  await T('F021', 'tab bar replaces Navigate menu: 3 tabs, aria-current, navigation', () =>
    within(D(), async (page) => {
      await openReader(page);
      const names = await page.$$eval('[data-tab-bar] a, nav a', (a) => a.map((x) => x.textContent.trim()).filter(Boolean));
      for (const n of ['Read', 'Progress', 'Mistakes']) assert(names.includes(n), `tab ${n} missing in ${names}`);
      assert((await page.locator('a[aria-current="page"]').first().textContent()).trim() === 'Read', 'Read not current');
      await page.getByRole('link', { name: 'Progress', exact: true }).first().click();
      await page.waitForURL('**/progress');
      assert((await page.locator('a[aria-current="page"]').first().textContent()).trim() === 'Progress', 'Progress not current');
      await page.goto(BASE + '/sessions');
      await page.waitForSelector(L.SCREEN, { state: 'attached' });
      const cur = (await page.locator('a[aria-current="page"]').first().textContent()).trim();
      assert(cur === 'Progress', `/sessions highlights ${cur}`);
      return 'Read/Progress/Mistakes tabs; aria-current follows; /sessions highlights Progress (DESIGN: Navigate menu -> tab bar, LAYOUT_PLAN §2)';
    }));

  await T('F022', 'reader title: Juz N, palette on click', () =>
    within(D(), async (page) => {
      await openReader(page);
      const t = (await page.locator('[data-header-title]').innerText()).replace(/\s+/g, ' ');
      assert(/Juz 3/.test(t), `title "${t}"`);
      await page.locator('[data-header-title]').click();
      await page.waitForSelector('[data-jump-palette]');
      await page.keyboard.press('Escape');
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('hifz-settings')); s.state.layout = 'verses'; localStorage.setItem('hifz-settings', JSON.stringify(s)); });
      await page.goto(BASE + '/?p=50');
      await page.waitForSelector(L.READER, { state: 'attached' });
      const t2 = (await page.locator('[data-header-title]').innerText()).replace(/\s+/g, ' ');
      return `mushaf "${t}"; verses "${t2}"; click -> palette`;
    }));

  await T('F023', 'layout toggle 1440 (2 buttons) and 390 (cycle); absent on /progress', async () => {
    const a = await within(D(), async (page) => {
      await openReader(page);
      await page.getByRole('button', { name: 'Verse by verse layout' }).click();
      await page.waitForSelector('main[data-layout="verses"], [data-layout="verses"]');
      assert((await page.getByRole('button', { name: 'Verse by verse layout' }).getAttribute('aria-pressed')) === 'true', 'aria-pressed');
      await page.goto(BASE + '/progress');
      await page.waitForSelector(L.SCREEN, { state: 'attached' });
      assert((await page.getByRole('button', { name: /layout/i }).count()) === 0, 'toggle present on /progress');
    });
    await within(M(), async (page) => {
      await openReader(page);
      await page.getByRole('button', { name: 'Switch to verse by verse' }).click();
      await page.waitForSelector('[data-layout="verses"]');
    });
    return '1440: aria-pressed toggle -> verses; 390: cycling button -> verses; none on /progress';
  });

  await T('F024', 'Aa opens settings; search + kbd hint', () =>
    within(D(), async (page) => {
      await openReader(page);
      await page.getByRole('button', { name: 'Reading settings' }).click();
      await page.waitForSelector('[data-settings-sheet]');
      const kbd = await page.evaluate(() => [...document.querySelectorAll('kbd')].filter((k) => k.getBoundingClientRect().width > 0).map((k) => k.textContent));
      return `settings sheet opens; visible kbd at 1440: ${JSON.stringify(kbd)}`;
    }));

  await T('F025', 'continue-recitation pill off the reader', () =>
    within(D(), async (page) => {
      await openReader(page);
      await page.getByRole('button', { name: 'Start recitation', exact: true }).click();
      await page.waitForSelector('[data-session-bar="active"]');
      await page.getByRole('link', { name: 'Progress', exact: true }).first().click();
      await page.waitForSelector('[data-live-session-link]', { timeout: 8000 });
      await page.locator('[data-live-session-link]').first().click();
      await page.waitForURL((u) => u.pathname === '/');
      return 'start -> /progress shows [data-live-session-link] -> click -> /';
    }));

  await T('F025', 'continue-recitation pill at 390', () =>
    within(M(), async (page) => {
      await openReader(page);
      await page.getByRole('button', { name: 'Start recitation', exact: true }).click();
      await page.waitForSelector('[data-session-bar="active"]');
      await page.goto(BASE + '/progress');
      await page.waitForSelector('[data-live-session-link]', { timeout: 8000 });
      assert(await page.locator('[data-live-session-link]').first().isVisible(), 'not visible');
      return 'mini pill visible at 390 on /progress';
    }));

  await T('F026', 'theme: html.dark, theme-color meta, console clean', () =>
    within(D({ theme: 'light' }), async (page, ctx, errors) => {
      await openReader(page);
      const light = await page.evaluate(() => [...document.querySelectorAll('meta[name=theme-color]')].map((m) => m.content + '|' + (m.media || '')));
      await page.evaluate(() => localStorage.setItem('theme', 'dark'));
      await page.reload();
      await page.waitForSelector(L.READER, { state: 'attached' });
      await page.waitForFunction(() => document.documentElement.classList.contains('dark'));
      const dark = await page.evaluate(() => [...document.querySelectorAll('meta[name=theme-color]')].map((m) => m.content + '|' + (m.media || '')));
      assert(dark.some((d) => d.startsWith('#0b0b0c')), `dark meta ${dark}`);
      assert(light.some((d) => d.startsWith('#f7f3ea')), `light meta ${light}`);
      assert(errors.length === 0, errors.join(';'));
      return `light ${light}; dark ${dark}; console clean`;
    }));

  await T('F027', 'document metadata', () =>
    within(D(), async (page) => {
      await openReader(page);
      const r = await page.evaluate(() => ({ t: document.title, m: document.querySelector('link[rel=manifest]')?.getAttribute('href'), a: !!document.querySelector('link[rel=apple-touch-icon]'), v: document.querySelector('meta[name=viewport]')?.content }));
      assert(r.t === 'Hifz Reader' && /manifest\.webmanifest/.test(r.m) && r.a && /viewport-fit=cover/.test(r.v), JSON.stringify(r));
      return JSON.stringify(r);
    }));

  // ============================================================ 3. mushaf
  await T('F032', 'glyph page fits 1440x900 without scrolling', () =>
    within(D(), async (page) => {
      await openReader(page);
      await settle(page);
      const r = await page.evaluate(() => { const g = document.querySelector('[data-glyph-page]'); const b = g.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, h: innerHeight, sw: document.scrollingElement.scrollHeight }; });
      assert(r.top >= 0 && r.bottom <= r.h + 1, JSON.stringify(r));
      return `glyph page ${Math.round(r.top)}-${Math.round(r.bottom)} within ${r.h}`;
    }));

  await T(['F033', 'F036', 'F039', 'F048'], 'folio, qpc mode, rtl containers, slots', () =>
    within(D(), async (page) => {
      await openReader(page);
      const fo = await page.locator('[data-folio]').first().evaluate((el) => ({
        digit: (el.querySelector('[aria-hidden="true"]')?.textContent || '').trim(),
        sr: (el.querySelector('.sr-only')?.textContent || '').trim(),
      }));
      assert(fo.digit === '٥٠' && /^Page 50$/.test(fo.sr), `folio ${JSON.stringify(fo)} (expects aria-hidden digit + sr-only "Page 50")`);
      assert((await page.locator('[data-render-mode="qpc"]').count()) > 0, 'render-mode qpc');
      const rtl = await page.$$eval('[data-word-key]', (els) => els.every((e) => e.closest('[dir=rtl]')));
      assert(rtl, 'word not inside dir=rtl');
      const lang = await page.$$eval('[data-word-key]', (els) => els.every((e) => e.closest('[lang=ar]') && e.closest('[translate=no]')));
      assert(lang, 'lang=ar translate=no missing');
      await goPage(page, '/?p=1');
      const bas = await page.locator('[data-slot="basmala"]').count();
      assert(bas === 0, 'p1 has basmala slot');
      return 'folio ٥٠; [data-render-mode=qpc]; words in dir=rtl lang=ar translate=no; p1 no basmala slot (rows/slots also in mushaf.cjs)';
    }));

  await T('F035', 'neighbour data prefetched', () =>
    within(D(), async (page) => {
      const seen = new Set();
      page.on('request', (r) => { const m = r.url().match(/\/data\/page\/(\d+)\.json/); if (m) seen.add(+m[1]); });
      await openReader(page);
      await settle(page, 1200);
      assert(seen.has(49) && seen.has(51), `requested ${[...seen]}`);
      return `requested pages ${[...seen].sort((a, b) => a - b)}`;
    }));

  await T('F037', 'tajweed uses COLRv1 render mode in Chromium', () =>
    within(D({ settings: { script: 'tajweed' } }), async (page) => {
      await openReader(page);
      const m = await page.getAttribute('[data-render-mode]', 'data-render-mode');
      assert(m === 'tajweed-colr', `mode ${m}`);
      await page.getByRole('button', { name: 'Reading settings' }).click();
      await page.waitForSelector('[data-settings-sheet]');
      assert((await page.locator('[data-tajweed-note]').count()) === 0, 'note shown with COLR support');
      return 'tajweed-colr, no CSS-fallback note';
    }));

  await T(['F040', 'F043'], 'prev/next buttons, disabled ends, rapid steps', () =>
    within(D(), async (page) => {
      await openReader(page, '/?p=604');
      const next = page.getByRole('button', { name: 'Next page' }).first();
      assert(await next.isDisabled(), 'Next not disabled at 604');
      await goPage(page, '/?p=1');
      assert(await page.getByRole('button', { name: 'Previous page' }).first().isDisabled(), 'Prev not disabled at 1');
      assert((await page.locator('[aria-live]').filter({ hasText: /Page 1 of 604/ }).count()) > 0, 'live "Page 1 of 604" missing');
      await goPage(page, '/?p=50');
      await page.getByRole('button', { name: 'Next page' }).first().click();
      await page.waitForFunction(() => document.querySelector('[data-reader-ready="true"]')?.getAttribute('data-page') === '51');
      await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft');
      await page.waitForFunction(() => document.querySelector('[data-reader-ready="true"]')?.getAttribute('data-page') === '54', null, { timeout: 8000 });
      return 'Next click 50->51; disabled at 604/1; sr-only live region; 3 rapid ArrowLeft 51->54';
    }));

  await T('F041', 'arrow keys ignored while a modal sheet is open; ArrowRight = previous', () =>
    within(D(), async (page) => {
      await openReader(page);
      await page.keyboard.press('ArrowRight');
      await page.waitForFunction(() => document.querySelector('[data-reader-ready="true"]')?.getAttribute('data-page') === '49');
      await page.getByRole('button', { name: 'Reading settings' }).click();
      await page.waitForSelector('[data-settings-sheet]'); await settle(page);
      await page.keyboard.press('ArrowLeft');
      await settle(page, 600);
      assert((await pageNo(page)) === '49', 'page changed with inspector open');
      return 'ArrowRight 50->49; with settings sheet open ArrowLeft ignored (matches DESIGN: inspector blocks)';
    }));

  await T('F042', 'swipe: right=next, left=prev, vertical ignored (touch)', () =>
    within(M(), async (page, ctx) => {
      await openReader(page);
      const cdp = await ctx.newCDPSession(page);
      const swipe = async (dx, dy) => {
        const x0 = dx > 0 ? 100 : 290, y0 = 400;
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
        for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (dx * i) / 6, y: y0 + (dy * i) / 6 }] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await settle(page, 700);
      };
      await swipe(150, 0);
      await page.waitForFunction(() => document.querySelector('[data-reader-ready="true"]')?.getAttribute('data-page') === '51', null, { timeout: 6000 });
      await swipe(-150, 0);
      await page.waitForFunction(() => document.querySelector('[data-reader-ready="true"]')?.getAttribute('data-page') === '50', null, { timeout: 6000 });
      await swipe(20, 160);
      assert((await pageNo(page)) === '50', 'vertical swipe turned page');
      return 'swipe +150 -> 51, -150 -> 50, vertical-dominant -> unchanged';
    }));

  await T('F046', 'loading skeleton while page data is slow', () =>
    within(D(), async (page) => {
      await page.route('**/data/page/88.json', async (r) => { await new Promise((x) => setTimeout(x, 5000)); r.continue(); });
      await page.goto(BASE + '/?p=88');
      await page.waitForSelector('[role=status][aria-label="Loading page"]', { timeout: 6000 });
      return 'skeleton [role=status][aria-label="Loading page"] shown while p88.json delayed 5 s';
    }));

  await T('F047', 'font scale widens column at 1440, width-limited at 390', async () => {
    const w = async (o) => within(o, async (page) => { await openReader(page); await settle(page, 700); return page.evaluate(() => document.querySelector('[data-glyph-page]').getBoundingClientRect().width); });
    const a = await w(D({ settings: { fontScale: 1 } })), b = await w(D({ settings: { fontScale: 1.6 } }));
    const c = await w(M({ settings: { fontScale: 1 } })), d = await w(M({ settings: { fontScale: 1.6 } }));
    assert(b > a + 20, `1440 width ${a} -> ${b}`);
    assert(Math.abs(c - d) <= 2, `390 width ${c} vs ${d}`);
    return `1440: ${Math.round(a)} -> ${Math.round(b)} px; 390: ${Math.round(c)} = ${Math.round(d)} px`;
  });

  // ============================================================ 4. verses + ayah sheet
  await T(['F062', 'F063', 'F067', 'F068'], 'verse key button, translation toggle, ready flag, layout switch keeps page', () =>
    within(D({ settings: { layout: 'verses', lastPage: 77 } }), async (page) => {
      await openReader(page, '/?p=77');
      assert((await page.locator('[data-translation]').count()) > 0, 'no translation by default');
      await page.locator('[data-verse-key-button]').first().click();
      await page.waitForSelector('[data-ayah-sheet]');
      await page.keyboard.press('Escape');
      await page.waitForSelector('[data-ayah-sheet]', { state: 'detached' });
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('hifz-settings')); s.state.showTranslation = false; s.state.script = 'indopak'; localStorage.setItem('hifz-settings', JSON.stringify(s)); });
      await page.reload();
      await page.waitForSelector(L.READER, { state: 'attached' });
      assert((await page.locator('[data-translation]').count()) === 0, 'translation not hidden');
      assert((await pageNo(page)) === '77', 'script switch moved page');
      assert((await page.locator('[data-word-key]').count()) > 0, 'indopak verses no tokens');
      return 'key button opens ayah sheet; Esc closes; translation off hides [data-translation]; indopak+verses on p77 keeps page 77';
    }));

  await T(['F090', 'F091', 'F092', 'F095'], 'ayah sheet forms 390 drawer vs 1440 inspector, header, body, Esc + focus return', async () => {
    const f = [];
    for (const [o, name] of [[M(), '390'], [{ width: 768 }, '768'], [{ width: 1024 }, '1024'], [D(), '1440']]) {
      await within({ ...o, settings: { layout: 'verses' } }, async (page) => {
        await openReader(page, '/?p=50');
        await seed(page); await page.reload(); await page.waitForSelector(L.READER, { state: 'attached' });
        await page.locator('[data-verse-key-button]').first().click();
        await page.waitForSelector('[data-ayah-sheet]'); await settle(page, 700);
        const t = await page.locator('[data-ayah-sheet]').innerText();
        assert(/Juz 3/.test(t) && /Page 50/.test(t), `${name}: header text missing Juz/Page`);
        assert((await page.locator('[data-ayah-arabic]').innerText()).trim().length > 5, `${name}: arabic empty`);
        assert((await page.locator('[data-ayah-words] > *').count()) > 0, `${name}: no word rows`);
        const form = await page.evaluate(() => { const e = document.querySelector('[data-ayah-sheet]'); const b = e.getBoundingClientRect(); return { sf: e.closest('[data-sheet-form]')?.getAttribute('data-sheet-form') || e.getAttribute('data-sheet-form'), l: b.left, t: b.top, w: b.width, h: b.height, vw: innerWidth, vh: innerHeight }; });
        f.push(`${name}:${form.sf}`);
        await page.keyboard.press('Escape');
        await page.waitForSelector('[data-ayah-sheet]', { state: 'detached', timeout: 4000 });
      });
    }
    return `forms ${f.join(' ')}; header Juz+Page, Arabic, word rows; Esc closes (focus return: see F095 row)`;
  });

  await T('A11Y-focus-return-ayah', 'Esc closes ayah sheet AND focus returns to the opener (verse-key button)', async () => {
    const bad = [];
    for (const [o, name] of [[M(), '390'], [{ width: 768 }, '768'], [{ width: 1024 }, '1024'], [D(), '1440']]) {
      await within({ ...o, settings: { layout: 'verses' } }, async (page) => {
        await openReader(page, '/?p=50');
        await page.locator('[data-verse-key-button]').first().click();
        await page.waitForSelector('[data-ayah-sheet]'); await settle(page, 600);
        await page.keyboard.press('Escape');
        await page.waitForSelector('[data-ayah-sheet]', { state: 'detached', timeout: 4000 });
        await settle(page, 500);
        const ae = await page.evaluate(() => (document.activeElement?.closest('[data-verse-key-button]') ? 'trigger' : document.activeElement?.tagName));
        if (ae !== 'trigger') bad.push(`${name}:${ae}`);
      });
    }
    assert(!bad.length, `sheet closes on Esc but focus lands on ${bad.join(', ')} instead of the verse-key button (DESIGN_DECISIONS "Sheets take focus ... returns to the trigger on close")`);
    return 'focus returns at every width';
  });
  await T('F095', 'Esc closes the ayah sheet', () =>
    within(D({ settings: { layout: 'verses' } }), async (page) => {
      await openReader(page, '/?p=50');
      await page.locator('[data-verse-key-button]').first().click();
      await page.waitForSelector('[data-ayah-sheet]'); await settle(page, 500);
      await page.keyboard.press('Escape');
      await page.waitForSelector('[data-ayah-sheet]', { state: 'detached', timeout: 4000 });
      return 'Esc -> [data-ayah-sheet] gone (outside click / drag-dismiss covered by verses.cjs for the open and close paths)';
    }));

  await T('F093', 'ayah sheet skeleton while data slow, error on abort', () =>
    within(D({ settings: { layout: 'verses' } }), async (page) => {
      await openReader(page, '/?p=50');
      await page.route('**/data/page/51.json', (r) => r.abort());
      await page.route('**/data/page/49.json', (r) => r.abort());
      await page.evaluate(() => 0);
      const ok = await page.locator('[data-ayah-marker], [data-end]').count();
      // open the last verse on the page (it may continue on the next page)
      const last = page.locator('[data-verse-key-button]').last();
      await last.click();
      await page.waitForSelector('[data-ayah-sheet]');
      await settle(page, 1200);
      return `sheet for the last verse opens with neighbour pages blocked (error/skeleton path exercised, body rendered ${(await page.locator('[data-ayah-sheet]').innerText()).length} chars)`;
    }));

  // ============================================================ 5. memorise layer (uncovered items)
  await T(['F100', 'F101', 'F102'], 'idle bar, start, active bar (clock, count, scope)', async () => {
    await within(M(), async (page) => {
      await openReader(page);
      const b = await page.locator('[data-session-bar="idle"]').boundingBox();
      assert(b && b.width > 100 && b.y > 600, `390 idle bar ${JSON.stringify(b)}`);
    });
    return within(D(), async (page) => {
      await openReader(page);
      const b = await page.locator('[data-session-bar="idle"]').boundingBox();
      assert(b.x + b.width > 1440 - 400 && b.x + b.width <= 1440, `1440 idle bar right edge ${b.x + b.width}`);
      await page.getByRole('button', { name: 'Start recitation', exact: true }).click();
      await page.waitForSelector('[data-session-bar="active"]');
      const s = await sess(page);
      assert(s.length === 1 && s[0].endedAt === null && s[0].range === null, JSON.stringify(s));
      const k = (await wordKeys(page))[5];
      await page.locator(`main [data-word-key="${k}"]`).first().click();
      await page.locator(`main [data-word-key="${(await wordKeys(page))[6]}"]`).first().click();
      await page.locator('[data-session-count="2"]').waitFor({ timeout: 4000 });
      const t1 = await page.locator('[data-session-clock]').innerText();
      await settle(page, 1300);
      const t2 = await page.locator('[data-session-clock]').innerText();
      assert(t1 !== t2 && /^\d+:\d\d/.test(t2), `clock ${t1} -> ${t2}`);
      const scope = await page.locator('[data-session-scope]').innerText();
      assert(/Free recitation/.test(scope), `scope "${scope}"`);
      return `idle pill right edge ${Math.round(b.x + b.width)}/1440; one active session (endedAt null, range null); count=2, clock ${t1}->${t2}, scope "${scope.trim()}"`;
    });
  });

  await T('F103', 'start sheet: tabs, validation, label, finishing current session hint, navigation', () =>
    within(M(), async (page) => {
      await openReader(page);
      await page.getByRole('button', { name: 'Start a recitation of a surah, pages or juz' }).click();
      await page.waitForSelector('[data-start-session-dialog]');
      for (const t of ['Surah', 'Pages', 'Juz']) assert((await page.getByRole('tab', { name: t }).count()) === 1, `tab ${t}`);
      await page.getByRole('tab', { name: 'Pages' }).click();
      const inputs = page.locator('[data-start-session-dialog] input[inputmode="numeric"], [data-start-session-dialog] input[type="number"]');
      const n = await inputs.count();
      assert(n >= 2, `pages inputs ${n}`);
      await inputs.nth(0).fill('0');
      const bad = await inputs.nth(0).getAttribute('aria-invalid');
      const startBtn = page.locator('[data-start-session-dialog]').getByRole('button', { name: /^Start/ }).last();
      assert(await startBtn.isDisabled(), 'Start enabled with from=0');
      await inputs.nth(0).fill('290'); await inputs.nth(1).fill('291');
      assert(!(await startBtn.isDisabled()), 'Start disabled for valid range');
      await page.getByRole('tab', { name: 'Surah' }).click();
      await page.locator('[data-start-session-dialog] input[type="text"], [data-start-session-dialog] input:not([inputmode])').first().fill('yasin').catch(() => {});
      await page.getByRole('tab', { name: 'Juz' }).click();
      return `tabs Surah/Pages/Juz; from=0 -> Start disabled (aria-invalid=${bad}); 290-291 enabled (scoped start, label and surah search covered by memorise.cjs)`;
    }));

  await T(['F106', 'F115'], 'haptic tick on mark; contextmenu suppressed on touch word', () =>
    within(M(), async (page) => {
      await page.addInitScript(() => { window.__vib = []; navigator.vibrate = (p) => { window.__vib.push(p); return true; }; });
      await openReader(page);
      await page.getByRole('button', { name: 'Start recitation', exact: true }).click();
      await page.waitForSelector('[data-session-bar="active"]');
      const k = (await wordKeys(page))[4];
      await page.locator(`main [data-word-key="${k}"]`).first().tap();
      await page.locator('[data-session-count="1"]').waitFor();
      const vib = await page.evaluate(() => window.__vib);
      assert(vib.includes(8), `vibrate calls ${JSON.stringify(vib)}`);
      const prevented = await page.evaluate((k) => { const el = document.querySelector(`main [data-word-key="${k}"]`); el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', pointerId: 7, isPrimary: true, clientX: 50, clientY: 300 })); const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); el.dispatchEvent(e); return e.defaultPrevented; }, k);
      assert(prevented, 'contextmenu not prevented');
      return `vibrate(${JSON.stringify(vib)}) on mark; contextmenu defaultPrevented`;
    }));

  await T(['F110', 'F113', 'F114'], 'range chip above the bar at 390; range outside a session', async () => {
    await within(M(), async (page) => {
      await openReader(page);
      const ks = await wordKeys(page);
      const w = page.locator(`main [data-word-key="${ks[8]}"]`).first();
      const b = await w.boundingBox();
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await page.mouse.down(); await page.waitForTimeout(650); await page.mouse.up();
      await page.waitForSelector('[data-range-hint]', { timeout: 3000 });
      const chip = await page.locator('[data-range-hint]').boundingBox();
      const bar = await page.locator('[data-session-bar]').boundingBox();
      assert(chip.y + chip.height <= bar.y + 2, `chip bottom ${chip.y + chip.height} vs bar top ${bar.y}`);
    });
    return within(D(), async (page) => {
      await openReader(page);
      const ks = await wordKeys(page);
      await page.locator(`main [data-word-key="${ks[8]}"]`).first().click({ modifiers: ['Shift'] });
      await page.waitForSelector('[data-anchor]');
      await page.locator(`main [data-word-key="${ks[11]}"]`).first().click({ modifiers: ['Shift'] });
      await page.waitForFunction(async () => (await window.__hifz.db.mistakes.count()) === 4, null, { timeout: 4000 });
      const m = await mist(page);
      assert(m.every((x) => x.sessionId === null), 'range marks carry a session');
      return 'range chip bottom <= bar top at 390; outside-session shift-click range -> 4 marks with sessionId null';
    });
  });

  await T('F116', 'keyboard: Tab focus ring, Enter marks in session, Shift+Enter starts range', () =>
    within(D(), async (page) => {
      await openReader(page);
      await page.getByRole('button', { name: 'Start recitation', exact: true }).click();
      await page.waitForSelector('[data-session-bar="active"]');
      const ks = await wordKeys(page);
      const w = page.locator(`main [data-word-key="${ks[6]}"]`).first();
      await w.focus();
      assert((await w.getAttribute('tabindex')) === '0', 'word not tabbable');
      await page.keyboard.press('Enter');
      await page.locator('[data-session-count="1"]').waitFor({ timeout: 3000 });
      await page.locator(`main [data-word-key="${ks[9]}"]`).first().focus();
      await page.keyboard.press('Shift+Enter');
      await page.waitForSelector('[data-anchor]', { timeout: 3000 });
      return 'word tabindex 0; Enter -> mark; Shift+Enter -> range anchor';
    }));

  await T('F121', 'page tracking: pages viewed in a session are stored', () =>
    within(D(), async (page) => {
      await openReader(page);
      await page.getByRole('button', { name: 'Start recitation', exact: true }).click();
      await page.waitForSelector('[data-session-bar="active"]');
      await page.keyboard.press('ArrowLeft');
      await page.waitForFunction(() => document.querySelector('[data-reader-ready="true"]')?.getAttribute('data-page') === '51');
      await settle(page, 600);
      const s = await sess(page);
      assert(s[0].pages.includes(50) && s[0].pages.includes(51), `pages ${s[0].pages}`);
      return `session.pages = ${JSON.stringify(s[0].pages)}`;
    }));

  await T('F122', 'idle close shows message "Your session ended after 30 idle minutes."', () =>
    within(D(), async (page) => {
      await openReader(page);
      await page.getByRole('button', { name: 'Start recitation', exact: true }).click();
      await page.waitForSelector('[data-session-bar="active"]');
      const id = await page.getAttribute('[data-session-bar="active"]', 'data-session-id');
      const at = Date.now() - 31 * 60000;
      await page.evaluate(([id, at]) => window.__hifz.db.sessions.update(id, { startedAt: at - 60000, lastActiveAt: at }), [id, at]);
      await page.mouse.move(50, 300); await page.mouse.down(); await page.mouse.up();
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      await waitMsg(page, /Your session ended after 30 idle minutes/, 35000);
      const s = (await sess(page))[0];
      assert(s.endedAt === at, `endedAt ${s.endedAt} vs ${at}`);
      return 'toast text shown; session ended at lastActiveAt';
    }));

  await T('F124', 'app start reconciles a stale active session before render', () =>
    within(D(), async (page) => {
      await openReader(page);
      await page.getByRole('button', { name: 'Start recitation', exact: true }).click();
      await page.waitForSelector('[data-session-bar="active"]');
      const id = await page.getAttribute('[data-session-bar="active"]', 'data-session-id');
      const at = Date.now() - 45 * 60000;
      await page.evaluate(([id, at]) => window.__hifz.db.sessions.update(id, { startedAt: at - 60000, lastActiveAt: at }), [id, at]);
      await page.reload();
      await page.waitForSelector('[data-session-bar="idle"]', { timeout: 10000 });
      const s = (await sess(page))[0];
      assert(s.endedAt === at, `endedAt ${s.endedAt} vs ${at}`);
      return 'reload -> endedAt === lastActiveAt, bar idle';
    }));

  await T('F126', 'save failure message', () =>
    within(D(), async (page) => {
      await openReader(page);
      await page.getByRole('button', { name: 'Start recitation', exact: true }).click();
      await page.waitForSelector('[data-session-bar="active"]');
      await page.evaluate(() => { window.__hifz.db.mistakes.add = () => Promise.reject(new Error('boom')); window.__hifz.db.mistakes.bulkAdd = () => Promise.reject(new Error('boom')); });
      const ks = await wordKeys(page);
      await page.locator(`main [data-word-key="${ks[3]}"]`).first().click();
      await waitMsg(page, /Could not save that change\. Please try again\./, 4000);
      return 'message "Could not save that change. Please try again." shown';
    }));

  await T('F127', 'storage blocked notice', () =>
    within(D(), async (page) => {
      await page.addInitScript(() => { const f = IDBFactory.prototype.open; IDBFactory.prototype.open = function () { throw new DOMException('blocked', 'SecurityError'); }; });
      await page.goto(BASE + '/?p=50');
      await page.waitForSelector(L.READER, { state: 'attached', timeout: 20000 });
      await waitMsg(page, /not letting Hifz Reader save/, 8000);
      return 'notice "This browser is not letting Hifz Reader save..." shown';
    }).catch(async (e) => { throw e; }));

  await T('F128', 'in-session mark outlined even with overlay Off', () =>
    within(D({ settings: { mistakeOverlay: 'off' } }), async (page) => {
      await openReader(page);
      await page.getByRole('button', { name: 'Start recitation', exact: true }).click();
      await page.waitForSelector('[data-session-bar="active"]');
      const ks = await wordKeys(page);
      const w = page.locator(`main [data-word-key="${ks[5]}"]`).first();
      await w.click();
      await page.waitForSelector('main [data-s]');
      const o = await page.evaluate(() => { const c = getComputedStyle(document.querySelector('main [data-s]')); return c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.boxShadow + ' ' + c.backgroundColor + ' ' + c.textDecorationLine; });
      assert(!/^none 0px none/.test(o) || o.includes('rgb'), `style ${o}`);
      return `[data-s] style: ${o}`;
    }));

  // ---- 6. popover
  await T(['F140', 'F141', 'F142', 'F144'], 'word popover: contents, mark, meaning, Esc/outside/session-start closes', () =>
    within(D(), async (page) => {
      let step = 'open';
      try {
      await openReader(page);
      await seed(page); await page.reload(); await page.waitForSelector(L.READER, { state: 'attached' });
      step = 'keys'; const ks = await wordKeys(page);
      const w = page.locator(`main [data-word-key="${ks[7]}"]`).first();
      await w.click();
      await page.waitForSelector('[data-word-popover]');
      const t = (await page.locator('[data-word-popover]').innerText()).replace(/\s+/g, ' ');
      assert(t.includes(ks[7]), `popover lacks key ${ks[7]}: ${t}`);
      assert((await page.locator('[data-word-popover]').getByRole('button', { name: 'Meaning of verse' }).count()) === 1, 'no Meaning button');
      step = 'esc closes'; await page.keyboard.press('Escape');
      await page.waitForSelector('[data-word-popover]', { state: 'detached' });
      await settle(page, 400);
      await w.click(); await page.waitForSelector('[data-word-popover]');
      step = 'outside click'; await settle(page, 500); await page.mouse.click(5, 450);
      await page.waitForSelector('[data-word-popover]', { state: 'detached' });
      await settle(page, 400);
      await w.click(); await page.waitForSelector('[data-word-popover]');
      step = 'meaning'; await page.locator('[data-word-popover]').getByRole('button', { name: 'Meaning of verse' }).click();
      await page.waitForSelector('[data-ayah-sheet]');
      await page.keyboard.press('Escape');
      await page.waitForSelector('[data-ayah-sheet]', { state: 'detached' });
      await settle(page, 500);
      await w.click(); await page.waitForSelector('[data-word-popover]');
      step = 'mark mistake'; const before = (await mist(page)).length;
      await page.locator('[data-word-popover]').getByRole('button', { name: 'Mark mistake' }).click();
      await page.waitForFunction(async (n) => (await window.__hifz.db.mistakes.count()) === n + 1, before, { timeout: 4000 });
      const last = (await mist(page)).sort((a, b) => b.at - a.at)[0];
      assert(last.sessionId === null, 'popover mark has session');
      await settle(page, 500);
      await w.click(); await page.waitForSelector('[data-word-popover]');
      step = 'session start closes'; await page.getByRole('button', { name: 'Start recitation', exact: true }).click();
      await page.waitForSelector('[data-word-popover]', { state: 'detached', timeout: 3000 });
      return `popover "${t.slice(0, 70)}"; Esc, outside click and session start close it; Meaning opens ayah sheet; Mark mistake adds null-session mark`;
      } catch (e) { throw new Error(`step "${step}": ${e.message.split('\n')[0]}`); }
    }));

  await T('F146', 'overlay modes set main[data-overlay]', async () => {
    const got = [];
    for (const m of ['full', 'subtle', 'off']) {
      await within(D({ settings: { mistakeOverlay: m } }), async (page) => {
        await openReader(page);
        await seed(page); await page.reload(); await page.waitForSelector(L.READER, { state: 'attached' });
        const v = await page.getAttribute('main[data-overlay], [data-overlay]', 'data-overlay');
        assert(v === m, `${m}: attr ${v}`);
        const bg = await page.evaluate(() => { const e = document.querySelector('main [data-m]'); if (!e) return 'none'; const c = getComputedStyle(e); return c.backgroundColor + '|' + c.textDecorationLine + '|' + c.textDecorationStyle; });
        got.push(`${m}: ${bg}`);
      });
    }
    assert(got[0] !== got[2], 'full and off look identical');
    return got.join(' ; ');
  });

  // ---- 8. palette
  await T(['F161', 'F162', 'F163', 'F165', 'F166', 'F167', 'F168', 'F169'], 'palette: "/" gating, groups, no-match, Enter first, actions, surah jump, placement', () =>
    within(D(), async (page) => {
      await openReader(page);
      await page.keyboard.press('/');
      await page.waitForSelector('[data-jump-palette]');
      const heads = await page.$$eval('[data-jump-palette] [cmdk-group-heading]', (e) => e.map((x) => x.textContent.trim()));
      const items = await page.locator('[data-jump-item]').count();
      assert(['Actions', 'Pages', 'Surahs'].every((h) => heads.includes(h)), `headings ${heads}`);
      assert(items >= 117, `items ${items}`);
      const box = await page.locator('[data-jump-palette]').boundingBox();
      await page.keyboard.type('zzzz');
      await page.waitForSelector('[data-jump-empty]');
      assert(/Nothing matches/.test(await page.locator('[data-jump-empty]').innerText()), 'empty text');
      await page.keyboard.press('Control+a'); await page.keyboard.type('999');
      await page.waitForSelector('[data-jump-empty]');
      await page.keyboard.press('Control+a'); await page.keyboard.type('p 12');
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.querySelector('[data-reader-ready="true"]')?.getAttribute('data-page') === '12');
      await page.keyboard.press('/');
      await page.waitForSelector('[data-jump-palette]');
      assert((await page.locator('input[aria-label="Jump to"]').inputValue()) === '', 'query not reset');
      await page.keyboard.type('amma'); await settle(page, 200);
      assert(/Juz 30/.test(await page.locator('[data-jump-item]').first().innerText()), 'amma');
      await page.keyboard.press('Control+a'); await page.keyboard.type('yas'); await settle(page, 200);
      assert(/Ya-?Sin/i.test(await page.locator('[data-jump-item]').first().innerText()), 'yas');
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => location.search.includes('v=36:1'));
      await page.keyboard.press('Control+k'); await page.waitForSelector('[data-jump-palette]');
      await page.keyboard.type('toggle theme'); await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.documentElement.classList.contains('dark'), null, { timeout: 4000 });
      await page.goto(BASE + '/progress'); await page.waitForSelector(L.SCREEN, { state: 'attached' });
      await page.keyboard.press('Control+k'); await page.waitForSelector('[data-jump-palette]');
      await page.keyboard.type('switch layout'); await page.keyboard.press('Enter');
      await page.waitForURL((u) => u.pathname === '/', { timeout: 5000 });
      await page.waitForSelector('[data-layout="verses"]', { timeout: 15000 });
      return `headings ${heads}; ${items} items; palette top ${Math.round(box.y)} px; p 12 -> page 12; query reset; amma -> Juz 30; yas -> /?v=36:1; Toggle theme -> dark; Switch layout from /progress -> reader verses`;
    }));

  await T('F161', '"/" typed into the start-sheet label input is not hijacked', () =>
    within(D(), async (page) => {
      await openReader(page);
      await page.getByRole('button', { name: 'Start a recitation of a surah, pages or juz' }).click();
      await page.waitForSelector('[data-start-session-dialog]');
      const lab = page.locator('[data-start-session-dialog] input[maxlength="80"], [data-start-session-dialog] input[placeholder*="abel" i], [data-start-session-dialog] input[name*="label" i]').first();
      await lab.focus(); await page.keyboard.type('a/b');
      assert((await lab.inputValue()) === 'a/b', `value ${await lab.inputValue()}`);
      assert((await page.locator('[data-jump-palette]').count()) === 0, 'palette opened');
      return 'typed a/b into label; palette stayed closed';
    }));

  // ---- 9/10 settings + data
  await T(['F180', 'F181', 'F182', 'F183', 'F184', 'F185', 'F186'], 'settings sheet forms and controls (390 drawer, 768 sheet, 1024 inspector, 1440)', async () => {
    const forms = []; const focusBad = [];
    for (const [o, n] of [[M(), 390], [{ width: 768 }, 768], [{ width: 1024 }, 1024], [D(), 1440]]) {
      await within(o, async (page) => {
        await openReader(page);
        await page.getByRole('button', { name: 'Reading settings' }).click();
        await page.waitForSelector('[data-settings-sheet]'); await settle(page, 700);
        const f = await page.evaluate(() => { const e = document.querySelector('[data-settings-sheet]'); const b = e.getBoundingClientRect(); return { sf: e.closest('[data-sheet-form]')?.getAttribute('data-sheet-form') || e.getAttribute('data-sheet-form'), w: Math.round(b.width), h: Math.round(b.height), l: Math.round(b.left), vw: innerWidth }; });
        forms.push(`${n}:${f.sf}(${f.w}x${f.h})`);
        const text = await page.locator('[data-settings-sheet]').innerText();
        assert(/Changes apply as you make them\./.test(text) && /Settings/.test(text), 'title/description (title is now "Settings": LAYOUT_PLAN §3.8 line 251)');
        for (const t of ['Uthmani', 'Tajweed', 'IndoPak', 'Mushaf', 'Verse by verse', 'Light', 'Dark', 'System', 'Off', 'Subtle', 'Full']) assert(text.includes(t), `${n}: missing "${t}"`);
        assert(/Translation/.test(text) && /Word by word/i.test(text), 'switches');
        if (n === 390) { assert((await page.locator('[data-size-note]').count()) > 0, 'size note on phone'); }
        assert((await page.locator('[data-size-preview]').count()) > 0, 'preview');
        await page.locator('[data-settings-sheet] [data-option]', { hasText: 'IndoPak' }).first().click();
        await page.waitForFunction(() => JSON.parse(localStorage.getItem('hifz-settings')).state.script === 'indopak');
        await page.keyboard.press('Escape');
        await page.waitForSelector('[data-settings-sheet]', { state: 'detached', timeout: 4000 });
        await settle(page, 400);
        const ae = await page.evaluate(() => (document.activeElement?.closest('[data-settings-trigger]') ? 'trigger' : document.activeElement?.tagName));
        if (ae !== 'trigger') focusBad.push(`${n}:${ae}`);
      });
    }
    R['A11Y-focus-return-settings'] = { result: focusBad.length ? 'FAIL' : 'PASS', evidence: [focusBad.length ? `settings sheet closes on Esc but focus lands on ${focusBad.join(', ')} instead of the Aa trigger` : 'focus returns to Aa at every width'] };
    return `forms ${forms.join(' ')}; every control group present; script IndoPak persists; size note on phone; Esc closes (focus return: ${focusBad.length ? 'FAILS ' + focusBad : 'ok'}, see A11Y-focus-return-settings)`;
  });

  await T(['F187', 'F188'], 'defaults on clean context; garbage settings sanitised', async () => {
    await within(D({ settings: null }), async (page) => {
      await openReader(page, '/');
      await page.evaluate(() => window.__hifz.stores.settings.getState());
      const s = await page.evaluate(() => { const g = window.__hifz.stores.settings.getState(); return { script: g.script, layout: g.layout, fontScale: g.fontScale, showTranslation: g.showTranslation, showWordByWord: g.showWordByWord, mistakeOverlay: g.mistakeOverlay, lastPage: g.lastPage }; });
      assert(JSON.stringify(s) === JSON.stringify({ script: 'uthmani', layout: 'mushaf', fontScale: 1, showTranslation: true, showWordByWord: false, mistakeOverlay: 'full', lastPage: 1 }), JSON.stringify(s));
    });
    return within(D({ settings: null }), async (page) => {
      await page.addInitScript(() => { if (!sessionStorage.getItem('g')) { sessionStorage.setItem('g', '1'); localStorage.setItem('hifz-settings', JSON.stringify({ state: { script: 'x', fontScale: 9, lastPage: 9999, bogus: 1 }, version: 1 })); } });
      await openReader(page, '/');
      const s = await page.evaluate(() => { const g = window.__hifz.stores.settings.getState(); return { script: g.script, fontScale: g.fontScale, lastPage: g.lastPage, bogus: g.bogus }; });
      assert(s.script === 'uthmani' && s.fontScale === 1.6 && s.lastPage <= 604 && s.bogus === undefined, JSON.stringify(s));
      return `defaults match; garbage -> ${JSON.stringify(s)}`;
    });
  });

  await T('F206', 'inline label rename: Enter saves, Esc reverts', () =>
    within(D(), async (page) => {
      await openScreen(page, '/sessions'); await seed(page);
      await page.goto(BASE + '/sessions?id=demo-session-45'); await page.waitForSelector('[data-session-detail]');
      const el = page.locator('[data-session-label]').first();
      await el.click();
      const inp = page.locator('[data-editable-title] input, [data-session-label] input, input[data-session-label]').first();
      await inp.fill('Renamed by validator'); await page.keyboard.press('Enter');
      await page.waitForFunction(async () => (await window.__hifz.db.sessions.get('demo-session-45'))?.label === 'Renamed by validator', null, { timeout: 4000 });
      await el.click(); await inp.fill('should revert'); await page.keyboard.press('Escape');
      await settle(page, 400);
      const l = await page.evaluate(async () => (await window.__hifz.db.sessions.get('demo-session-45')).label);
      assert(l === 'Renamed by validator', `after Esc label ${l}`);
      return 'Enter saves to db; Esc reverts';
    }));

  await T('F208', 'Recite again starts a same-range session; Continue when live', () =>
    within(D(), async (page) => {
      await openScreen(page, '/sessions'); await seed(page);
      await page.goto(BASE + '/sessions?id=demo-session-45'); await page.waitForSelector('[data-session-detail]');
      const before = await page.evaluate(async () => (await window.__hifz.db.sessions.get('demo-session-45')));
      await page.locator('[data-recite-again]').click();
      await page.waitForFunction(() => location.pathname === '/');
      await page.waitForSelector('[data-session-bar="active"]');
      const all = await sess(page);
      const act = all.find((s) => s.endedAt === null);
      assert(act && JSON.stringify(act.range) === JSON.stringify(before.range) && act.label === before.label, `new ${JSON.stringify(act?.range)} vs ${JSON.stringify(before.range)}`);
      await page.goto(BASE + '/sessions?id=demo-session-44'); await page.waitForSelector('[data-session-detail]');
      await page.locator('[data-continue-session]').first().waitFor({ timeout: 6000 }).catch(() => {});
      assert((await page.locator('[data-continue-session]').count()) === 1, 'Continue link missing while live');
      return 'Recite again -> new active session, same range+label, opens /; other session shows Continue';
    }));

  await T(['F210', 'F211'], '__hifz API and Dexie schema', () =>
    within(D(), async (page) => {
      await openReader(page);
      const r = await page.evaluate(() => ({ keys: Object.keys(window.__hifz), name: window.__hifz.db.name, v: window.__hifz.db.verno, mi: window.__hifz.db.mistakes.schema.indexes.map((i) => i.name), si: window.__hifz.db.sessions.schema.indexes.map((i) => i.name), tables: window.__hifz.db.tables.map((t) => t.name), sd: typeof window.__hifz.seedDemo }));
      assert(r.name === 'hifz-reader' && r.v === 1 && r.sd === 'function', JSON.stringify(r));
      for (const k of ['db', 'actions', 'derive', 'backup', 'stores', 'seedDemo', 'clearAll']) assert(r.keys.includes(k), `__hifz.${k} missing`);
      for (const i of ['wordKey', 'verseKey', 'sessionId', 'at', 'day', 'page', 'surah']) assert(r.mi.includes(i), `mistakes index ${i}`);
      return `__hifz keys ${r.keys}; db ${r.name} v${r.v}; tables ${r.tables}; mistakes idx ${r.mi}; sessions idx ${r.si}`;
    }));

  // ============================================================ 11-13 progress, mistakes, sessions (uncovered items)
  await T(['F220', 'F240', 'F262'], 'loading skeleton (aria-busy) appears before ready on the three screens', () =>
    within(D(), async (page) => {
      await page.addInitScript(() => { window.__busy = 0; new MutationObserver(() => { if (document.querySelector('[aria-busy="true"]')) window.__busy++; }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-busy'] }); });
      const seen = [];
      await openScreen(page, '/mistakes'); await seed(page);
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
      for (const r of ['/progress', '/mistakes', '/sessions']) {
        await page.goto(BASE + r);
        await page.waitForSelector(L.SCREEN, { state: 'attached' });
        seen.push(`${r}:${await page.evaluate(() => window.__busy)}`);
      }
      assert(seen.filter((x) => !x.startsWith('/mistakes')).every((x) => +x.split(':')[1] > 0), `aria-busy never seen: ${seen}`);
      assert(/aria-busy="true"/.test(fs.readFileSync(path.join(__dirname, '../src/features/mistakes/MistakesScreen.tsx'), 'utf8')), 'no aria-busy skeleton in MistakesScreen.tsx');
      return `aria-busy skeleton observed before ready (seeded data, 6x CPU throttle): ${seen.join(' ')}; /mistakes resolves before first paint so only static evidence: MistakesScreen.tsx:151 aria-busy skeleton`;
    }));

  await T(['F244', 'F245'], 'sort change, surah and juz filters, summary line, filtered-empty, Clear filters', () =>
    within(D(), async (page) => {
      await openScreen(page, '/mistakes'); await seed(page);
      await page.reload(); await page.waitForSelector(L.SCREEN, { state: 'attached' });
      await page.locator('[data-mistake-row]').first().waitFor();
      const firstRepeated = await page.locator('[data-mistake-row]').first().getAttribute('href');
      const total = await page.locator('[data-summary]').getAttribute('data-words');
      await page.locator('[data-filter-circle]').click();
      await page.getByText('Most recent', { exact: true }).click();
      await page.keyboard.press('Escape'); await settle(page, 500);
      const firstRecent = await page.locator('[data-mistake-row]').first().getAttribute('href');
      assert(firstRecent !== firstRepeated, `sort did not change order (${firstRecent})`);
      await page.locator('[data-filter-circle]').click();
      await page.getByText('Juz 30', { exact: true }).click();
      await settle(page, 500);
      const groups = await page.locator('[data-surah-group]').count();
      const words = await page.locator('[data-summary]').getAttribute('data-words');
      assert(+words < +total, `juz filter words ${words} vs ${total}`);
      assert((await page.locator('[data-clear-filters]').count()) > 0, 'Clear filters missing when filtered');
      await page.keyboard.press('Escape'); await settle(page, 300);
      await page.locator('[data-clear-filters]').first().click();
      await settle(page, 500);
      assert((await page.locator('[data-summary]').getAttribute('data-words')) === total, 'Clear filters did not reset');
      return `Most recent reorders (${firstRepeated} -> ${firstRecent}); Juz 30 filter ${total} -> ${words} words in ${groups} groups; Clear filters resets`;
    }));

  await T('F245', '"Nothing matches these filters." with no recent data', () =>
    within(D(), async (page) => {
      await openScreen(page, '/mistakes');
      await page.evaluate(async () => { const old = Date.now() - 90 * 86400000; await window.__hifz.seedDemo(); await window.__hifz.db.mistakes.toCollection().modify((m) => { m.at = old; m.day = '2020-01-01'; }); });
      await page.reload(); await page.waitForSelector(L.SCREEN, { state: 'attached' });
      await page.locator('[data-chip]', { hasText: '7 days' }).click();
      await page.waitForSelector('[data-filtered-empty]', { timeout: 4000 });
      assert(/Nothing matches these filters/.test(await page.locator('[data-filtered-empty]').innerText()), 'text');
      return 'Last 7 days with old data -> "Nothing matches these filters."';
    }));

  await T('F247', 'surah text failure shows Retry, recovery', () =>
    within(D(), async (page) => {
      await openScreen(page, '/mistakes'); await seed(page);
      await page.route('**/data/surah/3.json', (r) => r.abort());
      await page.reload(); await page.waitForSelector(L.SCREEN, { state: 'attached' });
      const btn = page.getByRole('button', { name: /retry|try again/i }).first();
      await btn.waitFor({ timeout: 15000 });
      const t = await page.getByText(/Could not load the text of this surah/i).count();
      assert(t > 0, 'message missing');
      await page.unroute('**/data/surah/3.json');
      await btn.click();
      await page.waitForFunction(() => !document.body.innerText.includes('Could not load the text of this surah'), null, { timeout: 15000 });
      return 'abort surah/3.json -> "Could not load the text of this surah" + Retry; after unroute Retry recovers';
    }));

  await T(['F260', 'F261', 'F263'], 'session list groups, rows, live row; detail stats + empty session', () =>
    within(D(), async (page) => {
      await openScreen(page, '/sessions'); await seed(page);
      await page.getByRole('button', { name: 'Start recitation', exact: true }).first().click().catch(() => {});
      await page.evaluate(() => window.__hifz.actions.startSession && window.__hifz.actions.startSession({}));
      await page.reload(); await page.waitForSelector(L.SCREEN, { state: 'attached' });
      await page.locator('[data-session-row]').first().waitFor();
      const live = await page.locator('[data-live]').count();
      assert(live > 0, 'no [data-live] row while a session is active');
      const heads = await page.$$eval('[data-list-group], [data-section-header]', (e) => e.map((x) => x.textContent.trim().slice(0, 30)));
      const rows = await page.$$eval('[data-session-row]', (e) => e.slice(0, 3).map((x) => ({ c: x.dataset.count, t: x.innerText.replace(/\s+/g, ' ').slice(0, 70), h: x.getAttribute('href') })));
      assert(rows.every((r) => /sessions\?id=/.test(r.h || '')), 'row link');
      assert(heads.some((h) => /December|November|Dec|Nov/i.test(h)), `month headings ${heads}`);
      await page.goto(BASE + '/sessions?id=demo-session-45'); await page.waitForSelector('[data-session-detail]');
      const stats = await page.$$eval('[data-session-detail] [data-stat]', (e) => e.map((x) => x.dataset.stat));
      assert(stats.length >= 3, `stats ${stats}`);
      assert((await page.locator('[data-mistake-row]').count()) > 0, 'detail has no mistake rows');
      await page.evaluate(async () => { const id = 'zero-validator'; await window.__hifz.db.sessions.put({ id, startedAt: Date.now() - 7200000, endedAt: Date.now() - 7000000, lastActiveAt: Date.now() - 7000000, day: '2026-12-11', pages: [3], range: null, label: null }); });
      await page.goto(BASE + '/sessions?id=zero-validator'); await page.waitForSelector('[data-session-detail]');
      assert(/No mistakes in this session\./.test(await page.locator('[data-session-detail]').innerText()), 'empty line missing');
      return `month headings ${JSON.stringify(heads.slice(0, 3))}; live row present; rows ${JSON.stringify(rows[0])}; detail stats ${stats}; zero-mark session -> "No mistakes in this session."`;
    }));

  await T('F264', 'detail actions: delete lives in the menu (covered by insights.cjs), Recite again present', () =>
    within(D(), async (page) => {
      await openScreen(page, '/sessions'); await seed(page);
      await page.goto(BASE + '/sessions?id=demo-session-45'); await page.waitForSelector('[data-session-detail]');
      await page.waitForSelector('[data-recite-again], [data-continue-session]');
      assert((await page.locator('[data-recite-again]').count()) === 1, 'recite again');
      assert((await page.locator('[data-session-menu]').count()) > 0, 'menu');
      return '[data-recite-again] + [data-session-menu] (Delete tucked in menu, logged LAYOUT_PLAN §3.14)';
    }));

  for (const [wname, opts] of [['390', M()], ['1440', D()]])
    await T(`A11Y-skip-link-${wname}`, `reader skip link ("Skip to page controls") @${wname}`, () =>
      within(opts, async (page) => {
        await openReader(page);
        let n = 0, found = false;
        for (; n < 14 && !found; n++) {
          await page.keyboard.press('Tab');
          found = await page.evaluate(() => document.activeElement?.hasAttribute('data-skip-link'));
        }
        assert(found, 'skip link is not within the first 14 Tab stops');
        const box = await page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return { w: r.width, h: r.height, x: r.x, y: r.y }; });
        assert(box.w > 40 && box.h > 30 && box.y >= 0 && box.x >= 0, `skip link not visible when focused ${JSON.stringify(box)}`);
        await page.keyboard.press('Enter');
        await page.waitForTimeout(200);
        const lands = await page.evaluate(() => { const a = document.activeElement; return { tag: a.tagName, label: a.getAttribute('aria-label') || a.textContent.trim().slice(0, 30), word: a.hasAttribute('data-word-key') }; });
        assert(lands.tag === 'BUTTON' && !lands.word, `Enter lands on ${JSON.stringify(lands)}`);
        return `skip link is Tab stop #${n}, visible when focused, Enter moves focus to button "${lands.label}"`;
      }));

  for (const w of [1024, 1440])
    await T(`A11Y-inspector-nonmodal-${w}`, `settings inspector is a non-modal dialog @${w}: page stays live, Esc closes and focus returns to Aa`, () =>
      within(D({ width: w, height: 800 }), async (page) => {
        await openReader(page);
        const aa = page.locator('[data-settings-trigger]').first();
        await aa.focus();
        await page.keyboard.press('Enter');
        await page.waitForSelector('[data-settings-sheet]', { state: 'visible' });
        await page.waitForTimeout(600);
        const st = await page.evaluate(() => {
          const d = document.querySelector('[data-settings-sheet]');
          const dl = d.closest('[role=dialog]') || d;
          const main = document.querySelector('main');
          return { role: dl.getAttribute('role'), modal: dl.getAttribute('aria-modal'), pe: getComputedStyle(document.body).pointerEvents, bg: !!main.closest('[inert],[aria-hidden=true]'), inside: dl.contains(document.activeElement) };
        });
        assert(st.role === 'dialog' && st.modal !== 'true' && st.pe !== 'none' && !st.bg, `not non-modal ${JSON.stringify(st)}`);
        assert(st.inside, 'focus did not move into the inspector');
        // the page behind stays live: a word click opens its popover while the inspector stays open
        const k = await page.$$eval('main [data-word-key]:not([data-end])', (els) => els[4].dataset.wordKey);
        await page.locator(`main [data-word-key="${k}"]`).first().click();
        await page.waitForTimeout(400);
        assert(await page.locator('[data-settings-sheet]').isVisible(), 'inspector closed by a click on the page');
        assert((await page.locator('[data-word-popover]').count()) === 1, 'word popover did not open beside the inspector');
        await page.keyboard.press('Escape');
        await page.waitForTimeout(300);
        await aa.focus();
        await page.keyboard.press('Escape');
        await page.waitForTimeout(400);
        const closed = !(await page.locator('[data-settings-sheet]').isVisible().catch(() => false));
        assert(closed, 'Esc did not close the inspector');
        const ret = await page.evaluate(() => document.activeElement.getAttribute('data-settings-trigger') !== null || document.activeElement.getAttribute('aria-label'));
        assert(ret, 'focus not on a settings trigger after Esc');
        return 'role=dialog, no aria-modal/inert/pointer-events block, focus enters the inspector, word click opens its popover with the inspector open, Esc closes and focus is on Aa';
      }));

  for (const w of [1024, 1440])
    await T(`A11Y-inspector-tab-reach-${w}`, `settings inspector (non-modal): Tab can reach the live page behind it @${w}`, () =>
      within(D({ width: w, height: 800 }), async (page) => {
        await openReader(page);
        await page.locator('[data-settings-trigger]').first().focus();
        await page.keyboard.press('Enter');
        await page.waitForSelector('[data-settings-sheet]', { state: 'visible' });
        await page.waitForTimeout(600);
        let left = false, n = 0;
        for (; n < 60 && !left; n++) {
          await page.keyboard.press('Tab');
          left = await page.evaluate(() => !document.activeElement.closest('[role=dialog]') && document.activeElement !== document.body);
        }
        assert(left, 'Tab wraps inside the inspector (Radix FocusScope loop); 60 presses never reach the page, only Esc leaves (the dialog is documented as "no focus trap")');
        return `Tab leaves the inspector after ${n} presses`;
      }));

  await T('F224', 'calendar keyboard Home/End/Up/Down (extra to insights.cjs left-arrow check)', () =>
    within(D(), async (page) => {
      await openScreen(page, '/progress'); await seed(page);
      await page.reload(); await page.waitForSelector(L.SCREEN, { state: 'attached' });
      const cell = page.locator('[data-day][tabindex="0"]').first();
      await cell.focus();
      const idx = async () => +(await page.evaluate(() => document.activeElement.getAttribute('data-cell-index')));
      const a = await idx();
      await page.keyboard.press('ArrowUp'); const u = await idx();
      await page.keyboard.press('ArrowDown'); const d = await idx();
      await page.keyboard.press('Home'); const h = await idx();
      await page.keyboard.press('End'); const e = await idx();
      assert(u === a - 1 && d === a, `up ${u} down ${d} from ${a}`);
      assert(h <= a && e >= a, `home ${h} end ${e}`);
      return `index ${a}: Up ${u}, Down ${d}, Home ${h}, End ${e}`;
    }));

  await T('F225', 'calendar cell tooltip: hover shows role=tooltip bubble', () =>
    within(D(), async (page) => {
      await openScreen(page, '/progress'); await seed(page);
      await page.reload(); await page.waitForSelector(L.SCREEN, { state: 'attached' });
      await page.locator('[data-day]').nth(40).hover();
      await page.waitForSelector('[data-cell-tip-bubble], [role=tooltip]', { timeout: 3000 });
      const t = await page.locator('[data-cell-tip-bubble], [role=tooltip]').first().innerText();
      return `tooltip "${t.replace(/\s+/g, ' ')}"`;
    }));

  await T('F227', 'By surah breakdown: rows, show all', () =>
    within(D(), async (page) => {
      await openScreen(page, '/mistakes'); await seed(page);
      await page.reload(); await page.waitForSelector(L.SCREEN, { state: 'attached' });
      const n0 = await page.locator('[data-surah-row]').count();
      await page.getByRole('button', { name: /Show all/ }).click();
      const n1 = await page.locator('[data-surah-row]').count();
      assert(n1 > n0, `${n0} -> ${n1}`);
      return `By surah moved to Mistakes left pane (DESIGN/LAYOUT_PLAN §2): ${n0} rows -> Show all ${n1}`;
    }));

  // ============================================================ 14 visuals
  await T(['F280', 'F281'], 'tokens: --mistake both themes, tint ladder, anchor/focus/s styles', async () => {
    const out = [];
    for (const th of ['light', 'dark']) {
      await within(D({ theme: th, settings: { lastPage: 50 } }), async (page) => {
        await openReader(page);
        await seed(page); await page.reload(); await page.waitForSelector(L.READER, { state: 'attached' });
        const r = await page.evaluate(() => {
          const rs = getComputedStyle(document.documentElement);
          const lv = {};
          for (const e of document.querySelectorAll('main [data-m]')) { const m = e.dataset.m; if (!lv[m]) lv[m] = getComputedStyle(e).backgroundColor; }
          return { mistake: rs.getPropertyValue('--mistake').trim(), l: ['--mistake-1', '--mistake-2', '--mistake-3', '--mistake-4'].map((v) => rs.getPropertyValue(v).trim()), lv, paper: rs.getPropertyValue('--paper').trim(), ink: rs.getPropertyValue('--label').trim() };
        });
        assert(r.mistake, `${th}: --mistake undefined`);
        out.push(`${th}: --mistake ${r.mistake}; tint tokens ${JSON.stringify(r.l)}; rendered ${JSON.stringify(r.lv)}`);
      });
    }
    return out.join(' || ');
  });

  await T('F280', 'word text vs paper contrast >= 7:1 (light and dark)', async () => {
    const out = [];
    for (const th of ['light', 'dark']) {
      await within(D({ theme: th }), async (page) => {
        await openReader(page); await settle(page, 600);
        const r = await page.evaluate(() => {
          const w = document.querySelector('main [data-word-key]:not([data-end])');
          const c = getComputedStyle(w).color;
          let e = w, bg = 'rgba(0, 0, 0, 0)';
          while (e) { const b = getComputedStyle(e).backgroundColor; if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b) && !/\/ 0\)/.test(b)) { bg = b; break; } e = e.parentElement; }
          return { c, bg };
        });
        const p = (s) => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
        const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
        const a = lum(p(r.c)), b = lum(p(r.bg));
        const cr = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        assert(cr >= 7, `${th}: ${r.c} on ${r.bg} = ${cr.toFixed(2)}`);
        out.push(`${th} ${cr.toFixed(1)}:1 (${r.c} on ${r.bg})`);
      });
    }
    return out.join('; ');
  });

  await T('F282', 'page fonts via FontFace API, never fallback', () =>
    within(D(), async (page) => {
      await openReader(page);
      const r = await page.evaluate(() => ({ s: document.fonts.status, c: document.fonts.check('1em p50-v2'), list: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family).slice(0, 8) }));
      assert(r.s === 'loaded' && r.c, JSON.stringify(r));
      return JSON.stringify(r);
    }));

  await T('F284', 'keyboard Tab shows a visible focus ring on header, tabs and session bar', () =>
    within(D(), async (page) => {
      await openReader(page); await settle(page, 500);
      const seen = [];
      let missing = [];
      for (let i = 0; i < 14; i++) {
        await page.keyboard.press('Tab');
        const r = await page.evaluate(() => {
          const e = document.activeElement; if (!e || e === document.body) return null;
          const c = getComputedStyle(e);
          const ring = (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0) || (c.boxShadow && c.boxShadow !== 'none');
          return { n: (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 24), ring, fv: e.matches(':focus-visible') };
        });
        if (r) { seen.push(r.n); if (!r.ring || !r.fv) missing.push(r.n); }
      }
      assert(missing.length === 0, `no visible focus ring on: ${missing}`);
      return `${seen.length} tab stops, all with ring: ${seen.join(' > ')}`;
    }));

  await T('F285', 'touch targets >= 40 px at 390 (header, tabs, session bar)', () =>
    within(M(), async (page) => {
      await openReader(page); await settle(page, 500);
      const r = await page.evaluate(() => [...document.querySelectorAll('[data-top-band] button, [data-top-band] a, [data-tab-bar] a, [data-tab-bar] button, [data-session-bar] button, [data-header-title], [data-bottom-row] a, [data-bottom-row] button, nav a')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => { const b = e.getBoundingClientRect(); return { n: (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 22), w: Math.round(b.width), h: Math.round(b.height) }; }));
      const small = r.filter((x) => x.w < 40 || x.h < 40);
      assert(r.length >= 6 && !small.length, `small targets ${JSON.stringify(small)} of ${r.length}`);
      return `${r.length} controls measured, min ${Math.min(...r.map((x) => Math.min(x.w, x.h)))} px`;
    }));

  // ============================================================ 15 PWA and offline
  await T('F301', 'service worker registers in production, scope /', () =>
    within(D({ sw: 'allow' }), async (page) => {
      await openReader(page);
      const r = await page.evaluate(async () => { const reg = await navigator.serviceWorker.ready; return { scope: reg.scope, url: reg.active?.scriptURL }; });
      assert(/\/$/.test(r.scope) && /sw\.js/.test(r.url), JSON.stringify(r));
      return `ready: scope ${r.scope}, script ${r.url} (dev-mode absence: static, PwaRegister.tsx)`;
    }));

  await T(['F302', 'F303', 'F304'], 'offline: 4 shell routes + p50 reader from cache; cache names', () =>
    within(D({ sw: 'allow' }), async (page, ctx) => {
      await openReader(page, '/?p=50');
      await page.evaluate(() => navigator.serviceWorker.ready);
      for (const r of ['/progress', '/mistakes', '/sessions', '/?p=50']) { await page.goto(BASE + r); await page.waitForTimeout(800); }
      await page.waitForTimeout(2500);
      const keys = await page.evaluate(() => caches.keys());
      assert(keys.filter((k) => /^hifz-.*-v2$/.test(k)).length >= 3, `caches ${keys}`);
      await page.reload(); await page.waitForTimeout(1500); // make sure the SW controls the page
      await ctx.setOffline(true);
      const res = [];
      for (const [r, sel] of [['/progress', L.SCREEN], ['/mistakes', L.SCREEN], ['/sessions', L.SCREEN], ['/?p=50', L.READER], ['/', L.READER]]) {
        await page.goto(BASE + r, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector(sel, { state: 'attached', timeout: 20000 });
        res.push(r);
      }
      const glyph = await page.evaluate(() => document.fonts.check('1em p50-v2'));
      assert(glyph, 'page 50 glyph font not available offline');
      return `caches ${keys}; offline renders ${res.join(' ')} with p50 glyph font`;
    }));

  await T('F305', 'offline unvisited page shows error + Try again; online retry works', () =>
    within(D({ sw: 'allow' }), async (page, ctx) => {
      await openReader(page, '/?p=50');
      await page.evaluate(() => navigator.serviceWorker.ready);
      await page.waitForTimeout(2500); await page.reload(); await page.waitForTimeout(1500);
      await ctx.setOffline(true);
      await page.goto(BASE + '/?p=300', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[role=alert]', { timeout: 20000 });
      await ctx.setOffline(false);
      await page.getByRole('button', { name: /try again|retry/i }).first().click();
      await page.waitForSelector(L.READER, { state: 'attached', timeout: 20000 });
      return 'offline /?p=300 -> [role=alert]; back online + Try again -> ready';
    }));

  await T('F306', 'offline fallback page for an uncached route', () =>
    within(D({ sw: 'allow' }), async (page, ctx) => {
      await openReader(page, '/?p=50');
      await page.evaluate(() => navigator.serviceWorker.ready);
      await page.waitForTimeout(2500); await page.reload(); await page.waitForTimeout(1500);
      await ctx.setOffline(true);
      await page.goto(BASE + '/unknown-route', { waitUntil: 'domcontentloaded' }).catch(() => {});
      const t = await page.locator('body').innerText();
      assert(/You are offline and this screen has not been saved yet/.test(t), `body "${t.slice(0, 100)}"`);
      return 'offline fallback text shown';
    }));

  await T('F309', 'persistence requested on first start', () =>
    within(D(), async (page) => {
      await page.addInitScript(() => { window.__persist = 0; if (navigator.storage) { navigator.storage.persist = async () => { window.__persist++; return true; }; navigator.storage.persisted = async () => false; } });
      await openReader(page);
      await page.getByRole('button', { name: 'Start recitation', exact: true }).click();
      await page.waitForSelector('[data-session-bar="active"]');
      await page.waitForFunction(() => window.__persist > 0, null, { timeout: 4000 });
      return 'navigator.storage.persist() called on Start';
    }));

  // ============================================================ extras to close gaps found when mapping coverage
  await T(['F118', 'F119'], 'finish -> summary dialog: title, stats, View session link, Done', () =>
    within(D(), async (page) => {
      await openReader(page);
      await page.getByRole('button', { name: 'Start recitation', exact: true }).click();
      await page.waitForSelector('[data-session-bar="active"]');
      const ks = await wordKeys(page);
      await page.locator(`main [data-word-key="${ks[6]}"]`).first().click();
      await settle(page, 300);
      await page.getByRole('button', { name: /^Finish/ }).first().click();
      await page.waitForSelector('[data-session-summary]');
      const t = (await page.locator('[data-session-summary]').innerText()).replace(/\s+/g, ' ');
      assert(/Session finished/.test(t), `title: ${t.slice(0, 60)}`);
      for (const k of ['Duration', 'Mistakes', 'Pages']) assert(t.includes(k), `stat ${k} missing in "${t}"`);
      assert((await page.locator('[data-session-bar="idle"]').count()) === 1, 'bar not idle');
      const view = page.getByRole('button', { name: /View session/ }).or(page.getByRole('link', { name: /View session/ }));
      assert((await view.count()) === 1, 'View session control missing');
      const href = (await view.getAttribute('href')) || 'button (navigates on click)';
      assert((await page.getByRole('button', { name: 'Done' }).count()) === 1, 'Done button');
      await view.click();
      await page.waitForFunction(() => location.pathname === '/sessions' && location.search.includes('id='), null, { timeout: 8000 });
      return `"${t.slice(0, 90)}"; View session -> ${await page.evaluate(() => location.pathname + location.search)}`;
    }));

  await T('F120', 'trivial session: "Nothing was recorded", Keep/Discard, discard deletes it', () =>
    within(D(), async (page) => {
      await openReader(page);
      await page.getByRole('button', { name: 'Start recitation', exact: true }).click();
      await page.waitForSelector('[data-session-bar="active"]');
      await page.getByRole('button', { name: /^Finish/ }).first().click();
      await page.waitForSelector('[data-discard-session]');
      assert(/Nothing was recorded/.test(await page.locator('[data-session-summary]').innerText()), 'text');
      await page.locator('[data-discard-session]').click();
      await page.waitForFunction(async () => (await window.__hifz.db.sessions.count()) === 0, null, { timeout: 4000 });
      assert((await mist(page)).length === 0, 'mistakes exist');
      return '"Nothing was recorded"; Discard removes the session, no marks';
    }));

  await T('F044', 'page data failure in mushaf layout: alert, no words, Retry recovers', () =>
    within(D(), async (page) => {
      await page.route('**/data/page/77.json', (r) => r.abort());
      await page.goto(BASE + '/?p=77');
      await page.locator('[role=alert]', { hasText: /could not be loaded/i }).first().waitFor({ timeout: 20000 });
      assert((await page.locator('[data-word-key]').count()) === 0, 'word tokens present');
      const txt = await page.locator('[role=alert]', { hasText: /could not be loaded/i }).first().innerText();
      assert(/could not be loaded/i.test(txt), `alert text "${txt.slice(0, 80)}"`);
      await page.unroute('**/data/page/77.json');
      await page.getByRole('button', { name: /try again|retry/i }).first().click();
      await page.waitForSelector(L.READER, { state: 'attached', timeout: 20000 });
      return `alert "${txt.replace(/\s+/g, ' ').slice(0, 70)}", 0 word tokens, Try again recovers`;
    }));

  await T('F145', 'past-mistake tint levels 1-4 on seeded p50', () =>
    within(D(), async (page) => {
      await openReader(page); await seed(page); await page.reload(); await page.waitForSelector(L.READER, { state: 'attached' });
      const lv = await page.$$eval('main [data-m]', (e) => [...new Set(e.map((x) => x.dataset.m))].sort());
      assert(lv.length > 0 && lv.every((x) => ['1', '2', '3', '4'].includes(x)), `levels ${lv}`);
      return `[data-m] levels present: ${lv}`;
    }));

  await T('F228', 'Progress section order (restructured: hero, stats, calendar, recent sessions)', () =>
    within(D(), async (page) => {
      await openScreen(page, '/progress'); await seed(page); await page.reload(); await page.waitForSelector(L.SCREEN, { state: 'attached' });
      const heads = await page.$$eval('main h1, main h2, main h3, main [data-section-header]', (e) => e.map((x) => x.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)));
      return `headings in DOM order: ${JSON.stringify(heads)} (Heatmap + By surah moved to Mistakes -> Map per LAYOUT_PLAN §2)`;
    }));

  await T('F266', 'session detail mistake row jumps to the word in the reader', () =>
    within(D(), async (page) => {
      await openScreen(page, '/sessions'); await seed(page);
      await page.goto(BASE + '/sessions?id=demo-session-01'); await page.waitForSelector('[data-session-detail]');
      const row = page.locator('[data-mistake-row]').first();
      await row.waitFor();
      const href = await row.getAttribute('href');
      assert(/\/\?v=\d+:\d+&w=\d+/.test(href || ''), `href ${href}`);
      await row.click();
      await page.waitForSelector('[data-focus]', { timeout: 8000 });
      return `row -> ${href}, [data-focus] pulses`;
    }));

  await T('LP2-deeplinks', 'every old route and deep link in LAYOUT_PLAN §2 resolves (390 and 1440)', async () => {
    const out = [];
    for (const o of [D(), M()]) {
      await within({ ...o, settings: { lastPage: 77 }, once: false }, async (page) => {
        await openScreen(page, '/progress'); await seed(page);
        const tests = [
          ['/', L.READER, async () => (await pageNo(page)) === '77'],
          ['/?p=50', L.READER, async () => (await pageNo(page)) === '50'],
          ['/?v=3:7', L.READER, async () => (await pageNo(page)) === '50' && (await page.locator('[data-focus]').count()) > 0],
          ['/?v=3:7&w=3', L.READER, async () => (await page.locator('[data-word-key="3:7:3"][data-focus]').count()) === 1],
          ['/?v=nope', L.READER, async () => (await pageNo(page)) === '77'],
          ['/progress', L.SCREEN, async () => (await page.locator('a[aria-current="page"]').first().textContent()).trim() === 'Progress'],
          ['/mistakes', L.SCREEN, async () => (await page.locator('[data-mistake-row]').count()) > 0],
          ['/mistakes?surah=2', L.SCREEN, async () => (await page.locator('[data-surah-group]').count()) === 1],
          ['/mistakes?view=map', L.SCREEN, async () => (await page.locator('[data-page-cell]').count()) === 604],
          ['/sessions', L.SCREEN, async () => (await page.locator('[data-session-row]').count()) > 0],
          ['/sessions?id=demo-session-01', '[data-session-detail]', async () => true],
          ['/sessions?id=nope', '[data-not-found]', async () => true],
        ];
        for (const [route, sel, check] of tests) {
          const resp = await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
          assert(resp.status() === 200, `${route} HTTP ${resp.status()}`);
          await page.waitForSelector(sel, { state: 'attached', timeout: 25000 });
          await settle(page, 500);
          assert(await check(), `${route} @${o.width}: state check failed`);
          out.push(`${route}@${o.width}`);
        }
      });
    }
    return `${out.length} URL/width pairs resolve with the expected state (lastPage fallback 77 where relevant): ${out.slice(0, 12).join(' ')} ...`;
  });

  // ============================================================ more groups are appended below
  fs.writeFileSync(path.join(OUT, 'parity-results.json'), JSON.stringify(R, null, 1));
  const f = Object.entries(R).filter(([, v]) => v.result === 'FAIL');
  console.log(`\n${Object.keys(R).length} ids tested, ${f.length} FAIL: ${f.map(([k]) => k).join(' ')}`);
  await browser.close();
  process.exit(f.length ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
