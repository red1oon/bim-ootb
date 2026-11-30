#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-README (bim-compiler prompts/SHEET_FRONT_DOOR.md section 44: "a README button: offline install, the important links, prior art and credentials").
//   READ THE LOG after every run: every verdict is a §README-* line; the exit code is not evidence. A claim that judged nothing prints INCONCLUSIVE, never PASS.
// Copyright (c) 2025-2026 Redhuan D. Oon  SPDX-License-Identifier: MIT
// THE ISSUES THIS PROVES OR DISPROVES (each claim names the one it exposes):
//   R1 BUTTON    the PDF page and Sheet history each carry ONE README button beside the guide's lightbulb                       -> a button on one page only, or none
//   R2 KEYS      Enter opens the panel, focus moves in and stays in through Tab / Shift+Tab, Escape closes it and the focus returns to the button; Close and click too  -> a panel the keyboard cannot leave
//   R3 ONE SOURCE the panel's text equals pdf/README.md read by THIS witness's own markup stripper (not the page's renderer); its links equal the file's links; the page's renderer output equals node's  -> a second copy of the words, or a renderer that drops lines
//   R4 OFFLINE   with the network OFF the panel still opens with the whole README (PDF page: reloaded from its service worker; Sheet history: from the copy it kept in the browser's cache); 0 requests to another host; Sheet history has no service worker of its own (the README says so)  -> a panel that needs the network
//   R5 LINKS     every https link in the README answers 200 (node first, headless Chromium when node is refused; status recorded per link); a link that does not answer is not shown  -> a dead or unchecked link
//   R6 LICENCES  every library the README names: its licence file is in the tree, the licence named is the one the file states, the version named is in the library; SheetJS has no licence file and the README says none is stated; every third-party file the two pages load is named  -> a misnamed licence, a library with no credit
//   R7 NO NOVELTY none of "first", "only", "unique", "revolutionary" in the README or the panel (an SPDX id such as GPL-2.0-only is masked; a positive control proves the scan can see a hit)  -> a novelty claim
//   R8 CONCEPT   the "still concept" list is present with the QR codes, marks beyond page 1, a real drag, Excel / WPS; the QR code reader does not exist in the tree (else the line is stale); every "Not tested" item of the lane's LIMITS block has its bullet  -> a concept list out of step
//   R9 NO ERP    the ERP (erp/idempiere.html and every erp/*.html and the erp scripts) names no README button or panel, and the running ERP has none (CLAUDE.md TWIN CARDINAL RULE)  -> a button inside the twin
//   R10 CREDITS  each credits line is found in its source (the user guide's sentence, the paper's priority date on its live page, the corpus manifest's counts, the licence headers, the lane's own notes); a line whose source is missing FAILS (the film credits drop it; here the README is static, so the witness is the drop)  -> a credit with no source
//   R12 PLACE    the Guide (lightbulb + the word) and the README are the LAST two items of the bar on both pages, README's right edge within 16 px of the bar's right edge at 1400, 1280 and 390 px, the Guide right beside it; on a desktop each carries its WORD, on a phone each is visible with an aria-label and a title (owner 2026-11-30: "It should be at the right side at the end to get noticed")  -> help hidden in the middle of the bar, a bare icon on a desktop
//   R13 PANEL    SHEET_FRONT_DOOR 46 (owner 2026-11-30: "put the Sample Report same place in the big panel. Keep the menu bar clean."): both samples side by side, same size and words, in the big panel and not in the bar; the bar's controls per state (no file / a file open) listed and judged  -> a sample left in the bar, a control that does nothing shown
//   R14 CLOSE    (owner: "there should be 'x' exit or close buttons to return to previous state"): the README, the grid, the marks panel, Organise (x, Escape, Done), Split's dialog, the password prompt: each x and Escape returns the page to the state recorded before (DOM classes, scroll, focus, the open file's bytes hash); the open FILE's x returns to the start page and asks "Close without saving? Your edits are kept only in a download." ONLY when there are edits  -> an x that leaves state behind, a question that is not asked (or asked for nothing)
//   R11 BAR      the PDF page's header, 16 widths from a 320 px phone to a 1600 px desktop, is no taller than before the button (heights measured at bc9c2f76) and the page does not scroll sideways  -> a bar that wraps worse
// MUTANTS (each served from a copy of the tree with ONE change; the claim it must break is named; a mutant that crashes is not a kill):
//   licence-misnamed (R6) · dead-link (R5) · novelty-word (R7) · needs-network (R4) · readme-in-erp (R9) · concept-removed (R8) · renderer-drops-items (R3) · escape-does-nothing (R2)
// Not judged (printed, never PASS): a claim whose source is outside this checkout (bim-compiler notes) when no checkout / no network is available -> PASS-PARTIAL.
// Command: env -u DBUS_SESSION_BUS_ADDRESS node pdf/tests/witness_readme.js        (README_MUTANTS=0 skips the mutants; BIMC=<bim-compiler checkout>; README_NO_NET=1 skips every claim that needs the internet)
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), https = require('https'), cp = require('child_process');
var ROOT = path.join(__dirname, '..', '..'), puppeteer;
try { puppeteer = require(path.join(os.homedir(), 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e) { try { puppeteer = require('puppeteer'); } catch (e2) { puppeteer = null; } }
var BR = null, BIMC = process.env.BIMC || path.join(os.homedir(), 'bim-compiler'), NO_NET = process.env.README_NO_NET === '1';
var say = function (s) { process.stdout.write(s + '\n'); }, sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }, J = JSON.stringify;
var Panel = require(path.join(ROOT, 'pdf', 'readme_panel.js'));
var CASES = {}, NOTJ = [];
function check(cs, key, rule, ok, info) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0 }; c.judged++; if (!ok) c.failed++; say('  §README-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + String(J(info)).slice(0, 600))); return !!ok; }
function notJudged(cs, key, why) { NOTJ.push(cs + '.' + key); say('  §README-NOTJUDGED case=' + cs + ' key=' + key + ' why="' + why + '"'); }
var readTree = function (rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }, exists = function (rel) { return fs.existsSync(path.join(ROOT, rel)); };
// bim-compiler notes, read from its origin/master (the lane's record); null when there is no checkout
function bimc(rel) { var r = cp.spawnSync('git', ['-C', BIMC, 'show', 'origin/master:' + rel], { encoding: 'utf8', maxBuffer: 1 << 26 }); return r.status === 0 ? r.stdout : null; }

// ---------- the README's own words, read by this witness (NOT by the page's renderer) ----------
function plain(md) {   // visible text of the markdown, whitespace removed: headings, list markers, link urls, code ticks and bold stars are not shown text
  var out = [];
  md.replace(/\r/g, '').split('\n').forEach(function (l) {
    if (/^ {0,3}```/.test(l)) return;
    l = l.replace(/^\s*#{1,4}\s+/, '').replace(/^\s*([-*]|\d{1,3}\.)\s+/, '').replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1').replace(/<(https?:\/\/[^>\s]+)>/g, '$1').replace(/\*\*/g, '').replace(/`/g, '');
    out.push(l);
  });
  return out.join('').replace(/\s+/g, '');
}
function linksOf(md) { var u = [], m, re = /\]\((https?:\/\/[^)\s]+)\)|<(https?:\/\/[^>\s]+)>/g; while ((m = re.exec(md))) u.push(m[1] || m[2]); return u; }
function section(md, h) { var m = new RegExp('(^|\\n)(#{2,3}) ' + h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^\\n]*\\n([\\s\\S]*?)(?=\\n#{2,3} |$)').exec(md); return m ? m[3] : null; }
var NOVELTY = /\b(first|only|unique|revolutionary)\b/ig;
function novelty(text) { return (String(text).replace(/[A-Za-z0-9.]+-only\b/g, 'SPDXID').match(NOVELTY) || []); }   // GPL-2.0-only is a licence id, not a claim

// ---------- licences: what a file in the tree states ----------
function licOf(txt) { var s = []; if (/Apache License\s+Version 2\.0/i.test(txt)) s.push('Apache-2.0'); if (/\bMIT License\b|^MIT LICENSE/im.test(txt)) s.push('MIT'); if (/SIL Open Font License 1\.1/i.test(txt)) s.push('SIL OFL 1.1'); return s; }
var LIB_VERSION = {   // where each library's version is stated in the tree (the bullet's version must be this one)
  'pdf.js': function () { var m = /const version="([\d.]+)"/.exec(readTree('modeller/lib/pdfjs/pdf.min.js')); return m && m[1]; },
  'pdf-lib': function () { var m = /pdf-lib ([\d.]+) \(MIT\)/.exec(readTree('pdf/lib/pdf-lib/SOURCE.txt')); return m && m[1]; },
  'jsQR': function () { var m = /^jsQR ([\d.]+) \(Apache-2\.0\)/m.exec(readTree('pdf/lib/jsqr/SOURCE.txt')); return m && m[1]; },
  'PDFKit': function () { var m = /pdfkit\.standalone\.js` ([\d.]+) \(MIT/.exec(readTree('common/pdfwriter/README.md')); return m && m[1]; },
  'SheetJS': function () { var m = /e\.version="([\d.]+)"/.exec(readTree('erp/xlsx.mini.min.js')); return m && m[1]; }
};
function judgeLicences(md, tag) {   // R6 on a README text (the mutant calls it on a changed copy)
  var sec = section(md, 'Libraries, loaded as separate files and not modified'), res = { judged: 0, bad: [], named: [] };
  if (!sec) { res.bad.push('no Libraries section'); return res; }
  sec.split('\n').filter(function (l) { return /^- \*\*/.test(l); }).forEach(function (l) {
    var m = /^- \*\*([^*]+)\*\*(?: ([\d.]+)| fonts)?(?:, the file `([^`]+)`)?: ([^`]*?)(?:, per (?:its licence file|the note) `([^`]+)`|$|\.(?:\s|$))/.exec(l), name = m && m[1];
    if (!m) { res.bad.push('unparsed: ' + l.slice(0, 60)); return; }
    res.named.push(name); res.judged++;
    var ver = m[2], lic = m[4].replace(/\.\s.*$/, '').trim(), file = m[5];
    if (/no licence file ships/.test(l)) {   // SheetJS: the tree holds no licence file for it, and the README must not state one
      var near = fs.readdirSync(path.join(ROOT, 'erp')).filter(function (f) { return /^(LICEN[CS]E|COPYING)/i.test(f); });
      var head = readTree(m[3] || 'erp/xlsx.mini.min.js').slice(0, 300);
      if (near.length || !/SheetJS/.test(head) || (LIB_VERSION[name] && LIB_VERSION[name]() !== ver) || /Apache|MIT|BSD|GPL/.test(l.replace(/\[[^\]]*\]\([^)]*\)/g, ''))) res.bad.push(name + ': licence line not true to the tree (licence files beside it ' + J(near) + ')');
      return;
    }
    if (!file || !exists(file)) { res.bad.push(name + ': licence file ' + file + ' not in the tree'); return; }
    var got = licOf(readTree(file));
    if (got.length !== 1 || got[0] !== lic) res.bad.push(name + ': README says ' + lic + ', ' + file + ' states ' + J(got));
    var vf = LIB_VERSION[name]; if (vf && vf() !== ver) res.bad.push(name + ': README says version ' + ver + ', the tree says ' + vf());
    if (!vf && name.indexOf('Liberation') < 0) res.bad.push(name + ': no version source known');
    if (name.indexOf('Liberation') === 0) ['LiberationSans-Regular.ttf', 'NotoSansThai-Regular.ttf', 'NotoSansLao-Regular.ttf'].forEach(function (f) { if (!exists('common/pdfwriter/fonts/' + f)) res.bad.push('font file ' + f + ' missing'); });
  });
  return res;
}
// every third-party file the two pages load is named by the README (the denominator)
function thirdPartyLoaded() {
  var html = readTree('pdf/index.html') + readTree('erp/sheet_addin/history.html'), out = {}, m, re = /<script src="([^"?]+)/g;
  while ((m = re.exec(html))) if (/pdf\.min\.js|xlsx\.mini\.min\.js/.test(m[1])) out[/pdf\.min/.test(m[1]) ? 'pdf.js' : 'SheetJS'] = m[1];
  if (/lib\/pdf-lib\/pdf-lib\.min\.js/.test(readTree('pdf/index.html')) || exists('pdf/lib/pdf-lib/pdf-lib.min.js')) out['pdf-lib'] = 'pdf/lib/pdf-lib/pdf-lib.min.js';
  return out;
}

// ---------- a static server for the tree with ONE-FILE changes (the mutants) ----------
var MIME = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.md': 'text/markdown', '.css': 'text/css', '.xlsx': 'application/octet-stream', '.pdf': 'application/pdf', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.mjs': 'application/javascript', '.db': 'application/octet-stream' };
var OVERLAY = {}, DOWN = false;   // url path -> text served instead of the file; DOWN: the server answers nothing (the network is OFF for the page AND for its service worker: the browser's own offline switch does not reach a service worker's fetches, measured in this witness's first run)
function serve() {
  return new Promise(function (res) {
    var s = http.createServer(function (rq, rs) {
      if (DOWN) { rq.socket.destroy(); return; }
      var p = decodeURIComponent(rq.url.split('?')[0]); if (/\/$/.test(p)) p += 'index.html';
      var h = { 'Cache-Control': 'no-cache' };
      if (OVERLAY[p] !== undefined) { h['Content-Type'] = MIME[path.extname(p)] || 'text/plain'; rs.writeHead(200, h); return rs.end(OVERLAY[p]); }
      var f = path.join(ROOT, p); if (f.indexOf(ROOT) !== 0 || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rs.writeHead(404, h); return rs.end('not found'); }
      h['Content-Type'] = MIME[path.extname(f)] || 'application/octet-stream'; rs.writeHead(200, h); fs.createReadStream(f).pipe(rs);
    }).listen(0, '127.0.0.1', function () { res({ server: s, base: 'http://127.0.0.1:' + s.address().port }); });
  });
}
// a page in its own browser context (its own service workers and caches), every host but ours refused and counted
async function newPage(br, base, width) {
  var ctx = await (br.createBrowserContext ? br.createBrowserContext() : br.createIncognitoBrowserContext()), pg = await ctx.newPage(), P = { pg: pg, ctx: ctx, logs: [], other: [], failed: [] };
  await pg.setViewport(width ? { width: width, height: 800, isMobile: width <= 760, hasTouch: width <= 760, deviceScaleFactor: 1 } : { width: 1300, height: 900 });
  await pg.setRequestInterception(true);
  pg.on('request', function (r) { var u = r.url(); if (u.indexOf(base + '/') === 0 || /^(data|blob):/.test(u)) r.continue(); else { P.other.push(u); r.abort(); } });
  pg.on('requestfailed', function (r) { var u = r.url(); if (P.other.indexOf(u) < 0) P.failed.push(u); });
  pg.on('console', function (m) { P.logs.push(m.text()); }); pg.on('pageerror', function (e) { P.logs.push('PAGEERROR ' + String(e).slice(0, 200)); });
  P.wait = async function (re, ms, from) { for (var t = 0; t < (ms || 15000); t += 100) { var l = P.logs.slice(from || 0).filter(function (x) { return re.test(x); })[0]; if (l) return l; await sleep(100); } return null; };
  P.close = function () { return ctx.close().catch(function () {}); };
  return P;
}
var PAGES = { pdf: { url: '/pdf/', ready: /^§PDFED-OFFLINE ready=true/ }, hist: { url: '/erp/sheet_addin/history.html', ready: /^§README-WARM /, sw: false } };

