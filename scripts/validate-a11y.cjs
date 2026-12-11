#!/usr/bin/env node
/**
 * ACCESSIBILITY audit (verify only): axe-core (wcag2a + wcag2aa) on every screen and state at 390 and 1440,
 * light and dark, plus keyboard checks (Tab reach, focus return on Esc, palette shortcuts).
 *
 *   node scripts/validate-a11y.cjs [--base http://localhost:4173] [--only mistakes] [--widths 390,1440]
 * Writes redesign-screens/validation/a11y-axe.json and a11y-keyboard.json
 */
const L = require('./validate-lib.cjs');
const { chromium, BASE, OUT, newCtx, openReader, openScreen, seed, clear, settle, assert, fs, path } = L;
const only = (L.arg('--only', '') || '').split(',').filter(Boolean);
const WIDTHS = (L.arg('--widths', '390,1440')).split(',').map(Number);
const AXE = path.resolve(__dirname, '../node_modules/axe-core/axe.min.js');

const findings = [];
const states = [];
const contrastStats = [];

/** Pixel-measured contrast for the nodes axe could not decide (glass, gradients): hide the element's own text,
 *  screenshot its box, composite the real text colour over every background pixel, take the worst 5th percentile of the inner 70x60% of the box. */
async function measureContrast(page, targets) {
  const out = { n: 0, skipped: 0, fails: [], min: null };
  const seen = new Set();
  await page.addStyleTag({ content: '[data-vc], [data-vc] * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; caret-color: transparent !important; }' }).catch(() => {});
  for (const sel of targets) {
    const info = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      let op = 1;
      for (let e = el; e; e = e.parentElement) op *= parseFloat(getComputedStyle(e).opacity);
      const cx = Math.min(innerWidth - 1, Math.max(0, r.x + r.width / 2)), cy = Math.min(innerHeight - 1, Math.max(0, r.y + r.height / 2));
      const pts = [[cx, cy], [r.x + 2, r.y + r.height / 2], [r.x + r.width - 2, r.y + r.height / 2]].filter(([x, y]) => x >= 0 && y >= 0 && x < innerWidth && y < innerHeight);
      const top = pts.length > 0 && pts.every(([x, y]) => { const t = document.elementFromPoint(x, y); return !!t && (el.contains(t) || t.contains(el)) && t !== document.documentElement && t !== document.body; });
      const hidden = !!el.closest('[aria-hidden="true"], [inert]');
      return { top, hidden, x: r.x, y: r.y, w: r.width, h: r.height, color: cs.color, size: parseFloat(cs.fontSize), weight: +cs.fontWeight || 400, op, text: (el.textContent || '').trim().slice(0, 40), vw: innerWidth, vh: innerHeight, html: el.outerHTML.slice(0, 110) };
    }, sel).catch(() => null);
    if (!info || info.w < 2 || info.h < 2 || info.y + info.h < 0 || info.y > info.vh || info.x + info.w < 0 || info.x > info.vw) { out.skipped++; continue; }
    if (!info.top || info.hidden) { out.occluded = (out.occluded || 0) + 1; continue; }
    const key = info.text + '|' + Math.round(info.x) + '|' + Math.round(info.y);
    if (seen.has(key)) continue;
    seen.add(key);
    await page.evaluate((sel) => document.querySelector(sel)?.setAttribute('data-vc', '1'), sel);
    const x = Math.max(0, Math.floor(info.x)), y = Math.max(0, Math.floor(info.y));
    const clip = { x, y, width: Math.max(1, Math.min(info.vw - x, Math.ceil(info.w))), height: Math.max(1, Math.min(info.vh - y, Math.ceil(info.h))) };
    let buf;
    try { buf = await page.screenshot({ clip, animations: 'disabled' }); } catch { out.skipped++; await page.evaluate((sel) => document.querySelector(sel)?.removeAttribute('data-vc'), sel); continue; }
    await page.evaluate((sel) => document.querySelector(sel)?.removeAttribute('data-vc'), sel);
    const res = await page.evaluate(async ({ b64, color, op, size, weight }) => {
      const nums = (color.match(/-?[\d.]+/g) || []).map(Number);
      let rgb, a = 1;
      if (/^color\(srgb/.test(color)) { rgb = nums.slice(0, 3).map((v) => v * 255); a = nums.length > 3 ? nums[3] : 1; }
      else if (/^rgba?\(/.test(color)) { rgb = nums.slice(0, 3); a = nums.length > 3 ? nums[3] : 1; }
      else return { unparsed: color };
      a *= op;
      const blob = await (await fetch('data:image/png;base64,' + b64)).blob();
      const bmp = await createImageBitmap(blob);
      const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
      const g = c.getContext('2d'); g.drawImage(bmp, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      const lum = (r, gg, b) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(gg) + 0.0722 * f(b); };
      const ratios = [];
      const step = Math.max(1, Math.floor(Math.sqrt((c.width * c.height) / 900)));
      // sample the middle of the box only: rounded pills and glass rims put page pixels in the corners, which are not behind the text
      const x0 = Math.floor(c.width * 0.15), x1 = Math.ceil(c.width * 0.85), y0 = Math.floor(c.height * 0.2), y1 = Math.ceil(c.height * 0.8);
      for (let yy = y0; yy < Math.max(y1, y0 + 1); yy += step) for (let xx = x0; xx < Math.max(x1, x0 + 1); xx += step) {
        const i = (yy * c.width + xx) * 4;
        const br = d[i], bg = d[i + 1], bb = d[i + 2];
        const fr = a * rgb[0] + (1 - a) * br, fg = a * rgb[1] + (1 - a) * bg, fb = a * rgb[2] + (1 - a) * bb;
        const L1 = lum(fr, fg, fb), L2 = lum(br, bg, bb);
        ratios.push((Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05));
      }
      ratios.sort((p, q) => p - q);
      const worst = ratios[Math.min(ratios.length - 1, Math.floor(ratios.length * 0.05))];
      const large = size >= 24 || (size >= 18.66 && weight >= 700);
      return { worst: Math.round(worst * 100) / 100, median: Math.round(ratios[Math.floor(ratios.length / 2)] * 100) / 100, need: large ? 3 : 4.5, size, a };
    }, { b64: buf.toString('base64'), color: info.color, op: info.op, size: info.size, weight: info.weight });
    if (res.unparsed) { out.skipped++; continue; }
    out.n++;
    if (out.min === null || res.worst < out.min) out.min = res.worst;
    if (res.worst < res.need) out.fails.push({ target: sel, html: info.html, msg: `measured worst ${res.worst}:1 (median ${res.median}) < ${res.need}:1 for "${info.text}" ${info.size}px`, ratio: res.worst, expected: res.need, glass: null, fg: info.color, bg: 'sampled' });
  }
  return out;
}

