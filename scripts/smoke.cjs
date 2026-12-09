#!/usr/bin/env node
/**
 * Smoke screenshot script (CommonJS so the preinstalled Playwright resolves).
 *
 *   node scripts/smoke.cjs [--base url] [--out dir] [--route path] [--script uthmani|tajweed|indopak]
 *     [--layout mushaf|verses] [--theme light|dark] [--width 390|1440] [--seed] [--session]
 *     [--name slug] [--matrix]
 *
 * Writes settings into localStorage['hifz-settings'] (zustand persist envelope) and the
 * next-themes key before load, waits for [data-reader-ready="true"] (reader) or
 * [data-screen-ready="true"] (other routes) for up to 20 s, asserts document.fonts.status ===
 * 'loaded', and exits 1 on timeout, pageerror or any console.error (failed requests included).
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const SCRIPTS = ['uthmani', 'tajweed', 'indopak'];
const LAYOUTS = ['mushaf', 'verses'];
const THEMES = ['light', 'dark'];
const WIDTHS = [390, 1440];
const HEIGHT = { 390: 844, 1440: 900 };
const READY_TIMEOUT = 20000;

function parseArgs(argv) {
  const opts = {
    base: 'http://localhost:3000',
    out: '.screenshots',
    route: '/?p=50',
    script: 'uthmani',
    layout: 'mushaf',
    theme: 'light',
    width: 390,
    seed: false,
    session: false,
    name: null,
    matrix: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const val = () => {
      const v = argv[++i];
      if (v === undefined) throw new Error(`Missing value for ${a}`);
      return v;
    };
    switch (a) {
      case '--base': opts.base = val().replace(/\/$/, ''); break;
      case '--out': opts.out = val(); break;
      case '--route': opts.route = val(); break;
      case '--script': opts.script = val(); break;
      case '--layout': opts.layout = val(); break;
      case '--theme': opts.theme = val(); break;
      case '--width': opts.width = Number(val()); break;
      case '--name': opts.name = val(); break;
      case '--seed': opts.seed = true; break;
      case '--session': opts.session = true; break;
      case '--matrix': opts.matrix = true; break;
      case '-h':
      case '--help':
        console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]);
        process.exit(0);
        break;
      default:
        throw new Error(`Unknown argument ${a}`);
    }
  }
  if (!SCRIPTS.includes(opts.script)) throw new Error(`--script must be one of ${SCRIPTS.join('|')}`);
  if (!LAYOUTS.includes(opts.layout)) throw new Error(`--layout must be one of ${LAYOUTS.join('|')}`);
  if (!THEMES.includes(opts.theme)) throw new Error(`--theme must be one of ${THEMES.join('|')}`);
  if (!WIDTHS.includes(opts.width)) throw new Error(`--width must be one of ${WIDTHS.join('|')}`);
  return opts;
}

function slug(s) {
  return s.replace(/^\//, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'root';
}

function isReaderRoute(route) {
  const p = route.split('?')[0];
  return p === '/' || p === '';
}

async function runCase(browser, c, outDir) {
  const errors = [];
  const context = await browser.newContext({
    viewport: { width: c.width, height: HEIGHT[c.width] },
    colorScheme: c.theme,
    hasTouch: c.width < 768,
  });
  const settings = {
    state: {
      script: c.script,
      layout: c.layout,
      fontScale: 1,
      showTranslation: true,
      showWordByWord: false,
      mistakeOverlay: 'full',
      lastPage: 1,
    },
    version: 1,
  };
  await context.addInitScript(
    ([s, theme]) => {
      try {
        localStorage.setItem('hifz-settings', s);
        localStorage.setItem('theme', theme);
      } catch {
        /* storage unavailable */
      }
    },
    [JSON.stringify(settings), c.theme],
  );
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console.error: ${m.text()}${m.location()?.url ? ` (${m.location().url})` : ''}`);
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(`HTTP ${r.status()}: ${r.url()}`);
  });
  page.on('requestfailed', (r) => {
    const f = r.failure();
    // navigation aborts during reload are not failures of the app
    if (f && !/ERR_ABORTED/.test(f.errorText)) errors.push(`request failed: ${r.url()} ${f.errorText}`);
  });

  const url = c.base + c.route;
  const readySel = isReaderRoute(c.route) ? '[data-reader-ready="true"]' : '[data-screen-ready="true"]';
  let ok = true;
  const file = path.join(outDir, `${c.name}.png`);
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    if (c.seed || c.session) {
      await page.waitForFunction(() => !!window.__hifz, null, { timeout: READY_TIMEOUT });
      await page.evaluate(
        async ([seed, session]) => {
          if (seed) await window.__hifz.seedDemo();
          if (session) await window.__hifz.actions.startSession();
        },
        [c.seed, c.session],
      );
      await page.reload({ waitUntil: 'domcontentloaded' });
    }
    await page.waitForSelector(readySel, { timeout: READY_TIMEOUT, state: 'attached' });
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const fontStatus = await page.evaluate(() => document.fonts.status);
    if (fontStatus !== 'loaded') errors.push(`document.fonts.status is '${fontStatus}' after ready`);
    await page.screenshot({ path: file, fullPage: true });
  } catch (e) {
    errors.push(`${e.name || 'Error'}: ${String(e.message || e).split('\n')[0]}`);
    try {
      await page.screenshot({ path: file.replace(/\.png$/, '.FAILED.png'), fullPage: true });
    } catch {
      /* ignore */
    }
  }
  await context.close();
  if (errors.length) ok = false;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${c.name}  ${url}  [${c.script} ${c.layout} ${c.theme} ${c.width}${c.seed ? ' seed' : ''}${c.session ? ' session' : ''}]`);
  for (const e of errors) console.log(`     ${e}`);
  return ok;
}

function matrixCases(opts) {
  const cases = [];
  for (const script of SCRIPTS)
    for (const layout of LAYOUTS)
      for (const theme of THEMES)
        for (const width of WIDTHS)
          for (const session of [false, true])
            cases.push({
              ...opts,
              route: '/?p=50',
              script,
              layout,
              theme,
              width,
              session,
              name: `matrix-${layout}-${script}-${theme}-${width}-${session ? 'session' : 'nosession'}`,
            });
  for (const route of ['/progress', '/mistakes', '/sessions'])
    for (const theme of THEMES)
      for (const width of WIDTHS)
        cases.push({ ...opts, route, theme, width, seed: true, session: false, name: `matrix-${slug(route)}-${theme}-${width}` });
  return cases;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const outDir = path.resolve(opts.out);
  fs.mkdirSync(outDir, { recursive: true });
  const cases = opts.matrix
    ? matrixCases(opts)
    : [{ ...opts, name: opts.name || `${slug(opts.route)}-${opts.script}-${opts.layout}-${opts.theme}-${opts.width}` }];
  const browser = await chromium.launch();
  let failed = 0;
  try {
    for (const c of cases) if (!(await runCase(browser, c, outDir))) failed++;
  } finally {
    await browser.close();
  }
  console.log(`${cases.length - failed}/${cases.length} passed; screenshots in ${outDir}`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
