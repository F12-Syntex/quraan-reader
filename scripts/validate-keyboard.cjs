#!/usr/bin/env node
/**
 * KEYBOARD audit (verify only): Tab reach, focus visibility on every stop, Escape closes + returns focus,
 * focus containment in modals, palette shortcuts. Writes redesign-screens/validation/a11y-keyboard.json
 *   node scripts/validate-keyboard.cjs [--base http://localhost:4173]
 */
const L = require('./validate-lib.cjs');
const { chromium, BASE, OUT, newCtx, openReader, openScreen, seed, settle, assert, fs, path } = L;
const rows = [];
const rec = (area, name, pass, detail) => { rows.push({ area, name, pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'} [${area}] ${name} :: ${detail || ''}`); };
const desc = (p) => p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return 'BODY'; return (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 28); });
const ring = (p) => p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const c = getComputedStyle(e); const rg = (n) => { const k = getComputedStyle(n); return (k.boxShadow && k.boxShadow !== 'none') || (k.outlineStyle !== 'none' && parseFloat(k.outlineWidth) > 0); }; const sh = rg(e) || [...e.querySelectorAll('*')].some(rg); const ol = false; const ae = e.matches(':focus-visible'); const r = e.getBoundingClientRect(); return { ring: sh || ol, fv: ae, vis: r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth }; });

async function tabWalk(page, max, stopWhen) {
  const seq = [];
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab');
    const d = await desc(page);
    const r = await ring(page);
    seq.push({ d, r });
    if (stopWhen && stopWhen(d, i)) break;
  }
  return seq;
}

