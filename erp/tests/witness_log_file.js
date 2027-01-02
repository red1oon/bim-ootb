#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-LOG-FILE (bim-compiler prompts/SQL_DOCTOR.md §D12.5: the log file kernel_erp_<date>_<n>.log behind legacy's "iDempiere Log" button). READ THE LOG: the verdict is the last § line, the exit code is not evidence.
// THE ISSUE (owner, 2027-01-02, in Firefox): a refused save left nothing a person could fetch; legacy's server writes a log file (CLogFile.java) and the About window gives it (AboutWindow.java:271-276, :601-622).
//   Every claim on Chromium AND Firefox; the store is read by the witness itself, never through the code it judges. Claims (INCONCLUSIVE when nothing was judged):
//   L1 TRACE     Sales Order, New, Save with mandatory fields empty at the DEFAULT level: kernel_erp_<today>_0.log = the head line + ONE WARNING line "FillMandatory - ..." in CLogFormatter's form
//   L2 RELOAD    after a reload of the page the same file holds the same bytes
//   L3 SIGN-IN   the next sign-in's refused save goes to _1; the first file is unchanged. Change Role (a sign-in on the same page) goes to _2
//   L4 BUTTON    System: the list names every stored file, OK with none chosen says "Invalid file", the chosen one is downloaded under its own name with exactly its stored bytes
//   L5 GATE      GardenAdmin: no button; System (client 0): the button with the label and the tooltip READ from AboutWindow.java
//   L6 § LINES   at WARNING the file has none; at FINE each § line the console shows after the file's start is in it, word for word; three planted lines read the same on the console at both levels
//   L7 START     a start that logs nothing opens no store, and the page's start asks for the same files as this same tree with the clog.js and about_window.js of before the log file (LOGF_BASE)
//   L8 BOUND     a file not written for more than 7 days goes when a new one is written (DeleteTraceLogs' default); what is kept stays under KEEP_BYTES, and a file over FILE_BYTES is followed by the next
//   RED CONTROLS one served edit per claim must make that claim fail, on each browser.
// PROVES: erp/clog.js create
// Command: node erp/tests/witness_log_file.js   (LOGF_BROWSER=chromium|firefox one alone; LOGF_RED=0 without the red controls)
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), cp = require('child_process');
const { Witness } = require('../../witness_kit/contract.js');
const ROOT = path.join(__dirname, '..', '..'), BASE = process.env.LOGF_BASE || '48b5fb9cd', say = (s) => process.stdout.write(s + '\n'), J = JSON.stringify, W = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.sql': 'text/plain', '.png': 'image/png' };
const serve = (mut) => new Promise((ok) => { const s = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); s.asked.push(p); if (p === '/erp/blank.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end('<!DOCTYPE html><title>x</title>'); return; } fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { r.writeHead(404); r.end(); return; }
  if (mut && mut[p]) { const a = b.toString('utf8'), c = mut[p](a); if (c === a) say('§LOGF-MUTANT-NOT-APPLIED ' + p); b = Buffer.from(c); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }); s.asked = []; s.listen(0, '127.0.0.1', () => ok(s)); });
const until = async (ms, fn) => { const t0 = Date.now(); let v; while (!(v = await fn()) && Date.now() - t0 < ms) await W(120); return v; };
// what stands in the store, read by the witness's own code
const STORE = () => new Promise((ok) => { const go = () => { const rq = indexedDB.open('kernel_erp_log'); rq.onupgradeneeded = () => { rq.transaction.abort(); }; rq.onerror = () => ok([]); rq.onsuccess = () => { const db = rq.result, t = db.transaction(['file', 'part']), F = t.objectStore('file').getAll(), K = t.objectStore('part').getAllKeys(), P = t.objectStore('part').getAll();
  t.oncomplete = () => { db.close(); ok(F.result.map((f) => ({ name: f.name, size: f.size, last: f.last, text: K.result.map((k, i) => [k, P.result[i]]).filter((x) => x[0][0] === f.name).sort((a, b) => a[0][1] - b[0][1]).map((x) => x[1]).join('') }))); }; }; }; go(); });
