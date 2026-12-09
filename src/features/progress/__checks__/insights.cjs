/* T10 acceptance check: Progress, Mistakes and Sessions screens with seeded data.
 *
 *   node src/features/progress/__checks__/insights.cjs [--base http://localhost:3104] [--out .screenshots/insights]
 *
 * Needs a running server (next dev or the static preview). Exits 1 on any failed assertion,
 * pageerror or console.error.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const arg = (name, dflt) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : dflt;
};
const BASE = arg('--base', 'http://localhost:3000').replace(/\/$/, '');
const OUT = path.resolve(arg('--out', '.screenshots/insights'));
const READY = '[data-screen-ready="true"]';
const T = 20000;

const failures = [];
const errors = [];
function check(cond, msg) {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${msg}`);
  if (!cond) failures.push(msg);
}

async function newPage(browser, width) {
  const ctx = await browser.newContext({ viewport: { width, height: width <= 390 ? 844 : 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
  });
  return { ctx, page };
}

async function seed(page) {
  await page.goto(`${BASE}/progress`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.__hifz, null, { timeout: T });
  await page.evaluate(() => window.__hifz.seedDemo());
}

async function open(page, route) {
  await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector(READY, { timeout: T, state: 'attached' });
}

async function noOverflow(page, label) {
  const w = await page.evaluate(() => document.documentElement.scrollWidth);
  check(w <= 390, `${label}: no horizontal overflow at 390px (scrollWidth ${w})`);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  try {
    // ---------------------------------------------------------------- Progress (desktop)
    {
      const { ctx, page } = await newPage(browser, 1440);
      await seed(page);
      await open(page, '/progress');

      const shown = await page.evaluate(() =>
        Object.fromEntries([...document.querySelectorAll('[data-stat]')].map((e) => [e.dataset.stat, Number(e.dataset.value)])),
      );
      const expected = await page.evaluate(async () => {
        const h = window.__hifz;
        const [sessions, events] = await Promise.all([h.db.sessions.toArray(), h.db.mistakes.toArray()]);
        const now = Date.now();
        const d = new Date(now);
        const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const days = h.derive.dailyActivity(sessions, events, now);
        return h.derive.totals(days, h.derive.aggregateByWord(events, now), today);
      });
      for (const k of ['sessions', 'activeDays', 'current', 'longest', 'mistakes']) {
        check(shown[k] === expected[k], `stats row ${k} = ${shown[k]} (recomputed ${expected[k]})`);
      }

      const cells = await page.locator('[data-page-cell]').count();
      check(cells === 604, `Quran heatmap has 604 page cells (${cells})`);
      const c50 = Number(await page.locator('[data-page-cell="50"]').getAttribute('data-count'));
      check(c50 >= 12, `page 50 cell shows the seeded density (${c50})`);
      const calendarDays = await page.locator('[data-calendar] [data-day]').count();
      check(calendarDays > 360, `calendar shows ~53 weeks of days (${calendarDays})`);

      await page.screenshot({ path: path.join(OUT, 'progress-1440.png'), fullPage: true });
      await page.locator('[data-page-cell="50"]').click();
      await page.waitForURL((u) => u.pathname === '/' && u.search === '?p=50', { timeout: T }).catch(() => {});
      check(new URL(page.url()).search === '?p=50', `clicking cell 50 navigates to /?p=50 (${page.url()})`);
      await ctx.close();
    }

    // ---------------------------------------------------------------- Mistakes (desktop)
    {
      const { ctx, page } = await newPage(browser, 1440);
      await seed(page);
      await open(page, '/mistakes');
      const rows = await page.locator('[data-mistake-row]').count();
      check(rows > 0, `mistakes list has rows (${rows})`);

      await page.locator('[data-chip="recurring"]').click();
      await page.waitForTimeout(300);
      const counts = await page.$$eval('[data-mistake-row]', (els) => els.map((e) => Number(e.dataset.count)));
      check(counts.length > 0 && counts.every((c) => c >= 2), `Recurring shows only count >= 2 (${counts.length} rows, min ${Math.min(...counts)})`);
      const expectedRecurring = await page.evaluate(async () => {
        const evs = await window.__hifz.db.mistakes.toArray();
        const m = new Map();
        for (const e of evs) m.set(e.wordKey, (m.get(e.wordKey) || 0) + 1);
        return [...m.values()].filter((n) => n >= 2).length;
      });
      check(counts.length === expectedRecurring, `Recurring shows every recurring word (${counts.length} / ${expectedRecurring})`);

      await page.locator('[data-chip="all"]').click();
      await page.waitForTimeout(300);
      const first = page.locator('[data-mistake-row]').first();
      const href = await first.getAttribute('href');
      await first.click();
      await page.waitForURL((u) => u.pathname === '/' && u.searchParams.has('v') && u.searchParams.has('w'), { timeout: T }).catch(() => {});
      const url = new URL(page.url());
      check(/^\/\?v=\d+:\d+&w=\d+$/.test(url.pathname + url.search), `first row lands on /?v=…&w=… (${url.pathname + url.search}, href ${href})`);
      const focused = await page
        .waitForSelector('[data-focus]', { timeout: 6000, state: 'attached' })
        .then(() => true)
        .catch(() => false);
      check(focused, 'reader shows a [data-focus] element for the word');
      await ctx.close();
    }

    // ---------------------------------------------------------------- Delete session, both ways
    {
      const { ctx, page } = await newPage(browser, 1440);
      await seed(page);
      const counts = () =>
        page.evaluate(async () => ({ sessions: await window.__hifz.db.sessions.count(), mistakes: await window.__hifz.db.mistakes.count() }));
      const pick = () =>
        page.evaluate(async () => {
          const all = await window.__hifz.db.sessions.toArray();
          for (const s of all) {
            const n = await window.__hifz.db.mistakes.where('sessionId').equals(s.id).count();
            if (n > 0) return { id: s.id, n };
          }
          return null;
        });

      // unchecked (default)
      let target = await pick();
      let before = await counts();
      await open(page, `/sessions?id=${encodeURIComponent(target.id)}`);
      await page.locator('[data-delete-session]').click();
      const box = page.locator('[data-delete-mistakes-box]');
      await box.waitFor({ timeout: T });
      check((await box.getAttribute('data-state')) === 'unchecked', 'delete dialog: "Also delete" box is unchecked by default');
      await page.screenshot({ path: path.join(OUT, 'delete-dialog-1440.png') });
      await page.locator('[data-confirm-delete]').click();
      await page.waitForURL((u) => u.pathname === '/sessions' && !u.searchParams.has('id'), { timeout: T }).catch(() => {});
      check(!new URL(page.url()).searchParams.has('id'), 'after delete, back on the session list');
      let after = await counts();
      const gone = await page.evaluate(async (id) => !(await window.__hifz.db.sessions.get(id)), target.id);
      check(gone && after.sessions === before.sessions - 1, `unchecked: session deleted (${before.sessions} -> ${after.sessions})`);
      check(after.mistakes === before.mistakes, `unchecked: mistake count unchanged (${before.mistakes} -> ${after.mistakes})`);
      const orphaned = await page.evaluate(
        async (id) => (await window.__hifz.db.mistakes.toArray()).filter((e) => e.sessionId === id).length,
        target.id,
      );
      check(orphaned === 0, 'unchecked: no event still points at the deleted session');

      // checked
      target = await pick();
      before = await counts();
      await open(page, `/sessions?id=${encodeURIComponent(target.id)}`);
      await page.locator('[data-delete-session]').click();
      await page.locator('[data-delete-mistakes-box]').click();
      check((await page.locator('[data-delete-mistakes-box]').getAttribute('data-state')) === 'checked', 'checked box toggles on');
      await page.locator('[data-confirm-delete]').click();
      await page.waitForURL((u) => u.pathname === '/sessions' && !u.searchParams.has('id'), { timeout: T }).catch(() => {});
      after = await counts();
      check(after.sessions === before.sessions - 1, `checked: session deleted (${before.sessions} -> ${after.sessions})`);
      check(
        after.mistakes === before.mistakes - target.n,
        `checked: mistakes drop by exactly that session's ${target.n} events (${before.mistakes} -> ${after.mistakes})`,
      );
      await ctx.close();
    }

    // ---------------------------------------------------------------- 390px overflow + screenshots
    {
      const { ctx, page } = await newPage(browser, 390);
      await seed(page);
      for (const route of ['/progress', '/mistakes', '/sessions', '/sessions?id=demo-session-45']) {
        await open(page, route);
        await noOverflow(page, route);
        await page.screenshot({ path: path.join(OUT, `${route.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '')}-390.png`), fullPage: true });
      }
      await page.evaluate(() => window.__hifz.clearAll());
      for (const route of ['/progress', '/mistakes', '/sessions']) {
        await open(page, route);
        check((await page.locator('[data-empty]').count()) === 1, `${route}: quiet empty state without data`);
      }
      await ctx.close();
    }
  } catch (e) {
    failures.push(`exception: ${e.message.split('\n')[0]}`);
    console.log(`FAIL exception: ${e.message}`);
  } finally {
    await browser.close();
  }

  for (const e of errors) console.log(`FAIL ${e}`);
  const bad = failures.length + errors.length;
  console.log(bad ? `\n${bad} problem(s)` : '\nall insights checks passed');
  process.exit(bad ? 1 : 0);
})();
