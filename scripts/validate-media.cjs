#!/usr/bin/env node
/**
 * RESPONSIVE + REDUCED MOTION + REDUCED TRANSPARENCY audit (verify only).
 *
 *   node scripts/validate-media.cjs [--base http://localhost:4173] [--part responsive|motion|transparency]
 * Writes redesign-screens/validation/media-results.json and screenshots into redesign-screens/validation/.
 */
const L = require('./validate-lib.cjs');
const { chromium, BASE, OUT, newCtx, openReader, openScreen, seed, settle, fs, path } = L;
const part = L.arg('--part', 'all');
const results = { responsive: [], motion: [], transparency: [], shots: [] };
const ok = (g, name, pass, detail) => { results[g].push({ name, pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'} [${g}] ${name}${detail ? ' :: ' + detail : ''}`); };

/** drive CDP media emulation with every feature in one call (a raw call replaces Playwright's own list) */
async function emulate(ctx, page, { scheme = 'light', motion = 'no-preference', transparency = 'no-preference' }) {
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setEmulatedMedia', { features: [
    { name: 'prefers-color-scheme', value: scheme },
    { name: 'prefers-reduced-motion', value: motion },
    { name: 'prefers-reduced-transparency', value: transparency },
  ] });
  return cdp;
}

const ROUTES = [
  ['reader-mushaf', '/?p=50', {}, 'reader'],
  ['reader-mushaf-p1', '/?p=1', {}, 'reader'],
  ['reader-verses', '/?p=50', { layout: 'verses', showWordByWord: true }, 'reader'],
  ['reader-focus-deeplink', '/?v=3:7&w=3', {}, 'reader'],
  ['reader-indopak', '/?p=50', { script: 'indopak' }, 'reader'],
  ['reader-fontscale-1.6', '/?p=50', { fontScale: 1.6 }, 'reader'],
  ['progress', '/progress', {}, 'screen'],
  ['mistakes', '/mistakes', {}, 'screen'],
  ['mistakes-map', '/mistakes?view=map', {}, 'screen'],
  ['mistakes-surah', '/mistakes?surah=2', {}, 'screen'],
  ['sessions', '/sessions', {}, 'screen'],
  ['session-detail', '/sessions?id=demo-session-01', {}, 'screen'],
  ['session-not-found', '/sessions?id=nope', {}, 'screen'],
  ['showcase', '/showcase', {}, 'any'],
];

async function overflowReport(page) {
  return page.evaluate(() => {
    const vw = innerWidth;
    const se = document.scrollingElement;
    const out = { doc: se.scrollWidth, vw, body: document.body.scrollWidth, escaping: [], scrollers: [], clippedControls: [] };
    const clipAncestor = (el) => { for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) { const c = getComputedStyle(p); if (/(hidden|auto|scroll|clip)/.test(c.overflowX)) return p; } return null; };
    const name = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.attributes].filter((a) => a.name.startsWith('data-')).slice(0, 2).map((a) => `[${a.name}]`).join('') + ' "' + (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 20) + '"';
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || cs.opacity === '0') continue;
      if (el.closest('[aria-hidden="true"], [hidden], [inert], .sr-only, [data-ambient-field], [data-bloom]')) continue;
      // Layout wrappers (an element with element children) may extend past the viewport when the inspector
      // centres the page by translating `main`; what matters is that no visible leaf, text or control does.
      if ((r.right > vw + 1 || r.left < -1) && (el.children.length === 0 || el.matches('button, a[href], input, select'))) {
        const anc = clipAncestor(el);
        if (!anc) { if (out.escaping.length < 8) out.escaping.push(`${name(el)} ${Math.round(r.left)}..${Math.round(r.right)}`); }
        else { const ar = anc.getBoundingClientRect(); if (ar.right > vw + 1 || ar.left < -1) { if (out.escaping.length < 8) out.escaping.push(`${name(el)} (clipper ${name(anc)} also outside) ${Math.round(ar.left)}..${Math.round(ar.right)}`); } }
      }
      if (el.scrollWidth > el.clientWidth + 1 && /(auto|scroll)/.test(cs.overflowX) && el.clientWidth > 0) out.scrollers.push(`${name(el)} sw ${el.scrollWidth} cw ${el.clientWidth}`);
      if (el.matches('button, a[href], [role=tab], input, select, [data-word-key]') && !el.closest('[data-glyph-page], [data-flow-page], [data-verse-view]')) {
        const anc = clipAncestor(el);
        const clipL = anc ? Math.max(0, anc.getBoundingClientRect().left) : 0, clipR = anc ? Math.min(vw, anc.getBoundingClientRect().right) : vw;
        if (r.left < clipL - 1 || r.right > clipR + 1) { if (out.clippedControls.length < 8) out.clippedControls.push(`${name(el)} ${Math.round(r.left)}..${Math.round(r.right)} in ${Math.round(clipL)}..${Math.round(clipR)}`); }
      }
    }
    return out;
  });
}

