#!/usr/bin/env node
/**
 * VERTICAL FIT audit (FINAL_GATE fix 1): the glyph mushaf page (Uthmani QPC, Tajweed COLR) at
 * fontScale 1 must never be cut square by `main`. Verify only; writes vfit.json into --out.
 *
 *   node scripts/validate-vfit.cjs [--base http://localhost:4173] [--out dir] [--shots dir --tag before|after]
 *
 *  - "fit" sizes (tablets, laptops): the whole page and its paper rim sit inside main's visible box,
 *    main does not scroll, the folio is on screen below the page, and nothing overflows sideways.
 *  - "fit or framed" sizes (phones): either the above, or the page scrolls inside the closed paper
 *    card ([data-paper-frame], main[data-framed]) with the continues cue on, which goes off at the
 *    end of the page, where the page's bottom then sits inside main's visible box.
 *  - 1024x768 with the settings inspector open: the page stays whole, clear of the inspector and
 *    centred in the space beside it.
 * Exits 1 on any FAIL.
 */
const L = require('./validate-lib.cjs');
const { chromium, OUT, newCtx, openReader, settle, fs, path } = L;

const FIT = [[1024, 768], [1112, 834], [1180, 820], [1280, 720], [1366, 650], [1536, 730], [1440, 900], [768, 1024]];
const FIT_OR_FRAMED = [[390, 844], [375, 667], [320, 568]];
const SHOT_SIZES = ['1024x768', '1366x650', '375x667'];
const SCRIPTS = ['uthmani', 'tajweed'];
const shotsDir = L.arg('--shots', '');
const tag = L.arg('--tag', 'shot');

