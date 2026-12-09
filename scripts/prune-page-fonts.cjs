/**
 * postbuild: when the build loads page fonts from a CDN (NEXT_PUBLIC_FONT_BASE is set), remove the
 * self-hosted copies from the static export so the deploy is ~20 MB instead of ~163 MB.
 * Without NEXT_PUBLIC_FONT_BASE it does nothing.
 */
const fs = require('node:fs');
const path = require('node:path');

const base = (process.env.NEXT_PUBLIC_FONT_BASE || '').trim();
if (!base) process.exit(0);
const out = path.join(process.cwd(), 'out', 'fonts');
for (const dir of ['qpc-v2', 'tajweed-v4']) {
  fs.rmSync(path.join(out, dir), { recursive: true, force: true });
}
console.log(`prune-page-fonts: page fonts load from ${base}; removed out/fonts/qpc-v2 and out/fonts/tajweed-v4`);