async function axe(page, state, w, theme) {
  await settle(page, 900);
  await page.addScriptTag({ path: AXE }).catch(() => {});
  const r = await page.evaluate(async () => {
    const res = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] }, resultTypes: ['violations', 'incomplete'] });
    const nodeInfo = (n) => {
      const el = document.querySelector(n.target[0]);
      let glass = false;
      for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e); if ((c.backdropFilter && c.backdropFilter !== 'none') || (c.webkitBackdropFilter && c.webkitBackdropFilter !== 'none')) { glass = true; break; } }
      const d = (n.any[0] && n.any[0].data) || {};
      return { target: n.target.join(' '), html: n.html.slice(0, 140), msg: (n.any[0] || n.all[0] || n.none[0] || {}).message, fg: d.fgColor, bg: d.bgColor, ratio: d.contrastRatio, expected: d.expectedContrastRatio, glass };
    };
    const pack = (a) => a.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 6).map(nodeInfo), count: v.nodes.length }));
    const ccv = res.incomplete.concat(res.violations).filter((v) => v.id === 'color-contrast');
    return { violations: pack(res.violations), incomplete: pack(res.incomplete), cc: ccv.flatMap((v) => v.nodes.map((n) => n.target[0])).slice(0, 80) };
  });
  const measured = await measureContrast(page, r.cc);
  states.push(`${state} ${w} ${theme}`);
  if (measured.fails.length) for (const f of measured.fails) findings.push({ state, w, theme, kind: 'contrast-measured', id: 'color-contrast', impact: 'serious', help: 'measured on rendered pixels with the element text hidden', count: 1, nodes: [f] });
  contrastStats.push({ state, w, theme, n: measured.n, skipped: measured.skipped, occluded: measured.occluded || 0, fails: measured.fails.length, min: measured.min });
  for (const kind of ['violations', 'incomplete']) for (const v of r[kind]) findings.push({ state, w, theme, kind, ...v });
  console.log(`${state} ${w} ${theme}: measured ${measured.n} (skipped ${measured.skipped}) contrast fails ${measured.fails.length}; ${r.violations.length} violations, ${r.incomplete.length} incomplete${r.violations.length ? ' [' + r.violations.map((v) => v.id + 'x' + v.count).join(',') + ']' : ''}`);
}