const rows = [];
const rec = (name, pass, detail) => {
  rows.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name} :: ${detail}`);
};

/** Geometry of the page, main's scrollport, the folio and the frame, in viewport px. */
const measure = (page) =>
  page.evaluate(() => {
    const main = document.querySelector('main[data-layout]');
    const art = main.querySelector('article[data-paper="mushaf"]');
    const folio = document.querySelector('nav[data-reader-status] [data-folio]');
    const cue = document.querySelector('[data-continues]');
    const m = main.getBoundingClientRect();
    const a = art.getBoundingClientRect();
    const f = folio ? folio.getBoundingClientRect() : null;
    // the visible bottom of main's scrollport: its top plus clientHeight (the clip-path never cuts higher)
    const visBottom = m.top + main.clientHeight;
    const r = (n) => Math.round(n * 10) / 10;
    return {
      vw: innerWidth,
      vh: innerHeight,
      docW: document.scrollingElement.scrollWidth,
      mode: document.querySelector('[data-render-mode]')?.getAttribute('data-render-mode'),
      mainTop: r(m.top),
      visBottom: r(visBottom),
      overflow: r(main.scrollHeight - main.clientHeight),
      scrollTop: r(main.scrollTop),
      page: { top: r(a.top), bottom: r(a.bottom), left: r(a.left), right: r(a.right), w: r(a.width) },
      // the article's own paper (exact page) or the card behind main (framed)
      ownPaper: getComputedStyle(art).backgroundColor !== 'rgba(0, 0, 0, 0)',
      framed: main.hasAttribute('data-framed'),
      frame: !!document.querySelector('[data-paper-frame]'),
      cue: cue ? cue.getAttribute('data-continues') : null,
      cueOpacity: cue ? getComputedStyle(cue).opacity : null,
      folio: f ? { top: r(f.top), bottom: r(f.bottom) } : null,
      col: r(parseFloat(getComputedStyle(art.firstElementChild).width)),
    };
  });

function fits(g) {
  const why = [];
  if (g.overflow > 1) why.push(`main scrolls ${g.overflow}px`);
  if (g.page.bottom > g.visBottom + 0.5) why.push(`page bottom ${g.page.bottom} > main visible bottom ${g.visBottom}`);
  if (g.page.top < g.mainTop - 0.5) why.push(`page top ${g.page.top} above main ${g.mainTop}`);
  if (!g.folio) why.push('no folio');
  else if (g.folio.top < g.page.bottom - 0.5 || g.folio.bottom > g.vh) why.push(`folio ${g.folio.top}..${g.folio.bottom} not between page ${g.page.bottom} and viewport ${g.vh}`);
  if (g.docW > g.vw) why.push(`horizontal overflow ${g.docW} > ${g.vw}`);
  if (g.page.left < 0 || g.page.right > g.vw) why.push(`page ${g.page.left}..${g.page.right} outside ${g.vw}`);
  return why;
}

const brief = (g) => `page ${g.page.top}..${g.page.bottom} (col ${g.col}) | main ${g.mainTop}..${g.visBottom} overflow ${g.overflow} | folio ${g.folio ? `${g.folio.top}..${g.folio.bottom}` : '-'} | ${g.mode}${g.framed ? ' framed' : ''}${g.cue ? ' cue ' + g.cue : ''}`;

(async () => {
  const browser = await chromium.launch();
  const open = async (w, h, script) => {
    const c = await newCtx(browser, { width: w, height: h, touch: w < 768, settings: { script, layout: 'mushaf', fontScale: 1 } });
    await openReader(c.page);
    await c.page.waitForSelector('main [data-reader-ready="true"]', { timeout: 25000 });
    await settle(c.page, 700);
    return c;
  };
  const shot = async (p, w, h, script, suffix = '') => {
    if (!shotsDir || script !== 'uthmani' || !SHOT_SIZES.includes(`${w}x${h}`)) return;
    fs.mkdirSync(shotsDir, { recursive: true });
    await p.screenshot({ path: path.join(shotsDir, `vfit-${w}x${h}-uthmani${suffix}-${tag}.jpg`), type: 'jpeg', quality: 80 });
  };

  for (const script of SCRIPTS) {
    for (const [w, h] of FIT) {
      const c = await open(w, h, script);
      try {
        const g = await measure(c.page);
        const why = fits(g);
        rec(`fit ${script} ${w}x${h}`, why.length === 0, why.length ? `${why.join('; ')} || ${brief(g)}` : brief(g));
        await shot(c.page, w, h, script);
      } catch (e) {
        rec(`fit ${script} ${w}x${h}`, false, e.message.split('\n')[0]);
      }
      await c.context.close();
    }
    for (const [w, h] of FIT_OR_FRAMED) {
      const c = await open(w, h, script);
      try {
        const p = c.page;
        const g = await measure(p);
        const why = fits(g);
        if (!why.length) {
          rec(`fit-or-framed ${script} ${w}x${h}`, true, `fits: ${brief(g)}`);
          await shot(p, w, h, script);
        } else {
          const bad = [];
          if (!g.framed || !g.frame) bad.push('scrolls without the closed paper card');
          if (g.ownPaper) bad.push('article still draws its own (square-cut) paper');
          if (g.cue !== 'on' || g.cueOpacity === '0') bad.push(`cue ${g.cue} (opacity ${g.cueOpacity})`);
          if (!g.folio || g.folio.bottom > g.vh) bad.push('folio not on screen');
          if (g.docW > g.vw) bad.push(`horizontal overflow ${g.docW} > ${g.vw}`);
          await shot(p, w, h, script);
          // scroll to the end: the cue goes off and the page closes inside the card
          await p.evaluate(() => {
            const m = document.querySelector('main[data-layout]');
            m.scrollTop = m.scrollHeight;
          });
          await settle(p, 500);
          const e = await measure(p);
          if (e.cue !== 'off') bad.push(`cue still ${e.cue} at the end`);
          if (e.page.bottom > e.visBottom + 0.5) bad.push(`at the end the page bottom ${e.page.bottom} is below main ${e.visBottom}`);
          await shot(p, w, h, script, '-end');
          rec(`fit-or-framed ${script} ${w}x${h}`, bad.length === 0, `framed: ${bad.length ? bad.join('; ') + ' || ' : ''}${brief(g)} → end ${brief(e)}`);
        }
      } catch (e) {
        rec(`fit-or-framed ${script} ${w}x${h}`, false, e.message.split('\n')[0]);
      }
      await c.context.close();
    }
  }

  // inspector open at 1024x768: the page stays whole, clear of the inspector, centred beside it
  for (const script of SCRIPTS) {
    const c = await open(1024, 768, script);
    try {
      const p = c.page;
      await p.getByRole('button', { name: 'Reading settings' }).first().click();
      await p.waitForSelector('[data-settings-sheet]');
      await settle(p, 1200);
      const g = await measure(p);
      const sheet = await p.evaluate(() => document.querySelector('[data-settings-sheet]').getBoundingClientRect().left);
      const why = fits(g);
      if (g.page.right > sheet) why.push(`page right ${g.page.right} under the inspector (left ${sheet})`);
      const off = Math.round((g.page.left + g.page.right) / 2 - sheet / 2);
      if (Math.abs(off) > 24) why.push(`page centre ${off}px off the free area's centre`);
      rec(`inspector ${script} 1024x768`, why.length === 0, `${why.length ? why.join('; ') + ' || ' : ''}${brief(g)} | inspector left ${Math.round(sheet)}, centre offset ${off}`);
      await shot(p, 1024, 768, script, '-inspector');
    } catch (e) {
      rec(`inspector ${script} 1024x768`, false, e.message.split('\n')[0]);
    }
    await c.context.close();
  }

  await browser.close();
  fs.writeFileSync(path.join(OUT, 'vfit.json'), JSON.stringify(rows, null, 2));
  const failed = rows.filter((r) => !r.pass);
  console.log(`\nvfit: ${rows.length} entries, ${failed.length} FAIL`);
  process.exit(failed.length ? 1 : 0);
})();