// ---------- R2: the keyboard, on one page ----------
async function keys(P, base, which) {
  var r = { which: which }, pg = P.pg;
  await pg.goto(base + PAGES[which].url, { waitUntil: 'load' }); await P.wait(PAGES[which].ready, 20000);
  r.btn = await pg.evaluate(function () { var b = document.getElementById('b-readme'), g = document.getElementById('b-guide'); return { n: document.querySelectorAll('#b-readme').length, name: b && (b.getAttribute('aria-label') || b.textContent), visible: !!b && b.offsetParent !== null, besideGuide: !!b && !!g && g.nextElementSibling === b, expanded: b && b.getAttribute('aria-expanded') }; });
  var n = P.logs.length;
  await pg.focus('#b-readme'); await pg.keyboard.press('Enter');
  r.open = await P.wait(/^§README-OPEN /, 10000, n);
  r.inside0 = await pg.evaluate(function () { var o = document.getElementById('readme-panel'), d = o && o.querySelector('[role=dialog]'); return { shown: !!o && !o.hidden, role: d && d.getAttribute('role'), modal: d && d.getAttribute('aria-modal'), focusIn: !!o && o.contains(document.activeElement), expanded: document.getElementById('b-readme').getAttribute('aria-expanded') }; });
  r.tabLeak = 0; for (var i = 0; i < 45; i++) { await pg.keyboard.press('Tab'); if (!(await pg.evaluate(function () { return document.getElementById('readme-panel').contains(document.activeElement); }))) r.tabLeak++; }
  for (i = 0; i < 6; i++) { await pg.keyboard.down('Shift'); await pg.keyboard.press('Tab'); await pg.keyboard.up('Shift'); if (!(await pg.evaluate(function () { return document.getElementById('readme-panel').contains(document.activeElement); }))) r.tabLeak++; }
  await pg.keyboard.press('Escape'); await sleep(150);
  r.afterEsc = await pg.evaluate(function () { var o = document.getElementById('readme-panel'); return { hidden: o.hidden, focusOnBtn: document.activeElement && document.activeElement.id === 'b-readme', expanded: document.getElementById('b-readme').getAttribute('aria-expanded') }; });
  if (!r.afterEsc.hidden) { r.afterClose = { hidden: false, focusOnBtn: false }; return r; }   // Escape did not close it: say so (the claim fails), do not try to click through the open panel
  // Close by its button, and open and close by the mouse
  await pg.click('#b-readme'); await sleep(250); await pg.click('#rp-close'); await sleep(150);
  r.afterClose = await pg.evaluate(function () { return { hidden: document.getElementById('readme-panel').hidden, focusOnBtn: document.activeElement && document.activeElement.id === 'b-readme' }; });
  return r;
}
function judgeKeys(r) {
  var w = r.which;
  check('R1', w + '-button', w + ': exactly one README button, visible, named README, right after the guide link', r.btn.n === 1 && r.btn.visible && /README/i.test(r.btn.name || '') && r.btn.besideGuide && r.btn.expanded === 'false', r.btn);
  var ok = !!r.open && r.inside0.shown && r.inside0.role === 'dialog' && r.inside0.modal === 'true' && r.inside0.focusIn && r.inside0.expanded === 'true' && r.tabLeak === 0 && r.afterEsc.hidden && r.afterEsc.focusOnBtn && r.afterEsc.expanded === 'false' && r.afterClose.hidden && r.afterClose.focusOnBtn;
  return check('R2', w + '-keys', w + ': Enter opens a modal dialog with the focus inside; 51 Tab / Shift+Tab presses never leave it; Escape closes it with the focus back on the button; Close and a click do the same', ok, r);
}

