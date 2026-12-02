#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-LOCAL-INSTALL (bim-compiler prompts/SHEET_FRONT_DOOR.md, killer front door lane: "a link to install local ... with a README", owner 2026-11-29).
//   READ THE LOG after every run: every verdict is a §LOCAL line; the exit code is not evidence.
// Copyright (c) 2025-2026 Redhuan D. Oon  SPDX-License-Identifier: MIT
// THE ISSUE THIS PROVES OR DISPROVES: pdf/README.md tells a stranger how to run the PDF page, Sheet history and the ERP on their own computer. Is every
//   word of it true when done from a clean download (what GitHub's "Download ZIP" gives: `git archive`, no LFS data), by the steps the README gives?
//   The tree is HEAD (commit the README before running), served by Python's http.server on 127.0.0.1, in headless Chromium with EVERY other host blocked.
//   L1 RUNS      the PDF page opens the sample (§PDFED-OPEN ok=true, §EDSHEET-LAYER file=writable) and takes an edit (§EDSHEET-EDIT ok=true); Sheet history opens its
//                sample (the steps and the grid appear); the ERP shows its login card, GardenWorld / GardenAdmin log in with no password, and a dropped sample
//                workbook becomes a draft invoice; each with 0 requests to another host (no exception: the ERP's Donate gadget was made inactive by data, owner 2026-11-29 "Kernel ERP will not carry any request for donation advert", SHEET_FRONT_DOOR §32)
//                and 0 failed requests (the browser's own /favicon.ico probe is not the page's)                              -> the README promises what a download cannot do
//   L1m MINIMAL  the README's "Just the PDF page" list, copied alone into a new folder, runs the PDF page and Sheet history the same way (size measured)   -> a list that misses a file
//   L2 PATHS     every path and URL the README names exists in the tree (code blocks, backtick paths, 127.0.0.1 links), each command is one the README's step names  -> a README that names a file that is not there
//   L3 LIMITS    no file the pages loaded is a Git LFS pointer; the tree holds no modeller/*_geo.db (what the README says is kept out); the README's ERP section
//                matches what the run found (login card words only if the ERP ran)                                              -> a "what does not work" list that is not what was found
//   MUTANT       a required file (pdf/pdf_write.js) removed from the minimal copy -> L1m must FAIL (kill) or the witness is blind
// INCONCLUSIVE (exit 2) when nothing was judged (no browser, no git, no python).
// Command: env -u DBUS_SESSION_BUS_ADDRESS node pdf/tests/witness_local_install.js        (LOCAL_SERVER=npx serves with `npx serve` instead of Python)
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), net = require('net'), http = require('http');
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
var ROOT = path.join(__dirname, '..', '..'), README = path.join(ROOT, 'pdf', 'README.md'), puppeteer;
try { puppeteer = require(path.join(os.homedir(), 'bim-compiler', 'node_modules', 'puppeteer')); } catch (e) { try { puppeteer = require('puppeteer'); } catch (e2) { puppeteer = null; } }
var say = function (s) { process.stdout.write(s + '\n'); }, sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }, J = JSON.stringify;
var CASES = {};
function check(cs, key, rule, ok, info) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0 }; c.judged++; if (!ok) c.failed++; say('  §LOCAL-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + String(J(info)).slice(0, 700))); }
function dirBytes(p) { var t = 0; (function w(d) { fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) { var f = path.join(d, e.name); if (e.isDirectory()) w(f); else if (e.isFile()) t += fs.statSync(f).size; }); })(p); return t; }
function isPointer(buf) { return buf.length < 1024 && /^version https:\/\/git-lfs\.github\.com\/spec\/v1/.test(buf.toString('latin1', 0, 60)); }
function freePort() { return new Promise(function (r) { var s = net.createServer(); s.listen(0, '127.0.0.1', function () { var p = s.address().port; s.close(function () { r(p); }); }); }); }
function pointersIn(dir) { var out = [], n = 0; (function w(d) { fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) { var f = path.join(d, e.name); if (e.isDirectory()) w(f); else if (e.isFile()) { n++; var st = fs.statSync(f); if (st.size < 1024 && isPointer(fs.readFileSync(f))) out.push(path.relative(dir, f)); } }); })(dir); return { scanned: n, pointers: out }; }