const SPY = () => { const o = IDBFactory.prototype.open; window.__opens = []; IDBFactory.prototype.open = function (n) { window.__opens.push(String(n)); return o.apply(this, arguments); }; };
async function open(ctx, port, login, q) {
  const pg = await ctx.newPage(), L = [], errs = [], many = new Map(); pg.on('console', (m) => { const a = m.args(); if (a.length > 1) many.set(L.length, String(a[0])); L.push(m.text()); }); pg.on('pageerror', (e) => errs.push(e.message)); await pg.addInitScript(SPY);
  pg._go = async () => { await pg.goto('http://127.0.0.1:' + port + '/erp/idempiere.html?seed=ad_seed.db&login=' + login + (q || ''), { waitUntil: 'load', timeout: 150000 }); await pg.waitForFunction(() => window.APP && window.APP.roleId != null && document.querySelector('#idmp-tree .idmp-row'), null, { timeout: 120000 }); await W(1500); };
  await pg._go(); return { pg, L, errs, many };
}
async function refuse(S) {   // New, Save with nothing typed
  const n = S.L.length; await S.pg.waitForSelector('#idmp-toolbar [data-tb="new"]:not([disabled])', { timeout: 60000 }); await S.pg.click('#idmp-toolbar [data-tb="new"]'); await S.pg.waitForSelector('#idmp-inline-mount .cfrow', { timeout: 20000 }); await W(900);
  await S.pg.click('#idmp-toolbar [data-tb="save"]'); const line = await until(15000, () => S.L.slice(n).find((l) => /^§STATUS-LINE error=Y/.test(l))); await W(700); return line || '';
}
const errorsTab = async (pg) => { await pg.evaluate(() => { const c = document.getElementById('idmp-about'); if (c) c.remove(); }); await pg.click('#idmp-logo'); await pg.click('#idmp-about [data-about-tab="3"]'); return pg.evaluate(() => { const b = document.querySelector('#idmp-about [data-about-logfile]'); return b && { label: b.textContent, tip: b.title }; }); };
const day = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
const legacy = () => { try { const s = fs.readFileSync(path.join(process.env.IDEMPIERE_SRC || path.join(os.homedir(), 'idempiere-dev-setup', 'idempiere'), 'org.adempiere.ui.zk/WEB-INF/src/org/adempiere/webui/window/AboutWindow.java'), 'utf8'); return { label: /btnAdempiereLog = new Button\("([^"]+)"/.exec(s)[1], tip: /btnAdempiereLog\.setTooltiptext\("([^"]+)"/.exec(s)[1] }; } catch (e) { return null; } };
const HEAD = /^\*\*\* \d{4}-\d\d-\d\d \d\d:\d\d:\d\d\.\d{1,3} idempiere Log \(CLogFile\) \*\*\*$/, LINE = /^\d\d:\d\d:\d\d\.\d{3}-----------> GridTable\.fireDataStatusEEvent: FillMandatory - \S/;

// each claim: {id: [state, what was read]}; only = the claims a red control needs
async function judge(type, mut, only) {
  const srv = await serve(mut), port = srv.address().port, br = await type.launch({ headless: true }), out = {}, want = (...k) => !only || k.some((x) => only.indexOf(x) >= 0), put = (k, ok, info) => { if (want(k)) out[k] = [ok == null ? 'INCONCLUSIVE' : ok ? 'PASS' : 'FAIL', info]; };
  try {
    const ctx = await br.newContext({ viewport: { width: 1400, height: 950 }, serviceWorkers: 'block', acceptDownloads: true }); let errs = [];
    const S = await open(ctx, port, 'GardenAdmin', '&window=143'), at = S.pg;
    if (want('L7')) { const s = await at.evaluate(() => ({ opens: window.__opens.filter((n) => n === 'kernel_erp_log').length, all: window.__opens.length, recs: window.CLog.RuntimeCollector.getRecords().length })), asked = Array.from(new Set(srv.asked)).sort(); let was = null;
      if (!only) { const over = {}; for (const f of ['erp/clog.js', 'erp/about_window.js']) { try { const b = cp.execFileSync('git', ['show', BASE + ':' + f], { cwd: ROOT, maxBuffer: 64 << 20, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); over['/' + f] = () => b; } catch (e) { over.no = 1; } }
        if (!over.no) { const s2 = await serve(over), c2 = await br.newContext({ viewport: { width: 1400, height: 950 }, serviceWorkers: 'block' }); await open(c2, s2.address().port, 'GardenAdmin', '&window=143'); was = Array.from(new Set(s2.asked)).sort(); await c2.close(); s2.close(); } }
      put('L7', s.all === 0 || s.recs > 0 || (!only && !was) ? null : s.opens === 0 && (!!only || J(asked) === J(was)), { store_opened: s.opens, other_stores_opened: s.all - s.opens, records: s.recs, files_asked: asked.length, base: was && was.length, new: was && asked.filter((x) => was.indexOf(x) < 0) }); }
    if (want('L1', 'L2', 'L3', 'L4', 'L6')) {
      const st = await refuse(S), f0 = await at.evaluate(STORE), a = f0[0] || { name: '', text: '' }, ln = a.text.split('\n'), name = (i) => 'kernel_erp_' + day() + '_' + i + '.log';
      put('L1', !st ? null : f0.length === 1 && a.name === name(0) && HEAD.test(ln[0]) && ln.filter((l) => LINE.test(l)).length === 1, { files: f0.map((f) => [f.name, f.size]), head: ln[0], line: ln.filter((l) => /FillMandatory/.test(l)) });
      const noneAtWarning = a.text.length > 0 && a.text.indexOf('§') < 0;
      await S.pg._go(); const f1 = (await at.evaluate(STORE)).filter((f) => f.name === a.name)[0]; put('L2', !a.name ? (only ? false : null) : !!f1 && f1.text === a.text, { bytes_before: a.text.length, after: f1 ? f1.text.length : 'gone' });
      await refuse(S); let f2 = await at.evaluate(STORE);
      if (!only) { await at.evaluate(() => { const b = document.querySelector('#idmp-toolbar [data-tb="ignore"]'); if (b) b.click(); }); await W(500); }
      const at2 = await changeRole(S, only); if (at2) { await at.evaluate(() => { const C = window.CLog; C.CLogger.getCLogger('org.compiere.model.GridTable').logp(C.Level.WARNING, null, 'x', 'after Change Role'); }); await W(700); f2 = await at.evaluate(STORE); }
      const by = (i) => f2.filter((f) => f.name === name(i))[0];
      put('L3', !a.name ? (only ? false : null) : !!by(0) && by(0).text === a.text && !!by(1) && LINE.test(by(1).text.split('\n')[1]) && (!!only || (at2 && !!by(2) && /after Change Role/.test(by(2).text) && f2.length === 3)), { files: f2.map((f) => [f.name, f.size]), changeRole: at2 });
      if (want('L6')) { // the console's planted lines at WARNING and at FINE; then a whole FINE start
        const plant = async (lv) => { const n = S.L.length; await at.evaluate((l) => { window.CLog.CLogMgt.setLevel(l); console.log('§W-PLANT a=1 "q"  two'); console.warn('§W-PLANT b', 2, 'x'); console.log('not one'); }, lv); await W(500); return S.L.slice(n).filter((l) => /W-PLANT|not one/.test(l)); };
        const w = await plant('WARNING'), f = await plant('FINE'); await at.evaluate(() => window.CLog.CLogMgt.setLevel('WARNING')); const back = await plant('WARNING');
        const c3 = await br.newContext({ viewport: { width: 1400, height: 950 }, serviceWorkers: 'block' }); await c3.addInitScript(() => { try { localStorage.setItem('idmp.ini.TraceLevel', 'FINE'); } catch (e) { /* no storage */ } });
        const F = await open(c3, port, 'GardenAdmin', '&window=143'); await refuse(F); await F.pg.evaluate(() => window.CLog.CLogFile.flush()); const fs3 = await F.pg.evaluate(STORE), t = fs3.map((x) => x.text).join(''), m1 = (/: (§[^\n]*)/.exec(t) || [])[1], i0 = F.L.findIndex((l) => l.split('\n')[0] === m1), all = i0 < 0 ? [] : F.L.map((l, i) => [l, i]).slice(i0).filter((x) => x[0].charAt(0) === '§'), con = all.map((x) => F.many.has(x[1]) ? F.many.get(x[1]) + ' ' : x[0] + '\n')   /* a line of several parts: its first, the words; how a browser prints an object is its own */, miss = con.filter((l) => t.indexOf(': ' + l) < 0);
        put('L6', noneAtWarning && w.length === 3 && J(w) === J(f) && J(w) === J(back) && con.length > 500 && !miss.length && fs3.length === 1, { none_at_warning: noneAtWarning, planted: w, same_at_fine: J(w) === J(f), fine_console_lines: con.length, of_several_parts: all.filter((x) => F.many.has(x[1])).length, not_in_file: miss.length, first_missing: miss.slice(0, 3).map((l) => l.slice(0, 120)), fine_files: fs3.map((x) => [x.name, x.size]), sample: t.split('\n').slice(1, 3) }); await c3.close(); }
    }
    if (want('L5')) { const g = await errorsTab(at); out.ga = g; }
    errs = errs.concat(S.errs); await S.pg.close();
    if (want('L4', 'L5')) {
      const Y = await open(ctx, port, 'System'), pg = Y.pg, b = await errorsTab(pg), leg = legacy(); put('L5', !leg ? null : out.ga == null && !!b && b.label === leg.label && b.tip === leg.tip, { GardenAdmin: out.ga, System: b, legacy: leg });
      if (want('L4') && b) { const files = await pg.evaluate(STORE); await pg.click('#idmp-about [data-about-logfile]'); await pg.waitForSelector('#idmp-about-view .aw-files', { timeout: 10000 });
        const rows = await pg.$$eval('#idmp-about-view tr[data-log-name]', (r) => r.map((x) => [].map.call(x.cells, (c) => c.textContent))); await pg.click('#idmp-about-view [data-log-ok]'); await W(300);
        const said = await pg.evaluate(() => [].map.call(document.querySelectorAll('body *'), (e) => e.childElementCount ? '' : e.textContent.trim()).filter((t) => t === 'Invalid file').length); await pg.click('#idmp-delete-ov [data-del-ok]', { timeout: 5000 }); await W(300);
        let d = null, bytes = null; if (files[0]) { await pg.click('#idmp-about-view tr[data-log-name="' + files[0].name + '"]'); const got = await Promise.all([pg.waitForEvent('download', { timeout: 10000 }).catch(() => null), pg.click('#idmp-about-view [data-log-ok]')]); d = got[0]; if (d) bytes = fs.readFileSync(await d.path()); }
        put('L4', !files.length ? null : J(rows.map((r) => r[0])) === J(files.map((f) => f.name)) && rows.every((r, i) => r[1] === files[i].size + ' bytes' && Buffer.byteLength(files[i].text) === files[i].size) && said === 1 && !!d && d.suggestedFilename() === files[0].name && bytes.equals(Buffer.from(files[0].text)), { rows, invalid_file_said: said, downloaded: d && d.suggestedFilename(), bytes: bytes && bytes.length, stored: files[0] && Buffer.byteLength(files[0].text) }); }
      else if (want('L4')) put('L4', false, 'no button for System');
      errs = errs.concat(Y.errs); await pg.close();
    }
    if (want('L8')) { const c8 = await br.newContext({ serviceWorkers: 'block' }), P = await c8.newPage(); await P.goto('http://127.0.0.1:' + port + '/erp/blank.html'); await P.addScriptTag({ url: '/erp/clog.js' });
      const r = await P.evaluate(async () => { const mk = (ago) => CLog.create({ now: () => Date.now() - ago, out: () => {} }), D = 864e5, put = async (c, t) => { c.CLogger.getCLogger('a.B').logp('WARNING', null, 'm', t); await c.CLogFile.flush(); }, ls = async (c) => (await c.CLogFile.listFiles()).map((f) => [f.name, f.size]); const o = {};
        await put(mk(8 * D), 'eight'); await put(mk(6 * D), 'six'); const c = mk(0); await put(c, 'now'); o.days = await ls(c); const big = 'x'.repeat(c.CLogFile.FILE_BYTES + 10); o.most = 0; for (let i = 0; i < 7; i++) { await put(c, big); o.most = Math.max(o.most, (await ls(c)).reduce((a, f) => a + f[1], 0)); } o.end = (await ls(c)).map((f) => f[0]); o.keep = c.CLogFile.KEEP_BYTES; o.file = c.CLogFile.FILE_BYTES; return o; });
      put('L8', r.days.length === 2 && r.most > r.file * 3 && r.most <= r.keep && r.end.length > 2, r); await c8.close(); }
    out.errs = errs;
  } catch (e) { out.threw = String(e.stack || e).slice(0, 600); } finally { await br.close(); srv.close(); }
  delete out.ga; return out;
}
// Change Role from the header, the same role again: a sign-in on the same page
async function changeRole(S, only) { if (only) return false; const pg = S.pg, n = S.L.length; await pg.click('#idmp-role-btn');
  if (!await until(8000, () => S.L.slice(n).some((l) => /^§CHANGE-ROLE open/.test(l)))) return false; await W(500); await pg.click('#idmp-login-ok'); return !!await until(20000, () => S.L.slice(n).some((l) => /^§IDEMPIERE-LOGIN/.test(l))); }

const C = '/erp/clog.js', rep = (a, b) => (s) => s.replace(a, () => b), RED = [
  ['L1', { [C]: rep('RuntimeCollector, CLogFile];', 'RuntimeCollector];') }], ['L2', { [C]: rep('    tapLines();\n    return {', '    if (idb) idb.deleteDatabase(LOG_DB);\n    return {') }], ['L3', { [C]: rep("+ i + '.log') < 0) return n;", "+ i + '.log') < 1e9) return n;") }],
  ['L4', { [C]: rep("return p.join('')", "return p.slice(1).join('')") }], ['L5', { '/erp/about_window.js': rep("if (en) { var lg", "if (true) { var lg") }], ['L6', { [C]: rep('root.value <= LV.FINE.value; if', 'true; if') }], ['L7', { [C]: rep('    tapLines();\n    return {', '    if (idb) openLog();\n    return {') }], ['L8', { [C]: rep('KEEP_DAYS * 864e5', '1e15') }]];
(async () => {
  let PW; try { PW = require(require('../../witness_kit/paths.js').nodeModule('playwright')); } catch (e) { say('§LOGFILE verdict=INCONCLUSIVE judged=0 why=' + e.message); process.exit(2); }
  const names = process.env.LOGF_BROWSER ? [process.env.LOGF_BROWSER] : ['chromium', 'firefox'], rows = [], reds = [], T0 = Date.now();
  await Promise.all(names.map(async (b) => {
    const r = await judge(PW[b], null, null); if (r.threw) say('§LOGF-THREW browser=' + b + ' ' + r.threw);
    for (const k of ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8']) { const x = r[k] || ['INCONCLUSIVE', r.threw ? 'the run stopped' : 'not judged']; rows.push({ browser: b, claim: k, state: x[0] }); say('§LOGF browser=' + b + ' claim=' + k + ' ' + x[0] + ' ' + J(x[1]).slice(0, 900)); }
    rows.push({ browser: b, claim: 'page errors', state: r.errs && !r.errs.length ? 'PASS' : 'FAIL' }); if (r.errs && r.errs.length) say('§LOGF browser=' + b + ' page errors ' + J(r.errs.slice(0, 3)));
    if (process.env.LOGF_RED !== '0') for (const [k, mut] of RED) { const m = await judge(PW[b], mut, [k]), x = m[k] || ['NONE', m.threw]; reds.push({ browser: b, claim: k, state: x[0] === 'FAIL' ? 'CAUGHT' : 'MISSED' }); say('§LOGF-RED browser=' + b + ' claim=' + k + ' ' + (x[0] === 'FAIL' ? 'CAUGHT' : 'MISSED state=' + x[0]) + ' ' + J(x[1]).slice(0, 260)); }
    const mine = rows.filter((x) => x.browser === b), n = (s) => mine.filter((x) => x.state === s).length, rr = reds.filter((x) => x.browser === b); say('§LOGFILE_BROWSER browser=' + b + ' judged=' + (n('PASS') + n('FAIL')) + ' pass=' + n('PASS') + ' fail=' + n('FAIL') + ' inconclusive=' + n('INCONCLUSIVE') + ' red=' + rr.filter((x) => x.state === 'CAUGHT').length + '/' + rr.length);
  }));
  const res = Witness('LOG_FILE').population(() => rows).schema({ type: 'object', required: ['browser', 'claim', 'state'], properties: { state: { enum: ['PASS', 'FAIL', 'INCONCLUSIVE'] } } })
    .invariant('no claim failed', (r) => r.every((x) => x.state !== 'FAIL')).redControl((r) => r.map((x, i) => i ? x : Object.assign(x, { state: 'FAIL' }))).run(say);
  const un = rows.filter((x) => x.state === 'INCONCLUSIVE').length, missed = reds.filter((x) => x.state !== 'CAUGHT').length, V = res.fail || missed ? 'FAIL' : un || names.length < 2 ? 'INCONCLUSIVE' : 'PASS';
  say('§LOGFILE verdict=' + V + ' browsers=' + names.join('+') + ' judged=' + (rows.length - un) + ' failed=' + rows.filter((x) => x.state === 'FAIL').length + ' inconclusive=' + un + ' red=' + (reds.length - missed) + '/' + reds.length + ' seconds=' + Math.round((Date.now() - T0) / 1000)); process.exit(V === 'PASS' ? 0 : V === 'FAIL' ? 1 : 2);
})().catch((e) => { say('§LOGFILE verdict=FAIL threw: ' + (e && (e.stack || e.message))); process.exit(1); });
