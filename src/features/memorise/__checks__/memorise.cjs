/**
 * T9 check: memorise layer (sessions, tap-to-mark, range, undo, popover).
 *
 *   node src/features/memorise/__checks__/memorise.cjs [--base http://localhost:3103]
 *        [--out .screenshots/t9] [--layout mushaf|verses] [--only desktop|mobile] [--theme light|dark]
 *
 * Runs a desktop pass (1440x900, mouse) and a mobile pass (390x844, touch) in light and dark.
 * Each pass uses a fresh browser context (own IndexedDB). Exits 1 on any failed assertion,
 * pageerror or console.error. Screenshots of every UI state are written to --out.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

function parseArgs(argv) {
  const o = { base: 'http://localhost:3103', out: '.screenshots/t9', layout: 'mushaf', only: null, theme: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const v = () => argv[++i];
    if (a === '--base') o.base = v().replace(/\/$/, '');
    else if (a === '--out') o.out = v();
    else if (a === '--layout') o.layout = v();
    else if (a === '--only') o.only = v();
    else if (a === '--theme') o.theme = v();
    else throw new Error(`Unknown argument ${a}`);
  }
  return o;
}

const opts = parseArgs(process.argv.slice(2));
fs.mkdirSync(opts.out, { recursive: true });
const TIMEOUT = 20000;

class CheckError extends Error {}
function assert(cond, msg) {
  if (!cond) throw new CheckError(msg);
}

async function newPass(browser, { width, theme, touch }) {
  const context = await browser.newContext({
    viewport: { width, height: width < 768 ? 844 : 900 },
    colorScheme: theme,
    hasTouch: touch,
    isMobile: touch,
    deviceScaleFactor: touch ? 2 : 1,
  });
  const settings = {
    state: { script: 'uthmani', layout: opts.layout, fontScale: 1, showTranslation: true, showWordByWord: false, mistakeOverlay: 'full', lastPage: 50 },
    version: 1,
  };
  await context.addInitScript(
    ([s, t]) => {
      try {
        if (!sessionStorage.getItem('t9-init')) {
          localStorage.setItem('hifz-settings', s);
          localStorage.setItem('theme', t);
          sessionStorage.setItem('t9-init', '1');
        }
      } catch {
        /* ignore */
      }
    },
    [JSON.stringify(settings), theme],
  );
  // One status capsule at a time (LAYOUT_PLAN §1.4, GATE4 C2): record the most ever on the line at once.
  await context.addInitScript(() => {
    window.__maxCapsules = 0;
    const count = () => {
      const n = document.querySelectorAll('[data-status-line] [data-status-capsule]').length;
      if (n > window.__maxCapsules) window.__maxCapsules = n;
    };
    new MutationObserver(count).observe(document, { childList: true, subtree: true });
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
  });
  return { context, page, errors };
}

async function openReader(page, route = '/?p=50') {
  await page.goto(opts.base + route, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-reader-ready="true"]', { timeout: TIMEOUT, state: 'attached' });
  await page.waitForFunction(() => !!window.__hifz, null, { timeout: TIMEOUT });
  await page.waitForSelector('[data-session-bar]', { timeout: TIMEOUT });
}

const events = (page) => page.evaluate(() => window.__hifz.db.mistakes.toArray());
/**
 * Reader feedback lives in the status line under the page (LAYOUT_PLAN §1.4, §4.1), not in toasts.
 * The line shows ONE capsule. When two messages are live (a routine one and the 8 s Clear-marks
 * Undo, F143), the capsule shows the newest and a `+1` badge brings the other to the front.
 * `liveToast`: the capsule, when it shows that text. `liveUndo`: the Undo of the message in front.
 */
const CAPSULE = '[data-status-line] [data-status-capsule]';
const liveToast = (page, text) => page.locator(CAPSULE, { hasText: text });
const liveUndo = (page) => page.locator(CAPSULE).getByRole('button', { name: 'Undo', exact: true });
const moreBadge = (page) => page.locator(`${CAPSULE} [data-status-more]`);
async function oneCapsule(page, label) {
  const n = await page.locator(CAPSULE).count();
  assert(n === 1, `${label}: expected one status capsule, found ${n}`);
}
const idsOf = async (page, k) => (await events(page)).filter((e) => e.wordKey === k).map((e) => e.id).sort();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
async function maxCapsules(page) {
  const max = await page.evaluate(() => window.__maxCapsules);
  assert(max <= 1, `the status line showed ${max} capsules at once`);
}
const sessions = (page) => page.evaluate(() => window.__hifz.db.sessions.toArray());