(async () => {
  const browser = await chromium.launch();
  // ---------- Tab reach + focus visibility per screen
  for (const [w, touch] of [[1440, false], [390, true]]) {
    const screens = [
      ['reader', '/?p=50', { }, ['Read', 'Progress', 'Mistakes', 'Reading settings', 'Next page', 'Previous page', 'Start recitation', 'Start a recitation', 'Juz 3'], 'reader'],
      ['reader-verses', '/?p=50', { layout: 'verses' }, ['Read', 'Progress', 'Mistakes', 'Reading settings', 'Start recitation', '3:'], 'reader'],
      ['progress', '/progress', {}, ['Read', 'Progress', 'Mistakes', 'Settings', 'See all'], 'screen'],
      ['mistakes', '/mistakes', {}, ['Read', 'Progress', 'Mistakes', 'Settings', 'All', 'Map'], 'screen'],
      ['sessions', '/sessions', {}, ['Read', 'Progress', 'Mistakes', 'Settings'], 'screen'],
    ];
    for (const [name, route, settings, must, kind] of screens) {
      const c = await newCtx(browser, { width: w, touch, settings });
      try {
        if (kind === 'reader') { await openReader(c.page, route); } else { await openScreen(c.page, route); await seed(c.page); await c.page.reload(); await c.page.waitForSelector(L.SCREEN, { state: 'attached' }); }
        await settle(c.page, 500);
        const reached = {};
        const seq = await tabWalk(c.page, 480, (d, i) => { for (const m of must) if (!(m in reached) && d.includes(m)) reached[m] = i + 1; return must.every((m) => m in reached); });
        const names = seq.map((s) => s.d);
        const missing = must.filter((m) => !(m in reached));
        const costly = Object.entries(reached).filter(([, n]) => n > 40).map(([m, n]) => `${m}=${n}`);
        // at the narrow widths some controls are icon-only; tolerate by aria-label matching
        const badRing = seq.filter((s) => s.r && (!s.r.ring || !s.r.fv)).map((s) => s.d);
        const offscreen = seq.filter((s) => s.r && !s.r.vis).map((s) => s.d);
        const body = seq.filter((s) => s.d === 'BODY').length;
        rec('tab-order', `${name} @${w}`, missing.length === 0 && badRing.length === 0, `${seq.length} stops walked; Tab presses to reach each primary action: ${JSON.stringify(reached)}${costly.length ? ' | MORE THAN 40 TABS: ' + costly.join(', ') : ''}; first stops: ${names.slice(0, 10).join(' > ')}${missing.length ? ' | NOT REACHED: ' + missing.join(', ') : ''}${badRing.length ? ' | NO RING: ' + badRing.join(', ') : ''}${offscreen.length ? ' | offscreen stops (scroll into view?): ' + [...new Set(offscreen)].slice(0, 4).join(', ') : ''}${body ? ` | tab wrapped to BODY ${body}x` : ''}`);
      } catch (e) { rec('tab-order', `${name} @${w}`, false, e.message.split('\n')[0]); }
      await c.context.close();
    }
  }

  // ---------- Escape closes and returns focus (opened from the keyboard)
  for (const [w, touch] of [[1440, false], [390, true]]) {
    const cases = [
      ['settings sheet (Aa)', {}, 'reader', async (p) => { const t = p.getByRole('button', { name: 'Reading settings' }); await t.focus(); await p.keyboard.press('Enter'); await p.waitForSelector('[data-settings-sheet]'); return t; }, '[data-settings-sheet]'],
      ['start sheet (chevron)', {}, 'reader', async (p) => { const t = p.getByRole('button', { name: 'Start a recitation of a surah, pages or juz' }); await t.focus(); await p.keyboard.press('Enter'); await p.waitForSelector('[data-start-session-dialog]'); return t; }, '[data-start-session-dialog]'],
      ['palette (title button)', {}, 'reader', async (p) => { const t = p.locator('[data-header-title]'); await t.focus(); await p.keyboard.press('Enter'); await p.waitForSelector('[data-jump-palette]'); return t; }, '[data-jump-palette]'],
      ['ayah sheet (verse key)', { layout: 'verses' }, 'reader', async (p) => { const t = p.locator('[data-verse-key-button]').first(); await t.focus(); await p.keyboard.press('Enter'); await p.waitForSelector('[data-ayah-sheet]'); return t; }, '[data-ayah-sheet]'],
      ['word popover (word, Enter)', {}, 'reader', async (p) => { const k = (await p.$$eval('main [data-word-key]:not([data-end])', (e) => e.map((x) => x.dataset.wordKey)))[6]; const t = p.locator(`main [data-word-key="${k}"]`).first(); await t.focus(); await p.keyboard.press('Enter'); await p.waitForSelector('[data-word-popover]'); return t; }, '[data-word-popover]'],
      ['live marks card', {}, 'reader', async (p) => { await p.getByRole('button', { name: 'Start recitation', exact: true }).click(); await p.waitForSelector('[data-session-bar="active"]'); const k = (await p.$$eval('main [data-word-key]:not([data-end])', (e) => e.map((x) => x.dataset.wordKey)))[6]; await p.locator(`main [data-word-key="${k}"]`).first().click(); const t = p.locator('[data-session-toggle]'); await t.focus(); await p.keyboard.press('Enter'); await p.waitForSelector('[data-live-panel]'); return t; }, '[data-live-panel]'],
      ['filter popover (Mistakes)', {}, 'mistakes', async (p) => { const t = p.locator('[data-filter-circle]'); await t.focus(); await p.keyboard.press('Enter'); await p.waitForSelector('[role=menu], [role=dialog]'); return t; }, '[role=menu], [role=dialog]'],
      ['settings sheet (Progress)', {}, 'progress', async (p) => { const t = p.locator('[data-settings-trigger]').first(); await t.focus(); await p.keyboard.press('Enter'); await p.waitForSelector('[data-settings-sheet]'); return t; }, '[data-settings-sheet]'],
      ['delete dialog (session menu)', {}, 'detail', async (p) => { const t = p.locator('[data-session-menu]').first(); await t.focus(); await p.keyboard.press('Enter'); await settle(p, 300); await p.getByText('Delete', { exact: false }).last().click(); await p.waitForSelector('[data-delete-dialog], [data-confirm-dialog]'); return t; }, '[data-delete-dialog], [data-confirm-dialog]'],
    ];
    for (const [name, settings, kind, open, sel] of cases) {
      const c = await newCtx(browser, { width: w, touch, settings });
      try {
        const p = c.page;
        if (kind === 'reader') await openReader(p);
        else if (kind === 'detail') { await openScreen(p, '/sessions'); await seed(p); await p.goto(BASE + '/sessions?id=demo-session-01'); await p.waitForSelector('[data-session-detail]'); }
        else { await openScreen(p, '/' + kind); await seed(p); await p.reload(); await p.waitForSelector(L.SCREEN, { state: 'attached' }); }
        await settle(p, 400);
        const trig = await open(p);
        await settle(p, 700);
        // focus containment: Tab 25 times, focus must stay inside the open surface (modal ones)
        const inside = await p.evaluate(async (sel) => { const root = document.querySelector(sel.split(',')[0]) || document.querySelector(sel.split(',')[1]); return (!!root && root.contains(document.activeElement)) || !!document.activeElement.closest('[role=dialog],[role=menu],[data-vaul-drawer],[cmdk-root]') ; }, sel);
        const escapes = [];
        for (let i = 0; i < (name.startsWith('word popover') ? 0 : 25); i++) { await p.keyboard.press('Tab'); const inn = await p.evaluate((sel) => { const roots = sel.split(',').map((s) => document.querySelector(s.trim())).filter(Boolean); return roots.some((r) => r.contains(document.activeElement)) || !!document.activeElement.closest('[role=dialog],[role=menu],[data-vaul-drawer],[data-radix-popper-content-wrapper]'); }, sel); if (!inn) { escapes.push(await desc(p)); break; } }
        await p.keyboard.press('Escape');
        await p.waitForSelector(sel.split(',')[0], { state: 'detached', timeout: 4000 }).catch(() => {});
        await settle(p, 500);
        const open2 = await p.locator(sel.split(',')[0]).count();
        const where = await p.evaluate(() => { const e = document.activeElement; return e === document.body ? 'BODY' : (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 24); });
        const same = await trig.evaluate((el) => el === document.activeElement).catch(() => false);
        // word popover "does not steal focus" and the palette/ayah Esc paths are judged on closed + not lost on BODY
        rec('escape', `${name} @${w}`, open2 === 0 && same, `${open2 === 0 ? 'closed' : 'STILL OPEN'}; focus after Esc: ${where}${same ? ' (opener)' : ' (NOT the opener)'}; focus entered sheet: ${inside}${escapes.length ? '; Tab escaped to ' + escapes[0] : '; Tab stayed inside'}`);
      } catch (e) { rec('escape', `${name} @${w}`, false, e.message.split('\n')[0]); }
      await c.context.close();
    }
  }

  // ---------- summary dialog + trivial discard: closes via buttons; Esc
  for (const [w, touch] of [[1440, false], [390, true]]) {
    const c = await newCtx(browser, { width: w, touch });
    try {
      const p = c.page; await openReader(p);
      await p.getByRole('button', { name: 'Start recitation', exact: true }).click(); await p.waitForSelector('[data-session-bar="active"]');
      const k = (await p.$$eval('main [data-word-key]:not([data-end])', (e) => e.map((x) => x.dataset.wordKey)))[6];
      await p.locator(`main [data-word-key="${k}"]`).first().click(); await settle(p, 300);
      const fin = p.getByRole('button', { name: /^Finish/ }).first(); await fin.focus(); await p.keyboard.press('Enter');
      await p.waitForSelector('[data-session-summary]'); await settle(p, 600);
      const inFocus = await p.evaluate(() => !!document.querySelector('[data-session-summary]')?.contains(document.activeElement) || !!document.activeElement.closest('[role=dialog]'));
      await p.keyboard.press('Escape'); await p.waitForSelector('[data-session-summary]', { state: 'detached', timeout: 4000 }).catch(() => {}); await settle(p, 500);
      const closed = (await p.locator('[data-session-summary]').count()) === 0;
      const where = await desc(p);
      rec('escape', `session summary @${w}`, closed && where !== 'BODY', `${closed ? 'closed' : 'STILL OPEN'}; focus entered dialog ${inFocus}; focus after Esc: ${where}`);
    } catch (e) { rec('escape', `session summary @${w}`, false, e.message.split('\n')[0]); }
    await c.context.close();
  }

  // ---------- palette shortcuts
  for (const [w, touch] of [[1440, false], [390, true]]) {
    for (const [name, key, route] of [['Control+K', 'Control+k', '/?p=50'], ['Meta+K (Cmd+K)', 'Meta+k', '/?p=50'], ['"/"', '/', '/?p=50'], ['Control+K on /progress', 'Control+k', '/progress'], ['"/" on /mistakes', '/', '/mistakes']]) {
      const c = await newCtx(browser, { width: w, touch });
      try {
        const p = c.page;
        if (route.startsWith('/?')) await openReader(p, route); else { await openScreen(p, route); }
        await settle(p, 400);
        await p.keyboard.press(key);
        await p.waitForSelector('[data-jump-palette]', { timeout: 3000 });
        const focused = await p.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'Jump to');
        await p.keyboard.press('Escape'); await p.waitForSelector('[data-jump-palette]', { state: 'detached', timeout: 3000 });
        rec('palette-shortcuts', `${name} @${w} ${route}`, focused, `opens; input focused ${focused}; Esc closes`);
      } catch (e) { rec('palette-shortcuts', `${name} @${w} ${route}`, false, e.message.split('\n')[0]); }
      await c.context.close();
    }
  }
  fs.writeFileSync(path.join(OUT, 'a11y-keyboard.json'), JSON.stringify(rows, null, 1));
  console.log(`\nkeyboard: ${rows.length} checks, ${rows.filter((r) => !r.pass).length} FAIL`);
  await browser.close();
})();