// the README's own words: code blocks, backtick paths, links, and the "Only the PDF page" list
function readme() {
  var t = fs.readFileSync(README, 'utf8'), blocks = [], m, re = /```[a-z]*\n([\s\S]*?)```/g;
  while ((m = re.exec(t))) blocks.push(m[1]);
  var inline = [], r2 = /`([^`\n]+)`/g; while ((m = r2.exec(t.replace(/```[\s\S]*?```/g, '')))) inline.push(m[1]);
  var urls = (t.match(/http:\/\/127\.0\.0\.1:8000\/[^\s)>]*/g) || []).map(function (u) { return u.replace(/^http:\/\/127\.0\.0\.1:8000/, ''); });
  var sec = /## Just the PDF page[^\n]*\n([\s\S]*?)\n## /.exec(t), minimal = sec ? (sec[1].match(/^- `([^`]+)`/gm) || []).map(function (l) { return l.replace(/^- `|`$/g, ''); }) : [];
  return { text: t, blocks: blocks, inline: inline, urls: urls, minimal: minimal };
}
function copyTree(src, dst, rels) { rels.forEach(function (r) { var to = path.join(dst, r); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.cpSync(path.join(src, r), to, { recursive: true }); }); }

// a server the way the README starts one
async function startServer(dir, tmp) {
  var port = await freePort(), npx = process.env.LOCAL_SERVER === 'npx';
  var args = npx ? ['--yes', 'serve', '-l', 'tcp://127.0.0.1:' + port, dir] : ['-I', '-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', dir];
  var child = cp.spawn(npx ? 'npx' : 'python3', args, { cwd: tmp, stdio: ['ignore', 'pipe', 'pipe'] }), out = [];
  child.stdout.on('data', function (d) { out.push(String(d)); }); child.stderr.on('data', function (d) { out.push(String(d)); });
  for (var i = 0; i < 300; i++) { var up = await new Promise(function (r) { http.get({ host: '127.0.0.1', port: port, path: '/', timeout: 500 }, function (x) { x.resume(); r(true); }).on('error', function () { r(false); }); }); if (up) break; await sleep(100); }
  return { port: port, base: 'http://127.0.0.1:' + port + '/', log: out, stop: function () { try { child.kill('SIGTERM'); } catch (e) { /* gone */ } } };
}

// one page in a browser where only 127.0.0.1:<port> answers; every other request is counted and refused
async function newPage(br, port, allow) {
  var pg = await br.newPage(), P = { pg: pg, logs: [], other: [], failed: [], pointers: [], reqs: 0, loaded: [] };
  await pg.setViewport({ width: 1500, height: 950 }); await pg.setRequestInterception(true);
  pg.on('request', function (r) { var u = r.url(); P.reqs++; if (u.indexOf('http://127.0.0.1:' + port + '/') === 0 || /^(data|blob):/.test(u)) r.continue(); else { P.other.push(u); r.abort(); } });
  pg.on('requestfailed', function (r) { var u = r.url(); if (P.other.indexOf(u) < 0) P.failed.push(u + ' ' + ((r.failure() || {}).errorText || '')); });
  pg.on('response', function (r) { var u = r.url(); if (r.status() >= 400 && !/\/favicon\.ico$/.test(u)) P.failed.push(u + ' HTTP ' + r.status()); if (r.status() === 200 && u.indexOf('127.0.0.1') > 0) { P.loaded.push(u); var cl = Number(r.headers()['content-length']); if (cl > 0 && cl < 1024) r.buffer().then(function (b) { if (isPointer(b)) P.pointers.push(u); }).catch(function () { /* a body gone with the page */ }); } });
  pg.on('console', function (m) { P.logs.push(m.text()); }); pg.on('pageerror', function (e) { P.logs.push('PAGEERROR ' + String(e).slice(0, 200)); });
  P.wait = async function (re, ms, from) { for (var t = 0; t < (ms || 20000); t += 100) { var l = P.logs.slice(from || 0).filter(function (x) { return re.test(x); })[0]; if (l) return l; await sleep(100); } return null; };
  P.refused = function () { return P.other.filter(function (u) { return !(allow || []).some(function (a) { return u.indexOf(a) === 0; }); }); };
  return P;
}