async function waitCount(page, n, label) {
  try {
    await page.waitForFunction(async (want) => (await window.__hifz.db.mistakes.count()) === want, n, { timeout: 5000, polling: 50 });
  } catch {
    const got = (await events(page)).length;
    throw new CheckError(`${label}: expected ${n} events, found ${got}`);
  }
}

async function waitSel(page, sel, n, label) {
  try {
    await page.waitForFunction(([s, want]) => document.querySelectorAll(s).length === want, [sel, n], { timeout: 5000, polling: 50 });
  } catch {
    const got = await page.locator(sel).count();
    throw new CheckError(`${label}: expected ${n} × ${sel}, found ${got}`);
  }
}

/** Non-end word keys on screen, in DOM (reading) order. */
const wordKeys = (page) =>
  page.$$eval('main [data-reader-ready="true"] [data-word-key]:not([data-end])', (els) => [...new Set(els.map((e) => e.dataset.wordKey))]);

const word = (page, k) => page.locator(`main [data-word-key="${k}"]`).first();

async function center(page, k) {
  const el = word(page, k);
  await el.scrollIntoViewIfNeeded();
  const b = await el.boundingBox();
  assert(b, `no box for ${k}`);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

async function shot(page, name) {
  await page.waitForTimeout(250); // let 150–200 ms transitions settle
  await page.screenshot({ path: path.join(opts.out, `${name}.png`) });
}

// ------------------------------------------------------------------ desktop (mouse) pass
async function desktopPass(browser, theme) {
  const tag = `desktop-${theme}`;
  const { context, page, errors } = await newPass(browser, { width: 1440, theme, touch: false });
  try {
    await openReader(page);
    await page.evaluate(() => window.__hifz.clearAll());
    await page.waitForSelector('[data-session-bar="idle"]');
    await shot(page, `${tag}-01-idle`);

    // start via the bar
    await page.getByRole('button', { name: 'Start recitation', exact: true }).click();
    await page.waitForSelector('[data-session-bar="active"]');
    const sid = await page.getAttribute('[data-session-bar="active"]', 'data-session-id');
    assert(sid, 'active bar has no session id');

    const keys = await wordKeys(page);
    assert(keys.length > 20, `too few words on page (${keys.length})`);
    const A = keys[10];
    const D = keys[13];

    // tap A -> 1 event in this session, [data-s] on A
    await word(page, A).click();
    await waitCount(page, 1, 'click A');
    const [e1] = await events(page);
    assert(e1.wordKey === A && e1.sessionId === sid, `event mismatch ${JSON.stringify(e1)}`);
    await waitSel(page, 'main [data-s]', 1, 'click A');
    await liveToast(page, /^Marked(Undo)?$/).waitFor({ timeout: 3000 });
    await shot(page, `${tag}-02-marked-toast`);

    // tap A again -> a second mark on A (every tap is a mark), "Marked ×2"
    await word(page, A).click();
    await waitCount(page, 2, 'click A again');
    await liveToast(page, 'Marked ×2').waitFor({ timeout: 3000 });
    await waitSel(page, 'main [data-s]', 1, 'click A again');
    assert((await events(page)).every((e) => e.wordKey === A && e.sessionId === sid), 'both marks on A in this session');

    // the session bar opens the live list: A ×2; "−" removes one mark at a time, session stays live
    await page.locator('[data-session-toggle]').click();
    await page.locator(`[data-live-mark="${A}"][data-count="2"]`).waitFor({ state: 'visible' });
    await shot(page, `${tag}-02b-live-list`);
    await page.locator(`[data-remove-mark="${A}"]`).click();
    await waitCount(page, 1, 'remove one mark from the list');
    await page.locator(`[data-live-mark="${A}"][data-count="1"]`).waitFor();
    await page.locator(`[data-remove-mark="${A}"]`).click();
    await waitCount(page, 0, 'remove the last mark from the list');
    await waitSel(page, 'main [data-s]', 0, 'list removal clears the session mark');
    await page.waitForSelector('[data-session-bar="active"]');
    await page.locator('[data-session-toggle]').click();
    await page.locator('[data-live-panel]').waitFor({ state: 'detached' });

    // shift-click A, then click D -> 4 events
    await word(page, A).click({ modifiers: ['Shift'] });
    await waitSel(page, 'main [data-anchor]', 1, 'shift-click A');
    await page.locator('[data-range-hint]').waitFor({ state: 'visible' });
    await shot(page, `${tag}-03-range-anchor`);
    await word(page, D).click();
    await waitCount(page, 4, 'range A..D');
    const rangeKeys = (await events(page)).map((e) => e.wordKey).sort();
    assert(JSON.stringify(rangeKeys) === JSON.stringify(keys.slice(10, 14).sort()), `range words ${rangeKeys} != ${keys.slice(10, 14)}`);
    await waitSel(page, 'main [data-anchor]', 0, 'anchor cleared');
    await waitSel(page, 'main [data-s]', 4, 'range marked');
    await liveToast(page, 'Marked 4 words').waitFor({ timeout: 3000 });
    await shot(page, `${tag}-04-range-toast`);
    const firstBatch = (await events(page)).map((e) => e.id).sort();

    // the same range again adds one more mark per word (T16 decision) -> 8
    await word(page, A).click({ modifiers: ['Shift'] });
    await waitSel(page, 'main [data-anchor]', 1, 'shift-click A again');
    await word(page, D).click();
    await waitCount(page, 8, 'range A..D again adds 4 more');
    await liveToast(page, 'Marked 4 words').waitFor({ timeout: 3000 });

    // Undo in the toast removes exactly the second batch -> 4, the first batch's ids
    await liveUndo(page).click();
    await waitCount(page, 4, 'undo second range');
    const left = (await events(page)).map((e) => e.id).sort();
    assert(JSON.stringify(left) === JSON.stringify(firstBatch), 'undo removed marks outside its batch');

    // clear the first batch (harness) -> 0
    await page.evaluate((ids) => window.__hifz.actions.deleteMistakes(ids), firstBatch);
    await waitCount(page, 0, 'clear first range');

    // Esc cancels a pending range
    await word(page, A).click({ modifiers: ['Shift'] });
    await waitSel(page, 'main [data-anchor]', 1, 'anchor again');
    await page.keyboard.press('Escape');
    await waitSel(page, 'main [data-anchor]', 0, 'Esc cancels anchor');
    await waitCount(page, 0, 'Esc marks nothing');

    // rapid multi-tap: 5 different words quickly -> 5 events, in order
    const rapid = keys.slice(20, 25);
    for (const k of rapid) await word(page, k).click({ delay: 0 });
    await waitCount(page, 5, 'rapid taps');
    await waitSel(page, 'main [data-s]', 5, 'rapid taps');
    await page.waitForFunction(() => document.querySelector('[data-session-count]')?.getAttribute('data-session-count') === '5');
    await shot(page, `${tag}-05-five-marked`);

    // reload mid-session -> still active, marks still shown
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-reader-ready="true"]', { timeout: TIMEOUT, state: 'attached' });
    await page.waitForSelector('[data-session-bar="active"]', { timeout: TIMEOUT });
    assert((await page.getAttribute('[data-session-bar="active"]', 'data-session-id')) === sid, 'reload: different session');
    await waitSel(page, 'main [data-s]', 5, 'after reload');

    // ayah marker opens the ayah sheet state, marks nothing
    const endKey = await page.$eval('main [data-reader-ready="true"] [data-end]', (e) => e.dataset.wordKey);
    await word(page, endKey).click();
    const sheet = await page.evaluate(() => window.__hifz.stores.ui.getState().ayahSheet);
    assert(sheet === endKey.split(':').slice(0, 2).join(':'), `ayahSheet ${sheet} for ${endKey}`);
    await waitCount(page, 5, 'end marker marks nothing');
    await page.evaluate(() => window.__hifz.stores.ui.getState().closeAyah());
    await page.keyboard.press('Escape');

    // finish -> endedAt set, summary visible
    await page.getByRole('button', { name: 'Finish' }).click();
    await page.waitForSelector('[data-session-summary]');
    const s = (await sessions(page)).find((x) => x.id === sid);
    assert(s && s.endedAt !== null, 'finish: endedAt not set');
    await page.getByText('Session finished').waitFor();
    // GATE4 D5: the Pages tile is a count and the pages are listed in full under it, never cut
    const pagesLine = await page.locator('[data-summary-pages]').textContent();
    const want = [...new Set(s.pages)].length;
    assert((await page.locator('[data-summary-page-count]').textContent()).includes(String(want)), 'summary page count');
    // GATE4 round 2, condition 1: the tile says "Pages" for one page too, so "1" never reads as a page number
    assert(/^Pages\b/.test((await page.locator('[data-summary-page-count]').innerText()).trim()), 'summary tile label is "Pages" for every count');
    assert(pagesLine && !pagesLine.includes('…') && pagesLine.includes(String(s.pages[0])), `summary pages line "${pagesLine}"`);
    await shot(page, `${tag}-06-summary`);
    await page.getByRole('button', { name: 'Done' }).click();
    await page.waitForSelector('[data-session-bar="idle"]');
    await waitCount(page, 5, 'finish keeps events');

    // outside a session: popover -> Mark mistake -> sessionId null
    const B = keys[30];
    await word(page, B).click();
    await page.locator(`[data-word-popover="${B}"]`).waitFor({ state: 'visible' });
    await shot(page, `${tag}-07-popover`);
    await page.getByRole('button', { name: 'Mark mistake' }).click();
    await waitCount(page, 6, 'popover mark');
    const outside = (await events(page)).filter((e) => e.wordKey === B);
    assert(outside.length === 1 && outside[0].sessionId === null, `outside mark ${JSON.stringify(outside)}`);
    await page.waitForFunction((k) => !!document.querySelector(`main [data-word-key="${k}"][data-m]`), B);

    // mark again (count grows), then the popover shows the count and Clear marks
    await page.waitForTimeout(300);
    await word(page, B).click();
    await page.getByRole('button', { name: 'Mark mistake' }).click();
    await waitCount(page, 7, 'popover mark again');
    await page.waitForTimeout(300);
    await word(page, B).click();
    await page.getByText('2 mistakes').waitFor();
    await shot(page, `${tag}-08-popover-count`);
    await page.getByRole('button', { name: 'Clear marks' }).click();
    await page.getByRole('alertdialog').waitFor();
    await shot(page, `${tag}-09-clear-confirm`);
    await page.getByRole('alertdialog').getByRole('button', { name: 'Keep' }).click();
    await waitCount(page, 7, 'Keep clears nothing');
    const firstB = await idsOf(page, B);
    await word(page, B).click();
    await page.getByRole('button', { name: 'Clear marks' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Clear marks' }).click();
    await waitCount(page, 5, 'clear marks of B');
    // Clear marks has Undo (F143): 8 s, and a routine message (another mark) does not end it. The line
    // still shows one capsule: the newest message in front, `+1` for the other; both Undos work.
    const bIds = [...firstB];
    const cleared = liveToast(page, 'Cleared 2 marks');
    await cleared.waitFor({ timeout: 3000 });
    await oneCapsule(page, 'clear-marks undo');
    const C = keys[31];
    await word(page, C).click();
    await page.getByRole('button', { name: 'Mark mistake' }).click();
    await waitCount(page, 6, 'routine mark while the Clear Undo is up');
    const markedAt = Date.now();
    const cId = await idsOf(page, C);
    await liveToast(page, /^Marked/).waitFor({ timeout: 3000 });
    await oneCapsule(page, 'routine mark over the clear-marks undo');
    assert(!(await cleared.isVisible()), 'the newest message (Marked) takes the capsule');
    assert((await moreBadge(page).textContent()) === '+1', 'the capsule offers +1 for the kept Clear-marks Undo');
    await shot(page, `${tag}-09b-clear-undo-and-mark`);
    // +1 brings the Clear-marks Undo forward, and back again
    await moreBadge(page).click();
    await cleared.waitFor({ timeout: 2000 });
    await oneCapsule(page, '+1 shows the kept undo');
    await shot(page, `${tag}-09c-clear-undo-front`);
    // ...and back, from the keyboard: focus stays on the badge of the new front capsule
    await moreBadge(page).focus();
    await page.keyboard.press('Enter');
    await liveToast(page, /^Marked/).waitFor({ timeout: 2000 });
    assert(await page.evaluate(() => document.activeElement?.hasAttribute('data-status-more')), '+1 keeps keyboard focus after the swap');
    // the mark's Undo removes exactly its batch (C's one mark), nothing of B comes back
    await liveUndo(page).click();
    await waitCount(page, 5, 'undo the routine mark');
    assert((await idsOf(page, C)).length === 0 && cId.length === 1, 'mark Undo removed its own mark');
    assert((await idsOf(page, B)).length === 0, 'mark Undo did not touch the cleared marks');
    // the Clear-marks Undo stays on the line for its 8 s, alone
    await cleared.waitFor({ timeout: 2000 });
    await page.waitForTimeout(Math.max(0, 3200 - (Date.now() - markedAt)));
    assert(await cleared.isVisible(), 'Clear marks Undo still on screen after a routine toast and 3 s');
    await oneCapsule(page, 'kept undo alone');
    await cleared.getByRole('button', { name: 'Undo', exact: true }).click();
    await waitCount(page, 7, 'undo clear marks');
    assert(same(await idsOf(page, B), bIds), 'Clear-marks Undo restored exactly the cleared rows');

    // The other order: a mark, then Clear marks within its 2.5 s. The newer Clear-marks Undo takes the
    // capsule (newest wins); one capsule throughout.
    await page.waitForTimeout(300);
    await word(page, B).click();
    await page.getByRole('button', { name: 'Mark mistake' }).click();
    await waitCount(page, 8, 'third mark on B');
    const b3 = (await idsOf(page, B)).filter((id) => !bIds.includes(id));
    await page.waitForTimeout(300);
    await word(page, B).click();
    await page.getByRole('button', { name: 'Clear marks' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Clear marks' }).click();
    await waitCount(page, 5, 'clear 3 marks of B');
    const cleared3 = liveToast(page, 'Cleared 3 marks');
    await cleared3.waitFor({ timeout: 3000 });
    await oneCapsule(page, 'clear right after a mark');
    await cleared3.getByRole('button', { name: 'Undo', exact: true }).click();
    await waitCount(page, 8, 'undo clear of 3');
    assert(same(await idsOf(page, B), [...bIds, ...b3].sort()), 'Clear-marks Undo restored exactly its 3 rows');
    await page.evaluate((ids) => window.__hifz.actions.deleteMistakes(ids), b3);
    await waitCount(page, 7, 'harness removes the third mark');
    await page.waitForTimeout(300);
    await word(page, B).click();
    await page.getByRole('button', { name: 'Clear marks' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Clear marks' }).click();
    await waitCount(page, 5, 'clear marks of B again');
    await maxCapsules(page);

    // scoped start from the dialog: pages 50–52 with a label
    await page.getByRole('button', { name: /Start a recitation of a surah/ }).click();
    await page.waitForSelector('[data-start-session-dialog]');
    await shot(page, `${tag}-10-start-dialog`);
    await page.getByRole('tab', { name: 'Pages' }).click();
    await page.fill('#session-from', '52');
    await page.fill('#session-to', '50');
    await page.fill('#session-label', 'Check run');
    await shot(page, `${tag}-11-start-dialog-pages`);
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await page.waitForSelector('[data-session-bar="active"]');
    const scoped = (await sessions(page)).find((x) => x.endedAt === null);
    assert(scoped && scoped.range && scoped.range.kind === 'pages' && scoped.range.from === 50 && scoped.range.to === 52, `scoped range ${JSON.stringify(scoped && scoped.range)}`);
    assert(scoped.label === 'Check run', 'scoped label');
    await page.waitForURL(/\?p=50$/);
    await page.getByText('Check run').waitFor();

    // surah tab: search and pick Al-Kahf -> navigates to its first page (293)
    await page.evaluate(() => window.__hifz.stores.ui.getState().setStartSessionOpen(true));
    await page.waitForSelector('[data-start-session-dialog]');
    await page.getByPlaceholder('Search surah by name or number').fill('kahf');
    await page.getByRole('option', { name: /Al-Kahf/ }).click();
    await page.getByText('Your current session will be finished first').waitFor();
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await page.waitForURL(/\?p=293$/);
    const all = await sessions(page);
    assert(all.filter((x) => x.endedAt === null).length === 1, 'exactly one active session');
    const kahf = all.find((x) => x.endedAt === null);
    assert(kahf.range && kahf.range.kind === 'surah' && kahf.range.surah === 18, `kahf range ${JSON.stringify(kahf.range)}`);
    await page.waitForSelector('[data-reader-ready="true"]', { timeout: TIMEOUT, state: 'attached' });
    await shot(page, `${tag}-12-kahf-session`);

    // --- a session left idle > 30 min (tab open overnight), no reload -----------------------
    const backdate = (id) =>
      page.evaluate(async (sid) => {
        const now = Date.now();
        const lastActiveAt = now - 31 * 60 * 1000;
        await window.__hifz.db.sessions.update(sid, { startedAt: now - 40 * 60 * 1000, lastActiveAt });
        return lastActiveAt;
      }, id);

    // a tap closes the stale session at its last activity and marks into a fresh one (same scope)
    const staleAt = await backdate(kahf.id);
    await page.waitForTimeout(300);
    const before = (await events(page)).length;
    const k293 = (await wordKeys(page))[3];
    await word(page, k293).click();
    await waitCount(page, before + 1, 'tap on a stale session');
    const after = await sessions(page);
    const old = after.find((x) => x.id === kahf.id);
    const fresh = after.filter((x) => x.endedAt === null);
    assert(old.endedAt === staleAt, `stale session endedAt ${old.endedAt} != lastActiveAt ${staleAt}`);
    assert(fresh.length === 1 && fresh[0].id !== kahf.id, `expected one new active session, got ${fresh.length}`);
    assert(fresh[0].range && fresh[0].range.kind === 'surah' && fresh[0].range.surah === 18, 'new session keeps the scope');
    const marked = (await events(page)).find((e) => e.wordKey === k293);
    assert(marked && marked.sessionId === fresh[0].id, `mark went to ${marked && marked.sessionId}, not the new session`);
    await waitSel(page, 'main [data-s]', 1, 'mark shown in the new session');

    // a scroll (no word, no page turn) on a stale session just closes it
    const staleAt2 = await backdate(fresh[0].id);
    await page.waitForTimeout(300);
    await page.mouse.move(200, 400);
    await page.mouse.wheel(0, 120);
    await page.waitForSelector('[data-session-bar="idle"]', { timeout: 5000 });
    const closed = (await sessions(page)).find((x) => x.id === fresh[0].id);
    assert(closed.endedAt === staleAt2, `scroll: endedAt ${closed.endedAt} != ${staleAt2}`);

    // tab coming back (visibilitychange) closes a stale session too
    await page.getByRole('button', { name: 'Start recitation', exact: true }).click();
    await page.waitForSelector('[data-session-bar="active"]');
    const sid3 = await page.getAttribute('[data-session-bar="active"]', 'data-session-id');
    const staleAt3 = await backdate(sid3);
    await page.waitForTimeout(300);
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await page.waitForSelector('[data-session-bar="idle"]', { timeout: 5000 });
    const closed3 = (await sessions(page)).find((x) => x.id === sid3);
    assert(closed3.endedAt === staleAt3, `visibility: endedAt ${closed3.endedAt} != ${staleAt3}`);
    assert((await sessions(page)).every((x) => x.endedAt !== null), 'no session left active');
  } finally {
    await context.close();
  }
  return errors;
}

// ------------------------------------------------------------------ mobile (touch) pass
async function touchAt(cdp, type, p) {
  await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: p.x, y: p.y }] });
}

async function mobilePass(browser, theme) {
  const tag = `mobile-${theme}`;
  const { context, page, errors } = await newPass(browser, { width: 390, theme, touch: true });
  try {
    const cdp = await context.newCDPSession(page);
    await openReader(page);
    await page.evaluate(() => window.__hifz.clearAll());
    await page.waitForSelector('[data-session-bar="idle"]');
    await shot(page, `${tag}-01-idle`);

    // outside a session a tap opens the popover
    const keys = await wordKeys(page);
    await page.tap(`main [data-word-key="${keys[5]}"]`);
    await page.locator(`[data-word-popover="${keys[5]}"]`).waitFor({ state: 'visible' });
    await shot(page, `${tag}-02-popover`);
    await page.keyboard.press('Escape');
    await page.locator('[data-word-popover]').waitFor({ state: 'detached' });
    await waitCount(page, 0, 'popover alone marks nothing');

    await page.getByRole('button', { name: 'Start recitation', exact: true }).tap();
    await page.waitForSelector('[data-session-bar="active"]');

    // one tap = one mark
    await page.tap(`main [data-word-key="${keys[8]}"]`);
    await waitCount(page, 1, 'tap');
    await waitSel(page, 'main [data-s]', 1, 'tap');
    await shot(page, `${tag}-03-marked`);

    // a drag that starts on a word (scroll / swipe) never marks
    const c = await center(page, keys[12]);
    await touchAt(cdp, 'touchStart', c);
    for (let i = 1; i <= 6; i++) await touchAt(cdp, 'touchMove', { x: c.x, y: c.y - i * 8 });
    await touchAt(cdp, 'touchEnd', c);
    await page.waitForTimeout(400);
    await waitCount(page, 1, 'drag on a word');

    // long-press = range start; tap = range end
    const lp = await center(page, keys[15]);
    await touchAt(cdp, 'touchStart', lp);
    await page.waitForTimeout(650);
    await touchAt(cdp, 'touchEnd', lp);
    await waitSel(page, 'main [data-anchor]', 1, 'long-press anchor');
    await waitCount(page, 1, 'long-press marks nothing yet');
    await page.locator('[data-range-hint]').waitFor({ state: 'visible' });
    await shot(page, `${tag}-04-range-anchor`);
    await page.tap(`main [data-word-key="${keys[19]}"]`);
    await waitCount(page, 6, 'touch range 15..19');
    await waitSel(page, 'main [data-s]', 6, 'touch range');
    await shot(page, `${tag}-05-range-toast`);

    // chip cancels a pending range
    const lp2 = await center(page, keys[25]);
    await touchAt(cdp, 'touchStart', lp2);
    await page.waitForTimeout(650);
    await touchAt(cdp, 'touchEnd', lp2);
    await waitSel(page, 'main [data-anchor]', 1, 'second anchor');
    await page.tap('[data-range-hint]');
    await waitSel(page, 'main [data-anchor]', 0, 'chip cancels');
    await waitCount(page, 6, 'chip cancel marks nothing');

    // tap a marked word again = a second mark ("Marked ×2"); Undo in the toast removes just that one
    await page.tap(`main [data-word-key="${keys[8]}"]`);
    await waitCount(page, 7, 'second mark');
    await liveToast(page, 'Marked ×2').waitFor();
    await liveUndo(page).tap();
    await waitCount(page, 6, 'undo second mark');
    await waitSel(page, 'main [data-s]', 6, 'undo second mark');

    await page.getByRole('button', { name: 'Finish' }).tap();
    await page.waitForSelector('[data-session-summary]');
    await page.getByText('Session finished').waitFor();
    const s = (await sessions(page)).sort((a, b) => b.startedAt - a.startedAt)[0];
    // GATE4 D5: the Pages tile is a count and the pages are listed in full under it, never cut
    const pagesLine = await page.locator('[data-summary-pages]').textContent();
    const want = [...new Set(s.pages)].length;
    assert((await page.locator('[data-summary-page-count]').textContent()).includes(String(want)), 'summary page count');
    // GATE4 round 2, condition 1: the tile says "Pages" for one page too, so "1" never reads as a page number
    assert(/^Pages\b/.test((await page.locator('[data-summary-page-count]').innerText()).trim()), 'summary tile label is "Pages" for every count');
    assert(pagesLine && !pagesLine.includes('…') && pagesLine.includes(String(s.pages[0])), `summary pages line "${pagesLine}"`);
    await shot(page, `${tag}-06-summary`);
    await page.getByRole('button', { name: 'Done' }).tap();
    await page.waitForSelector('[data-session-bar="idle"]');

    await page.getByRole('button', { name: /Start a recitation of a surah/ }).tap();
    await page.waitForSelector('[data-start-session-dialog]');
    await shot(page, `${tag}-07-start-dialog`);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth);
    assert(overflow <= 390, `horizontal overflow ${overflow}px`);
    await maxCapsules(page);
  } finally {
    await context.close();
  }
  return errors;
}

(async () => {
  const browser = await chromium.launch();
  let failed = 0;
  const themes = opts.theme ? [opts.theme] : ['light', 'dark'];
  const passes = [];
  for (const theme of themes) {
    if (opts.only !== 'mobile') passes.push([`desktop-${theme}`, () => desktopPass(browser, theme)]);
    if (opts.only !== 'desktop') passes.push([`mobile-${theme}`, () => mobilePass(browser, theme)]);
  }
  for (const [name, run] of passes) {
    try {
      const errors = await run();
      if (errors.length) {
        failed++;
        console.log(`FAIL ${name}`);
        for (const e of errors) console.log(`     ${e}`);
      } else console.log(`PASS ${name}`);
    } catch (e) {
      failed++;
      console.log(`FAIL ${name}: ${e instanceof CheckError ? e.message : e.stack || e}`);
    }
  }
  await browser.close();
  console.log(`${passes.length - failed}/${passes.length} passes; screenshots in ${path.resolve(opts.out)}`);
  process.exit(failed ? 1 : 0);
})();
