#!/usr/bin/env node
/**
 * Generates the PWA icons in public/icons/ with a Playwright screenshot: one ink glyph (ح, for
 * hifz) in Uthmanic Hafs on warm paper. Run from the repo root: node src/features/pwa/make-icons.cjs
 *
 *   icon-192.png, icon-512.png   purpose "any"   (glyph ink about 60% of the square)
 *   icon-maskable-512.png        purpose "maskable" (glyph inside the 80% safe circle)
 *   apple-touch-icon.png         180x180 (iOS rounds the corners itself)
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../../..');
const OUT = path.join(ROOT, 'public/icons');
const FONT = path.join(ROOT, 'public/fonts/uthmanic-hafs/UthmanicHafs1Ver18.woff2');
const PAPER = '#f7f3ea';
const INK = '#1f1b16';
const GLYPH = 'ح';

const ICONS = [
  { file: 'icon-192.png', size: 192, scale: 0.78 },
  { file: 'icon-512.png', size: 512, scale: 0.78 },
  { file: 'icon-maskable-512.png', size: 512, scale: 0.6 },
  { file: 'apple-touch-icon.png', size: 180, scale: 0.74 },
];

function html(size, scale, fontB64) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Hafs;src:url(data:font/woff2;base64,${fontB64}) format('woff2');font-display:block}
html,body{margin:0;width:${size}px;height:${size}px;overflow:hidden}
</style></head><body><canvas id="c" width="${size}" height="${size}"></canvas>
<span style="font-family:Hafs;position:absolute;opacity:0">${GLYPH}</span></body></html>`;
}

/** Draws the glyph with its ink box centred exactly (Arabic glyph metrics sit off-centre). */
function draw({ size, scale, paper, ink, glyph }) {
  const ctx = document.getElementById('c').getContext('2d');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, size, size);
  ctx.font = `${Math.round(size * scale)}px Hafs`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const m = ctx.measureText(glyph);
  const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  ctx.fillStyle = ink;
  ctx.fillText(glyph, (size - w) / 2 + m.actualBoundingBoxLeft, (size - h) / 2 + m.actualBoundingBoxAscent);
}

(async () => {
  const fontB64 = fs.readFileSync(FONT).toString('base64');
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const icon of ICONS) {
      const page = await browser.newPage({ viewport: { width: icon.size, height: icon.size }, deviceScaleFactor: 1 });
      await page.setContent(html(icon.size, icon.scale, fontB64));
      await page.evaluate(() => document.fonts.ready);
      const ok = await page.evaluate(() => document.fonts.check('40px Hafs'));
      if (!ok) throw new Error('Uthmanic Hafs did not load');
      await page.evaluate(draw, { size: icon.size, scale: icon.scale, paper: PAPER, ink: INK, glyph: GLYPH });
      await page.locator('#c').screenshot({ path: path.join(OUT, icon.file) });
      await page.close();
      console.log('wrote', path.relative(ROOT, path.join(OUT, icon.file)));
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
