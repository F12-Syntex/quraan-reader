#!/usr/bin/env node
/*
 * Grey-box wireframe generator for the Phase 1 layout plan (LAYOUT_PLAN.md).
 * Writes one static, responsive HTML file per screen/state plus index.html into this folder.
 * Run: node wireframes/build.cjs   (no dependencies)
 *
 * Conventions used by shoot.cjs checks:
 *   [data-ayat]  = the reading surface (Quran page). Must never be intersected by [data-chrome].
 *   [data-chrome] = app chrome that is always on screen (bands, pills, tab bars, status line).
 *   User-invoked overlays (popover, sheets, palette, dialogs) are [data-overlay], not chrome.
 */
const fs = require('fs');
const path = require('path');
const OUT = __dirname;

// ---------- icons (inline SVG, grey strokes only) ----------
const svg = (d, s = 18) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  book: svg('<path d="M4 5a2 2 0 0 1 2-2h5v17H6a2 2 0 0 0-2 2z"/><path d="M20 5a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 1 2 2z"/>'),
  rows: svg('<rect x="4" y="4" width="16" height="5" rx="1"/><rect x="4" y="11" width="16" height="3" rx="1"/><rect x="4" y="16" width="16" height="4" rx="1"/>'),
  chart: svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>'),
  bubble: svg('<path d="M4 5h16v11H9l-5 4z"/><path d="M12 8v3M12 13.5v.5"/>'),
  search: svg('<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>'),
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>'),
  more: svg('<circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/>'),
  filter: svg('<path d="M4 6h16M7 12h10M10 18h4"/>'),
  play: svg('<path d="M8 5v14l11-7z" fill="currentColor"/>', 14),
  undo: svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', 16),
  pencil: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/>', 16),
  copy: svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>', 16),
  check: svg('<path d="m5 12 5 5 9-10"/>', 22),
  map: svg('<rect x="4" y="4" width="5" height="5" rx="1"/><rect x="10" y="4" width="5" height="5" rx="1"/><rect x="16" y="4" width="4" height="5" rx="1"/><rect x="4" y="10" width="5" height="5" rx="1"/><rect x="10" y="10" width="5" height="5" rx="1"/><rect x="4" y="16" width="5" height="4" rx="1"/>'),
  shield: svg('<path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6z"/>', 16),
};

