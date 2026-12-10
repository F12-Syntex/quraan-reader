// Measure text contrast on glass over real scrolled content (Gate 2, condition 6; DESIGN_SYSTEM.md §7.1).
// Usage: npm run build, serve out/ (e.g. npx serve@14.2.8 out -l 4173), then
//   NODE_PATH=<global node_modules with playwright> node scripts/glass-contrast.cjs [baseUrl]
// Seeds demo data through window.__hifz like scripts/smoke.cjs (the test drives it, never the route).
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://localhost:4173';
const TEXT = { light: { label: '#1f1b16', secondary: '#5f584d', tint: '#2956c0', mistake: '#a8391f' }, dark: { label: '#ece8df', secondary: '#a9a498', tint: '#82a8ff', mistake: '#ef7a61' } };
(async () => {
  const browser = await chromium.launch();
  const rows = [];
  for (const theme of ['light', 'dark']) {
    for (const route of ['/?p=50', '/?p=3', '/mistakes', '/progress', '/sessions']) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce', colorScheme: theme });
      await ctx.addInitScript((t) => localStorage.setItem('theme', t), theme);
      const page = await ctx.newPage();
      await page.goto(base + route, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => !!window.__hifz, null, { timeout: 30000 });
      await page.evaluate(async () => { await window.__hifz.seedDemo(); });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForSelector(route.startsWith('/?') ? '[data-reader-ready="true"]' : '[data-screen-ready="true"]', { timeout: 30000, state: 'attached' });
      await page.waitForTimeout(600);
      for (const mat of ['glass', 'glass-thick']) {
        let worst = { label: 99, secondary: 99, tint: 99, mistake: 99 };
        let p2 = { label: 99, secondary: 99, tint: 99, mistake: 99 };
        const H = await page.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) - innerHeight);
        for (const [f, by] of [[0, 8], [0, 200], [0, 400], [0, 600], [0.5, 8], [0.5, 300], [1, 8], [1, 300]]) {
          await page.evaluate(([m, y, by]) => {
            window.scrollTo(0, y);
            document.querySelectorAll('[data-probe]').forEach((e) => e.remove());
            for (const e of document.querySelectorAll('body *')) { const cs = getComputedStyle(e); if ((cs.position === 'fixed' || cs.position === 'sticky') && !e.closest('[data-probe]')) e.style.visibility = 'hidden'; }
            // where the tab bar sits (bottom-left, 188x56) and the pill (rest of the row)
            for (const [l, w] of [[8, 188], [204, 178]]) {
              const d = document.createElement('div');
              d.dataset.probe = '';
              d.className = m;
              Object.assign(d.style, { position: 'fixed', left: l + 'px', bottom: by + 'px', width: w + 'px', height: '56px', borderRadius: '28px', zIndex: 99999 });
              document.body.appendChild(d);
            }
          }, [mat, Math.round(H * f), by]);
          await page.waitForTimeout(120);
          for (const el of await page.$$('[data-probe]')) {
            const box = await el.boundingBox();
            const buf = await page.screenshot({ clip: { x: box.x + 14, y: box.y + 8, width: box.width - 28, height: box.height - 16 } });
            const res = await page.evaluate(async ([b64, text]) => {
              const img = new Image();
              img.src = 'data:image/png;base64,' + b64;
              await img.decode();
              const c = document.createElement('canvas');
              c.width = img.width; c.height = img.height;
              const x = c.getContext('2d'); x.drawImage(img, 0, 0);
              const d = x.getImageData(0, 0, c.width, c.height).data;
              const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
              const L = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
              const hex = (h) => L(parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16));
              const out = {};
              for (const [k, h] of Object.entries(text)) {
                const lt = hex(h); const arr = [];
                for (let i = 0; i < d.length; i += 4) { const lb = L(d[i], d[i + 1], d[i + 2]); arr.push((Math.max(lt, lb) + 0.05) / (Math.min(lt, lb) + 0.05)); }
                arr.sort((a, b) => a - b);
                out[k] = [arr[0], arr[Math.floor(arr.length * 0.02)]];
              }
              return out;
            }, [buf.toString('base64'), TEXT[theme]]);
            for (const k of Object.keys(res)) { worst[k] = Math.min(worst[k], res[k][0]); p2[k] = Math.min(p2[k], res[k][1]); }
          }
        }
        const fmt = (o) => Object.entries(o).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(' · ');
        rows.push(`${theme}\t${route}\t${mat}\tmin: ${fmt(worst)}\t| p2: ${fmt(p2)}`);
        console.log(rows[rows.length - 1]);
      }
      await ctx.close();
    }
  }
  await browser.close();
})();
