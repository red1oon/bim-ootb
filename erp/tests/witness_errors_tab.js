#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-ERRORS-TAB (bim-compiler prompts/SQL_DOCTOR.md §D12.2, U1a: the twin About window + its Errors tab, the legacy SEVERE sources routed to the twin logger).
//   READ THE LOG: every verdict is a §ERRTAB line, the exit code is not the evidence. INCONCLUSIVE, never PASS, when nothing was judged.
// THE ISSUE (owner 2026-12-05: "the legacy style log.<type> usage in Kernel ERP too"): a fault in the twin reached only a § console line; an iDempiere user looks for it in
//   Help > About > Errors (the logo, AboutWindow.java). Claims (each names the issue it proves or disproves):
//   E1 DOOR        one click on #idmp-logo opens ONE About window; tabs in order [Msg About, Msg Credits, Msg Info, "Errors (n)"]           (no door / a second About / tabs out of order)
//   E2 MESSAGES    X of 15: each Msg key the window uses has the legacy DB's msgtext in the patch (live postgres when reachable), and the PAGE shows it   (a key printed, a hand-typed text)
//   E3 GATE        node, the module's own gate over the real seed: SuperUser in client 0 enabled, SuperUser in client 11 disabled, GardenWorld Admin disabled;
//                  page: SuperUser sees it enabled with legacy's tooltip, GardenWorld Admin disabled; the 9 levels in CLogMgt order, selected = getLevel   (not legacy's two conditions)
//   E4 DEFAULT     at the default WARNING a thrown page error prints the console line UiEngineImpl.handleError and the tab reads Errors (0)   (the twin keeps what legacy's buffer would not)
//   E5 SOURCES     at INFO, each exactly once: (a) a thrown page error, (b) a process whose doIt throws, (c) FillMandatory + retrieveError once, (d) DBExecuteError,
//                  (e) a throwing callout; the tab label counts them                                                                         (a source still only a § line / counted twice)
//   E6 ERRORS ONLY checked by default; unchecked adds the INFO/WARNING rows and the label is Trace Information (n); headers = the 6 Msg texts; Message/Trace cut at 200
//   E7 VIEW/SAVE   the View text == getErrorInfo(errorsOnly) (dashed history blocks, then the Info lines); Save writes trace.log with the same text
//   E8 CONTEXT     a record made while window 143 is open on a record carries ctx.AD_Window_ID=143, its Record_ID and an opTip; the table has no context column
//   E9 ROUTED      X of N: each routed site (file + its § tag) also calls the logger at the level of the legacy line cited beside it (read from the files)
//   E10 § KEPT     the routed § tags are still emitted with their text (the test instrument did not move)
//   E11 ABOUT      (§D12.2 U1b, the owner 2027-01-02: "opens up About but has no content") the About tab holds the large logo, loaded, then the subtitle, the version the sign-in page shows and the four links;
//                  subtitle, labels and URLs are READ from Adempiere.java and AboutWindow.java createAbout. 
//   E12 CREDITS    (owner 2027-01-02: "no logos that are registered outside") the Credits tab shows legacy's Credits.html: every name, heading and link READ from that file, in its order, each organization by its name; no picture, nothing fetched from another host
//   MUTANTS (ERRTAB_MUTANTS=1, served/loaded with one edit; each must FAIL its claim, the unmutated run is the control): M1 the beacon's logger call removed (E5a),
//          M2 Errors Only unchecked by default (E6), M3 the gate ignores the client (E3),
//          M4 the old empty About panel (E11), M5 one organization left off the Credits page (E12).
// Command: node erp/tests/witness_errors_tab.js 2>&1 | tee /tmp/doctor_logs/witness_errors_tab.log      (ERRTAB_MUTANTS=1 adds the three mutants)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), cp = require('child_process');
const ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..'), say = (s) => process.stdout.write(s + '\n');
const MUT = process.env.ERRTAB_MUTANTS === '1';
const KEYS = ['About', 'Credits', 'Info', 'ErrorsOnly', 'Errors', 'TraceInfo', 'SaveFile', 'SendEMail', 'View', 'DateTime', 'Level', 'Class.Method', 'Message', 'Parameter', 'Trace'];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.css': 'text/css', '.wasm': 'application/wasm', '.sql': 'text/plain', '.png': 'image/png' };
const T = { judged: 0, failed: 0, keys: [] };
function check(key, rule, ok, info) { T.judged++; if (!ok) { T.failed++; T.keys.push(key); } say('  §ERRTAB-CHECK key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '" got=' + JSON.stringify(info === undefined ? null : info).slice(0, 500)); return ok; }
const W = (ms) => new Promise((r) => setTimeout(r, ms));

// ── the legacy texts: live postgres (docker container `postgres`) when reachable, else the patch file (the source is named in the log)
function legacyTexts() {
  try {
    const sql = "select value||chr(9)||msgtext from adempiere.ad_message where value in (" + KEYS.map((k) => "'" + k + "'").join(',') + ")";
    const out = cp.execFileSync('docker', ['exec', '-i', 'postgres', 'psql', '-U', 'postgres', '-d', 'idempiere', '-Atc', sql], { encoding: 'utf8', timeout: 20000, stdio: ['ignore', 'pipe', 'ignore'] });
    const m = {}; out.split('\n').filter(Boolean).forEach((l) => { const i = l.indexOf('\t'); m[l.slice(0, i)] = l.slice(i + 1); });
    if (Object.keys(m).length) return { from: 'postgres', m };
  } catch (e) { /* not reachable: fall through */ }
  return { from: 'none', m: null };
}
function patchTexts() {   // the overlay's rows (ad_message_overlay.js ROWS), NOT the hashed patch
  const m = {}, s = require('../ad_message_overlay.js').ROWS.map((r) => r[3]).join('\n');
  s.split('\n').forEach((l) => { if (!/^INSERT OR IGNORE INTO ad_message /.test(l)) return; const v = /VALUES \((.*)\);$/.exec(l); if (!v) return;
    const vals = []; let re = /'((?:[^']|'')*)'|(NULL|-?[0-9.]+)/g, x; while ((x = re.exec(v[1]))) vals.push(x[1] != null ? x[1].replace(/''/g, "'") : x[2]);
    const cols = /\(([^)]*)\) VALUES/.exec(l)[1].split(',').map((c) => c.trim().replace(/"/g, '')); const o = {}; cols.forEach((c, i) => { o[c] = vals[i]; }); if (KEYS.indexOf(o.value) >= 0) m[o.value] = o.msgtext; });
  return m;
}

// ── E9: the routed sites, read from the files (file, the § tag on the line, the legacy level, the legacy citation that must sit beside it)
const SITES = [
  { f: 'error_beacon.js', tag: "record('error'", call: /toCLog\(/, level: 'SEVERE', cite: /UiEngineImpl\.handleError/ },
  { f: 'error_beacon.js', tag: "record('promise'", call: /toCLog\(/, level: 'SEVERE', cite: /UiEngineImpl\.handleError/ },
  { f: 'ad_process.js', tag: '§PROC-EXCEPTION', call: /\.logp\(CLg\.Level\.SEVERE, null, 'process'/, level: 'SEVERE', cite: /SvrProcess\.java:270-273/ },
  { f: 'model_layer.js', tag: '§MODEL-SEVERE', call: /logSaveError\(modelClassOf\(this\.trx, this\.table\), 'set_Value', 'FillMandatory', c\)/, level: 'SEVERE', cite: /PO\.java:1001/ },
  { f: 'model_layer.js', tag: 'var en = notNullError', call: /logSaveError\('org\.compiere\.util\.DB', 'executeUpdate', 'DBExecuteError'/, level: 'SEVERE', cite: /DB\.java:849-851/ },
  { f: 'model_layer.js', tag: 'var en2 = notNullError', call: /logSaveError\('org\.compiere\.util\.DB', 'executeUpdate', 'DBExecuteError'/, level: 'SEVERE', cite: /DB\.java:849-851/ },
  { f: 'ad_callout.js', tag: '§CALLOUT-EXCEPTION', call: /_clog\(this\.fqcn[^;]*'SEVERE', 'start', 'start: '/, level: 'SEVERE', cite: /CalloutEngine\.java:119/ },
  { f: 'ad_callout.js', tag: 'createDefault failed', call: /_clog\('org\.compiere\.model\.GridField', 'SEVERE', 'createDefault'/, level: 'SEVERE', cite: /GridField\.java:1131/ },
  { f: 'ad_callout.js', tag: 'Default SQL variable parse failed: \' + dv); return', call: /_clog\('org\.compiere\.model\.GridField', 'WARNING', 'defaultFromSQLExpression'/, level: 'WARNING', cite: /GridField\.java:829/ },
  { f: 'ad_callout.js', tag: "sql + ' — ' + (e && e.message)); _clog", call: /_clog\('org\.compiere\.model\.GridField', 'WARNING', 'defaultFromSQLExpression'/, level: 'WARNING', cite: /GridField\.java:851/ },
];
function routed() {
  const res = SITES.map((s) => { const src = fs.readFileSync(path.join(ERP, s.f), 'utf8'), lines = src.split('\n'); const i = lines.findIndex((l) => l.indexOf(s.tag) >= 0);
    if (i < 0) return { site: s.f + ' ' + s.tag, found: false };
    const win = lines.slice(i, i + 3).join('\n'), dec = s.f === 'error_beacon.js' ? src : win;   // the beacon's helper carries the citation once, at its definition
    return { site: s.f + ':' + (i + 1), found: true, call: s.call.test(win), cite: s.cite.test(dec) }; });
  return res;
}
// ── E10: every § emission call on a routed line, text-equal to origin/main's (git show)
function callAt(line, start) { let i = line.indexOf('(', start), d = 0; for (let k = i; k < line.length; k++) { if (line[k] === '(') d++; else if (line[k] === ')') { d--; if (!d) return line.slice(start, k + 1); } } return line.slice(start); }
function sectionCalls() {
  const out = { n: 0, same: 0, diff: [] };
  SITES.forEach((s) => {
    let base; try { base = cp.execFileSync('git', ['show', 'origin/main:erp/' + s.f], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 }); } catch (e) { out.diff.push(s.f + ': no base'); return; }
    const bl = base.split('\n').find((l) => l.indexOf(s.tag.replace(/; _clog$/, '')) >= 0 || (s.tag === "sql + ' — ' + (e && e.message)); _clog" && l.indexOf("sql + ' — ' + (e && e.message)); }") >= 0)) || '';
    const al = fs.readFileSync(path.join(ERP, s.f), 'utf8');
    const m = /(RUNTIME\.log\(|this\.trx\.say\(|trx\.say\(|record\()/.exec(bl); if (!m) { out.diff.push(s.f + ' ' + s.tag + ': no § call on the base line'); return; }
    const call = callAt(bl, m.index); out.n++; if (al.indexOf(call) >= 0) out.same++; else out.diff.push(s.f + ': ' + call.slice(0, 120));
  });
  return out;
}
// ── E3 in node: the module's own gate over the real seed (sql.js), M3 = the same module with the client condition removed
async function gateNode(mutant) {
  const SQLJS_DIR = process.env.SQLJS_DIR || '/home/red1/bim-ootb/tests/node_modules/sql.js';   // as witness_clog.js
  const initSqlJs = require(SQLJS_DIR), SQL = await initSqlJs({ locateFile: (f) => path.join(SQLJS_DIR, 'dist', f) });
  const db = new SQL.Database(fs.readFileSync(path.join(ERP, 'ad_seed.db')));
  const q = (sql, p) => { const st = db.prepare(sql); st.bind(p || []); const out = []; while (st.step()) out.push(st.getAsObject()); st.free(); return out; };
  let src = fs.readFileSync(path.join(ERP, 'about_window.js'), 'utf8');
  if (mutant) src = src.replace("return isAdministrator() && !!s && Number(s.client && s.client.id) === 0;", 'return isAdministrator();');
  const m = { exports: {} }; new Function('module', 'exports', 'require', src)(m, m.exports, require); const AW = m.exports;
  const who = (uid, cid) => { AW.init({ CLog: require('../clog.js'), query: q, session: () => ({ user: { id: uid }, client: { id: cid } }) }); return AW.levelEnabled(); };
  const su = q("SELECT ad_user_id AS id FROM ad_user WHERE name='SuperUser'")[0], ga = q("SELECT ad_user_id AS id FROM ad_user WHERE name='GardenAdmin' ORDER BY ad_user_id LIMIT 1")[0];
  const r = { superUser: su && su.id, gardenAdmin: ga && ga.id, su0: who(su.id, 0), su11: who(su.id, 11), ga11: who(ga.id, 11) };
  db.close(); return r;
}

// ── E11: what the panel must hold, read from the legacy source
const LEG = process.env.IDEMPIERE_SRC || path.join(require('os').homedir(), 'idempiere-dev-setup', 'idempiere');
function e11Judge(p) {
  let a, b; try { a = fs.readFileSync(path.join(LEG, 'org.adempiere.ui.zk/WEB-INF/src/org/adempiere/webui/window/AboutWindow.java'), 'utf8'); b = fs.readFileSync(path.join(LEG, 'org.adempiere.base/src/org/compiere/Adempiere.java'), 'utf8'); } catch (e) { return { src: null, ok: false }; }
  const body = a.slice(a.indexOf('Tabpanel createAbout()'), a.indexOf('public void onEvent')), all = (re) => Array.from(body.matchAll(re)).map((m) => m[1]), labels = all(/setLabel\("([^"]+)"\)/g), hrefs = all(/setHref\("([^"]+)"\)/g), sub = /SUB_TITLE\s*=\s*"([^"]+)"/.exec(b)[1];
  const src = { sub, links: labels.map((l, i) => [l, hrefs[i], '_blank']) };
  return { src, ok: src.links.length === 4 && !!p.logo && p.logo[1] > 0 && !!p.ver && JSON.stringify(p.links) === JSON.stringify(src.links) && JSON.stringify(p.text) === JSON.stringify([sub, p.ver].concat(labels)) };
}
// ── E12: legacy's page, read as text (an organization's name = its picture's alt text)
function e12Judge(p) {
  let h; try { h = fs.readFileSync(path.join(LEG, 'org.adempiere.ui.zk/html/Credits.html'), 'utf8'); } catch (e) { return { src: null, ok: false }; }
  const text = (x) => x.replace(/<img[^>]*alt="([^"]*)"[^>]*>/g, '$1').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(), all = (re) => Array.from(h.matchAll(re));
  const src = { heads: all(/<h5[^>]*>([\s\S]*?)<\/h5>/g).map((m) => text(m[1])), links: all(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g).map((m) => [text(m[2]), m[1], '_blank']), people: all(/<td>([\s\S]*?)<\/td>/g).map((m) => text(m[1])), last: text(/<strong>([\s\S]*?)<\/strong>/.exec(h)[1]) };
  const same = (k) => JSON.stringify(p && p[k]) === JSON.stringify(src[k]);
  return { src, ok: !!p && src.links.length === 15 && src.people.length > 30 && same('heads') && same('links') && same('people') && same('last') && p.pictures === 0 && p.outside === 0 && p.high > 200 };
}
// ── the page
const serve = (mut) => new Promise((r) => { const s = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { res.writeHead(404); res.end(); return; }
  if (mut && mut[p]) b = Buffer.from(mut[p](b.toString('utf8')));
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); }); }); s.listen(0, () => r(s)); });
async function login(ctx, port, user, logs) {
  const pg = await ctx.newPage(); const errs = [];
  pg.on('console', (m) => logs.push(m.text())); pg.on('pageerror', (e) => errs.push(String(e.message)));
  await pg.goto('http://localhost:' + port + '/erp/idempiere.html?seed=ad_seed.db&login=' + user, { waitUntil: 'networkidle', timeout: 120000 });
  await pg.waitForFunction(() => window.APP && window.APP.roleId != null && document.querySelector('#idmp-tree .idmp-row'), null, { timeout: 60000 });
  return { pg, errs };
}
const aboutState = (pg) => pg.evaluate(() => { const o = document.querySelectorAll('#idmp-about'); const a = o[0]; if (!a) return { n: 0 };
  const tabs = [].map.call(a.querySelectorAll('.aw-tabs .idmp-adtab'), (b) => b.textContent);
  const sel = a.querySelector('[data-about-level]'), cb = a.querySelector('[data-about-errorsonly]'), tbl = a.querySelector('[data-about-log]');
  return { n: o.length, tabs, sel: sel ? { disabled: sel.disabled, title: sel.title, value: sel.value, opts: [].map.call(sel.options, (x) => x.value) } : null, cb: cb ? cb.checked : null,
    cbLabel: cb ? cb.parentNode.textContent.trim() : null, buttons: [].map.call(a.querySelectorAll('.aw-body button'), (b) => b.textContent),
    heads: tbl ? [].map.call(tbl.querySelectorAll('th'), (t) => t.textContent) : null, rows: tbl ? [].map.call(tbl.querySelectorAll('tbody tr'), (tr) => [].map.call(tr.children, (td) => ({ t: td.textContent, tip: td.title || null }))) : null }; });
async function openErrors(pg) { await pg.evaluate(() => { const c = document.getElementById('idmp-about'); if (c) c.remove(); }); await pg.click('#idmp-logo'); await pg.click('#idmp-about [data-about-tab="3"]'); return aboutState(pg); }

async function probe(PW, mut, tag) {
  const srv = await serve(mut), port = srv.address().port, br = await PW.chromium.launch({ headless: true }), out = { tag };
  try {
    // ── System (role 0 System, client 0): an administrator user in client 0
    let ctx = await br.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true }), logs = [];
    let { pg, errs } = await login(ctx, port, 'System', logs);
    out.session = await pg.evaluate(() => ({ client: window.APP.clientId, role: window.APP.roleId, level: window.CLog.CLogMgt.getLevel().getName() }));
    const n0 = logs.length; await pg.click('#idmp-logo'); out.e1 = await aboutState(pg); out.e1log = logs.slice(n0).filter((l) => /§ABOUT-WINDOW open=/.test(l));
    await pg.waitForFunction(() => { const i = document.querySelector('#idmp-about .aw-body img'); return i && i.complete; }, null, { timeout: 8000 }).catch(() => {});
    const panel = () => pg.evaluate(() => { const b = document.querySelector('#idmp-about .aw-body'), i = b.querySelector('img'); return { text: b.innerText.split('\n').map((x) => x.trim()).filter(Boolean), logo: i ? [i.getAttribute('src'), i.naturalWidth] : null, links: [].map.call(b.querySelectorAll('a'), (a) => [a.textContent, a.getAttribute('href'), a.target]), ver: document.getElementById('idmp-info-ver').textContent.trim() }; });
    out.e11 = await panel(); await pg.click('#idmp-about [data-about-tab="1"]'); await pg.waitForFunction(() => { const f = document.getElementById('creditsFrame'); return f && f.contentDocument && f.contentDocument.readyState === 'complete' && /credits/.test(f.contentWindow.location.pathname); }, null, { timeout: 15000 }).catch(() => {});
    out.credits = await pg.evaluate(() => { const f = document.getElementById('creditsFrame'), d = f && f.contentDocument; if (!d || !d.body) return null; const t = (e) => e.textContent.replace(/\s+/g, ' ').trim(); return { heads: Array.from(d.querySelectorAll('h5')).map(t), links: Array.from(d.querySelectorAll('a')).map((a) => [t(a), a.getAttribute('href'), a.target]), people: Array.from(d.querySelectorAll('td')).map(t), last: t(d.querySelector('strong')), pictures: d.querySelectorAll('img,svg,picture,object').length + d.documentElement.outerHTML.split('url(').length - 1, outside: f.contentWindow.performance.getEntriesByType('resource').length, high: f.getBoundingClientRect().height }; });
    await pg.click('#idmp-about [data-about-tab="3"]'); out.e3su = await aboutState(pg);
    // E4: at the default WARNING a thrown page error
    const n4 = logs.length; await pg.evaluate(() => { setTimeout(() => { throw new Error('w-errtab-a at WARNING'); }, 0); }); await W(400);
    out.e4console = logs.slice(n4).filter((l) => /UiEngineImpl\.handleError/.test(l));
    out.e4 = await openErrors(pg);
    // INFO through the window's own dropdown (setTraceLevel), then the five sources
    await pg.selectOption('#idmp-about [data-about-level]', 'INFO'); out.stored = await pg.evaluate(() => localStorage.getItem('idmp.ini.TraceLevel'));
    await pg.evaluate(() => { window.CLog.CLogErrorBuffer.resetBuffer(false); window.CLog.CLogger.resetLast(); document.getElementById('idmp-about').remove(); });
    out.e5 = await pg.evaluate(async () => {
      const q = (sql, p) => { const st = window.__idmpDb.prepare(sql); st.bind(p || []); const o = []; while (st.step()) o.push(st.getAsObject()); st.free(); return o; };
      const r = {};
      setTimeout(() => { throw new Error('w-errtab-a planted'); }, 0); await new Promise((x) => setTimeout(x, 300));                               // (a)
      window.AdProcess.defineProcess('org.compiere.process.WErrTabThrow', function (S) { function C() { S.call(this); } C.prototype = Object.create(S.prototype); C.prototype.prepare = function () {}; C.prototype.doIt = function () { throw new Error('w-errtab-b planted'); }; return C; });
      try { r.b = window.AdProcess.runJava(q, {}, { className: 'org.compiere.process.WErrTabThrow', AD_Process_ID: 0, title: 'w' }); r.b = r.b && { ok: r.b.ok, summary: r.b.summary }; } catch (e) { r.bThrew = e.message; }   // (b)
      const ML = window.ModelLayer, trx = new ML.Trx(q, {});
      const po = new ML.PO(trx, 'C_Order', null, {}); po.setID('C_BPartner_ID', 0); r.c = { saved: po.save(), error: po.error, retrieve1: (function (v) { return v && [v.getValue(), v.getName()]; })(window.CLog.CLogger.retrieveError()), retrieve2: window.CLog.CLogger.retrieveError() };   // (c)
      const d = ML.save(trx, 'c_uom', null, { name: null }); r.d = { ok: d.ok, error: d.error };                                                    // (d)
      window.AdCallout.defineCallout('org.compiere.model.WErrTabCallout', function (CE) { function C() { CE.call(this); } C.prototype = Object.create(CE.prototype); C.prototype.boom = function () { throw new Error('w-errtab-e planted'); }; return C; });
      r.e = window.AdCallout.getCallout('org.compiere.model.WErrTabCallout', 'boom').start({}, 'boom', 0, null, null, null, null);              // (e)
      window.CLog.CLogger.getCLogger('org.compiere.process.ImportInventory').logp(window.CLog.Level.WARNING, null, 'doIt', 'No Product=1');   // E6: a WARNING row (the U0 port's own line); with a long trace the cut is judged on (a)
      r.records = window.CLog.CLogErrorBuffer.getRecords(true).map((x) => ({ level: x.level.getName(), logger: x.loggerName, method: x.sourceMethodName, msg: x.message, thrown: !!x.thrown, ctx: x.ctx }));
      r.all = window.CLog.CLogErrorBuffer.getRecords(false).length;
      return r;
    });
    out.e5tab = await openErrors(pg);
    await pg.click('#idmp-about [data-about-errorsonly]'); out.e6 = await aboutState(pg);
    await pg.click('#idmp-about [data-about-errorsonly]');                                                                                               // back to Errors Only for E7
    out.e7info = await pg.evaluate(() => window.AboutWindow.getErrorInfo(true));
    await pg.click('#idmp-about [data-about-view]'); out.e7view = await pg.evaluate(() => { const t = document.querySelector('#idmp-about-view textarea'); return t ? t.value : null; });
    await pg.evaluate(() => { const v = document.getElementById('idmp-about-view'); if (v) v.remove(); });
    const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 10000 }).catch(() => null), pg.click('#idmp-about [data-about-save]')]);
    out.e7save = dl ? { name: dl.suggestedFilename(), text: fs.readFileSync(await dl.path(), 'utf8') } : null;
    out.e10 = { proc: logs.some((l) => /§PROC-EXCEPTION org\.compiere\.process\.WErrTabThrow w-errtab-b planted/.test(l)), model: logs.some((l) => /§MODEL-SEVERE c_order\.saveError: FillMandatory - C_BPartner_ID/.test(l)),
      callout: logs.some((l) => /§CALLOUT-EXCEPTION boom w-errtab-e planted/.test(l)), beacon: logs.some((l) => /§FIELD-ERROR kind=error .*w-errtab-a planted/.test(l)) };
    out.errsSU = errs.filter((e) => !/w-errtab-a/.test(e));
    await ctx.close();
    // ── SuperUser auto-logs in as GardenWorld Admin (role 102, client 11): an administrator user, NOT in client 0 -> the box is disabled (legacy's second condition)
    ctx = await br.newContext({ viewport: { width: 1280, height: 900 } }); logs = [];
    ({ pg, errs } = await login(ctx, port, 'SuperUser', logs));
    out.gaSession = await pg.evaluate(() => ({ client: window.APP.clientId, role: window.APP.roleId }));
    out.e3ga = await openErrors(pg);
    // E8: a record made while window 143 (Sales Order) is open on a real order carries where it happened
    await pg.evaluate(() => { document.getElementById('idmp-about').remove(); window.CLog.CLogMgt.setLevel('INFO'); window.CLog.CLogErrorBuffer.resetBuffer(false); });
    const oid = await pg.evaluate(() => { const r = window.__idmpDb.exec("SELECT c_order_id FROM c_order WHERE ad_client_id=11 AND issotrx='Y' ORDER BY c_order_id LIMIT 1"); return r.length ? r[0].values[0][0] : null; });
    out.e8zoom = await pg.evaluate((id) => window.IdmpHost.zoom(143, 'C_Order_ID', id), oid); await W(2000);
    await pg.evaluate(() => { setTimeout(() => { throw new Error('w-errtab-e8 planted'); }, 0); }); await W(400);
    out.e8 = await pg.evaluate(() => window.CLog.CLogErrorBuffer.getRecords(true).map((x) => ({ logger: x.loggerName, ctx: x.ctx })));
    out.e8oid = oid;
    out.errsGA = errs.filter((e) => !/w-errtab-e8/.test(e));
    await ctx.close();
  } finally { await br.close(); srv.close(); }
  return out;
}