// ---------- shared CSS ----------
const CSS = `
@font-face{font-family:UthmanicHafs;src:url('../public/fonts/uthmanic-hafs/UthmanicHafs1Ver18.woff2') format('woff2')}
.ar{font-family:UthmanicHafs,serif;direction:rtl}
.vb{padding:0 0 28px}
.vb .arl{font-size:30px;line-height:2;text-align:right}
.vb .w{display:inline-block;padding:0 1px;border-radius:4px}
.vb .w.m{background:var(--l2)}
.vb .end{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border:1px solid var(--l4);border-radius:50%;font-size:16px;vertical-align:middle;margin:0 4px}
.vkey{display:inline-flex;align-items:center;height:26px;padding:0 10px;border-radius:999px;background:var(--l1);border:1px solid var(--l2);font:600 12px/1 -apple-system,system-ui,sans-serif;direction:ltr;vertical-align:middle;margin-right:6px}
.vb .tr{font-size:17px;line-height:24px;max-width:62ch;color:#333;margin-top:6px}
@media (max-width:767px){.vb .arl{font-size:24px}}
*{box-sizing:border-box;margin:0;padding:0}
:root{--bg:#f1f1f1;--paper:#fbfbfb;--l1:#e9e9e9;--l2:#dadada;--l3:#c2c2c2;--l4:#9a9a9a;--ink:#1f1f1f;--mute:#6a6a6a;--dark:#3b3b3b}
html,body{height:100%}
body{font:15px/1.35 -apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,system-ui,sans-serif;background:var(--bg);color:var(--ink);-webkit-font-smoothing:antialiased}
button{font:inherit;color:inherit;cursor:default}
img{display:block}
.mute{color:var(--mute)} .sm{font-size:13px} .xs{font-size:11px} .b{font-weight:600} .num{font-variant-numeric:tabular-nums}
.caps{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--mute)}
.row{display:flex;align-items:center;gap:8px} .grow{flex:1;min-width:0} .center{justify-content:center}
.trunc{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* controls */
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:44px;padding:0 18px;border-radius:999px;background:var(--paper);border:1px solid var(--l3);font-weight:500;white-space:nowrap}
.btn.primary{background:var(--dark);border-color:var(--dark);color:#fff}
.btn.danger{border-color:var(--l4);font-weight:600}
.btn.block{width:100%}
.btn.sm{height:34px;padding:0 12px;font-size:13px}
.circle{width:44px;height:44px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--paper);border:1px solid var(--l3);color:var(--ink);flex:none}
.cap{display:inline-flex;align-items:center;gap:8px;height:44px;padding:0 14px;border-radius:999px;background:var(--paper);border:1px solid var(--l3);white-space:nowrap}
.seg{display:flex;background:var(--l1);border:1px solid var(--l2);border-radius:999px;padding:3px;gap:2px}
.seg>span{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:0 8px;border-radius:999px;font-size:14px;color:var(--mute);white-space:nowrap}
.seg>span.on{background:var(--paper);color:var(--ink);font-weight:600;box-shadow:0 0 0 1px var(--l3)}
.chip{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 12px;border-radius:999px;background:var(--l1);border:1px solid var(--l2);font-size:13px}
.badge{display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:22px;padding:0 6px;border-radius:7px;background:var(--l2);font-size:12px;font-weight:600}
.kbd{font-size:11px;border:1px solid var(--l3);border-radius:5px;padding:0 4px;color:var(--mute)}
.ring{width:16px;height:16px;border-radius:50%;border:2px solid var(--l4);border-right-color:transparent;flex:none}
.dot{width:8px;height:8px;border-radius:50%;background:var(--dark);flex:none}
.card{background:var(--paper);border:1px solid var(--l2);border-radius:22px}
.inset{background:var(--paper);border:1px solid var(--l2);border-radius:18px;overflow:hidden}
.inset>.li{display:flex;align-items:center;gap:12px;min-height:52px;padding:8px 16px;border-top:1px solid var(--l1)}
.inset>.li:first-child{border-top:0}
.chev{color:var(--l4);font-size:20px;line-height:1}
.grp-h{display:flex;justify-content:space-between;align-items:baseline;padding:20px 6px 8px}
.foot{font-size:13px;color:var(--mute);padding:8px 6px 0}
.sk{background:var(--l2);border-radius:8px}
@media (max-width:767px){.inset>.li.stk{flex-direction:column;align-items:stretch;gap:6px}.inset>.li.stk>span:first-child{width:auto!important}}
/* visibility by breakpoint */
@media (max-width:767px){.only-wide,.only-tablet,.only-desktop{display:none!important}}
@media (min-width:768px){.only-phone{display:none!important}}
@media (min-width:768px) and (max-width:1023px){.only-desktop{display:none!important}}
@media (min-width:1024px){.only-tablet,.no-desktop{display:none!important}}

/* ---------- tab bars ---------- */
.tabbar{display:flex;gap:2px;padding:4px;background:var(--paper);border:1px solid var(--l3);border-radius:999px;box-shadow:0 6px 20px rgb(0 0 0/.08)}
.tabbar .t{display:flex;flex-direction:column;align-items:center;justify-content:center;width:60px;height:46px;border-radius:999px;font-size:10px;color:var(--mute);gap:1px}
.tabbar .t.on{background:var(--l1);color:var(--ink);font-weight:600}
.tabpill{display:flex;gap:2px;padding:4px;background:var(--paper);border:1px solid var(--l3);border-radius:999px;box-shadow:0 6px 20px rgb(0 0 0/.08)}
.tabpill .t{display:flex;align-items:center;gap:6px;height:34px;padding:0 14px;border-radius:999px;font-size:14px;color:var(--mute)}
.tabpill .t.on{background:var(--l1);color:var(--ink);font-weight:600}

/* ---------- session pill ---------- */
.pill{display:flex;align-items:center;gap:4px;height:56px;padding:6px;background:var(--paper);border:1px solid var(--l3);border-radius:999px;box-shadow:0 6px 20px rgb(0 0 0/.08);min-width:0}
.pill .main{flex:1;min-width:0;overflow:hidden;height:44px;border-radius:999px;display:flex;align-items:center;justify-content:center;gap:8px;background:var(--dark);color:#fff;font-weight:600;font-size:14px;padding:0 12px;white-space:nowrap}
.pill .opt{width:40px;height:44px;border-radius:999px;display:flex;align-items:center;justify-content:center;color:var(--mute);flex:none}
.pill .tog{flex:1;min-width:0;height:44px;display:flex;align-items:center;gap:8px;padding:0 6px 0 10px;border-radius:999px;font-size:14px}
.pill .fin{height:44px;padding:0 16px;border-radius:999px;background:var(--l1);border:1px solid var(--l2);display:flex;align-items:center;font-weight:600;font-size:14px;flex:none}
.cnt{font-weight:700}

/* ---------- reader ---------- */
body.reader{overflow:hidden}
.topband{position:fixed;left:0;right:0;top:0;height:60px;display:flex;align-items:center;justify-content:space-between;padding:8px 12px;z-index:5}
.topband .mid{position:absolute;left:50%;top:10px;transform:translateX(-50%)}
.title-cap{display:inline-flex;align-items:center;gap:8px;height:44px;padding:0 14px 0 10px;border-radius:999px;background:var(--paper);border:1px solid var(--l3)}
.title-cap img{height:26px}
.stage{position:absolute;left:0;right:0;top:60px;display:flex;justify-content:center}
.col{display:flex;flex-direction:column;align-items:center}
.page{background:var(--paper);border-radius:6px;overflow:hidden;position:relative}
.page>img{width:100%;height:100%;object-fit:cover;object-position:top}
.status{height:40px;width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px}
.status .folio{flex:1;text-align:center;font-size:15px;color:var(--mute)}
.status .pchev{width:44px;height:40px;display:flex;align-items:center;justify-content:center;font-size:24px;color:var(--mute)}
.msg{display:flex;align-items:center;gap:10px;height:38px;max-width:420px;margin:0 auto;padding:0 6px 0 14px;border-radius:999px;background:var(--paper);border:1px solid var(--l3);box-shadow:0 4px 14px rgb(0 0 0/.08);font-size:14px;white-space:nowrap}
.msg .act{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 12px;border-radius:999px;background:var(--l1);border:1px solid var(--l2);font-weight:600}
.msg.err{border-width:2px;border-color:var(--l4)}
.msg .t{overflow:hidden;text-overflow:ellipsis;min-width:0}
.status{position:relative}
.status .mid{flex:1;min-width:0;display:flex;justify-content:center}
.msg.long{position:absolute;top:2px;left:0;right:0;height:auto;min-height:38px;max-width:none;white-space:normal;border-radius:18px;padding:6px 6px 6px 14px;font-size:13px;line-height:17px;z-index:2}
.msg.long .t{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
@media (min-width:1024px){.msg.long{left:50%;right:auto;transform:translateX(-50%);width:420px}}
.bottomrow{position:fixed;left:12px;right:12px;bottom:12px;display:flex;align-items:center;gap:8px;z-index:6}
.dock{position:fixed;right:24px;bottom:24px;width:340px;z-index:6}
.dock-tab{position:fixed;left:50%;transform:translateX(-50%);bottom:20px;width:380px;z-index:6}
.marg{position:absolute;top:0;bottom:40px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:var(--mute);font-size:12px}
.arrow{width:48px;height:48px;border-radius:50%;background:var(--paper);border:1px solid var(--l3);display:flex;align-items:center;justify-content:center;font-size:26px;color:var(--ink)}

/* phone reader geometry */
@media (max-width:767px){
  .stage{top:60px}
  .col{width:calc(100vw - 28px)}
  .page{width:100%;aspect-ratio:362/630}
  .page.scroll{aspect-ratio:auto;height:calc(100vh - 60px - 40px - 88px)}
}
/* tablet/desktop reader geometry */
@media (min-width:768px){
  .topband{height:64px;padding:10px 24px}
  .stage{top:68px}
  .page{height:min(738px,calc(100vh - 68px - 40px - 16px));aspect-ratio:430/738}
  .page.scroll{aspect-ratio:auto;width:640px;height:calc(100vh - 68px - 40px - 16px)}
  .col{position:relative}
}
@media (min-width:768px) and (max-width:1023px){
  .page{height:calc(100vh - 68px - 40px - 96px)}
  .page.scroll{width:600px;height:calc(100vh - 68px - 40px - 96px)}
}

/* ---------- overlays ---------- */
.dim{position:fixed;inset:0;background:rgb(80 80 80/.28);z-index:20}
.sheet{position:fixed;z-index:21;background:var(--paper);border:1px solid var(--l3);box-shadow:0 20px 50px rgb(0 0 0/.18);display:flex;flex-direction:column;overflow:hidden}
.grab{width:40px;height:5px;border-radius:3px;background:var(--l3);margin:8px auto 2px;flex:none}
.sheet .hd{display:flex;align-items:flex-start;gap:12px;padding:12px 20px 10px}
.sheet .bd{flex:1;overflow:hidden;padding:4px 20px 16px;display:flex;flex-direction:column;gap:14px}
.sheet .ft{display:flex;gap:10px;padding:12px 20px 20px;border-top:1px solid var(--l1)}
@media (max-width:767px){
  .sheet.bottom{left:8px;right:8px;bottom:8px;border-radius:34px}
  .sheet.center{left:8px;right:8px;bottom:8px;border-radius:34px}
  .sheet.right{left:8px;right:8px;bottom:8px;border-radius:34px}
}
@media (min-width:768px){
  .sheet.bottom.keep{left:50%;transform:translateX(-50%);width:480px;bottom:auto;top:12vh;border-radius:28px}
  .sheet.right{right:24px;top:72px;bottom:24px;width:360px;border-radius:28px}
  .sheet.center{left:50%;top:50%;transform:translate(-50%,-50%);border-radius:28px}
}
.pop{position:absolute;z-index:21;background:var(--paper);border:1px solid var(--l3);border-radius:20px;box-shadow:0 16px 40px rgb(0 0 0/.16);padding:12px 14px;display:flex;flex-direction:column;gap:10px}
.pop:before{content:"";position:absolute;top:-8px;left:var(--px,40px);width:14px;height:14px;background:var(--paper);border-left:1px solid var(--l3);border-top:1px solid var(--l3);transform:rotate(45deg)}
.alert{position:fixed;z-index:21;left:50%;top:50%;transform:translate(-50%,-50%);width:min(320px,calc(100vw - 48px));background:var(--paper);border:1px solid var(--l3);border-radius:24px;box-shadow:0 20px 50px rgb(0 0 0/.18);padding:20px;display:flex;flex-direction:column;gap:10px;text-align:center}
.alert .acts{display:flex;flex-direction:column;gap:8px;margin-top:6px}
@media (min-width:768px){.alert{width:340px}.alert .acts{flex-direction:row}.alert .acts .btn{flex:1}}
.toast-top{position:fixed;z-index:30;top:16px;left:50%;transform:translateX(-50%)}

/* ---------- tab screens ---------- */
body.tabs{padding-bottom:110px}
.tbar{display:flex;align-items:center;justify-content:space-between;padding:10px 16px 0;height:54px}
.lt{padding:6px 16px 4px}
.lt h1{font-size:34px;line-height:41px;font-weight:700;letter-spacing:-.01em}
.lt .sub{font-size:15px;color:var(--mute)}
.wrap{padding:0 16px}
.stack{display:flex;flex-direction:column;gap:16px}
.hero{display:flex;align-items:flex-end;gap:12px;padding:20px}
.hero .big{font-size:64px;line-height:60px;font-weight:700}
.stat{padding:14px 16px}
.stat .v{font-size:26px;font-weight:700;line-height:1.1}
.cal{display:grid;grid-auto-flow:column;grid-template-rows:repeat(7,12px);gap:3px}
.cal i{width:12px;height:12px;border-radius:3px;background:var(--l1)}
.cal i.a{background:var(--l3)} .cal i.b{background:var(--l4)} .cal i.c{background:var(--dark)}
.qmap{display:grid;gap:3px}
.qmap i{aspect-ratio:1;border-radius:3px;background:var(--l1)}
.qmap i.a{background:var(--l3)} .qmap i.b{background:var(--l4)} .qmap i.c{background:var(--dark)}
.mrow img{height:40px;margin-left:auto}
.sticky-h{position:sticky;top:0;background:var(--bg);z-index:2}
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.edge{border-bottom:1px solid var(--l3);background:rgb(241 241 241/.94)}
.page.edge-top{box-shadow:inset 0 1px 0 var(--l3)}
.compact{position:fixed;left:0;right:0;top:0;height:54px;display:flex;align-items:center;justify-content:space-between;padding:0 12px;z-index:5}
.compact .ct{position:absolute;left:50%;transform:translateX(-50%);font-weight:600;font-size:17px}
.calg{display:grid;gap:3px;grid-template-rows:14px repeat(7,var(--c))}
.calg i{width:var(--c);height:var(--c);border-radius:3px;background:var(--l1)}
.calg i.a{background:var(--l3)} .calg i.b{background:var(--l4)} .calg i.c{background:var(--dark)}
.calg .ml{font-size:10px;color:var(--mute);white-space:nowrap;align-self:end}
.calg .wd{font-size:10px;color:var(--mute);line-height:var(--c)}
.qmapg{display:grid;gap:3px;align-items:center}
.qmapg i{aspect-ratio:1;border-radius:3px;background:var(--l1)}
.qmapg i.a{background:var(--l3)} .qmapg i.b{background:var(--l4)} .qmapg i.c{background:var(--dark)}
.qmapg .jl{font-size:10px;color:var(--mute);white-space:nowrap;text-align:right;padding-right:4px}
.sw{display:inline-block;width:12px;height:12px;border-radius:3px;border:1px solid var(--l2)}
.circle.pressed{background:var(--dark);border-color:var(--dark);color:#fff}
.seg.icons>span{width:40px;flex:none;padding:0}
@media (min-width:768px){
  body.tabs{padding-bottom:40px}
  .tbar{display:none}
  .shell{padding-top:72px}
  .lt{padding:12px 0 4px}
  .wrap{padding:0}
}
.content{margin:0 auto}
@media (min-width:768px){.content{max-width:640px}}
@media (min-width:1024px){.content.w960{max-width:960px}.content.w720{max-width:720px}}
.grid12{display:grid;grid-template-columns:repeat(12,1fr);gap:24px}
.split{display:grid;grid-template-columns:300px 1fr;gap:24px;max-width:1044px;margin:0 auto}
.split.s380{grid-template-columns:380px 1fr;max-width:1124px}
.pane{position:sticky;top:72px;align-self:start}
.toprail{position:fixed;left:0;right:0;top:0;height:64px;display:flex;align-items:center;justify-content:space-between;padding:10px 24px;z-index:5}
.pinned{position:fixed;left:12px;right:12px;bottom:84px;z-index:6}
`;

