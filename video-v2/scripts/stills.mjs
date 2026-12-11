// QA stills: bundle once, render many frames.  node scripts/stills.mjs <Comp> <outDir> <f1,f2,...> [scale]
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';

const [comp, outDir, list, scale = '1'] = process.argv.slice(2);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.join(root, 'src/index.ts'), publicDir: path.join(root, 'public') });
const composition = await selectComposition({ serveUrl, id: comp, inputProps: { sfx: false } });
for (const f of list.split(',').map(Number)) {
  const output = path.join(outDir, `${comp}-${String(f).padStart(4, '0')}.png`);
  await renderStill({ serveUrl, composition, frame: f, output, scale: Number(scale), inputProps: { sfx: false }, chromiumOptions: { gl: 'angle' }, timeoutInMilliseconds: 180000 });
  console.log(output);
}