async function responsive(browser) {
  const WIDTHS = [320, 390, 768, 1024, 1280, 1440];
  for (const w of WIDTHS) {
    for (const [name, route, settings, kind] of ROUTES) {
      const { context, page } = await newCtx(browser, { width: w, touch: w < 768, settings });
      try {
        await page.goto(BASE + '/progress'); await page.waitForFunction(() => !!window.__hifz, null, { timeout: 20000 });
        await seed(page);
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
        if (kind === 'reader') await page.waitForSelector(L.READER, { state: 'attached', timeout: 25000 });
        else if (kind === 'screen') await page.waitForSelector(route.includes('nope') ? '[data-not-found]' : L.SCREEN, { state: 'attached', timeout: 25000 });
        else await page.waitForTimeout(1500);
        await settle(page, 700);
        const r = await overflowReport(page);
        const bad = r.doc > r.vw || r.escaping.length || r.clippedControls.length;
        ok('responsive', `${name} @${w}`, !bad, bad ? JSON.stringify({ doc: r.doc, vw: r.vw, escaping: r.escaping, clipped: r.clippedControls }) : `scrollWidth ${r.doc} <= ${r.vw}${r.scrollers.length ? '; inner h-scrollers: ' + r.scrollers.slice(0, 2).join(' / ') : ''}`);
      } catch (e) { ok('responsive', `${name} @${w}`, false, e.message.split('\n')[0]); }
      await context.close();
    }
    // overlays at this width: settings sheet, start sheet, palette, live session bar
    for (const [name, fn] of [
      ['reader+settings', async (p) => { await p.getByRole('button', { name: 'Reading settings' }).click(); await p.waitForSelector('[data-settings-sheet]'); }],
      ['reader+start-sheet', async (p) => { await p.getByRole('button', { name: 'Start a recitation of a surah, pages or juz' }).click(); await p.waitForSelector('[data-start-session-dialog]'); }],
      ['reader+palette', async (p) => { await p.keyboard.press('Control+k'); await p.waitForSelector('[data-jump-palette]'); }],
      ['reader+live', async (p) => { await p.getByRole('button', { name: 'Start recitation', exact: true }).click(); await p.waitForSelector('[data-session-bar="active"]'); }],
      ['reader+live-marks', async (p) => { await p.getByRole('button', { name: 'Start recitation', exact: true }).click(); await p.waitForSelector('[data-session-bar="active"]'); const k = (await p.$$eval('main [data-word-key]:not([data-end])', (e) => e.map((x) => x.dataset.wordKey)))[5]; await p.locator(`main [data-word-key="${k}"]`).first().click(); await p.locator('[data-session-toggle]').click(); await p.waitForSelector('[data-live-panel]'); }],
    ]) {
      const { context, page } = await newCtx(browser, { width: w, touch: w < 768 });
      try {
        await openReader(page);
        await fn(page); await settle(page, 800);
        const r = await overflowReport(page);
        const bad = r.doc > r.vw || r.escaping.length || r.clippedControls.length;
        ok('responsive', `${name} @${w}`, !bad, bad ? JSON.stringify({ doc: r.doc, vw: r.vw, escaping: r.escaping, clipped: r.clippedControls }) : `scrollWidth ${r.doc} <= ${r.vw}`);
      } catch (e) { ok('responsive', `${name} @${w}`, false, e.message.split('\n')[0]); }
      await context.close();
    }
  }
}