// ---------- primitives ----------
const tabsList = [['Read', I.book], ['Progress', I.chart], ['Mistakes', I.bubble]];
const tabbar = (on) =>
  `<nav class="tabbar" aria-label="Main">${tabsList.map(([n, ic]) => `<span class="t${n === on ? ' on' : ''}">${ic}<span>${n}</span></span>`).join('')}</nav>`;
const tabpill = (on) =>
  `<nav class="tabpill" aria-label="Main">${tabsList.map(([n, ic]) => `<span class="t${n === on ? ' on' : ''}">${ic}${n}</span>`).join('')}</nav>`;

const titleCap = (verses) =>
  `<span class="title-cap" role="button" aria-label="Jump to surah, verse or page"><img src="assets/surah-glyph.png" alt="Ali 'Imran"><span class="sm mute">Juz 3${verses ? ' · Page 50' : ''}</span><span class="kbd only-desktop">⌘K</span><span class="mute">⌄</span></span>`;

const pillIdle = (wide) =>
  `<div class="pill" data-session-bar="idle"><span class="main" aria-label="Start recitation">${I.play} <span class="only-phone">Start</span><span class="only-wide">Start recitation</span></span><span class="opt" title="Surah, pages or juz…">⌄</span></div>`;
const pillLive = (scope = 'Free recitation', count = 5, clock = '12:34') =>
  `<div class="pill" data-session-bar="active"><span class="tog" data-session-toggle><span class="dot"></span><span class="num b">${clock}</span><span class="mute">·</span><span class="cnt num">${count}</span><span class="mute">·</span><span class="mute">${scope}</span><span class="grow"></span><span class="mute">⌃</span></span><span class="fin">Finish</span></div>`;
const pillMini = () =>
  `<div class="pill" data-live-session-link style="flex:1"><span class="tog"><span class="dot"></span><span class="num b">12:34</span><span class="mute">·</span><span class="cnt">5</span><span class="grow"></span><span class="chev">›</span></span></div>`;

// ---------- reader composition ----------
function readerTop({ verses = false } = {}) {
  return `<header class="topband" data-chrome>
    ${titleCap(verses)}
    <span class="mid only-wide">${tabpill('Read')}</span>
    <span class="row">
      <span class="circle only-phone" aria-label="${verses ? 'Switch to mushaf' : 'Switch to verse by verse'}">${verses ? I.book : I.rows}</span>
      <span class="seg icons only-wide" role="group" aria-label="Layout"><span class="${verses ? '' : 'on'}" aria-label="Mushaf layout" aria-pressed="${!verses}">${I.book}</span><span class="${verses ? 'on' : ''}" aria-label="Verse by verse layout" aria-pressed="${verses}">${I.rows}</span></span>
      <span class="circle" aria-label="Reading settings" style="font-weight:600">Aa</span>
    </span>
  </header>`;
}

function statusLine({ msg = null, folio = '٥٠' } = {}) {
  // Short messages sit between the page chevrons; only the folio yields. Long ones wrap to at most
  // two lines and grow downward into the band gap, never up into the page.
  const m = msg
    ? `<div class="msg${msg.err ? ' err' : ''}${msg.long ? ' long' : ''}" role="status" aria-live="polite">${msg.dot ? '<span class="dot"></span>' : ''}<span class="t">${msg.text}</span>${msg.act ? `<span class="act">${msg.ring ? '<span class="ring"></span>' : ''}${msg.act}</span>` : ''}</div>`
    : '';
  // The two rare long strings (F123, F127) take the full column width for their few seconds.
  if (msg && msg.long) return `<div class="status" data-chrome data-status-line>${m}</div>`;
  const mid = msg ? `<span class="mid">${m}</span>` : `<span class="folio" aria-label="Page 50">${folio}</span>`;
  return `<div class="status" data-chrome data-status-line><span class="pchev no-desktop" aria-label="Next page">‹</span>${mid}<span class="pchev no-desktop" aria-label="Previous page">›</span></div>`;
}

function readerPage({ img = 'mushaf', verses = false, content = null, extra = '', edge = false } = {}) {
  const v = img === 'mushaf' ? '' : '-' + img.replace('mushaf-', '');
  const ph = verses ? 'verses-phone' : `mushaf-phone${v}`;
  const dt = verses ? 'verses-desktop' : `mushaf-desktop${v}`;
  const body =
    content ??
    `<img class="only-phone" src="assets/${ph}.png" alt="Quran page 50"><img class="only-wide" src="assets/${dt}.png" alt="Quran page 50">`;
  return `<div class="page${verses ? ' scroll' : ''}${edge ? ' edge-top' : ''}"${edge ? ' data-scroll-edge="on"' : ''} data-ayat>${body}${extra}</div>`;
}

function reader({ title, session = 'idle', img = 'mushaf', verses = false, msg = null, overlay = '', pageContent = null, pageExtra = '', scope, edge = false }) {
  const pill = session === 'idle' ? pillIdle() : pillLive(scope);
  // Live: the pill takes the whole row. Progress and Mistakes stay reachable through the title
  // capsule's palette (Pages group); the tab bar returns on Finish.
  const phoneRow =
    session === 'idle'
      ? `<div class="bottomrow only-phone" data-chrome>${tabbar('Read')}<div style="flex:1;min-width:0">${pill}</div></div>`
      : `<div class="bottomrow only-phone" data-chrome><div style="flex:1;min-width:0">${pill}</div></div>`;
  return page(title, 'reader', `
  ${readerTop({ verses })}
  <main class="stage" data-layout="${verses ? 'verses' : 'mushaf'}">
    <div class="col">
      <span class="marg only-desktop" style="right:calc(100% + 56px)" data-chrome><span class="arrow" aria-label="Next page">‹</span></span>
      ${readerPage({ img, verses, content: pageContent, extra: pageExtra, edge })}
      ${statusLine({ msg })}
      <span class="marg only-desktop" style="left:calc(100% + 56px)" data-chrome><span class="arrow" aria-label="Previous page">›</span></span>
    </div>
  </main>
  ${phoneRow}
  <div class="dock-tab only-tablet" data-chrome>${pill}</div>
  <div class="dock only-desktop" data-chrome>${pill}</div>
  ${overlay}`);
}

// ---------- tab-screen composition ----------
function tabScreen({ title, tab, live = false, back = null, body, pinned = '', scrolled = false }) {
  const phoneRow = live
    ? `<div class="bottomrow only-phone" data-chrome>${tabbar(tab)}${pillMini()}</div>`
    : `<div class="bottomrow only-phone" data-chrome>${tabbar(tab)}</div>`;
  const leading = back ? `<span class="cap">‹ ${back}</span>` : '<span></span>';
  const liveCap = live ? `<span class="cap" data-live-session-link><span class="dot"></span>Continue recitation <span class="num mute">12:34</span></span>` : '';
  return page(title, 'tabs', `
  <header class="toprail only-wide${scrolled ? ' edge' : ''}" data-chrome data-scroll-edge="${scrolled ? 'on' : 'off'}">
    ${leading}
    <span style="position:absolute;left:50%;transform:translateX(-50%)">${tabpill(tab)}</span>
    <span class="row">${liveCap}<span class="cap">${I.search}<span class="sm">Search</span><span class="kbd">⌘K</span></span><span class="circle" aria-label="Settings">${I.gear}</span></span>
  </header>
  <div class="shell">${body}</div>
  ${pinned}
  ${phoneRow}`);
}

const phoneBar = (back) =>
  `<div class="tbar only-phone" data-scroll-edge="off">${back ? `<span class="cap">‹ ${back}</span>` : '<span></span>'}<span class="row"><span class="circle" aria-label="Search">${I.search}</span><span class="circle" aria-label="Settings">${I.gear}</span></span></div>`;

