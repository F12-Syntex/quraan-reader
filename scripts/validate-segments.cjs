#!/usr/bin/env node
/**
 * SEGMENTED CONTROLS at narrow widths (verify only): every SegmentedControl in the app, at 320 and
 * 390, in light and dark. No segment's label is clipped (its content wider than the segment), no two
 * segments overlap, and no segment leaves its track or the viewport. Writes segments.json into --out.
 *
 *   node scripts/validate-segments.cjs [--base http://localhost:4173] [--out dir] [--shots dir]
 *
 * Covers the settings sheet (Script, Layout, Past mistakes, Theme), the start sheet (Surah / Pages /
 * Juz), Mistakes (Show) and the Mistakes map (Heatmap unit). Exits 1 on any FAIL.
 */
const L = require('./validate-lib.cjs');
const { chromium, OUT, newCtx, openReader, openScreen, seed, settle, fs, path } = L;
const shots = L.arg('--shots', '');

const rows = [];
const rec = (name, pass, detail) => {
  rows.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name} :: ${detail}`);
};

/** Every visible [data-segmented] on the page, judged. */
const audit = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-segmented]')]
      .filter((t) => t.getClientRects().length && getComputedStyle(t).visibility !== 'hidden')
      .map((t) => {
        const tr = t.getBoundingClientRect();
        const segs = [...t.querySelectorAll(':scope > button')].map((b) => {
          const r = b.getBoundingClientRect();
          // the label's own box: a range over the button's contents (icon + text)
          const range = document.createRange();
          range.selectNodeContents(b);
          const c = range.getBoundingClientRect();
          return { label: b.textContent.trim(), l: r.left, r: r.right, cl: c.left, cr: c.right, sw: b.scrollWidth, cw: b.clientWidth };
        });
        const bad = [];
        segs.forEach((s, i) => {
          if (s.sw > s.cw + 1 || s.cl < s.l - 0.5 || s.cr > s.r + 0.5) bad.push(`"${s.label}" clipped (content ${Math.round(s.cr - s.cl)} in ${Math.round(s.r - s.l)})`);
          if (s.l < tr.left - 0.5 || s.r > tr.right + 0.5) bad.push(`"${s.label}" outside its track`);
          if (s.r > innerWidth || s.l < 0) bad.push(`"${s.label}" outside the viewport`);
          const n = segs[i + 1];
          if (n && (s.cr > n.cl - 2 || s.r > n.l + 0.5)) bad.push(`"${s.label}" runs into "${n.label}"`);
        });
        return {
          name: t.getAttribute('aria-label'),
          widths: segs.map((s) => `${s.label} ${Math.round(s.r - s.l)}/${Math.round(s.cr - s.cl)}`).join(', '),
          track: Math.round(tr.width),
          bad,
        };
      }),
  );

(async () => {
  const browser = await chromium.launch();
  const states = [
    ['settings sheet', 'reader', async (p) => { await p.getByRole('button', { name: 'Reading settings' }).first().click(); await p.waitForSelector('[data-settings-sheet]'); }],
    ['start sheet', 'reader', async (p) => { await p.getByRole('button', { name: 'Start a recitation of a surah, pages or juz' }).click(); await p.waitForSelector('[data-start-session-dialog]'); }],
    ['mistakes', '/mistakes', async () => {}],
    ['mistakes map', '/mistakes?view=map', async () => {}],
  ];
  for (const w of [320, 390]) {
    for (const theme of ['light', 'dark']) {
      for (const [name, where, open] of states) {
        const c = await newCtx(browser, { width: w, height: w === 320 ? 568 : 844, touch: true, theme });
        const p = c.page;
        try {
          if (where === 'reader') await openReader(p);
          else {
            await openScreen(p, '/mistakes');
            await seed(p);
            await p.goto(L.BASE + where);
            await p.waitForSelector(L.SCREEN, { state: 'attached' });
          }
          await settle(p, 400);
          await open(p);
          await settle(p, 900);
          const found = await audit(p);
          if (!found.length) rec(`${name} @${w} ${theme}`, false, 'no segmented control found');
          for (const s of found) rec(`${name} · ${s.name} @${w} ${theme}`, s.bad.length === 0, `${s.bad.length ? s.bad.join('; ') + ' || ' : ''}track ${s.track}: ${s.widths}`);
          if (shots && theme === 'light') {
            fs.mkdirSync(shots, { recursive: true });
            await p.screenshot({ path: path.join(shots, `segments-${name.replace(/\s+/g, '-')}-${w}.jpg`), type: 'jpeg', quality: 75 });
          }
        } catch (e) {
          rec(`${name} @${w} ${theme}`, false, e.message.split('\n')[0]);
        }
        await c.context.close();
      }
    }
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'segments.json'), JSON.stringify(rows, null, 2));
  const failed = rows.filter((r) => !r.pass);
  console.log(`\nsegments: ${rows.length} entries, ${failed.length} FAIL`);
  process.exit(failed.length ? 1 : 0);
})();
