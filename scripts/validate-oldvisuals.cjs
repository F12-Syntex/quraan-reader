#!/usr/bin/env node
/** DOM scan for pre-redesign leftovers (verify only): shadcn data-slot components and old semantic utility classes actually rendered. */
const L = require('./validate-lib.cjs');
const { chromium, BASE, OUT, newCtx, openReader, openScreen, seed, settle, fs, path } = L;
const OLD = /(^|\s)(bg-muted|text-muted-foreground|bg-card|text-card-foreground|border-border|bg-accent|bg-popover|text-popover-foreground|bg-secondary|ring-ring|bg-sidebar|font-heading)(\s|$|\/)/;
(async () => {
  const browser = await chromium.launch();
  const res = [];
  const scan = async (page, label) => {
    const r = await page.evaluate((src) => {
      const re = new RegExp(src);
      const slots = {}; const old = [];
      for (const e of document.querySelectorAll('*')) {
        const s = e.getAttribute('data-slot'); if (s) slots[s] = (slots[s] || 0) + 1;
        const c = typeof e.className === 'string' ? e.className : ''; if (c && re.test(c) && old.length < 6) old.push(e.tagName.toLowerCase() + '.' + c.slice(0, 80));
      }
      return { slots, old };
    }, OLD.source);
    res.push({ label, ...r });
    console.log(label, JSON.stringify(r.slots), r.old.length ? 'OLD CLASSES: ' + r.old.join(' || ') : '');
  };
  for (const w of [390, 1440]) {
    const c = await newCtx(browser, { width: w, touch: w < 768 });
    const p = c.page;
    await openReader(p); await seed(p); await p.reload(); await p.waitForSelector(L.READER, { state: 'attached' }); await scan(p, `reader@${w}`);
    await p.getByRole('button', { name: 'Reading settings' }).click(); await settle(p, 700); await scan(p, `settings@${w}`); await p.keyboard.press('Escape'); await settle(p, 500);
    await p.getByRole('button', { name: 'Start a recitation of a surah, pages or juz' }).click(); await settle(p, 700); await scan(p, `start-sheet@${w}`); await p.keyboard.press('Escape'); await settle(p, 500);
    await p.keyboard.press('Control+k'); await settle(p, 600); await scan(p, `palette@${w}`); await p.keyboard.press('Escape'); await settle(p, 400);
    for (const r of ['/progress', '/mistakes', '/mistakes?view=map', '/sessions', '/sessions?id=demo-session-01', '/sessions?id=nope']) { await p.goto(BASE + r); await settle(p, 1200); await scan(p, `${r}@${w}`); }
    await p.route('**/data/page/77.json', (rt) => rt.abort()); await p.goto(BASE + '/?p=77'); await p.waitForSelector('[role=alert]', { timeout: 20000 }); await scan(p, `reader-error@${w}`);
    await c.context.close();
  }
  fs.writeFileSync(path.join(OUT, 'old-visuals-dom.json'), JSON.stringify(res, null, 1));
  await browser.close();
})();