function page(title, cls, inner) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WF · ${title}</title><link rel="stylesheet" href="wf.css"></head><body class="${cls}">${inner}</body></html>`;
}

// ---------- content helpers ----------
const mistakeRows = (n, offset = 0, { session = false } = {}) => {
  const data = [
    ['×8', '3:3', 'last today'], ['×8', '3:7', 'last 4 days ago'], ['×8', '3:5', 'last 5 days ago'], ['×8', '3:8', 'last 10 days ago'],
    ['×6', '3:51', 'last yesterday'], ['×6', '3:3', 'last 2 days ago'], ['×6', '3:2', 'last 2 months ago'], ['×5', '3:2', 'last 7 days ago'],
  ];
  return data.slice(offset, offset + n).map(([c, k, t], i) =>
    `<div class="li mrow" data-mistake-row><span class="badge">${session ? ['×2', '×1', '×1', '×1'][i % 4] : c}</span><span><div class="num">${k}</div><div class="xs mute">${session ? `this session · ${c} all time` : t}</div></span><img src="assets/mrow${(offset + i) % 8}.png" alt="Arabic word in context"><span class="chev">›</span></div>`).join('');
};
// Activity calendar (F223): weeks start Monday, last column holds today (Thu 10 Dec 2026).
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const TODAY = new Date(Date.UTC(2026, 11, 10));
const LASTMON = new Date(Date.UTC(2026, 11, 7));
const addD = (d, n) => new Date(d.getTime() + n * 864e5);
const calStart = (weeks) => addD(LASTMON, -7 * (weeks - 1));
const calRange = (weeks) => {
  const a = calStart(weeks);
  const y = a.getUTCFullYear() !== 2026 ? ` ${a.getUTCFullYear()}` : '';
  return `Last ${weeks} weeks · ${a.getUTCDate()} ${MON[a.getUTCMonth()]}${y} – 10 Dec 2026`;
};
const calendar = (weeks, c) => {
  const start = calStart(weeks);
  let h = `<div class="calg" style="--c:${c}px;grid-template-columns:26px repeat(${weeks},${c}px)" data-calendar aria-label="${calRange(weeks)}">`;
  let prevM = -1, lastLabel = -9;
  for (let w = 0; w < weeks; w++) {
    const m = addD(start, 7 * w).getUTCMonth();
    if (m !== prevM) { if (w - lastLabel >= 3 && !(w === 0 && addD(start, 14).getUTCMonth() !== m)) { h += `<span class="ml" style="grid-column:${w + 2};grid-row:1">${MON[m]}</span>`; lastLabel = w; } prevM = m; }
  }
  ['Mon', '', 'Wed', '', 'Fri', '', ''].forEach((t, d) => { if (t) h += `<span class="wd" style="grid-column:1;grid-row:${d + 2}">${t}</span>`; });
  for (let w = 0; w < weeks; w++) for (let d = 0; d < 7; d++) {
    const day = addD(start, 7 * w + d);
    if (day > TODAY) continue;
    const recent = w > weeks - 11;
    const r = (w * 7 + d * 3) % 9;
    const lv = recent ? (r < 2 ? 0 : r < 5 ? 1 : r < 8 ? 2 : 3) : 0;
    h += `<i data-day data-level="${lv}" class="${['', 'a', 'b', 'c'][lv]}" style="grid-column:${w + 2};grid-row:${d + 2}"></i>`;
  }
  return h + '</div>';
};
// Quran map with juz markers on each row (F226): 20 cols = one juz per row, 40 cols = two.
const JUZ = [1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582];
const qmapGrid = (cols) => {
  let h = `<div class="qmapg" style="grid-template-columns:${cols > 20 ? 52 : 34}px repeat(${cols},1fr)">`;
  for (let r = 0; r * cols < 604; r++) {
    const lo = r * cols + 1, hi = Math.min(604, lo + cols - 1);
    const js = JUZ.map((p, i) => [p, i + 1]).filter(([p]) => p >= lo && p <= hi).map(([, j]) => j);
    h += `<span class="jl" data-juz-marker>${js.length ? 'Juz ' + js.join('·') : ''}</span>`;
    for (let i = lo; i <= lo + cols - 1; i++) {
      if (i > 604) { h += '<span></span>'; continue; }
      const hot = i <= 60 || i >= 582;
      const q = (i * 7) % 11;
      h += `<i data-page-cell="${i}" class="${hot ? (q < 4 ? '' : q < 7 ? 'a' : q < 9 ? 'b' : 'c') : ''}"></i>`;
    }
  }
  return h + '</div>';
};
const qmapCells = (n) => {
  let s = '';
  for (let i = 1; i <= n; i++) {
    const hot = i <= 60 || i >= 582;
    const r = (i * 7) % 11;
    s += `<i data-page-cell="${i}" class="${hot ? (r < 4 ? '' : r < 7 ? 'a' : r < 9 ? 'b' : 'c') : ''}"></i>`;
  }
  return s;
};
const surahRows = (n, linkLabel = true) => {
  const d = [[2, 'Al-Baqarah', 'The Cow', 246], [3, "Ali 'Imran", 'Family of Imran', 101], [81, 'At-Takwir', 'The Overthrowing', 12], [1, 'Al-Fatihah', 'The Opener', 8], [86, 'At-Tariq', 'The Nightcommer', 8], [104, 'Al-Humazah', 'The Traducer', 6], [114, 'An-Nas', 'Mankind', 6], [103, "Al-'Asr", 'The Declining Day', 5]];
  return d.slice(0, n).map(([no, n1, n2, c], i) =>
    `<div class="li" data-surah-row data-count="${c}"><span class="xs mute num" style="width:22px">${no}</span><span class="grow"><div>${n1} <span class="xs mute">${n2}</span></div><div style="height:4px;border-radius:2px;background:var(--l1);margin-top:6px"><div style="height:4px;border-radius:2px;background:var(--l4);width:${Math.max(4, Math.round((c / 246) * 100))}%"></div></div></span><img src="assets/sname${i}.png" alt="" style="height:30px"><span class="num b">${c}</span><span class="chev">›</span></div>`).join('');
};
const sessionRows = (rows) => rows.map(([d, t, title, m, dur, bold]) =>
  `<div class="li" data-session-row><span style="width:92px"><div>${d}</div><div class="xs mute num">${t}</div></span><span class="grow trunc ${bold ? '' : 'mute'}">${title}</span><span style="text-align:right"><div class="sm"><b>${m}</b> mistakes</div><div class="xs mute">${dur}</div></span><span class="chev">›</span></div>`).join('');
const DEC = [['Today', '19:19', 'Free recitation', 4, '< 1 min'], ['Yesterday', '11:15', 'Free recitation', 6, '8 min'], ['Tue 8 Dec', '20:38', 'Free recitation', 5, '7 min'], ['Mon 7 Dec', '12:18', 'Pages 50–52', 6, '21 min', 1], ['Sun 6 Dec', '18:46', 'Free recitation', 10, '44 min'], ['Sat 5 Dec', '19:29', 'Juz 30', 6, '44 min', 1], ['Thu 3 Dec', '11:06', 'Free recitation', 10, '21 min']];
const NOV = [['Mon 30 Nov', '16:00', 'Free recitation', 5, '49 min'], ['Sun 29 Nov', '06:39', 'Free recitation', 10, '46 min'], ['Sat 28 Nov', '10:07', 'Morning review', 5, '17 min', 1]];

// ---------- screens ----------
const files = {};
const S = (name, title, html, note) => { files[name] = { title, html, note }; };

// Reader idle
S('reader', 'Reader · mushaf, idle', reader({ title: 'Reader idle' }), 'Idle reader. Phone: one bottom row = tab bar + Start pill; folio row carries page chevrons. Desktop: title capsule (search, ⌘K) left, tab pill centre, [layout icons][Aa] right; caption-free arrows in the margins; pill in the right margin.');

// Reader states (status line)
S('reader-idle-undo', 'Reader · idle + popover mark undo', reader({ title: 'Idle + undo', msg: { text: 'Marked', act: 'Undo', ring: 1 } }), 'F141 undo shows in the status line under the page, never over text.');
S('reader-idle-range', 'Reader · idle + range armed', reader({ title: 'Idle + range', msg: { text: 'Tap the last word', act: '✕ Cancel', dot: 1 } }), 'F114 range outside a session.');
S('reader-clear-undo', 'Reader · idle + clear-marks undo (8 s)', reader({ title: 'Clear undo', msg: { text: 'Cleared 3 marks', act: 'Undo', ring: 1 } }), 'F143 destructive undo, same place, 8 s ring.');
S('reader-session', 'Reader · live session', reader({ title: 'Live', session: 'live', img: 'mushaf-session' }), 'Live. Phone: the pill takes the whole row and shows the full scope; Progress and Mistakes are in the title capsule palette (Pages); the tab bar returns on Finish. Timer, count and Finish never move.');
S('reader-session-undo', 'Reader · live + mark undo', reader({ title: 'Live + undo', session: 'live', img: 'mushaf-session', msg: { text: 'Marked ×2', act: 'Undo', ring: 1 } }), 'F104/F105: status line, 2.5 s ring; newest replaces. The capsule sits between the chevrons; only the folio yields.');
S('reader-session-range', 'Reader · live + range armed', reader({ title: 'Live + range', session: 'live', img: 'mushaf-range', msg: { text: 'Tap the last word', act: '✕ Cancel', dot: 1 } }), 'F110–F113: the hint sits right under the page between the chevrons, outranks routine undo.');
S('reader-session-error', 'Reader · live + save failed', reader({ title: 'Live + error', session: 'live', img: 'mushaf-session', msg: { text: 'Could not save that change. Please try again.', err: 1 } }), 'F126 error tone in the status line.');

S('reader-session-newsession', 'Reader · live + new session after idle (long, with Undo)', reader({ title: 'New session', session: 'live', img: 'mushaf-session', msg: { text: 'Marked · new session (the earlier one ended after 30 idle min)', act: 'Undo', ring: 1, long: 1 } }), 'F123: a long string with Undo takes the column width, wraps to at most two lines and grows downward into the band gap. Rare (once after a 30 min idle), so the chevrons yield for its 4 s.');
S('reader-storage-blocked', 'Reader · storage blocked (long, 12 s)', reader({ title: 'Storage blocked', msg: { text: 'This browser is not letting Hifz Reader save. Mistakes cannot be recorded here.', err: 1, long: 1 } }), 'F127: 80 characters, error tone, column width, two lines at most, grows downward, never over the page. Once per load; the chevrons yield for its 12 s.');

// Live marks sheet
const liveMarksBody = `
  <div class="hd"><span class="grow"><div class="b" style="font-size:17px">Marked in this session</div><div class="sm mute num">5 marks · 4 words · 12:34</div></span><span class="fin btn sm">Finish</span></div>
  <div style="padding:0 20px 8px"><div class="msg" style="margin:0"><span class="t">Removed one mark (×1 left)</span><span class="act"><span class="ring"></span>Undo</span></div></div>
  <div class="bd" style="padding-top:0">
    <div class="inset">${['×2', '×1', '×1', '×1'].map((c, i) => `<div class="li" data-live-mark><span class="num sm mute" style="width:28px">${['3:3', '3:3', '3:4', '3:4'][i]}</span><span class="b">${c}</span><img src="assets/mrow${[5, 0, 1, 2][i]}.png" alt="" style="height:36px;margin-left:auto"><span class="circle" style="width:36px;height:36px" data-remove-mark aria-label="Remove one mark">−</span></div>`).join('')}</div>
    <div class="foot">Tap a row to go to the word. − removes one mark.</div>
  </div>`;
S('reader-live-marks', 'Reader · live marks sheet', reader({
  title: 'Live marks', session: 'live', img: 'mushaf-session',
  overlay: `<div class="dim only-phone"></div><div class="sheet bottom only-phone" data-overlay data-live-panel style="height:62vh"><div class="grab"></div>${liveMarksBody}</div>
  <div class="sheet only-wide" data-overlay data-live-panel style="right:24px;bottom:96px;width:340px;border-radius:26px;max-height:60vh">${liveMarksBody}</div>`,
}), 'F117 as the expanded mini player. Phone: sheet with Finish mirrored. Desktop: non-modal card above the pill in the right margin.');

// Verses (built from the app's own page data and Uthmanic Hafs font)
const P50 = JSON.parse(fs.readFileSync(path.join(OUT, '..', 'public', 'data', 'page', '50.json'), 'utf8'));
const MISSED = new Set(['3:2:3', '3:2:4', '3:3:4']);
const verseBlocks = P50.verses.slice(0, 6).map((v) => {
  const ws = P50.words.slice(v.from, v.to);
  const ar = ws.map((w) => (w.e ? `<span class="end">${w.u}</span>` : `<span class="w${MISSED.has(w.k) ? ' m' : ''}" data-word-key="${w.k}">${w.u}</span>`)).join(' ');
  return `<div class="vb" data-verse-block="${v.k}"><div class="arl ar" lang="ar">${ar} <span class="vkey" data-verse-key-button>${v.k}</span></div><div class="tr" data-translation>${v.tr}</div></div>`;
}).join('');
const versesContent = `<div style="padding:16px 22px;height:100%;overflow:hidden">
  <div style="text-align:center;padding:4px 0 14px;border-bottom:1px solid var(--l2);margin-bottom:14px" data-surah-heading><img src="assets/surah-glyph.png" alt="Ali 'Imran" style="height:34px;margin:0 auto"><div class="caps" style="font-size:11px;margin-top:4px">Ali 'Imran · Family of Imran · 200 verses</div><div class="ar" style="font-size:26px;margin-top:8px">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div></div>
  ${verseBlocks}</div>`;
S('reader-verses', 'Reader · verse by verse (scrolled)', reader({ title: 'Verses', verses: true, pageContent: versesContent, edge: true }), 'Verse key moves inline to the end of the Arabic line (RTL); 32 px between verses; the column scrolls between bands. Drawn scrolled: F020 scroll edge (hairline) on the column once it scrolls more than 4 px.');

// Loading / error
const skel = `<div style="padding:24px 18px;display:flex;flex-direction:column;gap:22px;height:100%" role="status" aria-label="Loading page">${Array.from({ length: 15 }, (_, i) => `<div class="sk" style="height:18px;width:${i === 0 ? 60 : i === 1 ? 45 : 100}%;margin:0 auto"></div>`).join('')}</div>`;
S('reader-loading', 'Reader · loading', reader({ title: 'Loading', pageContent: skel }), 'F034/F046: skeleton inside the same page frame; nothing shifts when it loads.');
const err = `<div style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center" role="alert"><div class="b">This page could not be loaded.</div><div class="sm mute">Check your connection.</div><span class="btn primary">Try again</span></div>`;
S('reader-error', 'Reader · error', reader({ title: 'Error', pageContent: err }), 'F044/F045/F305: error card centred in the page frame; folio and chevrons stay put.');

