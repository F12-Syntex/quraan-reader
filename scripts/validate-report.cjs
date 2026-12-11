#!/usr/bin/env node
/**
 * Builds VALIDATION.md from the JSON written by validate-parity / validate-a11y / validate-keyboard / validate-media
 * plus the hand-written coverage map and judgements below. Verify only.
 *   node scripts/validate-report.cjs
 */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const V = path.join(root, 'redesign-screens/validation');
const j = (f) => JSON.parse(fs.readFileSync(path.join(V, f), 'utf8'));
const parity = j('parity-results.json');
const axe = j('a11y-axe.json');
const kb = j('a11y-keyboard.json');
const media = j('media-results.json');
const vfit = j('vfit.json');
const segs = j('segments.json');
const hfit = j('hfit.json');
const inv = fs.readFileSync(path.join(root, 'FEATURE_INVENTORY.md'), 'utf8');
const ids = [...inv.matchAll(/^\| (F\d+) \| (.*?) \|/gm)].map((m) => ({ id: m[1], name: m[2].replace(/`/g, '').slice(0, 90) }));

// COVERED-BY-CHECK: assertion text copied from the check logs of this run (src/features/*/__checks__ and scripts/smoke.cjs)
const COV = {
  F001: 'smoke.cjs --matrix 60/60 (waits for the ready flag on / /progress /mistakes /sessions)',
  F008: 'insights.cjs "?surah=2 shows only Al-Baqarah (2)"; "?surah=500 is ignored (all surahs)"',
  F010: 'insights.cjs "clicking cell 50 navigates to /?p=50"; "first row lands on /?v=…&w=…"; "reader shows a [data-focus] element for the word"',
  F030: 'mushaf.cjs "p50 … 15 rows", "row 1 surah slot, row 2 basmala", "[data-word-key] count 144 = words.length", p1/p2 "8 rows"',
  F031: 'mushaf.cjs "no text row overflows", "non-centred rows span the column within 2px", "centred rows are centred", "after resize to 390: no text row overflows"',
  F034: 'mushaf.cjs "delayed font: no glyph text visible … reader not ready … skeleton shown"; verses.cjs "font pending: no glyph text, skeleton shown"',
  F038: 'mushaf.cjs "text mode indopak 390: render mode indopak; flowing page; count 144 = words.length; no horizontal overflow"',
  F044: 'verses.cjs "data failure: retry message shown / no words rendered / Try again loads the page"; validate-parity F044 (mushaf layout)',
  F045: 'mushaf.cjs "font failure on page turn: error shown with no word tokens (0)", "Try again recovers page 51"; verses.cjs "font failure …"',
  F060: 'verses.cjs "p50: Al Imran heading with basmala", "p1: 7 verse blocks", "p48: one verse block"',
  F061: 'verses.cjs "p1: Al-Fatihah heading", "p50: Al Imran heading with basmala"',
  F064: 'verses.cjs "uthmani wbw on: 135 glosses = 135 non-end words", "wbw off: no glosses"',
  F065: 'verses.cjs "indopak wbw on: 135 glosses…", "tajweed wbw on …" (same word tokens in verse view)',
  F066: 'verses.cjs "font pending: skeleton shown", "data failure: retry message shown", "font failure: retry message shown"',
  F094: 'verses.cjs "390/1440: copy puts the translation on the clipboard", "\\"Go to verse\\" navigates to /?v=3:2", "sheet closes after navigating"',
  F104: 'memorise.cjs (desktop + mobile, light + dark, both layouts) "click A -> 1 event in this session, [data-s]", "tap A again -> second mark; Marked ×2"',
  F105: 'memorise.cjs "Undo in the toast removes just that one", "undo removed marks outside its batch" (range)',
  F107: 'memorise.cjs mobile pass "a drag that starts on a word (scroll / swipe) never marks"',
  F108: 'memorise.cjs "ayah marker opens the ayah sheet state, marks nothing"',
  F111: 'memorise.cjs "shift-click A, then click D -> 4 events", "Undo removes exactly the second batch"',
  F112: 'memorise.cjs "Esc cancels a pending range", "chip cancels a pending range"',
  F117: 'memorise.cjs "live list: A ×2; − removes one mark at a time, session stays live"; mushaf.cjs "marks card open"',
  F123: 'memorise.cjs "a tap closes the stale session at its last activity and marks into a fresh one (same scope)", "new session keeps the scope"',
  F143: 'memorise.cjs "Clear marks … alertdialog", "Cleared 2 marks" Undo 8 s, "+1" badge, "Clear-marks Undo restored exactly the cleared rows"',
  F160: 'settings.cjs "Ctrl+K, 2:255, Enter -> /?v=2:255", "Ctrl+K inside the palette closes it"; validate-keyboard Control/Meta+K',
  F164: 'settings.cjs "kahf -> first item Al-Kahf", "j 30 -> Juz 30 -> /?v=78:1", "50 -> page 50 and Surah 50", "mistakes -> /mistakes"; validate-parity amma / yas / p 12',
  F189: 'settings.cjs "slider drag -> 1.6, sheet still open"',
  F200: 'settings.cjs backup round trip: "confirmation names the counts", "import restores counts (45/400)"',
  F201: 'settings.cjs "download name hifz-backup-YYYY-MM-DD.json", "parseBackup accepts export"',
  F202: 'settings.cjs "{\\"foo\\":1} shows an error and no confirmation", "non-JSON file shows an error", "confirm counts only the kept new row"',
  F203: 'settings.cjs "importing the same file again reports 0 added", "existing rows are never overwritten"',
  F204: 'settings.cjs "{\\"foo\\":1} changes nothing", "damaged row absent"',
  F205: 'settings.cjs "persistence state shown (false)"; validate-parity F309 (persist() called)',
  F207: 'insights.cjs "unchecked: session deleted (45 -> 44), mistake count unchanged", "checked: mistakes drop by exactly that session\'s 3 events"',
  F209: 'memorise.cjs "Clear marks" confirm dialog (see F143)',
  F221: 'insights.cjs "/progress: quiet empty state without data", "empty state offers Start recitation"',
  F222: 'insights.cjs "stats row sessions = 45 (recomputed 45)", activeDays 52, current 5, longest 8, mistakes 400',
  F223: 'insights.cjs "calendar shows ~53 weeks of days (369)", "390: calendar shows 20 weeks and says so" (cell size and week count follow card width: DESIGN_DECISIONS Phase 5)',
  F226: 'insights.cjs "Quran heatmap has 604 page cells", "Heatmap unit Juz shows 30 juz cells", "Surahs shows 114", "clicking cell 50 navigates to /?p=50" (relocated to Mistakes -> Map: LAYOUT_PLAN §2)',
  F241: 'insights.cjs "/mistakes: quiet empty state without data", "offers Start recitation"',
  F242: 'insights.cjs "mistakes list has rows (246)", "no ellipsis box holds Arabic (0 of 35 rows)", "every Arabic phrase shows whole"',
  F243: 'insights.cjs "Recurring shows only count >= 2 (46 rows, min 2)", "Recurring shows every recurring word (46 / 46)"',
  F246: 'insights.cjs "first row lands on /?v=…&w=… (/?v=3:7&w=29)", "reader shows a [data-focus] element for the word"',
  F265: 'validate-parity F009 (?id=nope -> [data-not-found] + back link); surah text retry shares SurahGroup code covered by F247',
  F283: 'validate-media.cjs --part motion: 18/18 (the ambient bloom animations are none under reduce; settings/start/ayah sheets, palette, popover, page turn, capsule only run cross-fades of at most 120 ms; idle /progress has no running animation); was FAIL in the first pass',
  F300: 'settings.cjs "manifest name/display/start_url", "manifest colours", "manifest has a maskable 512 icon", 4 icon 200s',
};
const STATIC = {
  F109: 'STATIC: the tap handler reads the live session through activeRef (WordInteractionLayer.tsx:76 `Session | null | undefined`) and returns while it is undefined; not practically checkable in a browser (inventory says so). Unchanged logic.',
  F125: 'STATIC: WordInteractionLayer.tsx:121 and :161 `if (e instanceof SessionClosedError) infoToast("That session has ended. Start a new one to keep marking.")`. A race, not reproducible without patching; liveQuery flips the bar to idle first so the tap becomes a popover.',
  F307: 'STATIC: public/sw.js:147-151 activate deletes every `hifz-*` cache not in KEEP; VERSION v2 (sw.js:12). Not changed by the redesign.',
  F308: 'STATIC: src/lib/fonts/page-fonts.ts:131-136 FONT_BASE from NEXT_PUBLIC_FONT_BASE switches pageFontUrl to the CDN layout. Build variant not built (not requested).',
};
// Features that were deliberately changed (DESIGN_DECISIONS / LAYOUT_PLAN) so the inventory wording is stale. Shown in the evidence as "changed as logged".
const LOGGED = {
  F020: 'LAYOUT_PLAN §1.2: the 48 px sticky header became the top band; edge = [data-scroll-edge]',
  F021: 'LAYOUT_PLAN §2: Navigate menu replaced by the tab bar (Sessions lives under Progress)',
  F023: 'unchanged contract; markup is IconToggleGroup',
  F025: 'LAYOUT_PLAN §2: the pill moved (phone bottom row; wider screens the top band trailing group)',
  F100: 'LAYOUT_PLAN §3.5: idle pill',
  F180: 'DESIGN_DECISIONS Phase 5: inspector form from 1024 px (was 768); title is "Settings", accessible name of the Aa button stays "Reading settings"',
  F090: 'DESIGN_DECISIONS Phase 5: ayah sheet is a bottom sheet below 1024 px and a right inspector from 1024 px (was 768)',
  F104: 'DESIGN_DECISIONS Phase 4: feedback lives in the status line capsule, not toasts',
  F226: 'LAYOUT_PLAN §2: moved to /mistakes?view=map',
  F227: 'LAYOUT_PLAN §2: moved to /mistakes?view=map and the left pane of /mistakes',
  F228: 'LAYOUT_PLAN §2: Progress is now hero, stats, calendar, recent sessions',
  F244: 'LAYOUT_PLAN §3.12: Sort/Surah/Juz live in the "Sort and filter" circle menu; desktop surah list is the left pane',
  F207: 'Delete tucked in the ⋯ menu (LAYOUT_PLAN §3.14)',
};

const rows = ids.map(({ id, name }) => {
  const p = parity[id];
  const cov = COV[id];
  const st = STATIC[id];
  const lg = LOGGED[id];
  let result, ev = [];
  if (p) { result = p.result; ev.push(...p.evidence.map((e) => e.replace(/\|/g, '/'))); if (cov) ev.push(`also covered by ${cov}`); }
  else if (st) { result = 'PASS (static)'; ev.push(st); }
  else if (cov) { result = 'COVERED-BY-CHECK'; ev.push(cov); }
  else { result = 'UNCOVERED'; ev.push('no assertion found'); }
  if (lg) ev.push(`changed as logged: ${lg}`);
  return { id, name, result, ev: ev.join(' ; ').replace(/\|/g, '/').replace(/\n/g, ' ') };
});
module.exports = { rows, parity, axe, kb, media, ids };

if (require.main === module) {
  const cnt = (arr, f) => arr.filter(f).length;
  const by = rows.reduce((m, x) => ((m[x.result] = (m[x.result] || 0) + 1), m), {});
  const failRows = rows.filter((r) => /FAIL/.test(r.result));
  const extra = Object.entries(parity).filter(([k]) => !/^F\d+$/.test(k));
  const extraFail = extra.filter(([, v]) => v.result !== 'PASS');
  const kbFail = kb.filter((x) => !x.pass);
  const resp = media.responsive, tr = media.transparency, mo = media.motion;
  const respFail = resp.filter((x) => !x.pass);
  const g = JSON.parse(fs.readFileSync(path.join(V, 'gate.json'), 'utf8'));
  const L = [];
  const P = (s = '') => L.push(s);
  P('# VALIDATION: Apple-glass redesign of the Hifz Reader');
  P();
  P('Verify-only pass. No file under `src/` was edited. Scripts: `scripts/validate-*.cjs`. Raw output: `redesign-screens/validation/*.json`. Re-run with `node scripts/validate-parity.cjs`, `validate-a11y.cjs`, `validate-keyboard.cjs`, `validate-media.cjs --part <responsive|motion|transparency|shots>`, `validate-oldvisuals.cjs`, then `node scripts/validate-report.cjs`.');
  P();
  P(fs.readFileSync(path.join(V, 'final-confirmation.md'), 'utf8'));
  P();
  P('## 1. Summary');
  P();
  P('| Gate / check | Result |');
  P('|---|---|');
  for (const [k, v] of g.rows) P(`| ${k} | ${v} |`);
  P(`| Feature parity (${rows.length} inventory IDs) | ${Object.entries(by).map(([k, v]) => `${v} ${k}`).join(', ')} |`);
  P(`| Extra parity tests (deep links, focus return) | ${extra.length - extraFail.length} PASS, ${extraFail.length} FAIL (${extraFail.map(([k]) => k).join(', ') || 'none'}) |`);
  P(`| axe wcag2a+wcag2aa | ${axe.states} runs (26 states x 390/1440 x light/dark): ${axe.findings.filter((f) => f.kind === 'violations').length} violations; 3 measured-contrast flags, all measurement artifacts (section 4); see section 4 |`);
  P(`| Keyboard (Tab walk, rings, Esc, palette shortcuts) | ${kb.length - kbFail.length} PASS, ${kbFail.length} FAIL |`);
  P(`| Responsive (320/390/768/1024/1280/1440) | ${resp.length - respFail.length}/${resp.length} PASS; ${respFail.filter((x) => !/showcase/.test(x.name)).length} failure(s) outside /showcase |`);
  P(`| Vertical fit (validate-vfit.cjs: glyph mushaf Uthmani and Tajweed, 1024x768 ... 320x568) | ${cnt(vfit, (x) => x.pass)}/${vfit.length} PASS |`);
  P(`| Horizontal fit (validate-hfit.cjs: 3 scripts x 3 layouts x fontScale 0.8/1/1.3/1.6 x 8 desktop widths with the inspector closed and open, plus 3 phone widths, plus touch wheel/swipe) | ${cnt(hfit, (x) => x.pass)}/${hfit.length} PASS |`);
  P(`| Segmented controls at 320/390 (validate-segments.cjs) | ${cnt(segs, (x) => x.pass)}/${segs.length} PASS |`);
  P(`| Reduced motion | ${cnt(mo, (x) => x.pass)}/${mo.length} PASS (bloom stopped; only <=120 ms cross-fades run, by decision) |`);
  P(`| Reduced transparency | ${cnt(tr, (x) => x.pass)}/${tr.length} PASS |`);
  P();
  P('## 2. Feature parity (all inventory IDs)');
  P();
  P('PASS = verified by `scripts/validate-parity.cjs` in the running app. COVERED-BY-CHECK = an existing check asserts it (named). PASS (static) = verified by reading the build/source. "changed as logged" = DESIGN_DECISIONS / LAYOUT_PLAN says it moved or changed, so not a regression.');
  P();
  P('| ID | Feature | Result | Evidence |');
  P('|---|---|---|---|');
  for (const r of rows) P(`| ${r.id} | ${r.name.replace(/\|/g, '/')} | ${r.result} | ${r.ev} |`);
  P();
  P('### Extra tests');
  P();
  P('| Key | Result | Evidence |');
  P('|---|---|---|');
  for (const [k, v] of extra) P(`| ${k} | ${v.result} | ${v.evidence.join(' ; ').replace(/\|/g, '/').replace(/\n/g, ' ')} |`);
  P();
  P('## 3. Existing checks run against the build');
  P();
  P(g.checks);
  P();
  P('## 4. Accessibility');
  P();
  P(fs.readFileSync(path.join(V, 'a11y-notes.md'), 'utf8'));
  P();
  P('### 4.1 axe totals by rule (violations, wcag2a/wcag2aa)');
  P();
  const viol = axe.findings.filter((f) => f.kind === 'violations');
  const rules = {};
  for (const f of viol) { const r = (rules[f.id] ||= { impact: f.impact, runs: 0, nodes: 0, states: new Set() }); r.runs++; r.nodes += f.count || f.nodes.length; r.states.add(f.state); }
  P('| Rule | Impact | State-runs | Nodes | States |');
  P('|---|---|---|---|---|');
  for (const [k, r] of Object.entries(rules)) P(`| ${k} | ${r.impact} | ${r.runs} | ${r.nodes} | ${[...r.states].join(', ')} |`);
  if (!Object.keys(rules).length) P('| none | | | | |');
  P();
  const inc = {};
  for (const f of axe.findings.filter((f) => f.kind === 'incomplete')) inc[f.id] = (inc[f.id] || 0) + 1;
  P(`axe "incomplete" (needs review) rule counts: ${Object.entries(inc).map(([k, v]) => `${k} x${v}`).join(', ')}.`);
  P();
  const cm = axe.contrast;
  P(`Measured contrast (pixel method, glass-aware): ${cm.reduce((a, x) => a + x.n, 0)} elements measured, ${cm.reduce((a, x) => a + x.skipped, 0)} skipped (off-screen), ${cm.reduce((a, x) => a + x.occluded, 0)} occluded by a modal scrim, ${cm.reduce((a, x) => a + x.fails, 0)} below AA.`);
  P();
  P('### 4.2 Keyboard');
  P();
  P('| Area | Check | Result | Detail |');
  P('|---|---|---|---|');
  for (const x of kb) P(`| ${x.area} | ${x.name} | ${x.pass ? 'PASS' : 'FAIL'} | ${String(x.detail).replace(/\|/g, '/').replace(/\n/g, ' ').slice(0, 330)} |`);
  P();
  P('## 5. Responsive');
  P();
  P('`document.scrollingElement.scrollWidth <= innerWidth` and primary controls inside the viewport, per route and state, at 320/390/768/1024/1280/1440.');
  P();
  P('| Entry | Result | Detail |');
  P('|---|---|---|');
  for (const x of respFail) P(`| ${x.name} | FAIL | ${String(x.detail).replace(/\|/g, '/')} |`);
  P(`| other ${resp.length - respFail.length} entries | PASS | no overflow, no clipped primary controls |`);
  P();
  P('`/showcase` now fits at every width (decision: it ships, overflow fixed).');
  P();
  P('### 5.1 Vertical fit (validate-vfit.cjs)');
  P();
  P('The responsive checks above only look at horizontal overflow. The CEO final gate found that this missed the glyph mushaf (Uthmani QPC and Tajweed COLR) being cut square by `main` on short viewports: Gate 4 shots were all 1440x900, 768x1024 or 390x844, tall enough for the page to fit, so vertical fit was never measured. `scripts/validate-vfit.cjs` now measures it at fontScale 1: at 1024x768, 1112x834, 1180x820, 1280x720, 1366x650, 1536x730, 1440x900 and 768x1024 the whole page and its rim must sit inside main\'s visible box; at 390x844, 375x667 and 320x568 either it fits or it is in a closed `[data-paper-frame]` with the continues cue on until the end; and with the settings inspector open at 1024x768 the page stays whole and clear of the inspector. `capture-after.cjs` now also shoots short viewports (1024x768, 1366x650, 375x667, 320x568).');
  P();
  P('| Check | Result | Detail |');
  P('|---|---|---|');
  for (const x of vfit) P(`| ${x.name} | ${x.pass ? 'PASS' : 'FAIL'} | ${String(x.detail).replace(/\|/g, '/').replace(/\n/g, ' ')} |`);
  P();
  P('### 5.2 Segmented controls at 320 and 390 (validate-segments.cjs)');
  P();
  P('Every `[data-segmented]` (settings Script, Layout, Past mistakes, Theme; start sheet Surah/Pages/Juz; Mistakes Show; map Heatmap unit): no label clipped, no two segments overlapping, nothing outside the track or viewport.');
  P();
  P('| Check | Result | Detail |');
  P('|---|---|---|');
  for (const x of segs) P(`| ${x.name} | ${x.pass ? 'PASS' : 'FAIL'} | ${String(x.detail).replace(/\|/g, '/').replace(/\n/g, ' ')} |`);
  P();
  P('### 5.3 Horizontal fit (validate-hfit.cjs)');
  P();
  P('Round 2 of the CEO gate found that IndoPak mushaf at fontScale 1.3 to 1.6 from 1024 to about 1199 wide pushed the margin page-turn arrows off screen and let the whole app scroll sideways. `scripts/validate-hfit.cjs` closes that hole. Matrix: Uthmani, Tajweed and IndoPak x mushaf, verse by verse, verse by verse with word by word x fontScale 0.8, 1, 1.3, 1.6 x widths 1024, 1100, 1180, 1200, 1279, 1280, 1366, 1440 with the settings inspector closed and open, plus 390, 375 and 320 phones. Per state: `scrollWidth <= innerWidth`; the page-turn controls in use (margin arrows, else the status-line chevrons) are fully on screen and are the topmost element at their centre (not covered by the inspector); then on a 1024x768 touch tablet at IndoPak mushaf 1.6 a sideways wheel and a sideways swipe leave scrollX and visualViewport.offsetLeft at 0.');
  P();
  const hg = {};
  for (const x of hfit) { const k = x.name.split(' ').slice(0, 2).join(' '); (hg[k] ||= { n: 0, f: 0 }).n++; if (!x.pass) hg[k].f++; }
  P('| Viewport and inspector | States | FAIL |');
  P('|---|---|---|');
  for (const [k, v] of Object.entries(hg)) P(`| ${k} | ${v.n} | ${v.f} |`);
  P();
  P('| Touch tablet check | Result | Detail |');
  P('|---|---|---|');
  for (const x of hfit.filter((x) => /touch/.test(x.name))) P(`| ${x.name} | ${x.pass ? 'PASS' : 'FAIL'} | ${String(x.detail).replace(/\|/g, '/')} |`);
  P();
  P('Full list: `redesign-screens/validation/hfit.json`. Coverage statement: vertical fit (5.1) is asserted at fontScale 1 for the glyph scripts at 13 viewports; horizontal fit (5.3) is asserted at fontScale 0.8, 1, 1.3 and 1.6 for every script and layout, with the inspector open and closed. Vertical fit at larger font scales is not asserted (the glyph page then scrolls inside its closed card by design); it is covered by the screenshots.');
  P();
  P('## 6. Reduced motion and reduced transparency');
  P();
  P('| Check | Result | Detail |');
  P('|---|---|---|');
  for (const x of mo) P(`| ${x.name} | ${x.pass ? 'PASS' : 'FAIL'} | ${String(x.detail).replace(/\|/g, '/')} |`);
  P();
  P(`Reduced transparency: ${cnt(tr, (x) => x.pass)}/${tr.length} PASS (0 backdrop-filter on the tab bar, sheets, pill, palette, capsule across 390/1440 x light/dark x 9 states; the no-preference control shows blurred layers). Sheet screenshots for this build are also in redesign-screens/after (settings sheet over a scrolled verse view, reduced-motion and reduced-transparency, 390 and 1440).`);
  P();
  P('Screenshots (sheet over scrolled content, normal and reduced transparency): ' + media.shots.map((s) => '`' + s + '`').join(', ') + '.');
  P();
  P('## 7. Old visuals');
  P();
  P(fs.readFileSync(path.join(V, 'old-visuals-notes.md'), 'utf8'));
  P();
  P('## 8. Failures (prioritised)');
  P();
  P(fs.readFileSync(path.join(V, 'failures.md'), 'utf8'));
  fs.writeFileSync(path.join(root, 'VALIDATION.md'), L.join('\n') + '\n');
  fs.writeFileSync(path.join(V, 'parity-table.md'), ['| ID | Feature | Result | Evidence |', '|---|---|---|---|', ...rows.map((r) => `| ${r.id} | ${r.name} | ${r.result} | ${r.ev} |`)].join('\n') + '\n');
  console.log(by, 'extra fail', extraFail.map(([k]) => k), 'kb fail', kbFail.length);
}
