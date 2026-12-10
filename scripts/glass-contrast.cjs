// Measure text contrast on glass over real scrolled content (Gate 2, condition 6; DESIGN_SYSTEM.md §7.1).
// Usage: npm run build, serve out/ (e.g. npx serve@14.2.8 out -l 4173), then
//   NODE_PATH=<global node_modules with playwright> node scripts/glass-contrast.cjs [baseUrl]
// Seeds demo data through window.__hifz like scripts/smoke.cjs (the test drives it, never the route).
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://localhost:4173';
// Three probes per position across the bottom row: bare glass (all text colours), glass with the
// tab bar's lens fill under the active label (tint), and glass with the tinted Start fill (tint).
const PROBES = [
  { left: 8, width: 120, fill: null, keys: ['label', 'secondary', 'tint', 'mistake'] },
  { left: 136, width: 120, fill: 'var(--lens-fill)', keys: ['tint'], name: 'tint on lens' },
  { left: 264, width: 118, fill: 'var(--tint-fill-glass)', keys: ['tint'], name: 'tint on tint-fill' },
];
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
        const worst = {};
        const p2 = {};
        const H = await page.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) - innerHeight);
        for (const [f, by] of [[0, 8], [0, 200], [0, 400], [0, 600], [0.5, 8], [0.5, 300], [1, 8], [1, 300]]) {
          await page.evaluate(([m, y, by, probes]) => {
            window.scrollTo(0, y);
            document.querySelectorAll('[data-probe]').forEach((e) => e.remove());
            for (const e of document.querySelectorAll('body *')) { const cs = getComputedStyle(e); if ((cs.position === 'fixed' || cs.position === 'sticky') && !e.closest('[data-probe]')) e.style.visibility = 'hidden'; }
            for (const pr of probes) {
              const d = document.createElement('div');
              d.dataset.probe = '';
              d.className = m;
              Object.assign(d.style, { position: 'fixed', left: pr.left + 'px', bottom: by + 'px', width: pr.width + 'px', height: '56px', borderRadius: '28px', zIndex: 99999, padding: '6px' });
              const inner = document.createElement('div');
              inner.dataset.inner = '';
              Object.assign(inner.style, { width: '100%', height: '100%', borderRadius: '22px', background: pr.fill || 'transparent' });
              d.appendChild(inner);
              document.body.appendChild(d);
            }
          }, [mat, Math.round(H * f), by, PROBES]);
          await page.waitForTimeout(120);
          const els = await page.$$('[data-probe] > [data-inner]');
          for (let pi = 0; pi < els.length; pi++) {
            const box = await els[pi].boundingBox();
            const pr = PROBES[pi];
            const buf = await page.screenshot({ clip: { x: box.x + 10, y: box.y + 4, width: box.width - 20, height: box.height - 8 } });
            const text = await page.evaluate((keys) => {
              const cs = getComputedStyle(document.documentElement);
              const v = { label: '--label', secondary: '--label-secondary', tint: '--tint', mistake: '--mistake-text' };
              return Object.fromEntries(keys.map((k) => [k, cs.getPropertyValue(v[k]).trim()]));
            }, pr.keys);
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
            }, [buf.toString('base64'), text]);
            for (const k of Object.keys(res)) { const kk = pr.name || k; worst[kk] = Math.min(worst[kk] ?? 99, res[k][0]); p2[kk] = Math.min(p2[kk] ?? 99, res[k][1]); }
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