// Word popover
const popBody = `<div class="row" style="align-items:flex-start"><span class="grow"><div class="num sm mute">3:3:1</div><div class="b">He revealed</div><div class="xs mute">Missed 3× · last 2 days ago</div></span><span class="ar" style="font-size:30px" lang="ar">نَزَّلَ</span></div>
  <span class="btn primary sm block">Mark mistake</span><div class="row"><span class="btn sm grow">Meaning of verse</span><span class="btn sm grow">Clear marks</span></div>`;
S('word-popover', 'Reader · word popover', reader({
  title: 'Word popover',
  pageExtra: `<div class="pop only-phone" data-overlay data-word-popover style="left:10px;right:10px;top:22%;--px:250px">${popBody}</div><div class="pop only-wide" data-overlay data-word-popover style="width:300px;left:30%;top:20%;--px:150px">${popBody}</div>`,
}), 'F140–F144: compact header, one action row, pointer to the word; placed below the word line, never covering the word.');

// Ayah sheet
const ayahBody = `
  <div class="hd"><span class="grow"><div><b>Ali 'Imran</b> <span class="mute num">3:1</span></div><div class="sm mute">Family of Imran · Juz 3 · Page 50</div></span><img src="assets/surah-glyph.png" alt="" style="height:30px"><span class="circle" style="width:34px;height:34px">✕</span></div>
  <div class="bd">
    <div style="display:flex;justify-content:flex-end"><img src="assets/ayah-3-1.png" alt="Arabic of 3:1" style="height:44px"></div>
    <div>Alif, Lām, Meem.</div><div class="caps" style="font-size:11px">Saheeh International</div>
    <div class="caps" style="margin-top:6px">Word by word</div>
    <div class="inset"><div class="li"><span class="grow">Alif Laam Meem</span><span class="badge">2×</span><img src="assets/ayah-3-1.png" alt="" style="height:30px"></div></div>
  </div>
  <div class="ft"><span class="btn primary grow">↵ Go to verse</span><span class="btn grow">${I.copy}Copy translation</span></div>`;
S('ayah-sheet', 'Reader · ayah sheet', reader({
  title: 'Ayah sheet',
  overlay: `<div class="dim only-phone"></div><div class="sheet bottom only-phone" data-overlay data-ayah-sheet style="height:55vh"><div class="grab"></div>${ayahBody}</div>
  <div class="sheet right only-wide" data-overlay data-ayah-sheet style="bottom:auto;height:auto">${ayahBody}</div>`,
}), 'F090–F095: inset sheet with detents on phone; right inspector sized to content on desktop (no full-height empty body).');

// Start session
const startBody = `
  <div class="hd"><span class="grow"><div class="b" style="font-size:20px">Start recitation</div><div class="sm mute">Choose what you will recite. Tap any word you get wrong.</div></span><span class="circle" style="width:34px;height:34px">✕</span></div>
  <div class="bd">
    <div class="seg"><span class="on">Surah</span><span>Pages</span><span>Juz</span></div>
    <div class="inset">
      <div class="li" style="background:var(--l1)">${I.search}<span class="mute">Search surah by name or number</span></div>
      ${[[1, 'Al-Fatihah', 'p. 1'], [2, 'Al-Baqarah', 'p. 2'], [3, "Ali 'Imran", 'p. 50 ✓'], [4, 'An-Nisa', 'p. 77'], [5, "Al-Ma'idah", 'p. 106']].map(([n, s, p]) => `<div class="li"${n === 3 ? ' style="background:var(--l1)"' : ''}><span class="num mute" style="width:20px">${n}</span><span class="grow">${s}</span><span class="sm mute">${p}</span></div>`).join('')}
    </div>
    <div class="sm mute">Ali 'Imran · 200 verses · pages 50–76</div>
    <div><div class="sm b" style="margin-bottom:6px">Label <span class="mute">(optional)</span></div><div class="cap" style="width:100%;border-radius:14px;color:var(--mute)">e.g. Morning review</div></div>
  </div>
  <div class="ft"><span class="btn primary block">Start</span></div>`;