// ----------------------------------------------------------------------- reduced motion
const SAMPLER = () => {
  window.__anim = new Map();
  window.__rects = [];
  const t0 = performance.now();
  const col = () => document.querySelector('[data-page-column]');
  const tick = () => {
    for (const a of document.getAnimations()) {
      const t = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming() : null;
      const dur = t ? t.duration : 0;
      const iters = t ? t.iterations : 1;
      const key = (a.animationName || a.transitionProperty || a.id || 'waapi') + '|' + (a.effect && a.effect.target ? (a.effect.target.tagName + '.' + String(a.effect.target.className).slice(0, 40)) : '');
      if (!window.__anim.has(key)) window.__anim.set(key, { type: a.constructor.name, dur: Number(dur), iters, delay: t ? t.delay : 0, state: a.playState, t: Math.round(performance.now() - t0) });
    }
    const c = col();
    if (c) window.__rects.push(Math.round(c.getBoundingClientRect().left * 10) / 10);
    if (performance.now() - t0 < 900) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
async function sample(page) {
  return page.evaluate(async () => { await new Promise((r) => setTimeout(r, 1100)); const arr = [...window.__anim.entries()].map(([k, v]) => ({ k, ...v })); return { anims: arr, rects: [...new Set(window.__rects)] }; });
}
async function motion(browser) {
  for (const w of [390, 1440]) {
    const mk = async (settings, motionPref) => { const c = await newCtx(browser, { width: w, touch: w < 768, settings, reducedMotion: motionPref }); await emulate(c.context, c.page, { motion: motionPref, scheme: 'light' }); return c; };
    const scenarios = [
      ['settings sheet', {}, async (p) => { await p.getByRole('button', { name: 'Reading settings' }).click(); }],
      ['start sheet', {}, async (p) => { await p.getByRole('button', { name: 'Start a recitation of a surah, pages or juz' }).click(); }],
      ['palette', {}, async (p) => { await p.keyboard.press('Control+k'); }],
      ['ayah sheet', { layout: 'verses' }, async (p) => { await p.locator('[data-verse-key-button]').first().click(); }],
      ['word popover', {}, async (p) => { const k = (await p.$$eval('main [data-word-key]:not([data-end])', (e) => e.map((x) => x.dataset.wordKey)))[6]; const el = p.locator(`main [data-word-key="${k}"]`).first(); w < 768 ? await el.tap() : await el.click(); }],
      ['page turn (arrow key)', {}, async (p) => { await p.keyboard.press('ArrowLeft'); }],
      ['session start + mark (status capsule)', {}, async (p) => { await p.getByRole('button', { name: 'Start recitation', exact: true }).click(); const k = (await p.$$eval('main [data-word-key]:not([data-end])', (e) => e.map((x) => x.dataset.wordKey)))[6]; const el = p.locator(`main [data-word-key="${k}"]`).first(); w < 768 ? await el.tap() : await el.click(); }],
    ];
    for (const [name, settings, trigger] of scenarios) {
      const c = await mk(settings, 'reduce');
      try {
        await openReader(c.page);
        const mm = await c.page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
        if (!mm) throw new Error('reduced-motion media did not apply');
        await settle(c.page, 500);
        await c.page.evaluate(SAMPLER);
        await trigger(c.page);
        const s = await sample(c.page);
        // The documented reduced-motion contract (DESIGN_SYSTEM "Reduced motion") is a <=120 ms cross-fade, no travel.
        // So: bloom drift is reported on its own row; <=120 ms fades are listed as "by design"; anything longer FAILS.
        const bloom = s.anims.filter((a) => /ambient-bloom/.test(a.k));
        const rest = s.anims.filter((a) => !/ambient-bloom/.test(a.k));
        const long = rest.filter((a) => a.dur > 120 || a.iters === Infinity);
        const fades = rest.filter((a) => a.dur > 10 && a.dur <= 120);
        const rectMove = s.rects.length > 2 ? s.rects : [];
        ok('motion', `reduce: ${name} @${w}`, long.length === 0 && rectMove.length === 0, long.length ? 'running >120 ms: ' + long.map((a) => `${a.k} ${a.type} ${a.dur}ms x${a.iters}`).slice(0, 5).join(' ; ') : `${rest.length} animations sampled; none >120 ms; ${fades.length} cross-fade(s) of 120 ms by design (${fades.map((a) => a.k.split('|')[0]).join(', ') || 'none'}); page-column x ${JSON.stringify(s.rects)}`);
        if (bloom.length) ok('motion', `reduce: ambient bloom keeps drifting while ${name} @${w}`, false, bloom.map((a) => `${a.k.split('|')[0]} ${a.dur}ms`).join(' ; '));
      } catch (e) { ok('motion', `reduce: ${name} @${w}`, false, e.message.split('\n')[0]); }
      await c.context.close();
    }
    // control: with motion allowed the same trigger does animate (proves the sampler works)
    const c = await mk({}, 'no-preference');
    try {
      await openReader(c.page); await settle(c.page, 500);
      await c.page.evaluate(SAMPLER);
      await c.page.getByRole('button', { name: 'Reading settings' }).click();
      const s = await sample(c.page);
      const long = s.anims.filter((a) => a.dur > 120 && !/ambient-bloom/.test(a.k));
      ok('motion', `control (no preference): settings sheet @${w} animates (>120 ms, sampler works)`, long.length > 0, `${long.length} e.g. ${long.slice(0, 3).map((a) => a.k.split('|')[0] + ' ' + a.dur + 'ms').join(' ; ')}`);
    } catch (e) { ok('motion', `control @${w}`, false, e.message.split('\n')[0]); }
    await c.context.close();
    // ambient field running under reduce?
    const c2 = await mk({}, 'reduce');
    try {
      await openScreen(c2.page, '/progress'); await settle(c2.page, 800);
      const r = await c2.page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').map((a) => (a.animationName || a.transitionProperty || 'waapi') + ' ' + a.effect.getComputedTiming().duration));
      ok('motion', `reduce: idle /progress has no running animations @${w}`, r.length === 0, r.length ? r.join(' ; ') + ' (ambient blooms: .ambient-bloom{animation:none} at globals.css:840 loses to .ambient-bloom[data-bloom] animation-name at :807-:822 on specificity)' : 'none running');
    } catch (e) { ok('motion', `idle @${w}`, false, e.message.split('\n')[0]); }
    await c2.context.close();
  }
}

// ----------------------------------------------------------------------- reduced transparency
const SCAN = () => {
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    for (const pseudo of [null, '::before', '::after']) {
      const c = getComputedStyle(el, pseudo);
      const bf = c.backdropFilter || c.webkitBackdropFilter;
      if (bf && bf !== 'none') {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0 || c.display === 'none') continue;
        out.push({ el: el.tagName.toLowerCase() + '[' + [...el.attributes].filter((a) => a.name.startsWith('data-')).slice(0, 2).map((a) => a.name).join(',') + ']' + (pseudo || ''), bf: bf.slice(0, 40), bg: c.backgroundColor, w: Math.round(r.width), h: Math.round(r.height) });
      }
    }
  }
  return out;
};
const GLASSBG = () => [...document.querySelectorAll('[class*="glass"]:not(.glass-scrim), [data-glass-popover], [data-tab-bar], [data-session-bar], [data-status-capsule], [data-top-band]')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => { const c = getComputedStyle(e); const m = c.backgroundColor.match(/[\d.]+/g) || []; return { el: e.tagName.toLowerCase() + '[' + [...e.attributes].filter((a) => a.name.startsWith('data-')).slice(0, 1).map((a) => a.name).join(',') + ']', bg: c.backgroundColor, alpha: m.length > 3 ? +m[3] : 1, bgImage: c.backgroundImage.slice(0, 30) }; });

