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
  const [w, vw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  check(w <= vw, `${label}: no horizontal overflow at ${vw}px (scrollWidth ${w})`);
}

/** Every box in `sel` (and the pinned session action) lies inside the viewport horizontally. */
async function noBoxOverflow(page, sel, label) {
  const out = await page.evaluate((sel) => {
    const vw = document.documentElement.clientWidth;
    const els = [...document.querySelectorAll(`${sel}, ${sel} *, [data-recite-again], [data-continue-session]`)];
    return els
      .map((e) => ({ e, r: e.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && (r.right > vw + 0.5 || r.left < -0.5))
      .slice(0, 3)
      .map(({ e, r }) => `${e.tagName.toLowerCase()}${e.getAttribute('data-stat') ? `[data-stat=${e.getAttribute('data-stat')}]` : ''} ${Math.round(r.left)}..${Math.round(r.right)}`);
  }, sel);
  check(out.length === 0, `${label}: nothing runs past the viewport edge${out.length ? ` (${out.join(', ')})` : ''}`);
}

/** GATE4 D1: no element that clips with "…" (text-overflow: ellipsis) holds Arabic, and every Arabic
 *  run in a mistake row shows whole (nothing scrolled out of its box). */
const ARABIC = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;
async function noClippedArabic(page, label) {
  await page.waitForSelector('[data-mistake-row] [lang="ar"]', { timeout: T });
  const r = await page.evaluate((src) => {
    const ar = new RegExp(src);
    const ellipsis = [...document.querySelectorAll('body *')].filter(
      (e) => getComputedStyle(e).textOverflow === 'ellipsis' && ar.test(e.textContent || ''),
    );
    const slips = [...document.querySelectorAll('[data-mistake-row] [lang="ar"]')];
    const clipped = slips.filter(
      (e) =>
        e.clientWidth === 0 ||
        e.scrollWidth > e.clientWidth + 1 ||
        (getComputedStyle(e).overflow !== 'visible' && e.scrollHeight > e.clientHeight + 1),
    );
    return { ellipsis: ellipsis.length, slips: slips.length, clipped: clipped.length, sample: clipped[0]?.textContent?.slice(0, 40) ?? '' };
  }, ARABIC.source);
  check(r.slips > 0 && r.ellipsis === 0, `${label}: no ellipsis box holds Arabic (${r.ellipsis} of ${r.slips} rows)`);
  check(r.clipped === 0, `${label}: every Arabic phrase shows whole (${r.clipped} clipped${r.sample ? `: ${r.sample}` : ''})`);
}

/** [50,51,52,60] -> ["50–52", "60"] (the runs the session detail shows). */
function pageRuns(pages) {
  const out = [];
  for (let i = 0; i < pages.length; ) {
    let j = i;
    while (j + 1 < pages.length && pages[j + 1] === pages[j] + 1) j++;
    out.push(i === j ? String(pages[i]) : `${pages[i]}–${pages[j]}`);
    i = j + 1;
  }
  return out;
}

/** GATE4 D2, D4, D5: every box in `sel` has a width, nothing inside it clips with "…", and its text
 *  fits (scrollWidth <= clientWidth). `min` is how many boxes must match. */
async function notTruncated(page, sel, label, min = 1) {
  const r = await page.evaluate((sel) => {
    const els = [...document.querySelectorAll(sel)];
    const bad = els.filter((e) => {
      const all = [e, ...e.querySelectorAll('*')];
      return (
        e.clientWidth === 0 ||
        all.some((x) => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline') ||
        all.some((x) => getComputedStyle(x).textOverflow === 'ellipsis')
      );
    });
    return { n: els.length, bad: bad.length, sample: bad.slice(0, 3).map((e) => e.textContent.trim().slice(0, 24)) };
  }, sel);
  check(r.n >= min && r.bad === 0, `${label}: ${r.n} labels, none truncated${r.bad ? ` (${r.bad} cut: ${r.sample.join(' | ')})` : ''}`);
}

const activeAttr = (page, attr) => page.evaluate((a) => document.activeElement?.getAttribute(a), attr);
const tipText = (page) => page.locator('[data-cell-tip-bubble]').textContent().catch(() => null);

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

      const calendarDays = await page.locator('[data-calendar] [data-day]').count();
      check(calendarDays > 360, `calendar shows ~53 weeks of days (${calendarDays})`);
      const range = (await page.locator('[data-calendar-range]').textContent()) || '';
      check(/^Last 53 weeks · /.test(range), `calendar range states the weeks shown (${range})`);
      check(
        (await page.locator('[data-calendar]').getAttribute('aria-label') || '').startsWith(range),
        'calendar carries the range as its accessible name',
      );
      check((await page.locator('[data-calendar] [tabindex="0"]').count()) === 1, 'calendar is one tab stop');
      await page.locator('[data-calendar] [tabindex="0"]').focus();
      const todayKey = await activeAttr(page, 'data-day');
      await page.keyboard.press('ArrowLeft');
      const weekBack = await activeAttr(page, 'data-day');
      const dayGap = (new Date(todayKey) - new Date(weekBack)) / 864e5;
      check(dayGap === 7, `calendar: ← moves focus one week back (${todayKey} -> ${weekBack})`);
      const dayTip = await tipText(page);
      check(!!dayTip && dayTip === (await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))), `calendar: keyboard focus shows the day's tip (${dayTip})`);
      await page.keyboard.press('ArrowUp');
      check((await page.locator('[data-calendar] [tabindex="0"]').count()) === 1, 'calendar: still one tab stop after moving');
      check((await page.locator('[data-page-cell]').count()) === 0, 'Progress no longer holds the Quran heatmap (moved to Mistakes → Map)');
      const seeAll = page.locator('a[href="/sessions"]');
      check((await seeAll.count()) === 1, `Recent sessions has exactly one "See all" (${await seeAll.count()})`);
      const recent = await page.locator('[data-recent-session]').count();
      check(recent >= 1 && recent <= 6, `Recent sessions lists up to 5 (+ live) rows (${recent})`);
      check((await page.locator('[data-stat="mistakes"]').getAttribute('href')) === '/mistakes', 'Mistakes stat tile links to the Mistakes tab');

      await page.screenshot({ path: path.join(OUT, 'progress-1440.png'), fullPage: true });
      await seeAll.click();
      await page.waitForURL((u) => u.pathname === '/sessions', { timeout: T }).catch(() => {});
      check(new URL(page.url()).pathname === '/sessions', `See all opens /sessions (${page.url()})`);
      await ctx.close();
    }

    // ---------------------------------------------------------------- Mistakes → Map (desktop)
    {
      const { ctx, page } = await newPage(browser, 1440);
      await seed(page);
      await open(page, '/mistakes?view=map');
      const cells = await page.locator('[data-page-cell]').count();
      check(cells === 604, `Quran heatmap has 604 page cells (${cells})`);
      const c50 = Number(await page.locator('[data-page-cell="50"]').getAttribute('data-count'));
      check(c50 >= 12, `page 50 cell shows the seeded density (${c50})`);
      const markers = await page.$$eval('[data-page-map] > div > span:first-child', (els) => els.map((e) => e.textContent));
      check(markers[0] === 'Juz 1·2' && markers.includes('Juz 29·30'), `40-column map rows carry juz markers (${markers.slice(0, 2).join(', ')} …)`);
      check((await page.locator('[data-quran-map] [data-legend]').count()) === 1, 'map legend has swatches (Fewer … More)');
      const toggle = page.getByRole('button', { name: 'Map', exact: true });
      check((await toggle.getAttribute('aria-pressed')) === 'true', 'Map toggle is pressed on ?view=map');
      check((await page.locator('[data-chip]').count()) === 0, 'map state: the word chips give way to the unit control');
      check((await page.locator('[data-surah-list] [data-surah-row]').count()) > 0, 'By surah list (left pane) has rows');
      // the page grid is one tab stop with roving focus; 604 = 15 rows of 40 and a short row of 4
      check((await page.locator('[data-page-grid] [tabindex="0"]').count()) === 1, 'page map is one tab stop');
      await page.locator('[data-page-grid] [tabindex="0"]').focus();
      await page.keyboard.press('ArrowRight');
      check((await activeAttr(page, 'data-page-cell')) === '2', 'page map: → moves to page 2');
      await page.keyboard.press('ArrowDown');
      check((await activeAttr(page, 'data-page-cell')) === '42', 'page map: ↓ moves one row (page 42)');
      await page.keyboard.press('Control+End');
      check((await activeAttr(page, 'data-page-cell')) === '604', 'page map: Ctrl+End reaches page 604 in the short last row');
      check(/^Page 604 · /.test((await tipText(page)) || ''), `page map: keyboard focus shows the tip (${await tipText(page)})`);
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowRight');
      check((await activeAttr(page, 'data-page-cell')) === '604', 'page map: ↓ and → at page 604 stay put');
      await page.keyboard.press('Home');
      check((await activeAttr(page, 'data-page-cell')) === '601', 'page map: Home goes to the start of the short row (601)');
      await page.keyboard.press('End');
      check((await activeAttr(page, 'data-page-cell')) === '604', 'page map: End stops at the short row\'s last cell (604)');
      await page.keyboard.press('ArrowUp');
      check((await activeAttr(page, 'data-page-cell')) === '564', 'page map: ↑ from 604 lands on 564');
      await page.locator('[data-page-cell="300"]').hover();
      check(/^Page 300 · /.test((await tipText(page)) || ''), `page map: hover shows the tip (${await tipText(page)})`);
      await page.mouse.move(0, 0);

      await page.locator('[aria-label="Heatmap unit"] [data-option="juz"]').click();
      check((await page.locator('[data-juz-cell]').count()) === 30, 'Heatmap unit Juz shows 30 juz cells');
      await page.locator('[data-juz-cell="5"]').hover();
      check(/^Juz 5 · /.test((await tipText(page)) || ''), `juz view: hover shows the tip (${await tipText(page)})`);
      await page.mouse.move(0, 0);
      await page.locator('[aria-label="Heatmap unit"] [data-option="surahs"]').click();
      check((await page.locator('[data-surah-cell]').count()) === 114, 'Heatmap unit Surahs shows 114 surah cells');
      await page.locator('[data-surah-cell="1"]').focus();
      await page.keyboard.press('Tab');
      check((await activeAttr(page, 'data-surah-cell')) === '2', 'surah view: Tab walks the surah tiles');
      check(/^2 · /.test((await tipText(page)) || ''), `surah view: keyboard focus shows the tip (${await tipText(page)})`);
      await page.locator('[aria-label="Heatmap unit"] [data-option="pages"]').click();
      await toggle.hover();
      const tip = await page
        .waitForSelector('[data-tip][data-state]', { timeout: 3000 })
        .then((e) => e.textContent())
        .catch(() => null);
      check(tip === 'Map', `Map toggle shows a "Map" tooltip on desktop hover (${tip})`);
      await page.screenshot({ path: path.join(OUT, 'mistakes-map-1440.png'), fullPage: true });

      await toggle.click();
      await page.waitForURL((u) => u.pathname === '/mistakes' && !u.searchParams.has('view'), { timeout: T }).catch(() => {});
      check((await page.getByRole('button', { name: 'Map', exact: true }).getAttribute('aria-pressed')) === 'false', 'pressing Map again returns to Words');
      await page.goBack();
      await page.waitForURL((u) => u.searchParams.get('view') === 'map', { timeout: T }).catch(() => {});
      check(new URL(page.url()).searchParams.get('view') === 'map', 'browser back returns to the Map view');
      await page.locator('[data-page-cell="50"]').click();
      await page.waitForURL((u) => u.pathname === '/' && u.search === '?p=50', { timeout: T }).catch(() => {});
      check(new URL(page.url()).search === '?p=50', `clicking cell 50 navigates to /?p=50 (${page.url()})`);

      // F008 / F011: ?surah=N filters the Words view; a left-pane row filters in place.
      await open(page, '/mistakes?surah=2');
      const groupsS = await page.$$eval('[data-surah-group]', (els) => els.map((e) => e.getAttribute('data-surah-group')));
      check(groupsS.length === 1 && groupsS[0] === '2', `?surah=2 shows only Al-Baqarah (${groupsS.join(',')})`);
      await open(page, '/mistakes?surah=500');
      check((await page.locator('[data-surah-group]').count()) > 1, '?surah=500 is ignored (all surahs)');
      const row = page.locator('[data-surah-row][data-count]:not([data-count="0"])').nth(1);
      const rowSurah = await row.getAttribute('data-surah-row');
      await row.click();
      await page.waitForURL((u) => u.searchParams.get('surah') === rowSurah, { timeout: T }).catch(() => {});
      await page.waitForTimeout(300);
      const groupsR = await page.$$eval('[data-surah-group]', (els) => els.map((e) => e.getAttribute('data-surah-group')));
      check(groupsR.length === 1 && groupsR[0] === rowSurah, `left-pane surah ${rowSurah} filters the list in place (${groupsR.join(',')})`);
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
      check((await page.locator('[data-session-list]').count()) === 1, 'desktop ?id: list pane beside the detail');
      check((await page.locator('[data-delete-session]').count()) === 0, 'Delete is tucked in the ⋯ menu');
      await page.locator('[data-session-menu]').click();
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
      const stuck = await page.evaluate(() => getComputedStyle(document.body).pointerEvents);
      check(stuck !== 'none', `after the dialog closes the page takes pointer input again (${stuck})`);
      await open(page, '/sessions');
      check((await page.locator('[data-session-detail]').count()) === 0, '/sessions without ?id shows the list alone (no empty detail pane)');

      // checked
      target = await pick();
      before = await counts();
      await open(page, `/sessions?id=${encodeURIComponent(target.id)}`);
      await page.locator('[data-session-menu]').click();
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

    // ---------------------------------------------------------------- session detail fits 390 and 340
    // demo-session-01 has the longest Pages value ("2, 9, 25–26, 35, …"), which used to push its tile
    // and the page past the right edge.
    for (const width of [390, 340]) {
      const { ctx, page } = await newPage(browser, width);
      await seed(page);
      for (const id of ['demo-session-01', 'demo-session-45']) {
        await open(page, `/sessions?id=${id}`);
        await noOverflow(page, `${width}: ${id}`);
        await noBoxOverflow(page, '[data-session-detail]', `${width}: session detail ${id}`);
      }
      await ctx.close();
    }

    // ---------------------------------------------------------------- GATE4 D1-D5: nothing truncated
    // Quran text is never cut with "…" (D1); the juz markers (D2), surah names (D3), session dates
    // (D4) and the session's pages (D5) show in full, with the page list as visible text.
    for (const width of [390, 1440]) {
      const { ctx, page } = await newPage(browser, width);
      await seed(page);
      await open(page, '/mistakes');
      await noClippedArabic(page, `${width}: /mistakes`);
      if (width === 1440) {
        await page.locator('[data-surah-breakdown="pane"] button', { hasText: /Show all/ }).click().catch(() => {});
        await notTruncated(page, '[data-surah-breakdown="pane"] [data-surah-row] > span:nth-child(2)', '1440: surah pane names (D3)', 100);
      }
      for (const id of ['demo-session-01', 'demo-session-45']) {
        await open(page, `/sessions?id=${id}`);
        await noClippedArabic(page, `${width}: session detail ${id}`);
        await notTruncated(page, '[data-session-detail] [data-stat]', `${width}: session detail ${id} stat tiles (D5)`, 4);
        check((await page.locator('[data-session-detail] [data-stat] [title]').count()) === 0, `${width}: ${id} stat values do not hide behind a tooltip`);
        const pages = await page.evaluate(async (id) => (await window.__hifz.db.sessions.get(id)).pages, id);
        const shown = await page.locator('[data-session-pages]').innerText().catch(() => '');
        const tokens = new Set(shown.split(/[^\d–]+/).filter(Boolean));
        const covered = pageRuns(pages).every((t) => tokens.has(t));
        check(pages.length > 0 && covered,`${width}: ${id} lists all ${pages.length} pages as visible text (${shown.replace(/\s+/g, ' ').slice(0, 60)})`);
      }
      // D4: every date on the list (and in the compact pane beside a detail) shows whole
      await open(page, '/sessions');
      await notTruncated(page, '[data-session-row] > span:first-child, [data-session-row] > span:nth-child(2)', `${width}: /sessions dates and titles (D4)`, 20);
      if (width === 1440) {
        await open(page, '/sessions?id=demo-session-45');
        await notTruncated(page, '[data-session-row] > span:first-child, [data-session-row] > span:nth-child(2)', '1440: compact list pane dates and titles (D4)', 20);
      }
      await open(page, '/progress');
      await notTruncated(page, '[data-recent-session] > span:first-child, [data-recent-session] > span:nth-child(2)', `${width}: recent session dates and titles`, 1);
      // D2: the juz marker column fits its labels (one juz per row at 390, two at 768 and 1440)
      await open(page, '/mistakes?view=map');
      await notTruncated(page, '[data-page-map] > div > span:first-child', `${width}: map juz markers (D2)`, 16);
      if (width === 390) {
        await page.setViewportSize({ width: 768, height: 1024 });
        await open(page, '/mistakes?view=map');
        await notTruncated(page, '[data-page-map] > div > span:first-child', '768: map juz markers (D2)', 16);
        await notTruncated(page, '[data-surah-breakdown="card"] [data-surah-row] > span:nth-child(2)', '768: By surah names', 1);
        await page.setViewportSize({ width: 390, height: 844 });
        await open(page, '/mistakes?view=map');
        await notTruncated(page, '[data-surah-breakdown="card"] [data-surah-row] > span:nth-child(2)', '390: By surah names', 1);
      }
      await ctx.close();
    }

    // ---------------------------------------------------------------- Phase 5 polish
    // One title edge for every tab (TabColumn): x = 16 at 390, 32 at 768 and 1024, 240 at 1440, with
    // and without the split panes. Session rows keep one title column (fixed date and count columns),
    // the calendar fills its card, and the rows after the last juz start read as its continuation.
    for (const width of [390, 768, 1024, 1440]) {
      const { ctx, page } = await newPage(browser, width);
      await seed(page);
      const want = { 390: 16, 768: 32, 1024: 32, 1440: 240 }[width];
      const titleX = () =>
        page.evaluate(() => {
          const h = document.querySelector('[data-tab-column] h1, [data-tab-column] [data-editable-title]');
          return h ? Math.round(h.getBoundingClientRect().left) : null;
        });
      for (const route of ['/progress', '/mistakes', '/mistakes?view=map', '/sessions', '/sessions?id=demo-session-45']) {
        await open(page, route);
        const x = await titleX();
        // the session detail beside the list pane has its own column; its title sits on that column
        if (route.includes('?id') && width >= 1024) {
          const paneX = await page.evaluate(() => Math.round(document.querySelector('[data-session-list]')?.getBoundingClientRect().left ?? -1));
          check(paneX === want, `${width}: ${route} list pane on the title edge (x ${paneX}, want ${want})`);
        } else check(x === want, `${width}: ${route} large title at x ${x} (want ${want})`);
      }
      await open(page, '/sessions');
      const cols = await page.$$eval('[data-session-row]', (els) => [...new Set(els.map((e) => { const r = e.children[1].getBoundingClientRect(); return `${Math.round(r.left)}-${Math.round(r.right)}`; }))]);
      check(cols.length === 1, `${width}: every session row has the same title column (${cols.join(', ')})`);
      const free = await page.$$eval('[data-session-row]', (els) => els.filter((e) => e.children[1].textContent.trim() === 'Free recitation').map((e) => Math.round(e.children[1].getBoundingClientRect().height)));
      check(free.length > 0 && Math.max(...free) <= 24, `${width}: "Free recitation" sits on one line in every row (heights ${[...new Set(free)].join(', ')})`);
      await open(page, '/progress');
      const recent = await page.$$eval('[data-recent-session]', (els) => [...new Set(els.map((e) => { const r = e.children[1].getBoundingClientRect(); return `${Math.round(r.left)}-${Math.round(r.right)}`; }))]);
      check(recent.length === 1, `${width}: every recent session row has the same title column (${recent.join(', ')})`);
      const fill = await page.evaluate(() => {
        const card = document.querySelector('[data-recitation-card]').getBoundingClientRect();
        const grid = document.querySelector('[data-calendar]').getBoundingClientRect();
        return Math.round(card.right - 16 - grid.right);
      });
      check(Math.abs(fill) <= 1, `${width}: the calendar fills its card (${fill} px short)`);
      await open(page, '/mistakes?view=map');
      const rows = await page.$$eval('[data-page-map] > div > span:first-child', (els) => els.map((e) => (e.querySelector('[data-map-continued]') ? 'cont' : e.textContent)));
      check(rows.every((m) => m !== '') && rows[rows.length - 1] === 'cont', `${width}: no unlabelled map row; the last row continues the one above (${rows.slice(-2).join(', ')})`);
      await ctx.close();
    }

    // FINAL_GATE 2: with a session live, the "In progress" row keeps the same title column as the rest
    // (its dot sits in the date column) and "Free recitation" stays on one line, at 390 and at 320.
    for (const width of [390, 320]) {
      const { ctx, page } = await newPage(browser, width);
      await seed(page);
      await page.evaluate(() => window.__hifz.actions.startSession({}));
      for (const [route, sel] of [['/progress', '[data-recent-session]'], ['/sessions', '[data-session-row]']]) {
        await open(page, route);
        await page.waitForSelector(`${sel}[data-live]`);
        const got = await page.$$eval(sel, (els) => els.map((e) => { const r = e.children[1].getBoundingClientRect(); return { col: `${Math.round(r.left)}-${Math.round(r.right)}`, free: e.children[1].textContent.trim() === 'Free recitation', h: Math.round(r.height), dot: !!e.children[1].querySelector('[data-live-dot], .rounded-full') }; }));
        const cols = [...new Set(got.map((g) => g.col))];
        check(cols.length === 1, `${width}: ${route} live row shares the title column (${cols.join(', ')})`);
        check(got.every((g) => !g.dot), `${width}: ${route} no live dot inside a title column`);
        const hs = got.filter((g) => g.free).map((g) => g.h);
        check(hs.length > 0 && Math.max(...hs) <= 24, `${width}: ${route} "Free recitation" on one line (heights ${[...new Set(hs)].join(', ')})`);
      }
      await open(page, '/mistakes');
      await page.waitForSelector('a[data-mistake-row] .font-uthmani');
      const slips = await page.$$eval('a[data-mistake-row] .font-uthmani', (els) => els.map((e) => { const r = e.getBoundingClientRect(); return { w: Math.round(r.width), right: Math.round(r.right) }; }));
      check(slips.length > 0 && new Set(slips.map((x) => x.right)).size === 1 && Math.min(...slips.map((x) => x.w)) >= 130, `${width}: mistake Arabic boxes share a right edge and are at least 130 px wide (min ${Math.min(...slips.map((x) => x.w))})`);
      await ctx.close();
    }

    // ---------------------------------------------------------------- 390px overflow + screenshots
    {
      const { ctx, page } = await newPage(browser, 390);
      await seed(page);
      for (const route of ['/progress', '/mistakes', '/mistakes?view=map', '/sessions', '/sessions?id=demo-session-45']) {
        await open(page, route);
        await noOverflow(page, route);
        if (route === '/progress') {
          const r = (await page.locator('[data-calendar-range]').textContent()) || '';
          check(/^Last 20 weeks · /.test(r), `390: calendar shows 20 weeks and says so (${r})`);
        }
        if (route === '/mistakes?view=map') {
          const m = await page.$$eval('[data-page-map] > div > span:first-child', (els) => els.map((e) => e.textContent));
          check(m.length === 31 && m[0] === 'Juz 1' && m[2] === 'Juz 3' && m[29] === 'Juz 30', `390: one juz per 20-cell row (${m.length} rows)`);
          check((await page.locator('[data-surah-list]').count()) === 1, '390: By surah card under the map');
        }
        if (route === '/mistakes') {
          const y = await page.locator('[data-surah-group]').first().evaluate((e) => e.getBoundingClientRect().top);
          check(y <= 230, `390: first group header lands near the top (y ${Math.round(y)})`);
        }
        if (route.startsWith('/sessions?id')) {
          await noBoxOverflow(page, '[data-session-detail]', '390: session detail');
          check((await page.locator('[data-session-list]').count()) === 0, '390: ?id is a pushed full screen');
          check((await page.locator('[data-session-label]').count()) === 1, '390: the session label is the editable title');
        }
        await page.screenshot({ path: path.join(OUT, `${route.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '')}-390.png`), fullPage: true });
      }
      await page.evaluate(() => window.__hifz.clearAll());
      for (const route of ['/progress', '/mistakes', '/sessions']) {
        await open(page, route);
        check((await page.locator('[data-empty]').count()) === 1, `${route}: quiet empty state without data`);
        const start = page.locator('[data-empty] a[href="/"]');
        check((await start.count()) === 1 && (await start.textContent()) === 'Start recitation', `${route}: empty state offers Start recitation`);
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
