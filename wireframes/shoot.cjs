#!/usr/bin/env node
/*
 * Screenshots every wireframe at 390x844 (touch) and 1440x900 into redesign-screens/wireframes/,
 * and runs the layout checks at 390, 768 and 1440:
 *   1. no visible [data-chrome] box intersects the visible [data-ayat] reading surface;
 *   2. no horizontal overflow.
 * Run: node wireframes/build.cjs && node wireframes/shoot.cjs   (uses the preinstalled Playwright)
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const DIR = __dirname;
const OUT = path.join(DIR, '..', 'redesign-screens', 'wireframes');
const VIEWPORTS = [
  { w: 390, h: 844, mobile: true, shot: true },
  { w: 768, h: 1024, mobile: true, shot: false },
  { w: 1440, h: 900, mobile: false, shot: true },
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const names = fs.readdirSync(DIR).filter((f) => f.endsWith('.html') && f !== 'index.html').map((f) => f.slice(0, -5)).sort();
  const browser = await chromium.launch();
  const failures = [];
  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, isMobile: vp.mobile, hasTouch: vp.mobile, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    for (const n of names) {
      await page.goto('file://' + path.join(DIR, n + '.html'));
      await page.waitForLoadState('load');
      const r = await page.evaluate(() => {
        const vis = (el) => { const b = el.getBoundingClientRect(); const cs = getComputedStyle(el); return b.width > 0 && b.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' ? b : null; };
        const ayat = [...document.querySelectorAll('[data-ayat]')].map(vis).filter(Boolean);
        const chrome = [...document.querySelectorAll('[data-chrome]')].map((el) => [el, vis(el)]).filter(([, b]) => b);
        const hits = [];
        for (const a of ayat) for (const [el, c] of chrome) {
          const ix = Math.min(a.right, c.right) - Math.max(a.left, c.left);
          const iy = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
          if (ix > 1 && iy > 1) hits.push(`${el.tagName.toLowerCase()}.${el.className} ${Math.round(ix)}x${Math.round(iy)}`);
        }
        return { hits, overflow: document.documentElement.scrollWidth - window.innerWidth, ayat: ayat.map((b) => [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]) };
      });
      if (r.hits.length) failures.push(`${n}@${vp.w}: chrome over ayat: ${r.hits.join('; ')}`);
      if (r.overflow > 0) failures.push(`${n}@${vp.w}: horizontal overflow ${r.overflow}px`);
      if (vp.shot) await page.screenshot({ path: path.join(OUT, `${n}-${vp.w}.png`) });
    }
    await ctx.close();
  }
  await browser.close();
  console.log(`${names.length} wireframes x ${VIEWPORTS.length} viewports checked; ${names.length * 2} screenshots in ${path.relative(process.cwd(), OUT)}`);
  if (failures.length) { console.log('FAILURES:\n' + failures.join('\n')); process.exit(1); }
  console.log('checks passed: no chrome over ayat, no horizontal overflow');
})();