S('start-session', 'Start recitation sheet', reader({
  title: 'Start sheet',
  overlay: `<div class="dim"></div><div class="sheet bottom keep" data-overlay data-start-session-dialog style="max-height:calc(100vh - 40px)"><div class="grab only-phone"></div>${startBody}</div>`,
}), 'F103 as a sheet: search lives in the list header (no box in a box); Start pinned at the bottom in thumb reach.');

// Summary
const sumBody = (trivial) => trivial
  ? `<div style="padding:24px 22px 8px;text-align:center"><div class="b" style="font-size:20px">Nothing was recorded</div><div class="sm mute" style="margin-top:6px">No marks and under 30 seconds. Keep it in your history?</div></div>
     <div class="ft" style="border:0"><span class="btn grow">Keep</span><span class="btn danger grow" data-discard-session>Discard</span></div>`
  : `<div style="padding:22px 22px 6px;text-align:center">${I.check}<div class="b" style="font-size:20px;margin-top:4px">Session finished</div><div class="sm mute">Free recitation · 10 Dec, 19:19</div></div>
     <div style="text-align:center;padding:8px"><div style="font-size:56px;font-weight:700;line-height:1">5</div><div class="caps">Mistakes</div></div>
     <div class="row center" style="gap:40px;padding:6px 0 14px"><span style="text-align:center"><div class="b">5 s</div><div class="xs mute">Duration</div></span><span style="text-align:center"><div class="b">50</div><div class="xs mute">Pages</div></span></div>
     <div class="ft" style="flex-direction:column;border:0"><span class="btn primary block">Done</span><span class="sm" style="text-align:center;padding:6px">View session</span></div>`;
S('session-summary', 'Session summary', reader({
  title: 'Summary',
  overlay: `<div class="dim"></div><div class="sheet center" data-overlay data-session-summary style="width:min(420px,calc(100vw - 16px))"><div class="grab only-phone"></div>${sumBody(false)}</div>`,
}), 'F119: one hero number (mistakes), Done primary, View session demoted to text. Phone: rises from the pill.');
S('session-summary-trivial', 'Session summary · trivial', reader({
  title: 'Summary trivial',
  overlay: `<div class="dim"></div><div class="sheet center" data-overlay data-session-summary style="width:min(420px,calc(100vw - 16px))"><div class="grab only-phone"></div>${sumBody(true)}</div>`,
}), 'F120 Keep / Discard.');

// Settings
const settingsGroups = (dataOnly) => `
  ${dataOnly ? '' : `<div class="card" style="padding:16px;text-align:center" data-size-preview><div class="ar" style="font-size:30px" lang="ar">بِسْمِ <span style="background:var(--l2);border-radius:4px">ٱللَّهِ</span> <span style="background:var(--l3);border-radius:4px">ٱلرَّحْمَٰنِ</span></div><div class="xs mute" style="margin-top:6px">Preview · Uthmani · 1.0× · Full tint</div></div>
  <div><div class="caps" style="padding:0 6px 8px">Reading</div><div class="inset">
    <div class="li stk"><span style="width:64px">Script</span><span class="seg grow"><span class="on">Uthmani</span><span>Tajweed</span><span>IndoPak</span></span></div>
    <div class="li stk"><span style="width:64px">Layout</span><span class="seg grow"><span class="on">Mushaf</span><span>Verse by verse</span></span></div>
    <div class="li"><span style="width:64px">Size</span><span class="sm">A</span><span class="grow" style="height:4px;background:var(--l3);border-radius:2px;position:relative"><span style="position:absolute;left:25%;top:-8px;width:20px;height:20px;border-radius:50%;background:var(--paper);border:1px solid var(--l4)"></span></span><span>A</span><span class="num sm mute">1.0×</span></div>
  </div><div class="foot only-phone">On this phone the mushaf already fills the width; larger sizes apply to verse by verse.</div></div>
  <div><div class="caps" style="padding:0 6px 8px">Verse by verse</div><div class="inset">
    <div class="li"><span class="grow">Translation<div class="xs mute">Saheeh International</div></span><span style="width:46px;height:28px;border-radius:14px;background:var(--dark)"></span></div>
    <div class="li"><span class="grow">Word by word<div class="xs mute">English meaning under each word</div></span><span style="width:46px;height:28px;border-radius:14px;background:var(--l2)"></span></div>
  </div></div>
  <div><div class="caps" style="padding:0 6px 8px">Past mistakes</div><div class="inset"><div class="li"><span class="seg grow"><span>Off</span><span>Subtle</span><span class="on">Full</span></span></div></div><div class="foot">Words you have missed before are tinted; repeated and recent ones more strongly.</div></div>
  <div><div class="caps" style="padding:0 6px 8px">Appearance</div><div class="inset"><div class="li stk"><span style="width:64px">Theme</span><span class="seg grow"><span class="on">Light</span><span>Dark</span><span>System</span></span></div></div></div>`}
  <div><div class="caps" style="padding:0 6px 8px">Data</div><div class="inset">
    <div class="li"><span class="grow">Export backup</span><span class="chev">›</span></div>
    <div class="li"><span class="grow">Import backup</span><span class="chev">›</span></div>
    <div class="li">${I.shield}<span class="grow">Storage is not persistent yet<div class="xs mute">The browser may clear it when space runs low.</div></span><span class="btn sm">Keep my data safe</span></div>
  </div><div class="foot" data-backup-counts>46 sessions · 404 mistakes stored on this device. Imports merge; nothing is overwritten.</div></div>`;
const settingsSheet = (dataOnly) => `<div class="hd" role="dialog" aria-labelledby="st" aria-describedby="sd"><span class="grow"><div class="b" style="font-size:20px" id="st">Settings</div><div class="sr-only" id="sd">Changes apply as you make them.</div></span><span class="circle" style="width:34px;height:34px">✕</span></div><div class="bd" style="gap:18px;overflow:hidden">${settingsGroups(dataOnly)}</div>`;
S('settings', 'Settings sheet', reader({
  title: 'Settings',
  overlay: `<div class="dim only-phone"></div><div class="sheet bottom only-phone" data-overlay data-settings-sheet style="height:88vh"><div class="grab"></div>${settingsSheet(false)}</div>
  <div class="dim only-wide" style="background:rgb(80 80 80/.12)"></div><div class="sheet right only-wide" data-overlay data-settings-sheet>${settingsSheet(false)}</div>`,
}), 'F180–F189: live preview first (size, script, tint), inset groups; "Changes apply as you make them." is the sheet accessible description, not a visible line. At 1440 the sheet sits right of the page.');
S('settings-data', 'Settings sheet · Data group', tabScreen({
  title: 'Settings data', tab: 'Progress',
  body: `${phoneBar()}<div class="lt"><h1>Progress</h1></div>
  <div class="dim"></div><div class="sheet bottom only-phone" data-overlay style="height:62vh"><div class="grab"></div>${settingsSheet(true)}</div>
  <div class="sheet right only-wide" data-overlay>${settingsSheet(true)}</div>`,
}), 'F200–F205 from the gear on a tab screen: the same sheet, scrolled to Data.');

// Jump palette
const palGroups = (q) => q
  ? `<div class="caps" style="padding:4px 6px">Surahs</div><div class="inset"><div class="li" style="background:var(--l1)" data-jump-item><span class="grow"><div>36. Ya-Sin</div><div class="xs mute">Ya Sin · p. 440</div></span><span class="ar" style="font-size:22px">يسٓ</span></div></div>`
  : `<div class="row" style="flex-wrap:wrap;gap:6px">${['2:255', 'p 50', 'j 30', 'yaseen', 'amma'].map((c) => `<span class="chip num">${c}</span>`).join('')}</div>
     <div class="caps" style="padding:4px 6px">Actions</div><div class="inset"><div class="li" style="background:var(--l1)"><span class="grow">Start recitation<div class="xs mute">Choose a surah, pages or juz</div></span></div><div class="li"><span class="grow">Toggle theme</span></div><div class="li"><span class="grow">Switch layout</span></div></div>
     <div class="caps" style="padding:4px 6px">Pages</div><div class="inset"><div class="li">Progress</div><div class="li">Mistakes</div><div class="li">Sessions</div></div>`;