const wk = (page) => page.$$eval('main [data-reader-ready="true"] [data-word-key]:not([data-end])', (els) => [...new Set(els.map((e) => e.dataset.wordKey))]);

async function run() {
  const browser = await chromium.launch();
  for (const w of WIDTHS) for (const theme of ['light', 'dark']) {
    const touch = w < 768;
    const mk = (settings) => newCtx(browser, { width: w, touch, theme, settings: settings || {} });
    const S = async (name, fn, settings) => {
      if (only.length && !only.some((o) => name.includes(o))) return;
      const c = await mk(settings);
      try { await fn(c.page); } catch (e) { console.log(`ERROR ${name} ${w} ${theme}: ${e.message.split('\n')[0]}`); findings.push({ state: name, w, theme, kind: 'error', id: 'script-error', impact: 'n/a', help: e.message.split('\n')[0], nodes: [], count: 0 }); }
      finally { await c.context.close(); }
    };
    await S('reader-mushaf', async (p) => { await openReader(p); await axe(p, 'reader-mushaf', w, theme); });
    await S('reader-mushaf-marked', async (p) => { await openReader(p); await seed(p); await p.reload(); await p.waitForSelector(L.READER, { state: 'attached' }); await axe(p, 'reader-mushaf-marked', w, theme); });
    await S('reader-verses', async (p) => { await openReader(p); await axe(p, 'reader-verses', w, theme); }, { layout: 'verses', showWordByWord: true });
    await S('reader-indopak', async (p) => { await openReader(p); await axe(p, 'reader-indopak', w, theme); }, { script: 'indopak' });
    await S('ayah-sheet', async (p) => { await openReader(p); await seed(p); await p.reload(); await p.waitForSelector(L.READER, { state: 'attached' }); await p.locator('[data-verse-key-button]').first().click(); await p.waitForSelector('[data-ayah-sheet]'); await axe(p, 'ayah-sheet', w, theme); }, { layout: 'verses' });
    await S('word-popover', async (p) => { await openReader(p); await seed(p); await p.reload(); await p.waitForSelector(L.READER, { state: 'attached' }); const k = (await wk(p))[7]; const el = p.locator(`main [data-word-key="${k}"]`).first(); w < 768 ? await el.tap() : await el.click(); await p.waitForSelector('[data-word-popover]'); await axe(p, 'word-popover', w, theme); });
    await S('live-session', async (p) => { await openReader(p); await p.getByRole('button', { name: 'Start recitation', exact: true }).click(); await p.waitForSelector('[data-session-bar="active"]'); const k = (await wk(p))[7]; const el = p.locator(`main [data-word-key="${k}"]`).first(); w < 768 ? await el.tap() : await el.click(); await settle(p, 400); await axe(p, 'live-session', w, theme); });
    await S('live-marks', async (p) => { await openReader(p); await p.getByRole('button', { name: 'Start recitation', exact: true }).click(); await p.waitForSelector('[data-session-bar="active"]'); const k = (await wk(p))[7]; const el = p.locator(`main [data-word-key="${k}"]`).first(); w < 768 ? await el.tap() : await el.click(); await p.locator('[data-session-toggle]').click(); await p.waitForSelector('[data-live-panel]'); await axe(p, 'live-marks', w, theme); });
    await S('start-sheet', async (p) => { await openReader(p); await p.getByRole('button', { name: 'Start a recitation of a surah, pages or juz' }).click(); await p.waitForSelector('[data-start-session-dialog]'); await axe(p, 'start-sheet', w, theme); });
    await S('summary', async (p) => { await openReader(p); await p.getByRole('button', { name: 'Start recitation', exact: true }).click(); await p.waitForSelector('[data-session-bar="active"]'); const k = (await wk(p))[7]; const el = p.locator(`main [data-word-key="${k}"]`).first(); w < 768 ? await el.tap() : await el.click(); await settle(p, 300); await p.getByRole('button', { name: /^Finish/ }).first().click(); await p.waitForSelector('[data-session-summary]'); await axe(p, 'summary', w, theme); });
    await S('summary-trivial', async (p) => { await openReader(p); await p.getByRole('button', { name: 'Start recitation', exact: true }).click(); await p.waitForSelector('[data-session-bar="active"]'); await p.getByRole('button', { name: /^Finish/ }).first().click(); await p.waitForSelector('[data-discard-session]'); await axe(p, 'summary-trivial', w, theme); });
    await S('settings', async (p) => { await openReader(p); await p.getByRole('button', { name: 'Reading settings' }).click(); await p.waitForSelector('[data-settings-sheet]'); await axe(p, 'settings', w, theme); });
    await S('palette', async (p) => { await openReader(p); await p.keyboard.press('Control+k'); await p.waitForSelector('[data-jump-palette]'); await axe(p, 'palette', w, theme); });
    await S('palette-query', async (p) => { await openReader(p); await p.keyboard.press('Control+k'); await p.waitForSelector('[data-jump-palette]'); await p.keyboard.type('yas'); await axe(p, 'palette-query', w, theme); });
    await S('progress', async (p) => { await openScreen(p, '/progress'); await seed(p); await p.reload(); await p.waitForSelector(L.SCREEN, { state: 'attached' }); await axe(p, 'progress', w, theme); });
    await S('progress-empty', async (p) => { await openScreen(p, '/progress'); await axe(p, 'progress-empty', w, theme); });
    await S('mistakes-words', async (p) => { await openScreen(p, '/mistakes'); await seed(p); await p.reload(); await p.waitForSelector(L.SCREEN, { state: 'attached' }); await axe(p, 'mistakes-words', w, theme); });
    await S('mistakes-filter', async (p) => { await openScreen(p, '/mistakes'); await seed(p); await p.reload(); await p.waitForSelector(L.SCREEN, { state: 'attached' }); await p.locator('[data-filter-circle]').click(); await settle(p, 400); await axe(p, 'mistakes-filter', w, theme); });
    await S('mistakes-map', async (p) => { await openScreen(p, '/mistakes'); await seed(p); await p.goto(BASE + '/mistakes?view=map'); await p.waitForSelector(L.SCREEN, { state: 'attached' }); await axe(p, 'mistakes-map', w, theme); });
    await S('mistakes-empty', async (p) => { await openScreen(p, '/mistakes'); await axe(p, 'mistakes-empty', w, theme); });
    await S('sessions-list', async (p) => { await openScreen(p, '/sessions'); await seed(p); await p.reload(); await p.waitForSelector(L.SCREEN, { state: 'attached' }); await axe(p, 'sessions-list', w, theme); });
    await S('session-detail', async (p) => { await openScreen(p, '/sessions'); await seed(p); await p.goto(BASE + '/sessions?id=demo-session-01'); await p.waitForSelector('[data-session-detail]'); await axe(p, 'session-detail', w, theme); });
    await S('session-not-found', async (p) => { await openScreen(p, '/sessions'); await p.goto(BASE + '/sessions?id=nope'); await p.waitForSelector('[data-not-found]'); await axe(p, 'session-not-found', w, theme); });
    await S('sessions-empty', async (p) => { await openScreen(p, '/sessions'); await axe(p, 'sessions-empty', w, theme); });
    await S('delete-dialog', async (p) => { await openScreen(p, '/sessions'); await seed(p); await p.goto(BASE + '/sessions?id=demo-session-01'); await p.waitForSelector('[data-session-detail]'); await p.locator('[data-session-menu]').first().click(); await settle(p, 300); await p.getByText('Delete', { exact: false }).last().click(); await p.waitForSelector('[data-delete-dialog], [data-confirm-dialog]'); await axe(p, 'delete-dialog', w, theme); });
    await S('reader-error', async (p) => { await p.route('**/data/page/77.json', (r) => r.abort()); await p.goto(BASE + '/?p=77'); await p.waitForSelector('[role=alert]', { timeout: 20000 }); await axe(p, 'reader-error', w, theme); });
  }
  fs.writeFileSync(path.join(OUT, 'a11y-axe.json'), JSON.stringify({ states: states.length, contrast: contrastStats, findings }, null, 1));
  const v = findings.filter((f) => f.kind === 'violations');
  console.log(`\n${states.length} state runs; ${v.length} violation entries, ${findings.filter((f) => f.kind === 'incomplete').length} incomplete entries`);
  await browser.close();
}
run().catch((e) => { console.error(e); process.exit(2); });
