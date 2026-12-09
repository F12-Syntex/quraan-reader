#!/usr/bin/env node
/**
 * T11 acceptance check: settings sheet, jump palette, backup export/import, PWA manifest.
 *
 *   node src/features/settings/__checks__/settings.cjs [--base http://localhost:3105] [--out .screenshots/t11]
 *     [--no-shots]
 *
 * Runs the backup round trip in both the phone Drawer (390) and the desktop Sheet (1440), takes
 * screenshots of the open sheet and palette at 390/1440 in light and dark, and exits 1 on any
 * failed assertion, pageerror or console.error. Uses only window.__hifz (no dev-only hooks), so it
 * also runs against the production preview.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const arg = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
const BASE = arg('--base', 'http://localhost:3105').replace(/\/$/, '');
const OUT = arg('--out', '.screenshots/t11');
const SHOTS = !args.includes('--no-shots');
const HEIGHT = { 390: 844, 1440: 900 };
const T = 30000;

let failures = 0;
function check(cond, msg) {
  if (cond) console.log(`  ok   ${msg}`);
  else {
    failures++;
    console.log(`  FAIL ${msg}`);
  }
}

async function newPage(browser, { width, theme = 'light', settings = {} }) {
  const context = await browser.newContext({
    viewport: { width, height: HEIGHT[width] },
    deviceScaleFactor: 1,
    acceptDownloads: true,
    colorScheme: theme === 'dark' ? 'dark' : 'light',
  });
  await context.addInitScript(
    ({ theme, settings }) => {
      if (sessionStorage.getItem('__t11_init')) return;
      sessionStorage.setItem('__t11_init', '1');
      localStorage.setItem('theme', theme);
      localStorage.setItem(
        'hifz-settings',
        JSON.stringify({ state: { script: 'uthmani', layout: 'mushaf', lastPage: 50, ...settings }, version: 1 }),
      );
    },
    { theme, settings },
  );
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
  });
  return { context, page, errors };
}

async function openReader(page, route = '/?p=50') {
  await page.goto(BASE + route, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('[data-reader-ready="true"]', { timeout: T });
  await page.waitForFunction(() => !!window.__hifz, null, { timeout: T });
}

async function openSettings(page) {
  await page.getByRole('button', { name: 'Reading settings' }).click();
  await page.waitForSelector('[data-settings-sheet]', { state: 'visible', timeout: T });
  await page.waitForTimeout(350); // let the slide-in settle
}

async function closeOverlay(page) {
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
}

const settingsState = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('hifz-settings') || '{}').state || {});

const dbCounts = (page) =>
  page.evaluate(async () => ({ sessions: await window.__hifz.db.sessions.count(), mistakes: await window.__hifz.db.mistakes.count() }));

const snapshot = (page) =>
  page.evaluate(async () => {
    const f = await window.__hifz.backup.exportBackup();
    return JSON.stringify({ sessions: f.sessions, mistakes: f.mistakes });
  });

async function importFile(page, file) {
  await page.locator('[data-backup-input]').setInputFiles(file);
}

async function settingsAndPalette(browser) {
  console.log('settings + palette (390)');
  const { context, page, errors } = await newPage(browser, { width: 390 });
  await openReader(page);

  await openSettings(page);
  await page.locator('[data-setting="script"] [data-option="tajweed"]').click();
  await page.waitForTimeout(200);
  check((await settingsState(page)).script === 'tajweed', "localStorage hifz-settings has script 'tajweed'");
  check((await page.locator('main[data-script="tajweed"]').count()) === 1, 'main[data-script="tajweed"]');

  await page.locator('[data-setting="theme"] [data-option="dark"]').click();
  await page.waitForTimeout(200);
  check(await page.evaluate(() => document.documentElement.classList.contains('dark')), 'theme Dark -> html.dark');

  // clicking the active segment again must not clear the value
  await page.locator('[data-setting="script"] [data-option="tajweed"]').click();
  check((await settingsState(page)).script === 'tajweed', 'clicking the active segment keeps it selected');

  await page.locator('[data-setting="mistakeOverlay"] [data-option="subtle"]').click();
  check((await settingsState(page)).mistakeOverlay === 'subtle', 'past mistakes -> subtle');
  await page.locator('[data-setting="showWordByWord"]').click();
  check((await settingsState(page)).showWordByWord === true, 'word by word switch');
  await page.locator('[data-setting="fontScale"] [role="slider"]').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  check(Math.abs((await settingsState(page)).fontScale - 1.2) < 1e-9, 'text size slider 1.0 -> 1.2');
  // pointer drag on the slider inside the phone drawer changes the size and does not drag the drawer
  const thumb = await page.locator('[data-setting="fontScale"] [role="slider"]').boundingBox();
  await page.mouse.move(thumb.x + thumb.width / 2, thumb.y + thumb.height / 2);
  await page.mouse.down();
  await page.mouse.move(thumb.x + thumb.width / 2 + 60, thumb.y + thumb.height / 2 + 4, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  const dragged = (await settingsState(page)).fontScale;
  check(dragged > 1.2 && (await page.locator('[data-settings-sheet]').isVisible()), `slider drag -> ${dragged}, sheet still open`);
  // restore
  await page.locator('[data-setting="fontScale"] [role="slider"]').focus();
  await page.evaluate(() => window.__hifz.stores.settings.getState().set('fontScale', 1));
  await page.locator('[data-setting="script"] [data-option="uthmani"]').click();
  await page.locator('[data-setting="mistakeOverlay"] [data-option="full"]').click();
  await page.locator('[data-setting="showWordByWord"]').click();
  await page.locator('[data-setting="theme"] [data-option="light"]').click();
  await closeOverlay(page);

  // ⌘K palette: Ctrl+K inside the palette closes it, and the query is cleared on reopen
  await page.keyboard.press('Control+k');
  await page.waitForSelector('[data-jump-palette]', { state: 'visible', timeout: T });
  await page.keyboard.type('kah');
  await page.keyboard.press('Control+k');
  await page.waitForSelector('[data-jump-palette]', { state: 'detached', timeout: 5000 }).then(
    () => check(true, 'Ctrl+K inside the palette closes it'),
    () => check(false, 'Ctrl+K inside the palette closes it'),
  );
  await page.keyboard.press('Control+k');
  await page.waitForSelector('[data-jump-palette]', { state: 'visible', timeout: T });
  check((await page.locator('[cmdk-input]').inputValue()) === '', 'query is cleared on reopen');
  await closeOverlay(page);
  await page.waitForSelector('[data-jump-palette]', { state: 'detached', timeout: T });

  await page.keyboard.press('Control+k');
  await page.waitForSelector('[data-jump-palette]', { state: 'visible', timeout: T });
  await page.keyboard.type('2:255');
  await page.keyboard.press('Enter');
  await page.waitForURL((u) => u.search === '?v=2:255', { timeout: T });
  check(true, 'Ctrl+K, 2:255, Enter -> /?v=2:255');
  await page.waitForSelector('[data-jump-palette]', { state: 'detached', timeout: T });
  check(true, 'palette closes after navigating');

  await page.keyboard.press('Control+k');
  await page.waitForSelector('[data-jump-palette]', { state: 'visible', timeout: T });
  await page.keyboard.type('kahf');
  const first = (await page.locator('[cmdk-item]').first().innerText()).replace(/\s+/g, ' ');
  const selected = (await page.locator('[cmdk-item][aria-selected="true"]').innerText()).replace(/\s+/g, ' ');
  check(/Al-Kahf/.test(first) && /Al-Kahf/.test(selected), `kahf -> first item Al-Kahf (${first})`);
  await page.keyboard.press('Enter');
  await page.waitForURL((u) => u.search === '?v=18:1', { timeout: T });
  check(true, 'kahf, Enter -> /?v=18:1 (the surah, not just its first page)');
  await page.waitForSelector('[data-jump-palette]', { state: 'detached', timeout: T });

  // "/" opens; p 50 / j 30 / bare number
  await page.waitForSelector('[data-reader-ready="true"]', { timeout: T });
  await page.locator('body').click({ position: { x: 5, y: 300 } });
  await page.keyboard.press('/');
  await page.waitForSelector('[data-jump-palette]', { state: 'visible', timeout: T });
  check(true, '"/" opens the palette');
  await page.keyboard.type('j 30');
  check(/Juz 30/.test(await page.locator('[cmdk-item][aria-selected="true"]').innerText()), 'j 30 -> Juz 30');
  await page.keyboard.press('Enter');
  await page.waitForURL((u) => u.search === '?v=78:1', { timeout: T });
  check(true, 'j 30 -> /?v=78:1 (page 582)');
  await page.waitForSelector('[data-jump-palette]', { state: 'detached', timeout: T });
  await page.keyboard.press('Control+k');
  await page.waitForSelector('[data-jump-palette]', { state: 'visible', timeout: T });
  await page.keyboard.type('50');
  const items = await page.locator('[cmdk-item]').allInnerTexts();
  check(items.length === 2 && /Go to page 50/.test(items[0]) && /Surah 50/.test(items[1]), `50 -> page 50 and Surah 50 (${items.join(' | ').replace(/\s+/g, ' ')})`);
  await page.keyboard.press('Control+a');
  await page.keyboard.type('mistakes');
  await page.keyboard.press('Enter');
  await page.waitForURL((u) => u.pathname === '/mistakes', { timeout: T });
  check(true, 'mistakes -> /mistakes');

  check(errors.length === 0, `no console errors${errors.length ? `: ${errors.join(' / ')}` : ''}`);
  await context.close();
}

async function backupFlow(browser, width) {
  console.log(`backup round trip (${width})`);
  const { context, page, errors } = await newPage(browser, { width });
  await openReader(page);
  await page.evaluate(() => window.__hifz.seedDemo());
  const before = await dbCounts(page);
  const snapBefore = await snapshot(page);

  await openSettings(page);
  await page.locator('[data-section="backup"]').scrollIntoViewIfNeeded();
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: T }),
    page.getByRole('button', { name: 'Export backup' }).click(),
  ]);
  check(/^hifz-backup-\d{4}-\d{2}-\d{2}\.json$/.test(download.suggestedFilename()), `download name ${download.suggestedFilename()}`);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 't11-'));
  const file = path.join(tmp, download.suggestedFilename());
  await download.saveAs(file);
  const text = fs.readFileSync(file, 'utf8');
  const parsed = await page.evaluate((t) => {
    const f = window.__hifz.backup.parseBackup(t);
    return { sessions: f.sessions.length, mistakes: f.mistakes.length };
  }, text);
  check(parsed.sessions === before.sessions && parsed.mistakes === before.mistakes, `parseBackup accepts export (${parsed.sessions} sessions, ${parsed.mistakes} mistakes)`);

  await page.evaluate(() => window.__hifz.clearAll());
  check((await dbCounts(page)).mistakes === 0, 'clearAll emptied the database');

  await importFile(page, file);
  const confirm = page.locator('[data-import-confirm]');
  await confirm.waitFor({ state: 'visible', timeout: T });
  const title = await confirm.innerText();
  check(title.includes(`Merge ${before.sessions} sessions and ${before.mistakes} mistakes?`) && title.includes('Nothing will be deleted'), 'confirmation names the counts');
  await page.locator('[data-import-merge]').click();
  await page.waitForSelector('[data-backup-result]', { timeout: T });
  await confirm.waitFor({ state: 'detached', timeout: T });
  const after = await dbCounts(page);
  check(after.sessions === before.sessions && after.mistakes === before.mistakes, `import restores counts (${after.sessions}/${after.mistakes})`);
  check((await snapshot(page)) === snapBefore, 'export -> clear -> import round-trips to identical rows');

  // same file again: nothing added
  await importFile(page, file);
  await confirm.waitFor({ state: 'visible', timeout: T });
  await page.locator('[data-import-merge]').click();
  await page.waitForFunction(() => /0 sessions and 0 mistakes added/.test(document.querySelector('[data-backup-result]')?.textContent || ''), null, { timeout: T });
  check(true, 'importing the same file again reports 0 added');
  check(JSON.stringify(await dbCounts(page)) === JSON.stringify(before), 'counts unchanged after re-import');

  // overlap: a local edit to an existing id survives an import of the same id
  const id = await page.evaluate(async () => {
    const row = await window.__hifz.db.mistakes.toCollection().first();
    await window.__hifz.db.mistakes.update(row.id, { note: 'local edit' });
    return row.id;
  });
  await importFile(page, file);
  await confirm.waitFor({ state: 'visible', timeout: T });
  await page.locator('[data-import-merge]').click();
  await confirm.waitFor({ state: 'detached', timeout: T });
  const note = await page.evaluate(async (id) => (await window.__hifz.db.mistakes.get(id)).note, id);
  check(note === 'local edit', 'existing rows are never overwritten by an import');

  // cancel: nothing changes
  await page.evaluate(() => window.__hifz.clearAll());
  await importFile(page, file);
  await confirm.waitFor({ state: 'visible', timeout: T });
  await page.getByRole('button', { name: 'Cancel' }).click();
  await confirm.waitFor({ state: 'detached', timeout: T });
  check((await dbCounts(page)).mistakes === 0, 'Cancel imports nothing');
  await importFile(page, file);
  await confirm.waitFor({ state: 'visible', timeout: T });
  await page.locator('[data-import-merge]').click();
  await confirm.waitFor({ state: 'detached', timeout: T });

  // malformed / foreign files
  const foreign = path.join(tmp, 'foreign.json');
  fs.writeFileSync(foreign, '{"foo":1}');
  const snapGood = await snapshot(page);
  await importFile(page, foreign);
  await page.waitForSelector('[data-backup-error]', { timeout: T });
  check((await confirm.count()) === 0, '{"foo":1} shows an error and no confirmation');
  check((await snapshot(page)) === snapGood, '{"foo":1} changes nothing');
  const bad = path.join(tmp, 'bad.json');
  const broken = JSON.parse(text);
  // a damaged row is left out; a row stamped by a wrong clock is kept with its date corrected
  broken.mistakes[3] = { ...broken.mistakes[3], id: 'bad-row', wordKey: '115:1:1' };
  broken.mistakes[4] = { ...broken.mistakes[4], id: 'clock-row', at: Date.now() + 5 * 864e5 };
  fs.writeFileSync(bad, JSON.stringify(broken));
  const countsGood = await dbCounts(page);
  await importFile(page, bad);
  await confirm.waitFor({ timeout: T });
  const msg = await confirm.innerText();
  check(/Merge 0 sessions and 1 mistake\?/.test(msg), `confirm counts only the kept new row (${msg.split('\n')[0]})`);
  check(/1 entry had an impossible date/.test(msg), 'confirm says one date was corrected');
  check(/1 damaged entry cannot be read and will be left out/.test(msg), 'confirm says one damaged row is left out');
  await page.locator('[data-import-merge]').click();
  await confirm.waitFor({ state: 'detached', timeout: T });
  const after2 = await dbCounts(page);
  check(after2.mistakes === countsGood.mistakes + 1 && after2.sessions === countsGood.sessions, 'only the corrected row was added');
  const rows = await page.evaluate(async () => [await window.__hifz.db.mistakes.get('bad-row'), await window.__hifz.db.mistakes.get('clock-row')]);
  check(!rows[0] && rows[1] && rows[1].at <= Date.now(), 'damaged row absent, clock row stored with a corrected time');
  const notJson = path.join(tmp, 'notes.json');
  fs.writeFileSync(notJson, 'hello');
  await importFile(page, notJson);
  await page.waitForFunction(() => /Not a JSON file/.test(document.querySelector('[data-backup-error]')?.textContent || ''), null, { timeout: T });
  check(true, 'non-JSON file shows an error');

  // persistence row renders a state and the button does not throw
  const persist = await page.locator('[data-persist]').getAttribute('data-persist');
  check(['true', 'false', 'null'].includes(persist), `persistence state shown (${persist})`);
  const keep = page.getByRole('button', { name: 'Keep my data safe' });
  if (await keep.count()) {
    await keep.click();
    await page.waitForTimeout(500);
  }

  check(errors.length === 0, `no console errors${errors.length ? `: ${errors.join(' / ')}` : ''}`);
  fs.rmSync(tmp, { recursive: true, force: true });
  await context.close();
}

async function pwa(browser) {
  console.log('pwa');
  const { context, page } = await newPage(browser, { width: 390 });
  await openReader(page);
  const res = await page.evaluate(async () => {
    const r = await fetch('/manifest.webmanifest');
    const m = await r.json();
    const icons = await Promise.all(
      [...m.icons.map((i) => i.src), '/icons/apple-touch-icon.png'].map(async (src) => {
        const ir = await fetch(src);
        return { src, ok: ir.ok, type: ir.headers.get('content-type') };
      }),
    );
    const sw = await fetch('/sw.js');
    return {
      m,
      icons,
      sw: sw.ok,
      apple: !!document.head.querySelector('link[rel="apple-touch-icon"][href="/icons/apple-touch-icon.png"]'),
    };
  });
  check(res.m.name === 'Hifz Reader' && res.m.display === 'standalone' && res.m.start_url === '/', 'manifest name/display/start_url');
  check(res.m.theme_color === '#f7f3ea' && res.m.background_color === '#f7f3ea', 'manifest colours');
  check(res.m.icons.some((i) => i.purpose === 'maskable' && i.sizes === '512x512'), 'manifest has a maskable 512 icon');
  for (const i of res.icons) check(i.ok && /image\/png/.test(i.type || ''), `icon ${i.src}`);
  check(res.sw, '/sw.js served');
  check(res.apple, 'apple-touch-icon link in <head>');
  await context.close();
}

async function shots(browser) {
  fs.mkdirSync(OUT, { recursive: true });
  for (const width of [390, 1440]) {
    for (const theme of ['light', 'dark']) {
      const { context, page, errors } = await newPage(browser, { width, theme });
      await openReader(page);
      await openSettings(page);
      await page.screenshot({ path: path.join(OUT, `settings-${width}-${theme}.png`) });
      await page.locator('[data-section="backup"]').scrollIntoViewIfNeeded();
      await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(OUT, `settings-backup-${width}-${theme}.png`) });
      await closeOverlay(page);
      await page.keyboard.press('Control+k');
      await page.waitForSelector('[data-jump-palette]', { state: 'visible', timeout: T });
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(OUT, `palette-${width}-${theme}.png`) });
      await page.keyboard.type('al');
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(OUT, `palette-al-${width}-${theme}.png`) });
      check(errors.length === 0, `screenshots ${width} ${theme}${errors.length ? `: ${errors.join(' / ')}` : ''}`);
      await context.close();
    }
  }
  console.log(`  screenshots in ${OUT}`);
}

(async () => {
  const browser = await chromium.launch();
  try {
    await settingsAndPalette(browser);
    await backupFlow(browser, 390);
    await backupFlow(browser, 1440);
    await pwa(browser);
    if (SHOTS) await shots(browser);
  } catch (e) {
    failures++;
    console.log(`  FAIL ${e && e.stack ? e.stack : e}`);
  } finally {
    await browser.close();
  }
  console.log(failures ? `\n${failures} check(s) failed` : '\nall T11 checks passed');
  process.exit(failures ? 1 : 0);
})();
