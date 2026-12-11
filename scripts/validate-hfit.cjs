#!/usr/bin/env node
/**
 * HORIZONTAL FIT audit (FINAL_GATE round 2): the reader never scrolls sideways, and both page-turn
 * controls stay on screen and clickable, at every script, layout, width and font scale. Verify only;
 * writes hfit.json into --out.
 *
 *   node scripts/validate-hfit.cjs [--base http://localhost:4173] [--out dir] [--shots dir] [--states closed,inspector]
 *
 * Matrix: Uthmani, Tajweed and IndoPak × mushaf, verse by verse, verse by verse with word by word ×
 * fontScale 0.8, 1, 1.3, 1.6 × widths 1024, 1100, 1180, 1200, 1279, 1280, 1366, 1440 (inspector
 * closed and open) and 390, 375, 320 (phones). Settings change live through the store, so the
 * reader's own resize handling is what is tested. Per state:
 *  - document.scrollingElement.scrollWidth <= innerWidth;
 *  - the page-turn controls in use (the margin arrows when shown, else the status-line chevrons) are
 *    both fully inside the viewport, and the topmost element at each one's centre is that control
 *    (not covered by the inspector or anything else).
 * Then, at 1024x768 IndoPak mushaf fontScale 1.6 on a touch tablet: a horizontal wheel and a
 * horizontal touch swipe leave scrollX and visualViewport.offsetLeft at 0. Exits 1 on any FAIL.
 */
const L = require('./validate-lib.cjs');
const { chromium, OUT, newCtx, openReader, settle, fs, path } = L;
const shots = L.arg('--shots', '');
/** `--states inspector` (or `closed`) runs only that half of the desktop matrix; phones run with `closed`. */
const states = L.arg('--states', 'closed,inspector').split(',');

const DESKTOP = [1024, 1100, 1180, 1200, 1279, 1280, 1366, 1440];
const PHONE = [390, 375, 320];
const SCRIPTS = ['uthmani', 'tajweed', 'indopak'];
const LAYOUTS = [
  ['mushaf', { layout: 'mushaf', showWordByWord: false }],
  ['verses', { layout: 'verses', showWordByWord: false }],
  ['verses+wbw', { layout: 'verses', showWordByWord: true }],
];
const SCALES = [0.8, 1, 1.3, 1.6];

const rows = [];
let fails = 0;
const rec = (name, pass, detail) => {
  rows.push({ name, pass, detail });
  if (!pass) fails++;
  if (!pass || process.env.HFIT_VERBOSE) console.log(`${pass ? 'PASS' : 'FAIL'} ${name} :: ${detail}`);
};

/** Apply settings live and wait for the page to be drawn and the layout to settle. */
async function apply(page, s) {
  await page.evaluate((s) => {
    const st = window.__hifz.stores.settings.getState();
    for (const [k, v] of Object.entries(s)) if (st[k] !== v) window.__hifz.stores.settings.getState().set(k, v);
  }, s);
  await settle(page, 250);
  await page.waitForSelector('main [data-reader-ready="true"]', { timeout: 20000 });
  await settle(page, 350);
}

const measure = (page) =>
  page.evaluate(() => {
    const vw = innerWidth;
    const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    const arrows = [...document.querySelectorAll('[data-margin-arrow]')].filter(vis);
    const chevrons = [...document.querySelectorAll('nav[data-reader-status] [data-status-line] > button')].filter(vis);
    const using = arrows.length ? 'arrows' : 'chevrons';
    const ctl = (arrows.length ? arrows : chevrons).map((b) => {
      // the arrow's visible circle is its first child; a chevron is its own target
      const t = arrows.length ? b.firstElementChild : b;
      const r = t.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { label: b.getAttribute('aria-label'), l: Math.round(r.left), r: Math.round(r.right), inside: r.left >= 0 && r.right <= vw && r.top >= 0 && r.bottom <= innerHeight, clickable: !!hit && b.contains(hit) };
    });
    const paper = document.querySelector('[data-paper-frame]') || document.querySelector('[data-paper]');
    const pr = paper ? paper.getBoundingClientRect() : null;
    return { vw, docW: document.scrollingElement.scrollWidth, scrollX, using, ctl, paper: pr ? [Math.round(pr.left), Math.round(pr.right)] : null };
  });

function judge(g) {
  const why = [];
  if (g.docW > g.vw) why.push(`document ${g.docW} > viewport ${g.vw}`);
  if (g.ctl.length !== 2) why.push(`${g.ctl.length} page-turn ${g.using} found`);
  for (const c of g.ctl) {
    if (!c.inside) why.push(`${c.label} ${c.l}..${c.r} outside the viewport`);
    else if (!c.clickable) why.push(`${c.label} covered`);
  }
  return why;
}