// L1 (a): the PDF page, sample, one edit
async function pdfRun(br, S, tag) {
  var P = await newPage(br, S.port), r = { tag: tag, ok: false };
  try {
    await P.pg.goto(S.base + 'pdf/', { waitUntil: 'load' }); await P.pg.click('#b-sample');
    r.open = await P.wait(/^§PDFED-OPEN ok=/, 30000); r.layer = await P.wait(/^§EDSHEET-LAYER/, 30000);
    await P.pg.waitForSelector('.el-t[data-cell="D10"][data-kind="cell"]', { timeout: 20000 });
    await P.pg.$eval('.el-t[data-cell="D10"][data-kind="cell"]', function (e) { e.scrollIntoView({ block: 'center' }); }); await sleep(250);
    var c = await P.pg.$eval('.el-t[data-cell="D10"][data-kind="cell"]', function (e) { var b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }), n = P.logs.length;
    await P.pg.mouse.click(c.x, c.y, { clickCount: 2 }); await P.pg.waitForSelector('.el-ed input', { timeout: 5000 }); await P.pg.$eval('.el-ed input', function (i) { i.select(); }); await P.pg.keyboard.type('499.09'); await P.pg.keyboard.press('Enter');
    r.edit = await P.wait(/^§EDSHEET-EDIT /, 20000, n);
  } catch (e) { r.threw = String(e && e.message || e).slice(0, 200); }
  r.P = P; r.ok = !!(r.open && /ok=true/.test(r.open) && r.layer && /file=writable/.test(r.layer) && r.edit && /ok=true old="498\.09" new="499\.09"/.test(r.edit));
  say('§LOCAL-PDF tag=' + tag + ' ok=' + r.ok + ' open=' + (r.open || '-').slice(0, 90) + ' | ' + (r.layer || '-').replace(/^(§EDSHEET-LAYER page=\d+).*?(file=\w+).*$/, '$1 $2') + ' | ' + (r.edit || '-').slice(0, 80) + (r.threw ? ' threw=' + r.threw : ''));
  say('§LOCAL-NET tag=' + tag + '-pdf requests=' + P.reqs + ' otherHosts=' + J(P.refused()) + ' failed=' + J(P.failed));
  return r;
}
// L1 (b): Sheet history, sample
async function histRun(br, S, tag) {
  var P = await newPage(br, S.port), r = { tag: tag, ok: false };
  try {
    await P.pg.goto(S.base + 'erp/sheet_addin/history.html', { waitUntil: 'load' }); await P.pg.click('#b-try');
    await P.pg.waitForFunction(function () { return document.querySelectorAll('#steps button').length >= 3 && document.querySelectorAll('#grid td').length > 0; }, { timeout: 30000 });
    r.opened = await P.pg.$eval('#opened', function (e) { return e.textContent.trim(); }); r.steps = await P.pg.$$eval('#steps button', function (b) { return b.length; }); r.cells = await P.pg.$$eval('#grid td', function (b) { return b.length; });
  } catch (e) { r.threw = String(e && e.message || e).slice(0, 200); }
  r.P = P; r.ok = !!(r.steps >= 3 && r.cells > 0 && /sample_site_order\.xlsx/.test(r.opened || ''));
  say('§LOCAL-HISTORY tag=' + tag + ' ok=' + r.ok + ' opened="' + String(r.opened || '').slice(0, 80) + '" steps=' + r.steps + ' gridCells=' + r.cells + (r.threw ? ' threw=' + r.threw : ''));
  say('§LOCAL-NET tag=' + tag + '-history requests=' + P.reqs + ' otherHosts=' + J(P.refused()) + ' failed=' + J(P.failed));
  return r;
}
// L1 (c): the ERP, login, one drop
async function erpRun(br, S, tree) {
  var XLSX = require(path.join(tree, 'erp/xlsx.mini.min.js')), SAMPLE = require(path.join(tree, 'erp/sheet_addin/sample_invoice.js'));
  var P = await newPage(br, S.port, []), r = { ok: false };   // no allowed host: the Donate exception is gone (owner 2026-11-29, SHEET_FRONT_DOOR §32)
  try {
    var t0 = Date.now(); await P.pg.goto(S.base + 'erp/idempiere.html', { waitUntil: 'load', timeout: 120000 });
    r.boot = await P.wait(/^§IDEMPIERE boot db=/, 180000); r.overlay = await P.wait(/^§DOOR-DROP overlay ready/, 60000); r.ms = Date.now() - t0;
    var pick = function (l, n) { return P.pg.evaluate(function (l, n) { var e = Array.prototype.filter.call(document.querySelectorAll(l + ' .idmp-login-user'), function (x) { var m = x.querySelector('.nm'); return m && m.textContent.trim() === n; })[0]; if (e) e.click(); return !!e; }, l, n); };
    await P.pg.waitForFunction(function () { return document.getElementById('idmp-login').style.display === 'flex'; }, { timeout: 60000 }); r.card = true;
    r.tenants = await P.pg.$$eval('#idmp-login-clients .idmp-login-user .nm', function (a) { return a.map(function (x) { return x.textContent.trim(); }); });
    r.pickedTenant = await pick('#idmp-login-clients', 'GardenWorld'); await sleep(300);
    await P.pg.waitForFunction(function () { return document.querySelectorAll('#idmp-login-users .idmp-login-user').length > 0; }, { timeout: 30000 });
    r.users = await P.pg.$$eval('#idmp-login-users .idmp-login-user .nm', function (a) { return a.map(function (x) { return x.textContent.trim(); }); });
    r.pickedUser = await pick('#idmp-login-users', 'GardenAdmin');
    await P.pg.waitForFunction(function () { var e = document.getElementById('idmp-login-step2'); return e && e.style.display !== 'none'; }, { timeout: 30000 });
    r.orgs = await P.pg.$$eval('#idmp-login-org option', function (a) { return a.map(function (o) { return o.value + ':' + o.textContent.trim(); }); });
    r.passwordField = await P.pg.evaluate(function () { return !!document.querySelector('#idmp-login input[type=password]'); });
    var hq = (r.orgs.filter(function (o) { return /^\d+:HQ$/.test(o); })[0] || '').split(':')[0]; r.hq = hq;
    if (hq) await P.pg.evaluate(function (o) { var s = document.getElementById('idmp-login-org'); s.value = o; s.dispatchEvent(new Event('change')); }, hq);
    await P.pg.click('#idmp-login-ok'); await P.pg.waitForFunction(function () { var t = document.getElementById('idmp-tree'); return t && t.children.length > 0; }, { timeout: 60000 });
    await P.pg.evaluate(function () { return new Promise(function (res) { window.__crud.withSidecar(function () { res(1); }); }); }); await sleep(1500);
    var q = function (s) { return P.pg.evaluate(function (s) { return window.__crud.withTipQuery(function (q) { return q(s, []); }); }, s); };
    r.n0 = Number((await q('SELECT count(*) AS n FROM c_invoice'))[0].n);
    var bytes = Buffer.from(XLSX.write(SAMPLE.build(XLSX, { docno: 'LOCAL-0001' }), { type: 'buffer', bookType: 'xlsx' })), from = P.logs.length;
    r.taken = await P.pg.evaluate(function (f) { var u = Uint8Array.from(atob(f.b64), function (c) { return c.charCodeAt(0); }), dt = new DataTransfer(); dt.items.add(new File([u], f.name, { type: '' })); var el = document.querySelector('#idmp-content') || document.body, o = {}; ['dragenter', 'dragover', 'drop'].forEach(function (n) { o[n] = !el.dispatchEvent(new DragEvent(n, { bubbles: true, cancelable: true, dataTransfer: dt })); }); return o; }, { name: 'sample_invoice.xlsx', b64: bytes.toString('base64') });
    r.drop = await P.wait(/^§DOOR-DROP file="sample_invoice\.xlsx" bytes=\d+ state=/, 90000, from); await sleep(2500);
    r.row = (await q("SELECT documentno, docstatus, posted FROM c_invoice WHERE documentno='LOCAL-0001'"))[0]; r.n1 = Number((await q('SELECT count(*) AS n FROM c_invoice'))[0].n);
    // a MARKED PDF (what the PDF page's "Mark for the ERP" saves; made here by the download's own fixture) dragged on the same ERP: the PDF readers come from the download's pdf/ and modeller/lib/pdfjs, nothing from another host
    var F = await require(path.join(tree, 'pdf/tests/marks_fixture.js')).make({ pdf: await require(path.join(tree, 'pdf/corpus/make_sample_invoice.js')).make({ number: 'LOCAL-0002' }) }), fromP = P.logs.length;
    r.takenPdf = await P.pg.evaluate(function (f) { var u = Uint8Array.from(atob(f.b64), function (c) { return c.charCodeAt(0); }), dt = new DataTransfer(); dt.items.add(new File([u], f.name, { type: '' })); var el = document.querySelector('#idmp-content') || document.body, o = {}; ['dragenter', 'dragover', 'drop'].forEach(function (n) { o[n] = !el.dispatchEvent(new DragEvent(n, { bubbles: true, cancelable: true, dataTransfer: dt })); }); return o; }, { name: 'local_marked.pdf', b64: Buffer.from(F.pdf).toString('base64') });
    r.dropPdf = await P.wait(/^§DOOR-DROP file="local_marked\.pdf" bytes=\d+ state=/, 90000, fromP); await sleep(2500);
    r.rowPdf = (await q("SELECT documentno, docstatus, posted FROM c_invoice WHERE documentno='LOCAL-0002'"))[0]; r.n2 = Number((await q('SELECT count(*) AS n FROM c_invoice'))[0].n);
  } catch (e) { r.threw = String(e && e.message || e).slice(0, 300); }
  r.P = P; r.ok = !!(r.card && r.pickedTenant && r.pickedUser && !r.passwordField && r.drop && /state=drafted/.test(r.drop) && r.row && r.row.docstatus === 'IP' && r.row.posted === 'N' && r.n1 === r.n0 + 1);
  r.okPdf = !!(r.dropPdf && /state=drafted/.test(r.dropPdf) && r.rowPdf && r.rowPdf.docstatus === 'IP' && r.rowPdf.posted === 'N' && r.n2 === r.n1 + 1);
  say('§LOCAL-ERP ok=' + r.ok + ' bootMs=' + r.ms + ' tenants=' + J(r.tenants) + ' users=' + J(r.users) + ' orgs=' + J(r.orgs) + ' passwordField=' + r.passwordField + ' hq=' + r.hq);
  say('§LOCAL-ERP-DROP taken=' + J(r.taken) + ' line=' + (r.drop || '-').slice(0, 100) + ' invoices ' + r.n0 + '->' + r.n1 + ' row=' + J(r.row) + (r.threw ? ' threw=' + r.threw : ''));
  say('§LOCAL-ERP-DROP-PDF taken=' + J(r.takenPdf) + ' line=' + (r.dropPdf || '-').slice(0, 100) + ' invoices ' + r.n1 + '->' + r.n2 + ' row=' + J(r.rowPdf) + ' ok=' + r.okPdf);
  say('§LOCAL-NET tag=erp requests=' + P.reqs + ' otherHosts=' + J(P.refused()) + ' failed=' + J(P.failed));
  return r;
}