// ---------- R3 + R4: the panel text, online and with the network off ----------
async function goDown(P) { DOWN = true; await P.pg.setOfflineMode(true); P.down = await P.pg.evaluate(function () { return fetch('/pdf/__probe_' + Math.random()).then(function () { return false; }, function () { return true; }); }); }
async function goUp(P) { DOWN = false; await P.pg.setOfflineMode(false); }
async function panelText(P) { return P.pg.evaluate(function () { var b = document.getElementById('rp-body'); return { text: b ? b.textContent.replace(/\s+/g, '') : '', html: b ? b.innerHTML : '', hrefs: b ? Array.prototype.map.call(b.querySelectorAll('a'), function (a) { return a.getAttribute('href'); }) : [] }; }); }
async function openAndRead(P, from) { await P.pg.focus('#b-readme'); await P.pg.keyboard.press('Enter'); var l = await P.wait(/^§README-OPEN /, 10000, from); await sleep(150); var t = await panelText(P); t.log = l; t.sameAsNode = await P.pg.evaluate(function (s) { var d = document.createElement('div'); d.innerHTML = s; return d.innerHTML === document.getElementById('rp-body').innerHTML; }, Panel.render(readTree('pdf/README.md'))); await P.pg.keyboard.press('Escape'); await sleep(100); return t; }

async function main() {
  if (!puppeteer) { say('§README-VERDICT INCONCLUSIVE no browser: nothing judged'); process.exit(2); }
  var md = readTree('pdf/README.md'), expectPlain = plain(md), mdLinks = linksOf(md), srv = await serve(), base = srv.base, br = null;
  say('§README-TREE readme_bytes=' + md.length + ' links=' + mdLinks.length + ' unique_links=' + new Set(mdLinks).size + ' server=' + base);
  try {
    br = BR = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-gpu'], env: (function () { var e = Object.assign({}, process.env); delete e.DBUS_SESSION_BUS_ADDRESS; return e; })() });
    // ===== R1, R2: both pages =====
    var P1 = await newPage(br, base), kp = await keys(P1, base, 'pdf'); judgeKeys(kp);
    var texts = {}, offs = {};
    // ===== R3 (PDF page, online), R4 (PDF page, reloaded with the network OFF) =====
    var n0 = P1.logs.length; texts.pdf = await openAndRead(P1, n0);
    check('R3', 'pdf-text', 'PDF page: the panel text equals pdf/README.md read by the witness (' + expectPlain.length + ' characters, spaces removed)', texts.pdf.text === expectPlain, { panel: texts.pdf.text.length, file: expectPlain.length, diffAt: firstDiff(texts.pdf.text, expectPlain) });
    var hrefs = new Set(texts.pdf.hrefs), want = new Set(mdLinks);
    check('R3', 'pdf-links', 'PDF page: the panel\'s links are exactly the file\'s links (' + want.size + ')', hrefs.size === want.size && Array.from(want).every(function (u) { return hrefs.has(u); }), { missing: Array.from(want).filter(function (u) { return !hrefs.has(u); }), extra: Array.from(hrefs).filter(function (u) { return !want.has(u); }) });
    check('R3', 'renderer', 'the page\'s renderer output equals node\'s run of the same file (one renderer, no second copy of the words)', texts.pdf.sameAsNode, { pageLen: texts.pdf.html.length, nodeLen: Panel.render(md).length });
    check('R7', 'panel-text', 'PDF page: the panel text holds no novelty word', novelty(await P1.pg.evaluate(function () { return document.getElementById('rp-body').textContent; })).length === 0, novelty(texts.pdf.text));
    var reqs0 = P1.other.length; await goDown(P1); var nn = P1.logs.length;
    await P1.pg.reload({ waitUntil: 'load' }).catch(function () {}); var boot = await P1.wait(/^§PDFED-BOOT/, 10000, nn); nn = P1.logs.length;
    offs.pdf = await openAndRead(P1, nn); await goUp(P1);
    check('R4', 'pdf-offline', 'PDF page, network OFF (the server answers nothing; a control fetch fails: ' + P1.down + '), page reloaded (boot ' + (boot ? 'seen' : 'NOT seen') + '): the panel opens with the whole README (equals the file) and nothing was asked of another host', !!P1.down && !!boot && offs.pdf.text === expectPlain && P1.other.length === reqs0 && /via=/.test(offs.pdf.log || ''), { boot: !!boot, log: offs.pdf.log, len: offs.pdf.text.length, other: P1.other.slice(0, 3) });
    await P1.close();
    // Sheet history: keys, text, then offline (no service worker: the copy the panel kept in the browser's cache)
    var P2 = await newPage(br, base), kh = await keys(P2, base, 'hist'); judgeKeys(kh);
    texts.hist = await openAndRead(P2, P2.logs.length);
    check('R3', 'hist-text', 'Sheet history: the panel text equals pdf/README.md read by the witness', texts.hist.text === expectPlain && texts.hist.sameAsNode, { panel: texts.hist.text.length, file: expectPlain.length, diffAt: firstDiff(texts.hist.text, expectPlain) });
    var regs = await P2.pg.evaluate(function () { return navigator.serviceWorker.getRegistrations().then(function (r) { return r.length; }); });
    var readmeSays = /Sheet history and the ERP are not covered by this/.test(md);
    check('R4', 'hist-no-sw', 'Sheet history registers no service worker of its own (' + regs + ' found) and the README says it keeps no copy (it points to the download)', regs === 0 && readmeSays, { regs: regs, readmeSays: readmeSays });
    var h0 = P2.other.length; await goDown(P2); offs.hist = await openAndRead(P2, P2.logs.length); await goUp(P2);
    check('R4', 'hist-offline', 'Sheet history, network OFF (control fetch fails): the panel opens with the whole README from the copy kept in the browser\'s cache (log via=cache) and nothing was asked of another host', !!P2.down && offs.hist.text === expectPlain && /via=cache/.test(offs.hist.log || '') && P2.other.length === h0, { log: offs.hist.log, len: offs.hist.text.length });
    await P2.close();

    // ===== R5 links =====
    var linkRes = {};
    await judgeLinks(br, md, linkRes);
    // ===== R6 licences =====
    var lic = judgeLicences(md);
    check('R6', 'licences', 'every library bullet (' + lic.judged + '): licence file in the tree, licence named = licence stated, version named = version in the library', lic.judged >= 5 && !lic.bad.length, lic.bad);
    var loaded = thirdPartyLoaded(), missingCredit = Object.keys(loaded).filter(function (k) { return lic.named.indexOf(k) < 0; });
    check('R6', 'denominator', 'every third-party file the two pages load (' + J(loaded) + ') is named in the README', Object.keys(loaded).length >= 3 && !missingCredit.length, missingCredit);
    // ===== R7 =====
    check('R7', 'file', 'pdf/README.md holds no novelty word', novelty(md).length === 0, novelty(md));
    check('R7', 'control', 'positive control: the scan sees "the first tool of its kind" and ignores GPL-2.0-only', novelty('This is the first tool of its kind').length === 1 && novelty('GPL-2.0-only files').length === 0, null);
    // ===== R8 concept =====
    await judgeConcept(md);
    // ===== R9 the ERP has no button =====
    await judgeErp(br, base, 'tree');
    // ===== R10 credits sources =====
    await judgeCredits(md, linkRes);
    // ===== R11 phone =====
    await judgePhone(br, base);
    await judgePlace(br, base);
    await judgePanel(br, base);
    await judgeClose(br, base);
    // ===== mutants =====
    if (process.env.README_MUTANTS !== '0') await mutants(br, base, md, linkRes);
  } catch (e) { check('RUN', 'threw', 'the witness ran to the end', false, e && (e.stack || e.message) || String(e)); }
  finally { if (br) await br.close().catch(function () {}); srv.server.close(); }
  var judged = 0, failed = 0; Object.keys(CASES).forEach(function (k) { var c = CASES[k]; judged += c.judged; failed += c.failed; say('§README-' + k + ' verdict=' + (!c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : 'PASS') + ' judged=' + c.judged + ' failed=' + c.failed); });
  var v = !judged ? 'INCONCLUSIVE' : failed ? 'FAIL' : NOTJ.length ? 'PASS-PARTIAL' : 'PASS';
  say('§README-VERDICT ' + v + ' judged=' + judged + ' failed=' + failed + (NOTJ.length ? ' notJudged=' + NOTJ.join(',') : ''));
  process.exit(!judged ? 2 : failed ? 1 : 0);
}
function firstDiff(a, b) { var n = Math.min(a.length, b.length); for (var i = 0; i < n; i++) if (a[i] !== b[i]) return { at: i, panel: a.slice(Math.max(0, i - 25), i + 25), file: b.slice(Math.max(0, i - 25), i + 25) }; return a.length === b.length ? null : { at: n, panelLen: a.length, fileLen: b.length }; }