(async () => {
  const browser = await chromium.launch();
  const sizes = [...DESKTOP.map((w) => [w, 768, false]), ...PHONE.map((w) => [w, w === 320 ? 568 : w === 375 ? 667 : 844, true])];
  for (const [w, h, touch] of sizes) {
    for (const inspector of (touch ? [false] : [false, true]).filter((i) => states.includes(i ? 'inspector' : 'closed'))) {
      const c = await newCtx(browser, { width: w, height: h, touch });
      const p = c.page;
      try {
        await openReader(p);
        await settle(p, 400);
        if (inspector) {
          await p.evaluate(() => window.__hifz.stores.ui.getState().setSettingsOpen(true));
          await p.waitForSelector('[data-settings-sheet]');
          await settle(p, 900);
        }
        for (const script of SCRIPTS)
          for (const [lname, ls] of LAYOUTS)
            for (const fontScale of SCALES) {
              const name = `${w}x${h} ${inspector ? 'inspector' : 'closed'} ${script} ${lname} ${fontScale}`;
              try {
                await apply(p, { script, ...ls, fontScale });
                if (inspector) await settle(p, 500);
                const g = await measure(p);
                const why = judge(g);
                rec(name, why.length === 0, `${why.length ? why.join('; ') + ' || ' : ''}${g.using} ${g.ctl.map((x) => `${x.l}..${x.r}`).join(' ')} paper ${g.paper} doc ${g.docW}/${g.vw}`);
                if (shots && script === 'indopak' && lname === 'mushaf' && fontScale === 1.6 && !inspector && [1100, 1180].includes(w)) {
                  fs.mkdirSync(shots, { recursive: true });
                  await p.screenshot({ path: path.join(shots, `hfit-indopak-${w}x${h}-f1.6.jpg`), type: 'jpeg', quality: 80 });
                }
              } catch (e) {
                rec(name, false, e.message.split('\n')[0]);
              }
            }
      } catch (e) {
        rec(`${w}x${h} ${inspector ? 'inspector' : 'closed'}`, false, e.message.split('\n')[0]);
      }
      console.log(`… ${w}x${h} ${inspector ? 'inspector' : 'closed'} done (${rows.length} states, ${fails} FAIL so far)`);
      await c.context.close();
    }
  }

  // a sideways wheel and a sideways touch swipe on a touch tablet must not pan the app
  {
    const c = await newCtx(browser, { width: 1024, height: 768, touch: true, settings: { script: 'indopak', layout: 'mushaf', fontScale: 1.6 } });
    const p = c.page;
    try {
      await openReader(p);
      await p.waitForSelector('main [data-reader-ready="true"]');
      await settle(p, 800);
      const pan = () => p.evaluate(() => ({ x: scrollX, vv: Math.round(visualViewport.offsetLeft), doc: document.scrollingElement.scrollWidth, vw: innerWidth, page: new URL(location.href).searchParams.get('p') }));
      const rest = await pan();
      if (shots) {
        fs.mkdirSync(shots, { recursive: true });
        await p.screenshot({ path: path.join(shots, 'hfit-indopak-1024x768-f1.6-rest.jpg'), type: 'jpeg', quality: 80 });
      }
      await p.mouse.move(512, 400);
      await p.mouse.wheel(300, 0);
      await settle(p, 500);
      const wheel = await pan();
      const cdp = await c.context.newCDPSession(p);
      const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: 400 }] });
      await touch('touchStart', 300);
      for (let x = 320; x <= 760; x += 40) await touch('touchMove', x);
      await touch('touchEnd', 760);
      await settle(p, 900);
      const swipe = await pan();
      if (shots) await p.screenshot({ path: path.join(shots, 'hfit-indopak-1024x768-f1.6-swipe.jpg'), type: 'jpeg', quality: 80 });
      const ok = (s) => s.x === 0 && s.vv === 0 && s.doc <= s.vw;
      rec('1024x768 touch indopak mushaf 1.6: at rest', ok(rest), JSON.stringify(rest));
      rec('1024x768 touch indopak mushaf 1.6: horizontal wheel', ok(wheel), JSON.stringify(wheel));
      rec('1024x768 touch indopak mushaf 1.6: horizontal swipe', ok(swipe), `${JSON.stringify(swipe)} (page ${rest.page} -> ${swipe.page})`);
    } catch (e) {
      rec('1024x768 touch swipe', false, e.message.split('\n')[0]);
    }
    await c.context.close();
  }

  await browser.close();
  fs.writeFileSync(path.join(OUT, 'hfit.json'), JSON.stringify(rows, null, 2));
  console.log(`\nhfit: ${rows.length} entries, ${fails} FAIL`);
  process.exit(fails ? 1 : 0);
})();