(async () => {
  let PW; try { PW = require(require('../../witness_kit/paths.js').nodeModule('playwright')); } catch (e) { say('§ERRTAB verdict=INCONCLUSIVE judged=0 why=' + e.message); process.exit(2); }
  // E2 (the patch vs the legacy DB)
  const L = legacyTexts(), P = patchTexts();
  const e2 = KEYS.map((k) => ({ k, patch: P[k], legacy: L.m ? L.m[k] : '(not reachable)' })), e2ok = e2.filter((x) => x.patch != null && (L.m ? x.patch === x.legacy : true)).length;
  say('§ERRTAB-E2 legacy_from=' + L.from + ' ' + e2ok + ' of ' + KEYS.length);
  // E9 (routed sites)
  const R = routed(), r9 = R.filter((x) => x.found && x.call && x.cite).length;
  say('§ERRTAB-E9 ' + JSON.stringify(R));
  // E3 node gate
  const G = await gateNode(false);
  say('§ERRTAB-GATE-NODE ' + JSON.stringify(G));
  // the page
  const o = await probe(PW, null, 'real');
  say('§ERRTAB-RUN ' + JSON.stringify({ session: o.session, ga: o.gaSession, e5: o.e5 && { b: o.e5.b, c: o.e5.c, d: o.e5.d, e: o.e5.e, n: o.e5.records && o.e5.records.length, all: o.e5.all } }).slice(0, 1500));
  (o.e5 && o.e5.records || []).forEach((x) => say('  §ERRTAB-RECORD ' + JSON.stringify(x).slice(0, 300)));

  const msg = (k) => (P[k] || k).trim();
  check('E1-door', 'one click on the logo opens ONE About window, tabs [About, Credit, Info, Errors (n)] from the Msg texts', o.e1.n === 1 && JSON.stringify(o.e1.tabs.slice(0, 3)) === JSON.stringify([msg('About'), msg('Credits'), msg('Info')]) && /^Errors \(\d+\)$/.test(o.e1.tabs[3]) && o.e1log.length === 1, { tabs: o.e1.tabs, n: o.e1.n, log: o.e1log.length });
  const pageTexts = o.e5tab && o.e5tab.heads ? { heads: o.e5tab.heads, cb: o.e5tab.cbLabel, buttons: o.e5tab.buttons } : null;
  check('E2-messages', 'X of 15: the ad_message_overlay.js rows carry each legacy text (' + L.from + '), and the page shows them (6 headers, Errors Only, iDempiere Log (client 0, W-LOG-FILE), Save to File, View)', L.m && e2ok === KEYS.length && pageTexts && JSON.stringify(pageTexts.heads) === JSON.stringify(['DateTime', 'Level', 'Class.Method', 'Message', 'Parameter', 'Trace'].map(msg)) && pageTexts.cb === msg('ErrorsOnly') && JSON.stringify(pageTexts.buttons) === JSON.stringify(['iDempiere Log', msg('SaveFile'), msg('View')]), { e2ok, legacyFrom: L.from, pageTexts, missing: e2.filter((x) => x.patch == null || (L.m && x.patch !== x.legacy)) });
  const levels = ['OFF', 'SEVERE', 'WARNING', 'INFO', 'CONFIG', 'FINE', 'FINER', 'FINEST', 'ALL'];
  check('E3-gate', 'node: SuperUser@0 enabled, SuperUser@11 disabled, GardenAdmin@11 disabled; page: System (client 0) enabled + legacy tooltip, SuperUser as GardenWorld Admin (client 11) disabled; 9 levels in order, selected = getLevel',
    G.su0 === true && G.su11 === false && G.ga11 === false && o.session.client === 0 && o.e3su.sel && !o.e3su.sel.disabled && o.e3su.sel.title === 'Set trace level. Warning: this will effect all session not just the current session' && JSON.stringify(o.e3su.sel.opts) === JSON.stringify(levels) && o.e3su.sel.value === o.session.level && o.gaSession.client === 11 && o.e3ga.sel && o.e3ga.sel.disabled === true && o.stored === 'INFO',
    { G, su: o.e3su.sel, ga: o.e3ga.sel, session: o.session, gaSession: o.gaSession, stored: o.stored });
  check('E4-default-empty', 'at the default WARNING a thrown page error prints the console line UiEngineImpl.handleError once and the tab reads Errors (0)', o.session.level === 'WARNING' && o.e4console.length === 1 && o.e4.tabs[3] === msg('Errors') + ' (0)', { console: o.e4console, tab: o.e4.tabs[3] });
  const recs = ((o.e5 && o.e5.records) || []).filter((x) => x.level === 'SEVERE'), one = (f) => recs.filter(f).length === 1;
  const a = one((x) => x.logger === 'org.zkoss.zk.ui.impl.UiEngineImpl' && x.method === 'handleError' && x.msg === '' && x.thrown && x.level === 'SEVERE');
  const b = one((x) => x.logger === 'org.compiere.process.WErrTabThrow' && x.method === 'process' && x.msg === 'w-errtab-b planted' && x.level === 'SEVERE');
  const c = one((x) => x.logger === 'org.compiere.model.MOrder' && x.method === 'set_Value' && x.msg === 'FillMandatory - C_BPartner_ID' && x.level === 'SEVERE') && o.e5.c.saved === false && JSON.stringify(o.e5.c.retrieve1) === '["FillMandatory","C_BPartner_ID"]' && o.e5.c.retrieve2 === null;
  const d = one((x) => x.logger === 'org.compiere.util.DB' && x.method === 'executeUpdate' && 'DBExecuteError:' + x.msg.replace(/^DBExecuteError - /, '') === o.e5.d.error && /^DBExecuteError - ERROR: null value in column "/.test(x.msg) && x.level === 'SEVERE') && o.e5.d.ok === false;
  const e = one((x) => x.logger === 'org.compiere.model.WErrTabCallout' && x.method === 'start' && x.msg === 'start: boom' && x.thrown && x.level === 'SEVERE') && o.e5.e === 'w-errtab-e planted';
  check('E5-sources', 'at INFO each source is ONE SEVERE record on its legacy logger and method: (a) UiEngineImpl.handleError "" + stack, (b) <process class>.process, (c) MOrder.set_Value FillMandatory + retrieveError [FillMandatory, C_BPartner_ID] once, (d) DB.executeUpdate DBExecuteError, (e) <callout class>.start "start: boom"; the tab label counts them',
    a && b && c && d && e && recs.length === 5 && o.e5tab.tabs[3] === msg('Errors') + ' (5)', { a, b, c, d, e, n: recs.length, tab: o.e5tab.tabs[3] });
  const trunc = (o.e6.rows || []).find((r) => r[5] && r[5].tip) || null;
  check('E6-errors-only', 'Errors Only checked by default; unchecked: more rows, label Trace Information (n); a Trace over 200 chars is cut to 200 + "..." with the full text as its tooltip',
    o.e5tab.cb === true && o.e6.cb === false && o.e6.rows.length === o.e5tab.rows.length + 1 && o.e6.rows.some((r) => r[1].t === 'WARNING' && r[2].t === 'ImportInventory.doIt') && o.e6.tabs[3] === msg('TraceInfo') + ' (' + o.e6.rows.length + ')' && !!trunc && trunc[5].t.length <= 203 && /\.\.\.$/.test(trunc[5].t) && trunc[5].tip.length > 200,
    { checked: o.e5tab.cb, rows: [o.e5tab.rows.length, o.e6.rows.length], tab: o.e6.tabs[3], trunc: trunc && trunc[5].t.length });
  check('E7-view-save', 'View text == getErrorInfo(true) == the saved trace.log; it holds 5 dashed history blocks then the Info lines',
    o.e7view && o.e7view === o.e7info && o.e7save && o.e7save.name === 'trace.log' && o.e7save.text === o.e7info && (o.e7info.match(/^-{31}$/mg) || []).length === 5 && /\nHost = /.test(o.e7info),
    { viewLen: o.e7view && o.e7view.length, saved: o.e7save && o.e7save.name, blocks: (o.e7info.match(/^-{31}$/mg) || []).length });
  const c8 = (o.e8 || [])[0] && o.e8[0].ctx, cOk = (o.e8 || []).length === 1 && c8 && String(c8.AD_Window_ID) === '143' && Number(c8.Record_ID) === Number(o.e8oid) && c8.opTip !== undefined && recs.every((x) => x.ctx && 'AD_Window_ID' in x.ctx);
  check('E8-context', 'a SEVERE made while window 143 is open on order ' + o.e8oid + ' carries ctx {AD_Window_ID 143, Record_ID ' + o.e8oid + ', opTip}; every record has a ctx; the table shows only the 6 legacy columns', cOk && o.e5tab.heads.length === 6, { e8: o.e8, zoom: o.e8zoom, heads: o.e5tab.heads.length });
  check('E9-routed', r9 + ' of ' + SITES.length + ' routed sites call the logger at the cited legacy level beside their § line', r9 === SITES.length, R.filter((x) => !(x.found && x.call && x.cite)));
  const e10 = sectionCalls();
  check('E10-section-lines', e10.same + ' of ' + e10.n + ': each routed § emission (RUNTIME.log / trx.say / record call) is byte-identical to origin/main (the test instrument did not move)', e10.n > 0 && e10.same === e10.n, e10.diff);
  const e11 = e11Judge(o.e11), e12 = e12Judge(o.credits);
  if (!e11.src) say('  §ERRTAB-CHECK key=E11-about INCONCLUSIVE why=the legacy source is not on this machine');
  else check('E11-about', 'the About panel = logo (loaded), "' + e11.src.sub + '", the sign-in page\'s version, ' + e11.src.links.map((l) => l[0]).join(' / ') + ' with the source\'s URLs, each in a new tab', e11.ok, o.e11);
  if (!e12.src) say('  §ERRTAB-CHECK key=E12-credits INCONCLUSIVE why=the legacy source is not on this machine');
  else check('E12-credits', 'the Credits page = legacy\'s ' + e12.src.heads.length + ' headings, ' + e12.src.links.length + ' links and ' + e12.src.people.length + ' people, in its order, without a picture', e12.ok, o.credits && { heads: o.credits.heads, links: o.credits.links.length, people: o.credits.people.length, pictures: o.credits.pictures, outside: o.credits.outside, high: o.credits.high });
  check('E-no-page-errors', 'no page error other than the planted ones', o.errsSU.length === 0 && o.errsGA.length === 0, { su: o.errsSU.slice(0, 3), ga: o.errsGA.slice(0, 3) });

  let mut = '';
  if (MUT) {
    const base = { j: T.judged, f: T.failed }, caught = [];
    // M1: the beacon's logger call removed -> E5 (a) has no record
    const m1 = await probe(PW, { '/erp/error_beacon.js': (s) => s.replace("    toCLog(e && e.error ? e.error : new Error(e && e.message));\n", '') }, 'M1');
    const m1a = (m1.e5.records || []).filter((x) => x.logger === 'org.zkoss.zk.ui.impl.UiEngineImpl').length === 1;
    caught.push('M1=' + (!m1a ? 'caught' : 'MISSED')); say('§ERRTAB-MUTANT M1 beacon-call-removed caught=' + (!m1a ? 'Y' : 'N'));
    // M2: Errors Only unchecked by default -> E6
    const m2 = await probe(PW, { '/erp/about_window.js': (s) => s.replace("css(); close(); ui.errorsOnly = true;", 'css(); close(); ui.errorsOnly = false;') }, 'M2');
    const m2c = m2.e5tab.cb === true; caught.push('M2=' + (!m2c ? 'caught' : 'MISSED')); say('§ERRTAB-MUTANT M2 errors-only-unchecked caught=' + (!m2c ? 'Y' : 'N'));
    // M3: the gate ignores the client -> E3 (node gate over the real seed)
    const g3 = await gateNode(true); const m3c = g3.su11 === true; caught.push('M3=' + (m3c ? 'caught' : 'MISSED')); say('§ERRTAB-MUTANT M3 gate-ignores-client caught=' + (m3c ? 'Y' : 'N') + ' ' + JSON.stringify(g3));
    const m4 = await probe(PW, { '/erp/about_window.js': (s) => s.replace('if (i === 0) about(body);\n      else if', 'if') }, 'M4'), m4c = !e11Judge(m4.e11).ok; caught.push('M4=' + (m4c ? 'caught' : 'MISSED')); say('§ERRTAB-MUTANT M4 empty-about-panel caught=' + (m4c ? 'Y' : 'N') + ' ' + JSON.stringify(m4.e11));
    const m5 = await probe(PW, { '/erp/credits.html': (t) => t.replace(/<a [^>]*>Logilite Technologies<\/a>/, '') }, 'M5'), m5c = !!m5.credits && !e12Judge(m5.credits).ok; caught.push('M5=' + (m5c ? 'caught' : 'MISSED')); say('§ERRTAB-MUTANT M5 one-organization-left-off caught=' + (m5c ? 'Y' : 'N') + ' links=' + (m5.credits && m5.credits.links.length));
    T.judged = base.j; T.failed = base.f;
    mut = ' mutants=' + caught.filter((x) => /caught/.test(x)).length + '/5';
    if (caught.some((x) => /MISSED/.test(x))) T.failed++;
  }
  const V = !T.judged ? 'INCONCLUSIVE' : T.failed ? 'FAIL' : 'PASS';
  say('§ERRTAB VERDICT ' + V + ' judged=' + T.judged + ' failed=' + T.failed + mut + (T.keys.length ? ' failing=' + T.keys.join(',') : ''));
  process.exit(V === 'PASS' ? 0 : 1);
})().catch((e) => { say('§ERRTAB VERDICT FAIL threw: ' + (e && (e.stack || e.message))); process.exit(1); });