async function transparency(browser) {
  for (const w of [390, 1440]) for (const scheme of ['light', 'dark']) {
    const scenarios = [
      ['reader idle', {}, async () => {}, 'reader'],
      ['settings sheet', {}, async (p) => { await p.getByRole('button', { name: 'Reading settings' }).click(); await p.waitForSelector('[data-settings-sheet]'); }, 'reader'],
      ['start sheet', {}, async (p) => { await p.getByRole('button', { name: 'Start a recitation of a surah, pages or juz' }).click(); await p.waitForSelector('[data-start-session-dialog]'); }, 'reader'],
      ['palette', {}, async (p) => { await p.keyboard.press('Control+k'); await p.waitForSelector('[data-jump-palette]'); }, 'reader'],
      ['ayah sheet', { layout: 'verses' }, async (p) => { await p.locator('[data-verse-key-button]').first().click(); await p.waitForSelector('[data-ayah-sheet]'); }, 'reader'],
      ['word popover', {}, async (p) => { const k = (await p.$$eval('main [data-word-key]:not([data-end])', (e) => e.map((x) => x.dataset.wordKey)))[6]; const el = p.locator(`main [data-word-key="${k}"]`).first(); w < 768 ? await el.tap() : await el.click(); await p.waitForSelector('[data-word-popover]'); }, 'reader'],
      ['live session + status capsule', {}, async (p) => { await p.getByRole('button', { name: 'Start recitation', exact: true }).click(); const k = (await p.$$eval('main [data-word-key]:not([data-end])', (e) => e.map((x) => x.dataset.wordKey)))[6]; const el = p.locator(`main [data-word-key="${k}"]`).first(); w < 768 ? await el.tap() : await el.click(); await p.waitForSelector('[data-status-capsule]'); }, 'reader'],
      ['progress', {}, async () => {}, 'progress'],
      ['mistakes', {}, async () => {}, 'mistakes'],
    ];
    for (const [name, settings, trigger, route] of scenarios) {
      for (const pref of ['reduce', 'no-preference']) {
        const c = await newCtx(browser, { width: w, touch: w < 768, theme: scheme, settings });
        try {
          const { page, context } = c;
          await emulate(context, page, { scheme, transparency: pref });
          if (route === 'reader') await openReader(page); else { await openScreen(page, '/' + route); await seed(page); await page.reload(); await page.waitForSelector(L.SCREEN, { state: 'attached' }); }
          const mm = await page.evaluate(() => matchMedia('(prefers-reduced-transparency: reduce)').matches);
          if (mm !== (pref === 'reduce')) throw new Error(`prefers-reduced-transparency matchMedia=${mm} for ${pref}`);
          await trigger(page); await settle(page, 900);
          const bf = await page.evaluate(SCAN);
          const glass = await page.evaluate(GLASSBG);
          if (pref === 'reduce') {
            const translucent = glass.filter((g) => g.alpha < 1 && g.alpha > 0 && g.bgImage === 'none');
            ok('transparency', `reduce: ${name} @${w} ${scheme}`, bf.length === 0, bf.length ? `backdrop-filter still on: ${bf.slice(0, 4).map((b) => b.el + ' ' + b.bf).join(' ; ')}` : `0 backdrop-filter elements; ${glass.length} glass-classed surfaces${translucent.length ? ', translucent bg (alpha<1): ' + translucent.slice(0, 3).map((t) => t.el + ' ' + t.bg).join(' ; ') : ', all opaque'}`);
            if (translucent.length) results.transparency.push({ name: `reduce: ${name} @${w} ${scheme} translucent surfaces`, pass: false, detail: translucent.map((t) => t.el + ' ' + t.bg).join(' ; ') });
          } else {
            results.transparency.push({ name: `control: ${name} @${w} ${scheme} (no preference) has ${bf.length} blurred layers`, pass: true, detail: bf.slice(0, 3).map((b) => b.el + ' ' + b.bf).join(' ; ') });
          }
          if (pref === 'reduce' && scheme === 'light' && ['settings sheet', 'ayah sheet', 'palette'].includes(name)) { /* shots taken in shots() */ }
        } catch (e) { ok('transparency', `${pref}: ${name} @${w} ${scheme}`, false, e.message.split('\n')[0]); }
        await c.context.close();
      }
    }
  }
}