// ---------- R5: a link answers, the way a browser reaches it ----------
function nodeGet(u, hops) {
  return new Promise(function (res) {
    var lib = /^https:/.test(u) ? https : http, rq = lib.get(u, { headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36', 'Accept': 'text/html,*/*' }, timeout: 25000 }, function (rs) {
      if (rs.statusCode >= 300 && rs.statusCode < 400 && rs.headers.location && (hops || 0) < 6) { rs.resume(); return res(nodeGet(new URL(rs.headers.location, u).href, (hops || 0) + 1)); }
      var n = 0; rs.on('data', function (d) { n += d.length; if (n > 300000) rs.destroy(); }); var body = []; rs.on('data', function (d) { if (body.join('').length < 300000) body.push(String(d)); });
      rs.on('close', function () { res({ status: rs.statusCode, final: u, body: body.join('') }); }); rs.on('error', function () { res({ status: rs.statusCode, final: u, body: body.join('') }); });
    }); rq.on('error', function (e) { res({ status: 'ERR ' + e.code, final: u, body: '' }); }); rq.on('timeout', function () { rq.destroy(); res({ status: 'ERR timeout', final: u, body: '' }); });
  });
}
async function browserGet(br, u) { var pg = await br.newPage(), st = null; try { var r = await pg.goto(u, { waitUntil: 'domcontentloaded', timeout: 30000 }); st = r && r.status(); } catch (e) { st = 'ERR ' + String(e.message).slice(0, 40); } await pg.close(); return st; }
var LINKCACHE = {};
async function linkStatus(br, u) {
  if (LINKCACHE[u]) return LINKCACHE[u];
  var r = await nodeGet(u), via = 'node', st = r.status;
  if (st !== 200) { var b = (br || BR) ? await browserGet(br || BR, u) : null; if (b === 200) { st = 200; via = 'headless-chromium (node got ' + r.status + ')'; } }
  return (LINKCACHE[u] = { status: st, via: via, body: r.body, final: r.final });
}
async function judgeLinks(br, md, out) {
  if (NO_NET) { notJudged('R5', 'links', 'README_NO_NET=1'); return; }
  var urls = Array.from(new Set(linksOf(md))), bad = [], local = [];
  for (var i = 0; i < urls.length; i++) {
    var u = urls[i];
    if (/^http:\/\/127\.0\.0\.1:8000\//.test(u)) { local.push(u); continue; }   // the local server's own addresses: the tree is checked by W-LOCAL-INSTALL L2 and below
    var r = await linkStatus(br, u); out[u] = r; say('§README-LINK status=' + r.status + ' via=' + r.via + ' ' + u); if (r.status !== 200) bad.push(u + ' -> ' + r.status);
  }
  var missing = local.filter(function (u) { return !exists(u.replace(/^http:\/\/127\.0\.0\.1:8000\//, '').replace(/[?#].*$/, '')); });
  var netProbe = urls.filter(function (u) { return /^https:/.test(u); }).length;
  if (bad.length && bad.every(function (b) { return /ERR/.test(b); }) && bad.length === netProbe) { notJudged('R5', 'links', 'no network: every link failed to connect (' + bad[0] + ')'); return; }
  check('R5', 'links', 'every https link in the README (' + (urls.length - local.length) + ') answers 200 (node, else headless Chromium); each local 127.0.0.1:8000 link (' + local.length + ') names a file in the tree', !bad.length && !missing.length, { dead: bad, missingLocal: missing });
}
// ---------- R8 ----------
async function judgeConcept(md, tag) {
  var sec = section(md, 'What is still concept, not tested in real use');
  var need = [['QR codes', /QR codes/], ['marks beyond page 1', /Marks on page 2 and later/], ['a real drag', /real drag of a file from your file manager/], ['Excel / WPS', /Excel and WPS/]];
  var miss = need.filter(function (n) { return !sec || !n[1].test(sec); }).map(function (n) { return n[0]; });
  var ok = check('R8', (tag || '') + 'concept', 'the "still concept" section is present with: QR codes, marks beyond page 1, a real drag, Excel / WPS', !miss.length, miss);
  if (tag) return ok;
  check('R8', 'qr-concept-said', 'the QR reader is in the tree (pdf/code_formats.js) and the README says, in its concept list, that QR codes are read but never tried on a real MyInvois or ZATCA invoice and that validity is not checked (owner 2026-11-30: say what is still concept)', exists('pdf/code_formats.js') && /QR codes on an invoice page\.\*\*[^\n]*never tried on a real MyInvois or ZATCA invoice[^\n]*does not check whether a MyInvois invoice is still valid/.test(sec || ''), null);
  var sfd = bimc('prompts/SHEET_FRONT_DOOR.md');
  if (!sfd) { notJudged('R8', 'limits-block', 'no bim-compiler checkout at ' + BIMC); return; }
  var nt = /\*\*Not tested:\*\* ([\s\S]*?)(?:\n- \*\*|\n###)/.exec(sfd) || /- \*\*Not tested:\*\*([^\n]*(?:\n  [^\n]*)*)/.exec(sfd) || /Not tested:([\s\S]*?)\n\n/.exec(sfd);
  var line = nt ? nt[1].replace(/\s+/g, ' ') : '';
  var map = [[/real drag from a file manager/, /real drag of a file/], [/Excel \/ WPS|real Excel/, /Excel and WPS/], [/marking on a phone/, /Marking on a phone/], [/PDF drop with the network off/, /network off/], [/password-locked PDFs/, /password-locked/], [/marks on page 2\+/, /Marks on page 2/]];
  var wanted = map.filter(function (m) { return m[0].test(line); }), lost = wanted.filter(function (m) { return !m[1].test(sec || ''); }).map(function (m) { return String(m[0]); });
  if (!wanted.length) { notJudged('R8', 'limits-block', 'the "Not tested" line was not found in the lane notes'); return; }
  check('R8', 'limits-block', 'each "Not tested" item of the lane\'s LIMITS block (' + wanted.length + ' recognised in: "' + line.slice(0, 120) + '...") has its bullet in the concept list', !lost.length, lost);
}
// ---------- R9 ----------
function erpStatic(over) {
  var hits = [], dir = path.join(ROOT, 'erp');
  fs.readdirSync(dir).filter(function (f) { return /\.(html|js|mjs)$/.test(f) && !/min\.js$/.test(f); }).forEach(function (f) {
    var t = over && over['/erp/' + f] !== undefined ? over['/erp/' + f] : fs.readFileSync(path.join(dir, f), 'utf8');
    if (/readme_panel|ReadmePanel|id=["']b-readme["']|rp-title/.test(t)) hits.push('erp/' + f);
  });
  fs.readdirSync(path.join(dir, 'sheet_addin')).filter(function (f) { return /\.html$/.test(f) && f !== 'history.html'; }).forEach(function (f) { if (/readme_panel|b-readme/.test(fs.readFileSync(path.join(dir, 'sheet_addin', f), 'utf8'))) hits.push('erp/sheet_addin/' + f); });
  if (over) Object.keys(over).forEach(function (k) { if (/^\/erp\//.test(k) && /readme_panel|ReadmePanel|id=["']b-readme["']/.test(over[k]) && hits.indexOf(k) < 0) hits.push(k); });
  return hits;
}
async function judgeErp(br, base, tag) {
  var hits = erpStatic(tag === 'tree' ? null : OVERLAY);
  var P = await newPage(br, base); var dom = { err: null };
  try { await P.pg.goto(base + '/erp/idempiere.html', { waitUntil: 'domcontentloaded', timeout: 60000 }); await P.wait(/^§IDEMPIERE boot db=/, 30000); await sleep(1500);
    dom = await P.pg.evaluate(function () { var all = Array.prototype.slice.call(document.querySelectorAll('button, a, [role=button]')).filter(function (e) { return /^\s*README\s*$/i.test(e.textContent || '') || /^README\b/i.test(e.getAttribute('aria-label') || ''); }); return { button: !!document.getElementById('b-readme'), named: all.length, panel: !!document.getElementById('readme-panel'), api: typeof window.ReadmePanel, scripts: Array.prototype.filter.call(document.scripts, function (s) { return /readme_panel/.test(s.src); }).length }; });
  } catch (e) { dom = { err: String(e.message).slice(0, 80) }; }
  await P.close();
  var ok = !hits.length && !dom.err && !dom.button && !dom.named && !dom.panel && dom.api === 'undefined' && !dom.scripts;
  return check('R9', (tag === 'tree' ? '' : tag + '-') + 'erp', 'the ERP names no README button or panel: ' + (tag === 'tree' ? 'no erp/*.html, erp/*.js or sheet_addin page other than history.html mentions it, and the running erp/idempiere.html has no button, no panel, no ReadmePanel' : 'the changed ERP page'), ok, { files: hits, dom: dom });
}
// ---------- R10 ----------
async function judgeCredits(md, linkRes) {
  // (a) the licence line: MIT in LICENSE; GPL-2.0-only headers in erp/ and none in the files of these two pages
  var lic = exists('LICENSE') ? readTree('LICENSE') : '', gpl = function (dirs) { var r = cp.spawnSync('grep', ['-rlE', '--include=*.js', '--include=*.html', '--include=*.mjs', 'SPDX-License-Identifier: GPL-2.0' + '-only'].concat(dirs.map(function (d) { return path.join(ROOT, d); })), { encoding: 'utf8' }); return r.stdout.split('\n').filter(Boolean); };
  var pages = gpl(['pdf', 'erp/sheet_addin', 'erp/sheet_history.js', 'erp/sheet_door.js']), erpN = gpl(['erp']).length;
  check('R10', 'licence', 'the Licence line: LICENSE says MIT ("Redhuan D. Oon", 2026); some erp/ files carry GPL-2.0-only (' + erpN + ') and none of the pdf/ or Sheet history files do (' + pages.length + ')', /^MIT License/m.test(lic) && /Redhuan D\. Oon/.test(lic) && /Copyright \(c\) 2026 Redhuan D\. Oon/.test(md) && erpN > 0 && !pages.length && /Some ERP files carry GPL-2\.0-only/.test(md), { pages: pages, erp: erpN });
  // (b) the corpus counts and licences
  var man = JSON.parse(readTree('pdf/tests/corpus_public_manifest.json')), cnt = [0, 0, 0]; man.files.forEach(function (f) { cnt[f.src]++; });
  var want = 'invoice2data (MIT, ' + cnt[0] + ' files), akretion/factur-x (BSD-3, ' + cnt[1] + ' file) and ZUGFeRD/mustangproject (Apache-2.0, ' + cnt[2] + ' files';
  check('R10', 'corpus', 'the public test set line equals the corpus manifest: ' + man.files.length + ' files, ' + want, md.indexOf(man.files.length + ' invoice PDFs') >= 0 && md.indexOf(want) >= 0 && /MIT/.test(man.sources[0].license) && /BSD 3/.test(man.sources[1].license) && /Apache-2\.0/.test(man.sources[2].license), { cnt: cnt });
  // (c) the paper's priority date, read from its live page
  var pu = 'https://red1oon.github.io/BIMCompiler/SpatialCompilationPaper/', um = /priority date (\d{4}-\d{2}-\d{2})/i.exec(md);
  if (NO_NET) notJudged('R10', 'paper', 'README_NO_NET=1'); else { var r = await linkStatus(null, pu), d = /Priority date: (\d{4}-\d{2}-\d{2})/.exec(String(r.body || '').replace(/<[^>]*>/g, ' ')); if (r.status === 200 || d) check('R10', 'paper', 'the paper\'s priority date in the README (' + (um && um[1]) + ') is the one its live page prints (' + (d && d[1]) + ')', !!um && !!d && um[1] === d[1], { readme: um && um[1], page: d && d[1] }); else notJudged('R10', 'paper', 'the paper page did not answer: ' + r.status); }
  // (d) "No AI inside": the user guide's sentence, on its live page, else in the notes
  var sentence = 'There is no AI and no LLM in this app.', gl = NO_NET ? { status: 0, body: '' } : await linkStatus(null, 'https://red1oon.github.io/BIMCompiler/USER_GUIDE/'), local = bimc('docs/USER_GUIDE.md') || '';
  var inPage = String(gl.body || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').indexOf(sentence) >= 0, inLocal = local.replace(/\s+/g, ' ').indexOf(sentence) >= 0;
  if (!inPage && !inLocal && (NO_NET || !local)) notJudged('R10', 'no-ai', 'neither the live guide nor docs/USER_GUIDE.md could be read'); else check('R10', 'no-ai', 'the README quotes "' + sentence + '" and the user guide says it (live page ' + inPage + ', docs/USER_GUIDE.md ' + inLocal + ')', md.indexOf('"' + sentence + '"') >= 0 && (inPage || inLocal), { inPage: inPage, inLocal: inLocal });
  // (e) the lane's own notes: yardstick, clean room, standards, what others do
  var pe = bimc('prompts/PDF_EDITOR.md'), sfd = bimc('prompts/SHEET_FRONT_DOOR.md');
  if (!pe || !sfd) notJudged('R10', 'lane-notes', 'no bim-compiler checkout at ' + BIMC);
  else {
    var flat = (pe + '\n' + sfd).replace(/\s+/g, ' ');
    var facts = [['iLovePDF is the yardstick', /The yardstick is iLovePDF's 33\s+public tools/], ['KillerPDF studied first, its source never read', /Never read KillerPDF's source/], ['ISO 32000-2, free from the PDF Association', /ISO 32000-2:2020 \(PDF 2\.0\), free from the PDF Association/], ['the shallow search is dated 2026-11-28 (Odoo)', /29\.9 Prior art, first look \(owner 2026-11-28/], ['Odoo drop-to-draft', /invoice_digitization\.html/], ['Business Central incoming documents', /across-income-documents/], ['OCA account_invoice_import', /account_invoice_import/], ['zonal OCR', /zonal-ocr/], ['no novelty claim', /No novelty claim/i]];
    var lost = facts.filter(function (f) { return !f[1].test(flat); }).map(function (f) { return f[0]; });
    var said = [/iLovePDF/, /none of its source was read/, /ISO 32000-2/, /We claim no novelty/, /a short search on 2026-11-28/, /invoice_digitization/, /across-income-documents/, /account_invoice_import/, /zonal-ocr/].filter(function (re) { return !re.test(md); });
    check('R10', 'lane-notes', 'the yardstick, clean-room, standard and prior-art lines are each in the lane\'s notes (' + facts.length + ' facts) and in the README', !lost.length && !said.length, { notInNotes: lost, notInReadme: said });
  }
}
// ---------- R11 ----------
var BASE_H = { 320: 135, 360: 99, 375: 99, 390: 99, 412: 99, 600: 99, 761: 93, 900: 93, 1100: 93, 1150: 79, 1220: 79, 1230: 51, 1240: 51, 1250: 51, 1260: 51, 1300: 51, 1400: 51, 1600: 51 };   // the header's height with NO README button, measured on the PDF page at bc9c2f76 (empty page); 1220 / 1230 is where a 79 px two-row bar becomes one 51 px row
var BASE_OPEN = { 320: 135, 360: 135, 375: 135, 390: 99, 412: 99, 600: 99, 761: 93, 900: 93, 1100: 93, 1150: 93, 1200: 93, 1230: 79, 1260: 79, 1300: 79, 1360: 51, 1400: 51, 1500: 51, 1600: 51 };   // the same bar with the SAMPLE REPORT open, measured at bc9c2f76
async function judgePhone(br, base) {
  var rows = [], bad = [];
  for (var w in BASE_H) {
    var P = await newPage(br, base, +w); await P.pg.goto(base + '/pdf/', { waitUntil: 'load' }); await sleep(500);
    var m = await P.pg.evaluate(function () { var h = document.querySelector('header'); return { h: Math.round(h.getBoundingClientRect().height), sw: document.documentElement.scrollWidth, iw: window.innerWidth, btn: (function () { var b = document.getElementById('b-readme').getBoundingClientRect(); return b.width > 0 && b.height > 0; })() }; });
    await P.close(); rows.push(w + 'px: ' + m.h + ' (before ' + BASE_H[w] + ')'); if (m.h > BASE_H[w] || m.sw > m.iw || !m.btn) bad.push({ w: w, m: m });
  }
  for (var w2 in BASE_OPEN) {
    var Q = await newPage(br, base, +w2); await Q.pg.goto(base + '/pdf/', { waitUntil: 'load' }); await sleep(300); var n0 = Q.logs.length; await Q.pg.click('#b-sample'); await Q.wait(/^§PDFED-OPEN ok=true/, 20000, n0); await sleep(800);
    var m2 = await Q.pg.evaluate(function () { return { h: Math.round(document.querySelector('header').getBoundingClientRect().height), sw: document.documentElement.scrollWidth, iw: window.innerWidth }; }); await Q.close();
    rows.push(w2 + 'px open: ' + m2.h + ' (before ' + BASE_OPEN[w2] + ')'); if (m2.h > BASE_OPEN[w2] || m2.sw > m2.iw) bad.push({ w: w2, open: true, m: m2 });
  }
  say('§README-PHONE ' + rows.join(' | '));
  check('R11', 'bar', 'PDF page header, 16 widths from 320 to 1600 px, empty AND with the sample report open (33 measures): no taller than before the button, no sideways scroll, the button visible', !bad.length, bad);
}
// ---------- R12 ----------
async function placeAt(br, base, which, w, open) {
  var P = await newPage(br, base, w); await P.pg.goto(base + PAGES[which].url, { waitUntil: 'load' }); await sleep(500);
  if (open) { var n0 = P.logs.length; await P.pg.click('#b-sample'); await P.wait(/^§PDFED-OPEN ok=true/, 20000, n0); await sleep(1000); }
  var m = await P.pg.evaluate(function (bar) {
    var B = document.querySelector(bar), bb = B.getBoundingClientRect(), g = document.getElementById('b-guide'), r = document.getElementById('b-readme');
    var vis = function (e) { var b = e.getBoundingClientRect(), cs = getComputedStyle(e); return b.width > 0 && b.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
    var gb = g.getBoundingClientRect(), rb = r.getBoundingClientRect(), others = Array.prototype.filter.call(B.querySelectorAll('a, button, input, #stat'), function (e) { return e !== g && e !== r && !g.contains(e) && !r.contains(e) && vis(e); });
    var rightOfGuide = others.filter(function (e) { var b = e.getBoundingClientRect(); return b.right > gb.left + 1 && Math.abs(b.top - gb.top) < 30 && b.left > gb.left - 2; }).map(function (e) { return e.id || e.tagName; });
    var word = function (e) { return Array.prototype.some.call(e.querySelectorAll('.wd, *'), function () { return false; }) || (e.innerText || '').trim(); };
    return { gapR: Math.round(bb.right - rb.right), guideToReadme: Math.round(rb.left - gb.right), guideLeftOfReadme: gb.right <= rb.left + 1, sameRow: Math.abs(gb.top - rb.top) < 6, rightOfGuide: rightOfGuide, gv: vis(g), rv: vis(r), gtext: (g.innerText || '').trim(), rtext: (r.innerText || '').trim(), garia: g.getAttribute('aria-label'), raria: r.getAttribute('aria-label'), gtitle: g.getAttribute('title'), rtitle: r.getAttribute('title'), gw: Math.round(gb.width), rw: Math.round(rb.width), sw: document.documentElement.scrollWidth, iw: window.innerWidth };
  }, which === 'pdf' ? 'header' : 'h1');
  await P.close(); return m;
}
async function judgePlace(br, base) {
  var bad = [], rows = [];
  for (var st of ['pdf', 'pdf+file', 'hist']) for (var w of [1400, 1280, 390]) {
    var which = st === 'hist' ? 'hist' : 'pdf', m = await placeAt(br, base, which, w, st === 'pdf+file'), desk = w >= (st === 'pdf+file' ? 1270 : 1260), why = [];
    if (!(m.gapR >= 0 && m.gapR <= 16)) why.push('README right edge ' + m.gapR + ' px from the bar edge');
    if (!(m.guideLeftOfReadme && m.sameRow && m.guideToReadme <= 12)) why.push('Guide not right beside README (' + m.guideToReadme + ' px)');
    if (m.rightOfGuide.length) why.push('other items right of the Guide: ' + m.rightOfGuide.join(','));
    if (!m.gv || !m.rv) why.push('not visible');
    if (desk && !(/Guide/.test(m.gtext) && /README/.test(m.rtext))) why.push('no word on a desktop: ' + J([m.gtext, m.rtext]));
    if (!desk && !(/Guide/i.test(m.garia || '') && /Guide/i.test(m.gtitle || '') && /README/i.test(m.raria || '') && /README/i.test(m.rtitle || ''))) why.push('no aria-label / title on a phone');
    if (m.sw > m.iw) why.push('sideways scroll');
    rows.push(st + '@' + w + ': gapR=' + m.gapR + ' guide="' + m.gtext + '" readme="' + m.rtext + '"'); if (why.length) bad.push({ which: st, w: w, why: why });
  }
  say('§README-PLACE ' + rows.join(' | '));
  check('R12', 'place', 'both pages (the PDF page empty and with a file open) at 1400, 1280 and 390 px: Guide and README are the last two items at the right end of the bar (README within 16 px of the edge), visible; each with its word on a desktop, an aria-label and title on a phone', !bad.length, bad);
}
// ---------- R13: the big panel and the bar, per state ----------
var visibleIds = function () { return Array.prototype.filter.call(document.querySelector('header').querySelectorAll('a[id], button[id], input[id]'), function (e) { var b = e.getBoundingClientRect(), cs = getComputedStyle(e); return b.width > 0 && b.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && !(e.type === 'file') && !e.hidden && e.closest('#pw') === null; }).map(function (e) { return e.id; }); };
async function judgePanel(br, base) {
  var P = await newPage(br, base); await P.pg.goto(base + '/pdf/', { waitUntil: 'load' }); await sleep(500);
  var e0 = await P.pg.evaluate(function (src) { var vis = new Function('return (' + src + ')')(); var r = document.getElementById('b-sample'), i = document.getElementById('b-sample-inv'), d = document.getElementById('drop'), br0 = r.getBoundingClientRect(), bi = i.getBoundingClientRect(); return { inBar: document.querySelectorAll('header #b-sample, header #b-sample-inv').length, inPanel: !!d && d.contains(r) && d.contains(i) && document.getElementById('pages').contains(d), rep: r.textContent.trim(), inv: i.textContent.trim(), sameSize: Math.abs(br0.width - bi.width) <= 2 && Math.abs(br0.height - bi.height) <= 2, sameRow: Math.abs(br0.top - bi.top) <= 2, order: br0.right <= bi.left + 1, w: [Math.round(br0.width), Math.round(bi.width)], bar: vis() }; }, visibleIds.toString());
  check('R13', 'samples', 'the big panel holds both samples side by side (same row, same size ' + J(e0.w) + ', report left of invoice) with the words "Try a sample report" / "Try a sample invoice"; neither is in the bar', e0.inBar === 0 && e0.inPanel && e0.rep === 'Try a sample report' && e0.inv === 'Try a sample invoice' && e0.sameSize && e0.sameRow && e0.order, e0);
  check('R13', 'bar-empty', 'no file open: the bar shows ' + J(e0.bar) + ' - Open, Guide, README and nothing that does nothing', J(e0.bar.slice().sort()) === J(['b-guide', 'b-open', 'b-readme']), e0.bar);
  var n0 = P.logs.length; await P.pg.click('#b-sample'); await P.wait(/^§PDFED-OPEN ok=true/, 20000, n0); await P.wait(/^§PDFHIST-OPEN/, 20000, n0); await sleep(1500);
  var e1 = await P.pg.evaluate(function (src) { var vis = new Function('return (' + src + ')')(); return { bar: vis(), sampleInBar: document.querySelectorAll('header #b-sample').length, drop: !!document.getElementById('drop') }; }, visibleIds.toString());
  var need = ['b-open', 'b-org', 'b-sheet', 'b-undo', 'b-redo', 'b-xlsx', 'b-pdf', 'b-closefile', 'q', 'b-guide', 'b-readme'], missing = need.filter(function (k) { return e1.bar.indexOf(k) < 0; }), extra = e1.bar.filter(function (k) { return need.indexOf(k) < 0; });
  check('R13', 'bar-open', 'a file open: the bar shows ' + J(e1.bar) + ' (Open, Organise, Show grid, Undo, Redo, both downloads, the file x, Find, Guide, README), no sample, no start panel', !missing.length && !extra.length && !e1.sampleInBar && !e1.drop, { missing: missing, extra: extra, e1: e1 });
  await P.close();
}
// ---------- R14: every x and Escape returns to the state recorded before ----------
var SNAP = function () {
  var S = window.PdfPage.state, h = function (u) { return u ? Array.prototype.reduce.call(u, function (a, b) { return (a * 31 + b) >>> 0; }, 7) + ':' + u.length : null; };
  return { body: document.body.className, main: document.getElementById('main').className, top: Math.round(document.getElementById('pages').scrollTop), win: Math.round(window.scrollY), pgs: document.querySelectorAll('.pg').length, cur: S.current, hist: S.history ? S.history.length : -1, bytes: h(S.bytes), last: h(S.lastPdf), drop: !!document.getElementById('drop'), focus: document.activeElement && document.activeElement.id || document.activeElement.tagName, sheet: getComputedStyle(document.getElementById('sheet')).display, pw: document.getElementById('pw').className, name: S.name, undo: S.undo ? S.undo.length : -1 };
};
async function flowPage(br, base, file) {
  var P = await newPage(br, base); await P.pg.setViewport({ width: 1300, height: 520 }); P.dialogs = []; P.answer = false;
  P.pg.on('dialog', function (d) { P.dialogs.push(d.message()); (P.answer ? d.accept() : d.dismiss()).catch(function () {}); });
  await P.pg.goto(base + '/pdf/', { waitUntil: 'load' }); await sleep(400);
  if (file) { var n0 = P.logs.length; await P.pg.click(file); await P.wait(/^§PDFED-OPEN ok=true/, 20000, n0); await P.wait(/^§PDFHIST-OPEN/, 20000, n0); await P.wait(/^§EDSHEET-LAYER/, 20000, n0); await sleep(900); }
  P.snap = function () { return P.pg.evaluate(SNAP); };
  P.scroll = async function (y) { await P.pg.evaluate(function (y) { var e = document.getElementById('pages'); e.scrollTop = y; window.scrollTo(0, 0); }, y); await sleep(250); };
  return P;
}
var diffKeys = function (a, b) { return Object.keys(a).filter(function (k) { return J(a[k]) !== J(b[k]); }).map(function (k) { return k + ': ' + J(a[k]) + ' -> ' + J(b[k]); }); };
async function judgeClose(br, base) {
  var results = [], bad = [];
  // one scenario = open the thing, close it by one way, compare with the state recorded before
  async function scenario(name, fileSel, opener, closer, extra, openerSel) {
    var P = await flowPage(br, base, fileSel);
    try {
      await P.scroll(160); if (openerSel) await P.pg.focus(openerSel); var before = await P.snap();   // the user pressed the opener: it has the focus, and the focus must come back to it
      if (before.top < 50) { notJudged('R14', name, 'the page did not scroll (scrollTop ' + before.top + '): state restore of the scroll not judged'); }
      await opener(P); await sleep(500); if (extra && extra.during) await extra.during(P);
      await closer(P); await sleep(700);
      var after = await P.snap(), d = diffKeys(before, after).filter(function (x) { return !(/^top: /.test(x) && Math.abs(before.top - after.top) <= 2) && !(extra && extra.ignore && extra.ignore.test(x)); });   // the scroll: within 2 px (the pages are laid out again for the width the panel takes and gives back)
      results.push(name + (d.length ? ' DIFF ' + d.join('; ') : ' same')); if (d.length) bad.push({ name: name, d: d });
    } catch (e) { results.push(name + ' THREW'); bad.push({ name: name, threw: String(e && e.message || e).slice(0, 160) }); }
    await P.close();
  }
  var press = function (k) { return function (P) { return P.pg.keyboard.press(k); }; }, click = function (sel) { return function (P) { return P.pg.click(sel); }; };
  var openReadme = async function (P) { await P.pg.click('#b-readme'); await P.wait(/^§README-OPEN /, 8000); };
  var openGrid = async function (P) { await P.pg.click('#b-sheet'); await P.pg.waitForFunction(function () { return document.getElementById('main').classList.contains('sheet'); }, { timeout: 10000 }); };
  var openMarks = async function (P) { await P.pg.click('#b-mark'); await P.wait(/^§PDFMARKS-SHOW/, 15000); };
  var openOrg = async function (P) { await P.pg.click('#b-org'); await P.wait(/^§PDFORG-OPEN/, 20000); await sleep(600); };
  var openSplit = async function (P) { await openOrg(P); await P.pg.click('#og-splitb'); await sleep(300); };
  var R = '#b-sample', I = '#b-sample-inv';
  await scenario('readme-x', R, openReadme, click('#rp-close'), null, '#b-readme');
  await scenario('readme-esc', R, openReadme, press('Escape'), null, '#b-readme');
  await scenario('grid-x', R, openGrid, click('#b-sheet-close'), { ignore: /^hist: / }, '#b-sheet');   // opening the grid starts the file's history (its first entry): that stays, it is the file's, not the panel's
  await scenario('grid-esc', R, openGrid, press('Escape'), { ignore: /^hist: / }, '#b-sheet');
  await scenario('marks-x', I, openMarks, click('#mk-close'), null, '#b-mark');
  await scenario('marks-esc', I, openMarks, press('Escape'), null, '#b-mark');
  await scenario('organise-x', R, openOrg, click('#og-x'), null, '#b-org');
  await scenario('organise-esc', R, openOrg, press('Escape'), null, '#b-org');
  await scenario('organise-done', R, openOrg, click('#og-done'), null, '#b-org');
  // Split's dialog: its x and Escape close the DIALOG and leave Organise on; then the x closes Organise
  for (var how of ['x', 'esc']) await scenario('split-' + how, R, openSplit, async function (P) {
    if (how === 'x') await P.pg.click('#og-split-x'); else await P.pg.keyboard.press('Escape'); await sleep(300);
    var st = await P.pg.evaluate(function () { return { dlg: document.getElementById('og-split').classList.contains('on'), org: document.body.classList.contains('org') }; });
    if (st.dlg || !st.org) throw new Error('Split dialog ' + how + ': dialog open=' + st.dlg + ' organise on=' + st.org);
    await P.pg.click('#og-x');
  }, null, '#b-org');
  say('§README-CLOSE ' + results.join(' | '));
  check('R14', 'restore', 'each x / Escape (README, grid, marks, Organise x + Escape + Done, Split x + Escape) returns the page to the state recorded before it was opened: body and main classes, scroll, page count, history, the file\'s bytes hash, focus', !bad.length, bad);
  // the password prompt: a locked file, its x and Escape return to the start page as before the file was offered
  var gs = cp.spawnSync('gs', ['--version'], { encoding: 'utf8' });
  if (gs.status !== 0) notJudged('R14', 'password', 'ghostscript is not installed here (needed to make a locked PDF)');
  else {
    var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'readme_pw_')), locked = path.join(dir, 'locked.pdf');
    cp.spawnSync('gs', ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=pdfwrite', '-sOwnerPassword=own', '-sUserPassword=usr', '-sOutputFile=' + locked, path.join(ROOT, 'pdf/corpus/trial_balance_th.pdf')]);
    var pwBad = [];
    for (var how2 of ['x', 'esc', 'cancel']) {
      var P = await flowPage(br, base, null); var before = await P.snap(); var n0 = P.logs.length;
      await (await P.pg.$('#file')).uploadFile(locked); await P.wait(/^§PDFED-OPEN ok=false named=needs-password/, 15000, n0); await sleep(300);
      var shown = await P.pg.evaluate(function () { return document.getElementById('pw').classList.contains('on'); });
      if (how2 === 'x') await P.pg.click('#pw-x'); else if (how2 === 'esc') await P.pg.keyboard.press('Escape'); else await P.pg.click('#pw-no'); await sleep(500);
      var after = await P.snap(), d = diffKeys(before, after), samples = await P.pg.evaluate(function () { return !!document.querySelector('#drop #b-sample') && !!document.querySelector('#drop #b-sample-inv'); });
      if (!shown || d.length || !samples) pwBad.push({ how: how2, shown: shown, d: d, samples: samples }); await P.close();
    }
    fs.rmSync(dir, { recursive: true, force: true });
    check('R14', 'password', 'the password prompt appears for a locked file; its x, Escape and Cancel each return to the start page exactly as before (both samples back in the panel)', !pwBad.length, pwBad);
  }
  // the open FILE's x
  var Q = await flowPage(br, base, '#b-sample'); var b0 = await Q.snap();
  Q.answer = true; await Q.pg.click('#b-closefile'); await sleep(900);
  var st0 = await Q.pg.evaluate(function () { return { drop: !!document.querySelector('#drop #b-sample'), open: document.body.classList.contains('open'), bytes: window.PdfPage.state.bytes }; });
  check('R14', 'file-x-clean', 'a file with no edit: its x closes it to the start page WITHOUT a question (dialogs: ' + Q.dialogs.length + ')', Q.dialogs.length === 0 && st0.drop && !st0.open && !st0.bytes, { dialogs: Q.dialogs, st0: st0 }); await Q.close();
  var E = await flowPage(br, base, '#b-sample'); await E.pg.evaluate(function () { document.querySelector('.el-t[data-cell="D10"][data-kind="cell"]').scrollIntoView({ block: 'center' }); }); await sleep(250);
  var edit = async function () { var c = await E.pg.$eval('.el-t[data-cell="D10"][data-kind="cell"]', function (e) { var b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }), n = E.logs.length; await E.pg.mouse.click(c.x, c.y, { clickCount: 2 }); await E.pg.waitForSelector('.el-ed input', { timeout: 5000 }); await E.pg.$eval('.el-ed input', function (i) { i.select(); }); await E.pg.keyboard.type('499.09'); await E.pg.keyboard.press('Enter'); return E.wait(/^§EDSHEET-EDIT /, 20000, n); };
  var ed1 = await edit(); await sleep(600);
  await E.pg.focus('#b-closefile'); var withEdit = await E.snap(); E.answer = false; await E.pg.click('#b-closefile'); await sleep(700); var kept = await E.snap();
  var asked = E.dialogs.slice();
  check('R14', 'file-x-asks', 'a file with an edit (' + (ed1 ? 'applied' : 'NOT applied') + '): its x asks "Close without saving? Your edits are kept only in a download."; answering no leaves the page exactly as it was', !!ed1 && asked.length === 1 && asked[0] === 'Close without saving? Your edits are kept only in a download.' && !diffKeys(withEdit, kept).length, { asked: asked, d: diffKeys(withEdit, kept) });
  await E.pg.click('#b-undo'); await sleep(700); E.dialogs.length = 0; E.answer = true; await E.pg.click('#b-closefile'); await sleep(900);
  var st1 = await E.pg.evaluate(function () { return { drop: !!document.querySelector('#drop #b-sample'), open: document.body.classList.contains('open') }; });
  check('R14', 'file-x-undone', 'the edit undone back to the file as opened: its x no longer asks (dialogs: ' + E.dialogs.length + ') and returns to the start page', E.dialogs.length === 0 && st1.drop && !st1.open, { dialogs: E.dialogs, st1: st1 }); await E.close();
  var F = await flowPage(br, base, '#b-sample'); await F.pg.evaluate(function () { document.querySelector('.el-t[data-cell="D10"][data-kind="cell"]').scrollIntoView({ block: 'center' }); }); await sleep(250); E = F;
  await edit(); await sleep(500); F.answer = true; await F.pg.click('#b-closefile'); await sleep(900);
  var st2 = await F.pg.evaluate(function () { return { drop: !!document.querySelector('#drop #b-sample'), open: document.body.classList.contains('open'), bytes: window.PdfPage.state.bytes }; });
  check('R14', 'file-x-yes', 'an edited file, the question answered yes: the start page returns, nothing of the file is kept (asked ' + F.dialogs.length + ' time)', F.dialogs.length === 1 && st2.drop && !st2.open && !st2.bytes, { dialogs: F.dialogs, st2: st2 }); await F.close();
}
// ---------- mutants ----------
async function mutants(br, base, md, linkRes) {
  var killed = 0, total = 0;
  function kill(name, claim, wasKilled, detail) { total++; if (wasKilled) killed++; say('§README-MUTANT name=' + name + ' claim=' + claim + ' killed=' + wasKilled + (wasKilled ? '' : ' detail=' + String(J(detail)).slice(0, 300))); CASES.MUT = CASES.MUT || { judged: 0, failed: 0 }; CASES.MUT.judged++; if (!wasKilled) CASES.MUT.failed++; }
  var quiet = function (fn) { var s = say, cs = CASES, nj = NOTJ.slice(); CASES = {}; var out = []; say = function (l) { out.push(l); }; return Promise.resolve(fn()).then(function (v) { var r = CASES; say = s; CASES = cs; NOTJ = nj; return { v: v, cases: r, out: out }; }, function (e) { say = s; CASES = cs; NOTJ = nj; return { err: String(e && e.message || e), cases: {}, out: out }; }); };
  var failedIn = function (res, cs) { return !!res.cases[cs] && res.cases[cs].failed > 0; };
  // licence-misnamed
  var m1 = md.replace('**pdf-lib** 1.17.1: MIT', '**pdf-lib** 1.17.1: Apache-2.0'); var r1 = await quiet(function () { var l = judgeLicences(m1); check('R6', 'licences', 'mutant', !l.bad.length, l.bad); });
  kill('licence-misnamed', 'R6', m1 !== md && failedIn(r1, 'R6'), r1.out);
  // dead-link
  var deadUrl = 'https://red1oon.github.io/bim-ootb/pdf/no-such-page-readme-mutant/', m2 = md + '\nSee [a page that is not there](' + deadUrl + ').\n';
  if (NO_NET) notJudged('MUT', 'dead-link', 'README_NO_NET=1'); else { var r2 = await quiet(function () { return judgeLinks(br, m2, {}); }); kill('dead-link', 'R5', failedIn(r2, 'R5'), r2.out); }
  // novelty-word
  var m3 = md.replace('We claim no novelty.', 'We claim no novelty, and this is the first tool of its kind.'); var r3 = await quiet(function () { check('R7', 'file', 'mutant', novelty(m3).length === 0, novelty(m3)); });
  kill('novelty-word', 'R7', m3 !== md && failedIn(r3, 'R7'), r3.out);
  // concept-removed
  var m4 = md.replace('## What is still concept, not tested in real use', '## Notes'); var r4 = await quiet(function () { return judgeConcept(m4, 'mut-'); });
  kill('concept-removed', 'R8', m4 !== md && failedIn(r4, 'R8'), r4.out);
  // needs-network: the service worker keeps no README and the panel keeps no copy
  OVERLAY['/pdf/sw.js'] = readTree('pdf/sw.js').replace("'README.md', ", ''); OVERLAY['/pdf/readme_panel.js'] = readTree('pdf/readme_panel.js').replace("return caches.match(url, { ignoreSearch: true })", "return Promise.resolve(null)").replace("if (document.readyState === 'complete') setTimeout(warm, 0); else window.addEventListener('load', function () { setTimeout(warm, 0); });", '').replace("try { if (root.caches) caches.open(STORE)", "try { if (false) caches.open(STORE)");
  var r5 = await quiet(async function () { var P = await newPage(br, base); await P.pg.goto(base + '/pdf/', { waitUntil: 'load' }); await P.wait(/^§PDFED-OFFLINE ready=true/, 20000); await sleep(500); await goDown(P); var n = P.logs.length; await P.pg.reload({ waitUntil: 'load' }).catch(function () {}); await P.wait(/^§PDFED-BOOT/, 10000, n); n = P.logs.length; var t = await openAndRead(P, n); await goUp(P); await P.close(); check('R4', 'pdf-offline', 'mutant', !!P.down && t.text === plain(readTree('pdf/README.md')), { len: t.text.length, down: P.down }); });
  delete OVERLAY['/pdf/sw.js']; delete OVERLAY['/pdf/readme_panel.js'];
  kill('needs-network', 'R4', failedIn(r5, 'R4'), r5.err || r5.out);
  // readme-in-erp
  var erpHtml = readTree('erp/idempiere.html'); OVERLAY['/erp/idempiere.html'] = erpHtml.replace('</body>', '<button id="b-readme" type="button">README</button></body>');
  var r6 = await quiet(function () { return judgeErp(br, base, 'mut'); }); delete OVERLAY['/erp/idempiere.html'];
  kill('readme-in-erp', 'R9', failedIn(r6, 'R9'), r6.out);
  // renderer-drops-items, escape-does-nothing (the panel's own file changed)
  var src = readTree('pdf/readme_panel.js');
  OVERLAY['/pdf/readme_panel.js'] = src.replace("html += '<' + tag + (ordered && start !== 1 ? ' start=\"' + start + '\"' : '') + '>' + items.map(", "html += '<' + tag + (ordered && start !== 1 ? ' start=\"' + start + '\"' : '') + '>' + items.slice(0, 1).map(");
  var r7 = await quiet(async function () { var P = await newPage(br, base); await P.pg.goto(base + '/pdf/', { waitUntil: 'load' }); await sleep(600); var t = await openAndRead(P, P.logs.length); await P.close(); check('R3', 'pdf-text', 'mutant', t.text === plain(md), { len: t.text.length }); });
  kill('renderer-drops-items', 'R3', OVERLAY['/pdf/readme_panel.js'] !== src && failedIn(r7, 'R3'), r7.err || r7.out);
  OVERLAY['/pdf/readme_panel.js'] = src.replace("e.key === 'Escape'", "e.key === 'Esc_none'");
  var r8 = await quiet(async function () { var P = await newPage(br, base); var k = await keys(P, base, 'pdf'); await P.close(); judgeKeys(k); });
  kill('escape-does-nothing', 'R2', OVERLAY['/pdf/readme_panel.js'] !== src && failedIn(r8, 'R2'), r8.err || r8.out);
  delete OVERLAY['/pdf/readme_panel.js'];
  // §46: a sample left in the bar, an x that leaves the panel's state behind, Close without the question when edits exist
  var idx = readTree('pdf/index.html');
  OVERLAY['/pdf/index.html'] = idx.replace('<span id="stat">', '<button id="b-sample" class="sample" aria-label="Try a sample report">Try a sample report</button><span id="stat">');
  var r9 = await quiet(function () { return judgePanel(br, base); }); kill('sample-left-in-bar', 'R13', idx !== OVERLAY['/pdf/index.html'] && failedIn(r9, 'R13'), r9.err || r9.out);
  OVERLAY['/pdf/index.html'] = idx.replace("$('b-sheet-close').addEventListener('click', function () { $('main').classList.remove('sheet'); $('b-sheet').focus(); if (phone())", "$('b-sheet-close').addEventListener('click', function () { $('b-sheet').focus(); if (phone())");
  var r10 = await quiet(async function () { var P = await flowPage(br, base, '#b-sample'); await P.scroll(160); await P.pg.focus('#b-sheet'); var b = await P.snap(); await P.pg.click('#b-sheet'); await P.pg.waitForFunction(function () { return document.getElementById('main').classList.contains('sheet'); }, { timeout: 10000 }); await P.pg.click('#b-sheet-close'); await sleep(600); var a = await P.snap(); await P.close(); var dd = diffKeys(b, a).filter(function (x) { return !/^hist: /.test(x); }); check('R14', 'restore', 'mutant', !dd.length, dd); });
  kill('x-leaves-state', 'R14', idx !== OVERLAY['/pdf/index.html'] && failedIn(r10, 'R14'), r10.err || r10.out);
  OVERLAY['/pdf/index.html'] = idx.replace("if (ask && !window.confirm(", "if (false && !window.confirm(");
  var r11 = await quiet(async function () { var E = await flowPage(br, base, '#b-sample'); await E.pg.evaluate(function () { document.querySelector('.el-t[data-cell="D10"][data-kind="cell"]').scrollIntoView({ block: 'center' }); }); await sleep(250); var c = await E.pg.$eval('.el-t[data-cell="D10"][data-kind="cell"]', function (e) { var b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }), n = E.logs.length; await E.pg.mouse.click(c.x, c.y, { clickCount: 2 }); await E.pg.waitForSelector('.el-ed input', { timeout: 5000 }); await E.pg.$eval('.el-ed input', function (i) { i.select(); }); await E.pg.keyboard.type('499.09'); await E.pg.keyboard.press('Enter'); await E.wait(/^§EDSHEET-EDIT /, 20000, n); await sleep(500); await E.pg.click('#b-closefile'); await sleep(700); await E.close(); check('R14', 'file-x-asks', 'mutant', E.dialogs.length === 1, E.dialogs); });
  kill('close-without-question', 'R14', idx !== OVERLAY['/pdf/index.html'] && failedIn(r11, 'R14'), r11.err || r11.out);
  delete OVERLAY['/pdf/index.html'];
  say('§README-MUTANTS killed=' + killed + '/' + total);
}
main();