const palField = (q) => `<div class="cap" style="width:100%;border-radius:16px;height:48px">${I.search}<span class="${q ? '' : 'mute'} grow">${q || 'Surah, 2:255, p 50, j 30…'}</span></div>`;
const palette = (q) => `
  <div class="dim"></div>
  <div class="only-phone" data-overlay data-jump-palette style="position:fixed;z-index:21;left:8px;right:8px;bottom:8px;display:flex;flex-direction:column;gap:8px">
    <div class="card" style="padding:12px;display:flex;flex-direction:column;gap:8px;max-height:56vh;overflow:hidden">${palGroups(q)}</div>
    <div class="row">${palField(q)}<span class="circle">✕</span></div>
  </div>
  <div class="sheet only-wide" data-overlay data-jump-palette style="left:50%;top:18vh;transform:translateX(-50%);width:560px;border-radius:24px">
    <div style="padding:12px">${palField(q)}</div>
    <div style="padding:0 12px 12px;display:flex;flex-direction:column;gap:8px">${palGroups(q)}</div>
    <div class="row xs mute" style="padding:10px 16px;border-top:1px solid var(--l1);gap:16px"><span><span class="kbd">↑↓</span> navigate</span><span><span class="kbd">↵</span> open</span><span><span class="kbd">esc</span> close</span></div>
  </div>`;
S('jump-palette', 'Jump palette · empty', reader({ title: 'Palette', overlay: palette('') }), 'F160–F169: phone field at the bottom (thumb), results above; grammar chips teach the query language.');
S('jump-palette-query', 'Jump palette · query', reader({ title: 'Palette query', overlay: palette('yas') }), 'F164 ranked result.');