// ----------------------------------------------------------------------- screenshots with a sheet over scrolled content
async function shots(browser) {
  const jobs = [];
  for (const w of [390, 1440]) for (const scheme of ['light', 'dark']) for (const tr of ['no-preference', 'reduce']) jobs.push({ w, scheme, tr });
  for (const { w, scheme, tr } of jobs) {
    const tag = `${w}-${scheme}${tr === 'reduce' ? '-reduced-transparency' : ''}`;
    const touch = w < 768;
    // 1. ayah sheet over scrolled verse-by-verse content
    let c = await newCtx(browser, { width: w, touch, theme: scheme, settings: { layout: 'verses', lastPage: 50 } });
    try {
      await emulate(c.context, c.page, { scheme, transparency: tr });
      await openReader(c.page, '/?p=50'); await seed(c.page); await c.page.reload(); await c.page.waitForSelector(L.READER, { state: 'attached' });
      await c.page.evaluate(() => { document.querySelectorAll('main, [data-verse-view], [data-flow-page]').forEach((e) => { e.scrollTop = 600; }); window.scrollTo(0, 600); });
      await settle(c.page, 500);
      await c.page.locator('[data-verse-key-button]').nth(3).click({ force: true }).catch(() => c.page.locator('[data-verse-key-button]').first().click());
      await c.page.waitForSelector('[data-ayah-sheet]'); await settle(c.page, 900);
      const f = `sheet-ayah-over-scrolled-verses-${tag}.png`; await c.page.screenshot({ path: path.join(OUT, f) }); results.shots.push(f);
    } catch (e) { console.log('shot fail', tag, e.message.split('\n')[0]); }
    await c.context.close();
    // 2. settings sheet over a scrolled Progress screen
    c = await newCtx(browser, { width: w, touch, theme: scheme });
    try {
      await emulate(c.context, c.page, { scheme, transparency: tr });
      await openScreen(c.page, '/progress'); await seed(c.page); await c.page.reload(); await c.page.waitForSelector(L.SCREEN, { state: 'attached' });
      await c.page.evaluate(() => { document.querySelectorAll('main').forEach((e) => (e.scrollTop = 350)); window.scrollTo(0, 350); });
      await settle(c.page, 500);
      await c.page.locator('[data-settings-trigger]').first().click(); await c.page.waitForSelector('[data-settings-sheet]'); await settle(c.page, 900);
      const f = `sheet-settings-over-scrolled-progress-${tag}.png`; await c.page.screenshot({ path: path.join(OUT, f) }); results.shots.push(f);
    } catch (e) { console.log('shot fail', tag, e.message.split('\n')[0]); }
    await c.context.close();
  }
}

(async () => {
  const browser = await chromium.launch();
  if (part === 'all' || part === 'responsive') await responsive(browser);
  if (part === 'all' || part === 'motion') await motion(browser);
  if (part === 'all' || part === 'transparency') await transparency(browser);
  if (part === 'all' || part === 'shots') await shots(browser);
  const prev = fs.existsSync(path.join(OUT, 'media-results.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'media-results.json'), 'utf8')) : {};
  fs.writeFileSync(path.join(OUT, 'media-results.json'), JSON.stringify({ ...prev, ...Object.fromEntries(Object.entries(results).filter(([k, v]) => v.length)) }, null, 1));
  const f = Object.values(results).flat().filter((r) => !r.pass);
  console.log(`\nmedia: ${Object.values(results).flat().length} entries, ${f.length} FAIL`);
  await browser.close();
})();