async function main() {
  var scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'localinstall_')), full = path.join(scratch, 'download'), mini = path.join(scratch, 'minimal'), mut = path.join(scratch, 'mutant'), servers = [], br = null;
  fs.mkdirSync(full); fs.mkdirSync(mini); fs.mkdirSync(mut);
  var py = cp.spawnSync('python3', ['-V']), gitok = !cp.spawnSync('git', ['--version']).error;
  if (!puppeteer || py.error || !gitok) { say('§LOCAL-VERDICT INCONCLUSIVE no browser, git or python3: nothing judged (puppeteer=' + !!puppeteer + ' python=' + !py.error + ' git=' + gitok + ')'); process.exit(2); }
  // the download the way GitHub's "Download ZIP" makes it: git archive of HEAD (LFS pointers stay pointers; export-ignore drops the geo databases)
  var ar = cp.spawnSync('sh', ['-c', 'git -C "$1" archive HEAD | tar -x -C "$2"', 'sh', ROOT, full], { encoding: 'utf8' });
  var zipBytes = cp.spawnSync('sh', ['-c', 'git -C "$1" archive --format=zip HEAD | wc -c', 'sh', ROOT], { encoding: 'utf8' }).stdout.trim();
  var fullBytes = dirBytes(full), ptr = pointersIn(full);
  say('§LOCAL-TREE head=' + cp.spawnSync('git', ['-C', ROOT, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).stdout.trim() + ' files=' + ptr.scanned + ' unzippedBytes=' + fullBytes + ' zipBytes=' + zipBytes + ' lfsPointers=' + ptr.pointers.length + (ptr.pointers.length ? ' ' + J(ptr.pointers.slice(0, 10)) : '') + ' tar=' + ar.status + ' python=' + String(py.stdout || py.stderr).trim() + ' server=' + (process.env.LOCAL_SERVER || 'python'));
  if (!fs.existsSync(path.join(full, 'pdf', 'README.md'))) { say('§LOCAL-VERDICT INCONCLUSIVE pdf/README.md is not in HEAD: commit it before running (nothing judged)'); process.exit(2); }
  var R = readme();
  try {
    br = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-gpu'], env: (function () { var e = Object.assign({}, process.env); delete e.DBUS_SESSION_BUS_ADDRESS; return e; })() });
    // ── L1: the download, all three pages ──
    var S1 = await startServer(full, scratch); servers.push(S1);
    var a = await pdfRun(br, S1, 'download'), b = await histRun(br, S1, 'download'), c = await erpRun(br, S1, full);
    var anyP = [a.P, b.P, c.P];
    check('L1', 'pdf', 'the PDF page opens the sample file=writable and an edit of D10 applies, from the unzipped download served on 127.0.0.1', a.ok, { open: a.open, layer: a.layer, edit: a.edit, threw: a.threw });
    check('L1', 'pdf-net', 'the PDF page: 0 requests to another host, 0 failed requests', a.P.refused().length === 0 && a.P.failed.length === 0, { other: a.P.refused(), failed: a.P.failed });
    check('L1', 'history', 'Sheet history opens its sample workbook: steps and grid on screen', b.ok, { opened: b.opened, steps: b.steps, cells: b.cells, threw: b.threw });
    check('L1', 'history-net', 'Sheet history: 0 requests to another host, 0 failed requests', b.P.refused().length === 0 && b.P.failed.length === 0, { other: b.P.refused(), failed: b.P.failed });
    check('L1', 'erp', 'the ERP shows its login card with no password field, GardenWorld then GardenAdmin log in, a dropped sample workbook becomes ONE draft invoice (In Progress, not posted)', c.ok, { tenants: c.tenants, users: c.users, password: c.passwordField, drop: c.drop, row: c.row, n: [c.n0, c.n1], threw: c.threw });
    check('L1', 'erp-pdf', 'a marked PDF dragged on the same ERP (the PDF readers and pdf.js come from the download\'s own pdf/ and modeller/lib/pdfjs) becomes ONE more draft invoice (In Progress, not posted)', c.okPdf, { drop: c.dropPdf, row: c.rowPdf, n: [c.n1, c.n2], threw: c.threw });
    check('L1', 'erp-net', 'the ERP: no request to another host (idempiere.org included: the Donate gadget is off by data), 0 failed requests', c.P.refused().length === 0 && c.P.failed.length === 0, { other: c.P.refused(), failed: c.P.failed });
    // ── L1m: the smaller download the README lists ──
    copyTree(full, mini, R.minimal); var miniBytes = dirBytes(mini), miniFiles = pointersIn(mini).scanned;
    say('§LOCAL-MINIMAL items=' + J(R.minimal) + ' files=' + miniFiles + ' bytes=' + miniBytes);
    var S2 = await startServer(mini, scratch); servers.push(S2);
    var a2 = await pdfRun(br, S2, 'minimal'), b2 = await histRun(br, S2, 'minimal'); anyP.push(a2.P, b2.P);
    check('L1m', 'size', 'the README says the list is about 5 MB (measured ' + (miniBytes / 1048576).toFixed(1) + ' MB; it was about 3 MB before pdf-lib came in with Organise, SHEET_FRONT_DOOR 41, and crossed 5 MB when the picture files came in, PDF_EDITING_BASICS E3b) and the list is non-empty', R.minimal.length >= 4 && miniBytes > 3 * 1048576 && miniBytes < 6 * 1048576, { bytes: miniBytes });
    check('L1m', 'pdf', 'from the listed items alone the PDF page opens the sample and takes an edit, 0 other-host requests, 0 failed requests', a2.ok && a2.P.refused().length === 0 && a2.P.failed.length === 0, { ok: a2.ok, other: a2.P.refused(), failed: a2.P.failed, threw: a2.threw });
    check('L1m', 'history', 'from the listed items alone Sheet history opens its sample, 0 other-host requests, 0 failed requests', b2.ok && b2.P.refused().length === 0 && b2.P.failed.length === 0, { ok: b2.ok, other: b2.P.refused(), failed: b2.P.failed, threw: b2.threw });
    // ── MUTANT: the same list with pdf_write.js missing: the L1m PDF claim must fail ──
    copyTree(full, mut, R.minimal); fs.rmSync(path.join(mut, 'pdf', 'pdf_write.js'));
    var S3 = await startServer(mut, scratch); servers.push(S3); var a3 = await pdfRun(br, S3, 'mutant-no-pdf_write');
    var killed = !(a3.ok && a3.P.refused().length === 0 && a3.P.failed.length === 0);
    check('MUT', 'killed', 'with pdf/pdf_write.js removed the L1m PDF claim FAILS (the witness can see a missing file)', killed, { ok: a3.ok, failed: a3.P.failed });
    say('§LOCAL-MUTANT name=no-pdf_write killed=' + killed + ' (its own L1m verdict would be ' + (killed ? 'FAIL' : 'PASS') + ')');
    // ── L2: the README names only what exists ──
    var missing = [], seen = 0, tokens = R.inline.filter(function (t) { return /^(pdf|erp|modeller|common)(\/|$)/.test(t); });
    tokens.forEach(function (t) { seen++; if (!fs.existsSync(path.join(full, t))) missing.push(t); });
    R.urls.forEach(function (u) { seen++; var p = u.replace(/[?#].*$/, '').replace(/^\//, ''); if (!p || !fs.existsSync(path.join(full, p))) missing.push(u); });
    R.minimal.forEach(function (t) { seen++; if (!fs.existsSync(path.join(full, t))) missing.push(t); });
    check('L2', 'paths', 'every path and 127.0.0.1 link the README names exists in the tree (' + seen + ' judged)', seen >= 10 && !missing.length, { missing: missing, seen: seen });
    var cmds = []; R.blocks.forEach(function (bl) { bl.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).forEach(function (l) { cmds.push(l); }); });
    var okCmd = function (l) { return /^(python3|py) -m http\.server 8000 --bind 127\.0\.0\.1$/.test(l) || l === 'npx serve -l tcp://127.0.0.1:8000 .' || l === 'git clone --depth 1 https://github.com/red1oon/bim-ootb.git'; };
    var odd = cmds.filter(function (l) { return !okCmd(l); });
    check('L2', 'commands', 'every command in the README is one this witness ran or knows the form of (python http.server on 127.0.0.1, npx serve on 127.0.0.1, git clone --depth 1) (' + cmds.length + ' lines)', cmds.length >= 3 && !odd.length, odd);
    check('L2', 'links', 'the page links in the README are the ones the run opened (/pdf/, /erp/sheet_addin/history.html, /erp/idempiere.html)', ['/pdf/', '/erp/sheet_addin/history.html', '/erp/idempiere.html'].every(function (u) { return R.urls.indexOf(u) >= 0; }), R.urls);
    // ── L3: what the README says does not work is what the run found ──
    var loaded = []; anyP.forEach(function (p) { loaded = loaded.concat(p.loaded); }); var pts = []; anyP.forEach(function (p) { pts = pts.concat(p.pointers); });
    var geo = []; (function w(d) { fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) { var f = path.join(d, e.name); if (e.isDirectory()) w(f); else if (/(^|\/)modeller\/[^/]*_geo\.db$/.test(path.relative(full, f))) geo.push(path.relative(full, f)); }); })(full);
    say('§LOCAL-LFS loadedFiles=' + loaded.length + ' pointersAmongLoaded=' + pts.length + ' pointersInTree=' + ptr.pointers.length + ' geoDbsInTree=' + geo.length);
    check('L3', 'no-pointers', 'no file the three pages loaded (' + loaded.length + ' responses) is a Git LFS pointer, and the tree holds none (' + ptr.scanned + ' files scanned)', loaded.length > 20 && !pts.length && !ptr.pointers.length, { pts: pts, tree: ptr.pointers });
    check('L3', 'geo-kept-out', 'the README says the 3D viewer\'s large building files are kept out of the download: the tree holds no modeller/*_geo.db', geo.length === 0 && /kept out of the download/.test(R.text), { geo: geo });
    check('L3', 'erp-section', 'the README\'s ERP login words (GardenWorld, GardenAdmin, no password, the HQ organisation) match the run: those names were on the card, no password field, HQ listed', c.ok && /GardenWorld/.test(R.text) && /GardenAdmin/.test(R.text) && /No password is asked/.test(R.text) && !!c.hq && /\*\*HQ\*\*/.test(R.text) && (c.tenants || []).indexOf('GardenWorld') >= 0 && (c.users || []).indexOf('GardenAdmin') >= 0, { tenants: c.tenants, users: c.users, orgs: c.orgs });
    check('L3', 'offline-claim', 'the README says the three pages run with the network off: the run refused every other host and none was asked for (the ERP too: 0 other hosts)', R.text.indexOf('run with the network switched off') >= 0 && a.P.refused().length + b.P.refused().length === 0 && c.P.refused().length === 0, { pdf: a.P.refused(), hist: b.P.refused(), erp: c.P.refused() });
  } catch (e) { check('RUN', 'threw', 'the witness ran to the end', false, e && (e.stack || e.message) || String(e)); }
  finally { if (br) await br.close().catch(function () {}); servers.forEach(function (s) { s.stop(); }); try { fs.rmSync(scratch, { recursive: true, force: true }); } catch (e) { /* temp */ } }
  var judged = 0, failed = 0; Object.keys(CASES).forEach(function (k) { var c = CASES[k]; judged += c.judged; failed += c.failed; say('§LOCAL-' + k + ' verdict=' + (!c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : 'PASS') + ' judged=' + c.judged + ' failed=' + c.failed); });
  say('§LOCAL-VERDICT ' + (!judged ? 'INCONCLUSIVE nothing judged' : failed ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + failed);
  process.exit(!judged ? 2 : failed ? 1 : 0);
}
main();