// Progress
const progressBody = ({ live = false } = {}) => `
  ${phoneBar()}
  <div class="content w960 wrap"><div class="lt"><h1>Progress</h1></div>
  <div class="stack" style="margin-top:8px">
    <div class="grid12 only-desktop">
      <div class="card hero" style="grid-column:span 4"><span><div class="sm mute">Current streak</div><span class="big num">6</span> <span class="b">days</span></span><span style="margin-left:auto;text-align:right"><div class="sm mute">Longest streak</div><div class="b">8 days</div></span></div>
      <div style="grid-column:span 8;display:grid;grid-template-columns:repeat(3,1fr);gap:24px">${[['Sessions', 46], ['Active days', 53], ['Mistakes', '404 ›']].map(([k, v]) => `<div class="card stat" data-stat><div class="sm mute">${k}</div><div class="v num">${v}</div></div>`).join('')}</div>
    </div>
    <div class="no-desktop stack" style="gap:12px">
      <div class="card hero"><span><div class="sm mute">Current streak</div><span class="big num">6</span> <span class="b">days</span></span><span style="margin-left:auto;text-align:right"><div class="sm mute">Longest streak</div><div class="b">8 days</div></span></div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px">${[['Sessions', 46], ['Active days', 53], ['Mistakes', '404 ›']].map(([k, v]) => `<div class="card stat" data-stat><div class="xs mute">${k}</div><div class="v num">${v}</div></div>`).join('')}</div>
    </div>
    <div class="card" style="padding:16px 18px"><div class="row" style="margin-bottom:10px"><span class="b grow">Recitation</span><span class="xs mute only-phone">${calRange(20)}</span><span class="xs mute only-tablet">${calRange(30)}</span><span class="xs mute only-desktop">${calRange(53)}</span></div>
      <div class="only-phone">${calendar(20, 11)}</div><div class="only-tablet">${calendar(30, 12)}</div><div class="only-desktop">${calendar(53, 13)}</div>
      <div class="row xs mute" style="margin-top:10px"><span class="grow"></span>Less <i style="width:10px;height:10px;background:var(--l1);border-radius:2px"></i><i style="width:10px;height:10px;background:var(--l3);border-radius:2px"></i><i style="width:10px;height:10px;background:var(--l4);border-radius:2px"></i><i style="width:10px;height:10px;background:var(--dark);border-radius:2px"></i> More</div></div>
    <div><div class="grp-h"><span class="b">Recent sessions</span><span class="sm">See all ›</span></div>
      <div class="inset">${live ? `<div class="li" data-live><span class="dot"></span><span class="grow"><div class="b">In progress</div><div class="xs mute">Ali 'Imran · started 12 min ago</div></span><span class="sm"><b>5</b> mistakes</span><span class="chev">›</span></div>` : ''}${sessionRows(DEC.slice(0, 5))}</div></div>
  </div></div>`;
S('progress', 'Progress', tabScreen({ title: 'Progress', tab: 'Progress', body: progressBody() }), 'Large title; one hero (streak) + 3 stats; calendar with month and weekday labels and the true range; recent sessions with one See all → /sessions. Heatmap moved to Mistakes → Map.');
S('progress-live', 'Progress · session live', tabScreen({ title: 'Progress live', tab: 'Progress', live: true, body: progressBody({ live: true }) }), 'F025: the mini pill (phone bottom row) or the Continue recitation capsule at the start of the top band trailing group (tablet and desktop) returns to the reader. One See all link only.');
S('progress-scrolled', 'Progress · scrolled (scroll edge)', tabScreen({
  title: 'Progress scrolled', tab: 'Progress', scrolled: true,
  body: `<div class="compact only-phone edge" data-chrome data-scroll-edge="on"><span></span><span class="ct">Progress</span><span class="row"><span class="circle" aria-label="Search">${I.search}</span><span class="circle" aria-label="Settings">${I.gear}</span></span></div>
  <div style="margin-top:-300px">${progressBody()}</div>`,
}), 'F020 kept on the scroll container: after more than 4 px of scroll the bar gains a hairline and a material background. Phone: the large title collapses into a compact 44 px bar. Desktop: the top band gets the same edge over the content.');
const empty = (title, sentence, tab) => tabScreen({
  title, tab, body: `${phoneBar()}<div class="content w720 wrap"><div class="lt"><h1>${title}</h1></div>
  <div class="card" style="margin-top:24px;padding:40px 24px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:14px" data-empty><div style="width:64px;height:64px;border-radius:50%;background:var(--l1)"></div><div>${sentence}</div><span class="btn primary">${I.play} Start recitation</span></div></div>`,
});
S('progress-empty', 'Progress · empty', empty('Progress', 'No sessions yet. Start a recitation from the reader.', 'Progress'), 'F221: one sentence + one button.');

// Mistakes
// One control row. Words: [All · Recurring · 7 days] [filter] [map]. Map: [Pages · Juz · Surahs] [map, pressed].
const mapToggle = (on) => `<a class="circle${on ? ' pressed' : ''}" role="button" aria-label="Map" aria-pressed="${on}" href="${on ? 'mistakes.html' : 'mistakes-map.html'}" data-view-toggle>${I.map}</a>`;
const filterStrip = (view = 'words') => view === 'map'
  ? `<div class="row sticky-h" style="padding:6px 0"><span class="seg" style="flex:1;max-width:340px;min-width:0;margin-right:auto" aria-label="Heatmap unit"><span class="on">Pages</span><span>Juz</span><span>Surahs</span></span>${mapToggle(true)}</div>`
  : `<div class="row sticky-h" style="padding:6px 0"><span class="seg" style="flex:1;max-width:340px;min-width:0;margin-right:auto"><span class="on">All</span><span>Recurring</span><span>7 days</span></span><span class="circle" aria-label="Sort and filter">${I.filter}</span>${mapToggle(false)}</div>`;
const wordsList = `
  <div class="grp-h sticky-h" style="padding-top:10px" data-surah-group="3"><span class="row"><span class="xs mute">3</span><b>Ali 'Imran</b><img src="assets/sname1.png" alt="" style="height:24px"></span><span class="sm mute">101 mistakes</span></div>
  <div class="inset">${mistakeRows(8)}</div>`;
const mistakesHead = () => `<div class="lt"><h1>Mistakes</h1><div class="sub" data-summary>248 words · 404 mistakes</div></div>`;
const surahPane = `<div class="pane only-desktop"><div class="lt"><h1 style="font-size:22px;line-height:28px">Surahs</h1></div><div class="inset" style="margin-top:8px"><div class="li" style="background:var(--l1)"><span class="grow b">All surahs</span><span class="num">404</span></div>${surahRows(8).replace(/<div style="height:4px[^]*?<\/div><\/div>/g, '').replace(/ <span class="xs mute">[^<]*<\/span>/g, '')}</div><div class="foot">Show all 114 surahs</div></div>`;
S('mistakes', 'Mistakes · words', tabScreen({
  title: 'Mistakes', tab: 'Mistakes', body: `${phoneBar()}
  <div class="no-desktop"><div class="content wrap">${mistakesHead()}${filterStrip('words')}${wordsList}</div></div>
  <div class="only-desktop split" style="padding:0 24px">${surahPane}<div class="content w720" style="width:100%">${mistakesHead()}${filterStrip('words')}${wordsList}</div></div>`,
}), 'One control row [All · Recurring · 7 days][filter][map]; the first group header lands by y 200 at 390. Desktop: surah pane (By surah) filters the list in place.');
const legend = `<span class="row xs mute" style="gap:4px">Fewer <i class="sw" style="background:var(--l1)"></i><i class="sw" style="background:var(--l3)"></i><i class="sw" style="background:var(--l4)"></i><i class="sw" style="background:var(--dark)"></i> More</span>`;
const mapCard = (cols) => `<div class="card" style="padding:14px 16px"><div class="row" style="margin-bottom:10px"><span class="b grow">Across the Quran <span class="xs mute">604 pages</span></span>${legend}</div>
  ${qmapGrid(cols)}</div>`;
S('mistakes-map', 'Mistakes · map', tabScreen({
  title: 'Mistakes map', tab: 'Mistakes', body: `${phoneBar()}
  <div class="no-desktop"><div class="content wrap">${mistakesHead()}${filterStrip('map')}<div class="stack" style="margin-top:6px">${mapCard(20)}<div><div class="grp-h"><b>By surah</b><span class="sm mute">12 with mistakes</span></div><div class="inset" data-surah-list>${surahRows(6)}</div><div class="foot">Show all 114 surahs (102 without mistakes)</div></div></div></div></div>
  <div class="only-desktop split" style="padding:0 24px">${surahPane}<div class="content w720" style="width:100%">${mistakesHead()}${filterStrip('map')}<div style="margin-top:6px">${mapCard(40)}</div></div></div>`,
}), '/mistakes?view=map, reached by the pressed map toggle. The control row carries the unit [Pages · Juz · Surahs]. Juz markers on every row, Fewer/More swatch legend. Cells link to the reader; By surah rows to Words filtered.');
S('mistakes-empty', 'Mistakes · empty', empty('Mistakes', 'No mistakes yet. Start a recitation from the reader.', 'Mistakes'), 'F241.');

// Sessions
const sessionsList = (live) => `
  ${live ? `<div class="grp-h"><b>In progress</b></div><div class="inset"><div class="li" data-live><span class="dot"></span><span class="grow"><div class="b">Ali 'Imran</div><div class="xs mute">started 12 min ago</div></span><span class="sm"><b>5</b> mistakes</span><span class="chev">›</span></div></div>` : ''}
  <div class="grp-h"><b>December 2026</b><span class="sm mute">7 sessions</span></div><div class="inset">${sessionRows(DEC)}</div>
  <div class="grp-h"><b>November 2026</b><span class="sm mute">15 sessions</span></div><div class="inset">${sessionRows(NOV)}</div>`;
S('sessions', 'Sessions (pushed under Progress)', tabScreen({
  title: 'Sessions', tab: 'Progress', back: 'Progress', live: true, body: `${phoneBar('Progress')}
  <div class="content w720 wrap"><div class="lt"><h1>Sessions</h1></div>${sessionsList(true)}</div>`,
}), 'F260/F261: rows get a chevron; "Free recitation" demoted, labels and ranges emphasised. Without ?id the list stands alone, centred at every width; the desktop split opens only when a session is selected (session-detail). Drawn live to show the trailing Continue recitation capsule.');
S('sessions-empty', 'Sessions · empty', empty('Sessions', 'No sessions yet. Start a recitation from the reader.', 'Progress'), 'F262.');
const detail = (desktop) => `
  <div class="lt" ${desktop ? '' : ''}><div class="row"><h1 class="grow" data-session-label>Free recitation <span class="mute" style="font-size:18px">${I.pencil}</span></h1>${desktop ? '<span class="btn primary" data-recite-again>↺ Recite again</span><span class="circle" aria-label="More">' + I.more + '</span>' : ''}</div><div class="sub">Thu 10 Dec 2026 · 19:19 – 19:19</div></div>
  <div style="display:grid;grid-template-columns:repeat(${desktop ? 4 : 2},1fr);gap:12px;margin-top:12px">${[['Duration', '< 1 min'], ['Mistakes', '5'], ['Pages', '50'], ['Range', 'Free']].map(([k, v]) => `<div class="card stat" data-stat><div class="xs mute">${k}</div><div class="v" style="font-size:20px">${v}</div></div>`).join('')}</div>
  <div class="grp-h"><b>Mistakes in reading order</b></div>
  <div class="grp-h" style="padding-top:4px"><span class="row"><span class="xs mute">3</span><b>Ali 'Imran</b><img src="assets/sname1.png" alt="" style="height:24px"></span></div>
  <div class="inset">${mistakeRows(4, 4, { session: true })}</div>`;
S('session-detail', 'Session detail', tabScreen({
  title: 'Session detail', tab: 'Progress', back: 'Progress',
  body: `<div class="tbar only-phone"><span class="cap">‹ Sessions</span><span class="circle" aria-label="More">${I.more}</span></div>
  <div class="no-desktop"><div class="content wrap" style="padding-bottom:70px">${detail(false)}</div></div>
  <div class="only-desktop split s380" style="padding:0 24px"><div class="pane"><div class="lt"><h1>Sessions</h1></div>${sessionsList(false).replace('<div class="li" data-session-row>', '<div class="li" data-session-row style="background:var(--l1)">')}</div><div style="padding-top:60px">${detail(true)}</div></div>`,
  pinned: `<div class="pinned only-phone" data-chrome><span class="btn primary block" style="height:52px" data-recite-again>↺ Recite again</span></div>`,
}), 'F263/F264/F208: Recite again is the pinned primary (phone) or title-row primary (desktop); Delete moves into the ⋯ menu; the label is the title.');

// Confirm dialogs
const alertOver = (inner, base) => base.replace('</body>', `<div class="dim"></div><div class="alert" data-overlay>${inner}</div></body>`);
S('confirm-clear-marks', 'Confirm · clear marks', alertOver(`<div class="b" style="font-size:17px">Clear 3 marks on this word?</div><div class="sm mute">You can undo this for a few seconds.</div><div class="acts"><span class="btn">Cancel</span><span class="btn danger">Clear marks</span></div>`, reader({ title: 'Clear marks' })), 'F143 confirm.');
S('confirm-delete-session', 'Confirm · delete session', alertOver(`<div class="b" style="font-size:17px">Delete this session?</div><label class="row sm" style="justify-content:center"><span style="width:18px;height:18px;border:1px solid var(--l4);border-radius:5px"></span>Also delete its 5 mistakes</label><div class="acts"><span class="btn">Cancel</span><span class="btn danger" data-confirm-delete>Delete</span></div>`, files['session-detail'].html), 'F207 via the ⋯ menu.');
S('confirm-import', 'Confirm · import backup', alertOver(`<div class="b" style="font-size:17px">Merge 12 sessions and 340 mistakes?</div><div class="sm mute">3 already here will be skipped. Nothing is overwritten.</div><div class="acts"><span class="btn">Cancel</span><span class="btn primary" data-import-merge>Merge</span></div>`, files['settings-data'].html), 'F202/F203.');

// ---------- write ----------
fs.writeFileSync(path.join(OUT, 'wf.css'), CSS.trim() + '\n');
for (const [name, { html }] of Object.entries(files)) fs.writeFileSync(path.join(OUT, `${name}.html`), html);

const idx = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hifz Reader · Phase 1 wireframes</title><link rel="stylesheet" href="wf.css">
<style>body{padding:32px 20px;max-width:1100px;margin:0 auto}h1{font-size:28px;margin-bottom:6px}table{width:100%;border-collapse:collapse;margin-top:18px}td,th{text-align:left;padding:8px 10px;border-top:1px solid var(--l2);vertical-align:top;font-size:14px}a{color:var(--ink)}img.t{width:96px;border:1px solid var(--l2);border-radius:6px}</style></head><body>
<h1>Phase 1 layout wireframes</h1>
<p class="mute">Grey boxes only. The Quran page is a crop of the baseline screenshots. Structure only, light only (no dark set). Every file is responsive: view at 390 px and 1440 px. See LAYOUT_PLAN.md for the rules; screenshots in redesign-screens/wireframes/.</p>
<table><tr><th>Screen / state</th><th>Phone</th><th>Desktop</th><th>What changed</th></tr>
${Object.entries(files).map(([n, { title, note }]) => `<tr><td><a href="${n}.html">${title}</a><div class="xs mute">${n}.html</div></td><td><img class="t" src="../redesign-screens/wireframes/${n}-390.png" alt=""></td><td><img class="t" src="../redesign-screens/wireframes/${n}-1440.png" alt=""></td><td>${note}</td></tr>`).join('\n')}
</table></body></html>`;
fs.writeFileSync(path.join(OUT, 'index.html'), idx);

const md = `# Phase 1 wireframe screenshots

Grey-box layout wireframes for the Hifz Reader overhaul. Sources: \`wireframes/*.html\` (generated by
\`wireframes/build.cjs\`), shot by \`wireframes/shoot.cjs\` at 390x844 (\`-390.png\`) and 1440x900
(\`-1440.png\`). The shooter also checks 768x1024 and fails if any always-on chrome overlaps the ayat
or a page overflows horizontally. Rules and rationale: \`LAYOUT_PLAN.md\` (see its Gate 1 response).

| Screen / state | HTML | Phone | Desktop | Notes |
|---|---|---|---|---|
${Object.entries(files).map(([n, { title, note }]) => `| ${title} | \`wireframes/${n}.html\` | [${n}-390.png](${n}-390.png) | [${n}-1440.png](${n}-1440.png) | ${note.replace(/\|/g, '/')} |`).join('\n')}
`;
fs.writeFileSync(path.join(OUT, '..', 'redesign-screens', 'wireframes', 'INDEX.md'), md);
console.log(`wrote ${Object.keys(files).length} screens + index.html + wf.css`);
module.exports = { names: Object.keys(files) };
