#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-SAVE-REFUSED-SAYS-SO (bim-compiler prompts/SQL_DOCTOR.md §D12.6). READ THE LOG: the verdict is the §WITNESS_ / §SRSS_VERDICT line, the exit code is not evidence. INCONCLUSIVE when nothing was judged.
// THE ISSUE (owner, 2027-01-02, live page): Sales Order, New, Save with nothing filled in: the status line still said "Inserted", a raw text stood under the Tenant field, the log had no record.
//   Legacy names the empty mandatory fields on the status line, in error style, before the model runs (GridTable.java:1646-1651, AbstractADWindowContent.java:2007-2097). Generic layer: the WINDOWS of the
//   dictionary are swept, no route is scripted. Claims, one invariant each:
//   R1 SWEEP      X of N: every window of the GardenAdmin menu whose New is on: New, Save with nothing typed -> the status line is in error style and names a field of the form or a refusal; a window that saves counts apart
//                 and when mandatory fields are missing it is exactly their labels as the form shows them, in the form's order (getMandatory :1973-2001)
//   R2 NAMED      Sales Order, Purchase Order, Material Receipt, Payment, Business Partner, Product are in the population and refused (or saved) aloud
//   R3 ORG        Sales Order, Organization * at sign-in: "Fill mandatory fields: " and Organization among the names
//   R4 FOCUS      the focus stands in the row of the first missing field the form shows
//   R5 NOTES      a note stands only under a field whose own check failed
//   R6 LOG        Sales Order at INFO: ONE WARNING "FillMandatory - <labels>" of GridTable.fireDataStatusEEvent in the buffer; at the default WARNING the buffer holds 0
//   R7 HOOK       Payment Term with Net Days -5 (MPaymentTerm.java:433-437 throws) and no mandatory field empty: "Error: Net Days Must be a positive number!", no note, its two WARNING records
//   RED CONTROL   the named windows on the code of SRSS_BASE (default d8c971224) must FAIL, Sales Order among the failures. The commit not in this clone -> INCONCLUSIVE.
// PROVES: erp/crud_overlay.js saveForm
// Command: node erp/tests/witness_save_refused_says_so.js   (SRSS_ONLY=named: the named windows alone; SRSS_TREE=base: sweep the old code; SRSS_PAGES=3 pages at a time)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), cp = require('child_process');
const { Witness } = require('../../witness_kit/contract.js');
const ROOT = path.join(__dirname, '..', '..'), BASE = process.env.SRSS_BASE || 'd8c971224', say = (s) => process.stdout.write(s + '\n'), J = JSON.stringify, W = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.sql': 'text/plain', '.png': 'image/png' };
const NAMED = { 143: 'Sales Order', 181: 'Purchase Order', 184: 'Material Receipt', 195: 'Payment', 123: 'Business Partner', 140: 'Product' }, FILL = 'Fill mandatory fields: ';
const old = (rel) => { try { return cp.execFileSync('git', ['show', BASE + ':' + rel], { cwd: ROOT, maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return null; } };
const serve = (over) => new Promise((ok) => { const s = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); if (over && over[p]) { r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] }); r.end(over[p]); return; }
  fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }); s.listen(0, '127.0.0.1', () => ok(s)); });

async function station(br, port, orgStar) {
  const ctx = await br.newContext({ viewport: { width: 1400, height: 950 }, serviceWorkers: 'block' }), pg = await ctx.newPage(), L = []; pg.on('console', (m) => L.push(m.text())); pg.on('pageerror', (e) => L.push('PAGEERR ' + e.message));
  await pg.goto('http://127.0.0.1:' + port + '/erp/idempiere.html?lang=en_US&seed=ad_seed.db' + (orgStar ? '' : '&login=GardenAdmin'), { waitUntil: 'load', timeout: 150000 });
  if (orgStar) { await pg.waitForFunction(() => document.querySelector('#idmp-login-clients') && document.querySelector('#idmp-login-clients').children.length > 0, null, { timeout: 120000 });   // the sign-in as a person does it, Organization left as it stands
    await pg.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('GardenWorld'))"); await pg.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('GardenAdmin'))"); await W(500);
    S0.org = await pg.evaluate(() => { const s = document.getElementById('idmp-login-org'); return s.selectedOptions[0] ? s.selectedOptions[0].textContent.trim() : null; }); await pg.click('#idmp-login-ok'); }
  await pg.waitForFunction(() => window.APP && window.APP.roleId != null && document.querySelector('#idmp-tree .idmp-row.leaf'), null, { timeout: 120000 }); await W(1500);
  return { ctx, pg, L };
}
const S0 = {};
const until = async (ms, fn) => { const t0 = Date.now(); let v; while (!(v = await fn()) && Date.now() - t0 < ms) await W(120); return v; };
// the page as a person sees it: the status line, the notes, where the focus is, the labels shown
const look = (pg) => pg.evaluate(() => { const st = document.getElementById('idmp-status-main'), m = document.getElementById('idmp-inline-mount'), a = document.activeElement && document.activeElement.closest ? document.activeElement.closest('.cfrow') : null, tb = (k) => { const b = document.querySelector('#idmp-toolbar [data-tb="' + k + '"]'); return !!b && !b.disabled; };
  return { status: st ? st.textContent : null, error: !!st && st.getAttribute('data-error') === '1', canNew: tb('new'), canSave: tb('save'), form: !!(m && m.querySelector('.cfrow')), focus: a ? a.getAttribute('data-row') : null,
    notes: m ? [].filter.call(m.querySelectorAll('.cfe'), (x) => x.textContent.trim()).map((x) => [x.getAttribute('data-col'), x.textContent.trim()]) : [],
    fields: m ? [].map.call(m.querySelectorAll('.cfrow'), (r) => ({ col: r.getAttribute('data-row'), label: r.querySelector('.cfl') ? (r.querySelector('.cfl').childNodes[0] || {}).textContent || '' : '', shown: r.offsetParent !== null })) : [] }; });
async function openNew(S, wid) {
  const n = S.L.length, ok = await S.pg.evaluate((w) => { const r = document.querySelector('#idmp-tree .idmp-row.leaf[data-w="' + w + '"]'); if (!r) return false; r.click(); return true; }, wid); if (!ok) return { why: 'no menu row' };
  if (!await until(20000, () => S.L.slice(n).some((l) => l.indexOf('(' + wid + ') tabs=') >= 0 && /^§IDEMPIERE window=/.test(l)))) return { why: 'window did not open' }; await W(700);
  await S.pg.evaluate(() => { const f = document.querySelector('#idmp-find-ov .fw-ok'); if (f && f.offsetParent) f.click(); }); await W(250);
  let v = await look(S.pg); if (!(v.form && /^Inserted/.test(v.status || ''))) { if (!v.canNew) return { noNew: true }; await S.pg.click('#idmp-toolbar [data-tb="new"]'); if (!await until(15000, async () => (v = await look(S.pg)).form && v.canSave)) return { why: 'New gave no form' }; }
  await W(700); return { v: await look(S.pg) };
}
async function save(S) {
  const n = S.L.length; await S.pg.click('#idmp-toolbar [data-tb="save"]');
  await until(15000, () => S.L.slice(n).some((l) => /^§STATUS-LINE error=Y|^§CRUD validate|^§CRUD-PERSIST|^§AD-MODELVAL-LIVE .*verdict=REJECT/.test(l))); await W(600);
  const l = S.L.slice(n); if (l.some((x) => /^§CRUD validate .* ok$/.test(x))) await until(15000, () => S.L.slice(n).some((x) => /^§CRUD-PERSIST|^§MODEL-SAVE-ROLLBACK|^§STATUS-LINE error=Y/.test(x))); await W(300);
  return S.L.slice(n);
}
async function judge(S, wid, name) {
  const row = { window: wid, name, tree: S.tree, outcome: 'refused', status: '', error: false, named: [], missing: [], first: '', focus: '', strayNotes: [] };
  const o = await openNew(S, wid); if (o.noNew) return Object.assign(row, { outcome: 'no-new' }); if (o.why) return Object.assign(row, { outcome: 'broken', status: o.why });
  const lg = await save(S), v = await look(S.pg), rej = /^§CRUD validate .*REJECT errors=(.*)$/.exec(lg.filter((l) => /^§CRUD validate .*REJECT/.test(l))[0] || '');
  row.status = v.status || ''; row.error = v.error; const errs = rej ? JSON.parse(rej[1]) : []; row.missing = errs.filter((x) => x.why === 'required').map((x) => x.col);
  if (lg.some((l) => /^§CRUD validate .* ok$/.test(l)) && !v.error) row.outcome = 'saved';
  const names = (row.status.indexOf(FILL.trim()) === 0 ? row.status.slice(FILL.length) : row.status.replace(/^[^:]*: */, '')).split(', ');
  row.named = v.fields.filter((f) => names.some((n) => n.trim() === f.label.trim())).map((f) => f.col);
  const at = v.fields.filter((f) => row.missing.indexOf(f.col) >= 0); row.want = at.length ? (FILL + at.map((f) => f.label).join(', ')).trim() : ''; row.first = (at.filter((f) => f.shown)[0] || { col: '' }).col; row.focus = v.focus || '';
  row.strayNotes = v.notes.filter((x) => !errs.some((y) => y.col === x[0])).map((x) => x.join(':'));
  await S.pg.evaluate(() => { const b = document.querySelector('#idmp-toolbar [data-tb="ignore"]'); if (b && !b.disabled) b.click(); }); await W(300);
  return row;
}
const LEAVES = () => { const q = (s) => { const r = window.__idmpDb.exec(s); return r.length ? r[0].values : []; }, by = {}; q("SELECT ad_menu_id, ad_window_id FROM ad_menu WHERE action='W' AND ad_window_id IS NOT NULL").forEach((r) => { by[r[0]] = r[1]; });
  const seen = {}; return [].map.call(document.querySelectorAll('#idmp-tree .idmp-row.leaf[data-menu-id]'), (e) => { const w = by[e.getAttribute('data-menu-id')]; if (!w || seen[w]) return null; seen[w] = 1; e.setAttribute('data-w', w); return [Number(w), (e.querySelector('.nm') || e).textContent.trim()]; }).filter(Boolean); };
async function sweep(PW, tree, only) {
  let over = null; if (tree === 'base') { over = {}; for (const f of ['erp/crud_overlay.js', 'erp/idempiere.html']) { const b = old(f); if (!b) return null; over['/' + f] = b; } }
  const srv = await serve(over), br = await PW.chromium.launch({ headless: true }), rows = [], t0 = Date.now();
  try {
    const first = await station(br, srv.address().port), all = await first.pg.evaluate(LEAVES), todo = all.filter((w) => !only || NAMED[w[0]]); await first.ctx.close();
    say('§SRSS-POPULATION tree=' + tree + ' menu windows=' + all.length + ' judged here=' + todo.length + ' rule="' + (only ? 'the named windows' : 'every window of the GardenAdmin menu, once') + '"');
    await Promise.all(Array.from({ length: Math.min(Number(process.env.SRSS_PAGES || 3), todo.length) }, async () => {
      while (todo.length) { let S; try { S = await station(br, srv.address().port); S.tree = tree; await S.pg.evaluate(LEAVES);
        for (let k = 0; k < 15 && todo.length; k++) { const w = todo.shift(); let r; try { r = await judge(S, w[0], w[1]); } catch (e) { r = { window: w[0], name: w[1], tree, outcome: 'broken', status: 'threw ' + String(e.message).slice(0, 160), error: false, named: [], missing: [], first: '', focus: '', strayNotes: [] }; rows.push(r); say('§SRSS-ROW ' + J(r)); break; } rows.push(r); say('§SRSS-ROW ' + J(r)); } } finally { if (S) await S.ctx.close(); } }
    }));
    const extra = tree === 'now' ? await twoMore(br, srv.address().port) : null;
    say('§SRSS-TIME tree=' + tree + ' seconds=' + Math.round((Date.now() - t0) / 1000)); return { rows, extra };
  } finally { await br.close(); srv.close(); }
}
const recs = (pg) => pg.evaluate(() => window.CLog.CLogErrorBuffer.getRecords(false).map((r) => [r.level.getName(), r.loggerName + '.' + r.sourceMethodName, r.message]));
async function twoMore(br, port) {   // R6 and R7
  const O = await station(br, port, true), out = {}; await O.pg.evaluate(LEAVES); out.org = S0.org; out.orgRow = await judge(O, 143, 'Sales Order, Organization ' + S0.org); say('§SRSS-ORG ' + J(out.orgRow)); await O.ctx.close();   // R3
  const S = await station(br, port); await S.pg.evaluate(LEAVES);
  await openNew(S, 143); await save(S); out.atWarning = (await recs(S.pg)).length; out.level = await S.pg.evaluate(() => window.CLog.CLogMgt.getLevel().getName());
  await S.pg.evaluate(() => { window.CLog.CLogMgt.setLevel('INFO'); window.CLog.CLogErrorBuffer.resetBuffer(false); }); await save(S); out.atInfo = (await recs(S.pg)).filter((r) => r[0] === 'WARNING'); out.status = (await look(S.pg)).status;
  await S.pg.evaluate(() => { const b = document.querySelector('#idmp-toolbar [data-tb="ignore"]'); if (b) b.click(); }); await W(600);
  const o = await openNew(S, 141); if (o.v) { for (const [c, x] of [['value', 'W-SRSS'], ['name', 'W-SRSS'], ['netdays', '-5']]) { await S.pg.fill('#idmp-inline-mount input[data-col="' + c + '"]', x); await S.pg.keyboard.press('Tab'); await W(250); }
    await S.pg.evaluate(() => window.CLog.CLogErrorBuffer.resetBuffer(false)); await save(S); const v = await look(S.pg); out.hook = { status: v.status, error: v.error, notes: v.notes, recs: (await recs(S.pg)).filter((r) => r[0] === 'WARNING') }; } else out.hook = { why: J(o) };
  out.errs = S.L.filter((l) => /^PAGEERR/.test(l)); await S.ctx.close(); return out;
}

(async () => {
  let PW; try { PW = require(require('../../witness_kit/paths.js').nodeModule('playwright')); } catch (e) { say('§SRSS_VERDICT INCONCLUSIVE judged=0 why=' + e.message); process.exit(2); }
  if (process.env.SRSS_TREE === 'base') { const b = await sweep(PW, 'base', process.env.SRSS_ONLY === 'named'); const j = b.rows.filter((r) => r.outcome !== 'no-new'); say('§SRSS-BASE commit=' + BASE + ' N=' + j.length + ' said=' + j.filter(aloud).length + ' silent=' + J(j.filter((r) => !aloud(r)).map((r) => r.name))); return; }
  const base = await sweep(PW, 'base', true); if (!base) { say('§SRSS_VERDICT INCONCLUSIVE judged=0 why=commit ' + BASE + ' is not in this clone, no red control'); process.exit(2); }
  const now = await sweep(PW, 'now', process.env.SRSS_ONLY === 'named'), x = now.extra, J1 = (r) => r.outcome !== 'no-new', judged = now.rows.filter(J1), so = judged.filter((r) => r.window === 143)[0], saved = judged.filter((r) => r.outcome === 'saved');
  say('§SRSS-SAVED ' + saved.length + ' accepted with nothing typed: ' + J(saved.map((r) => r.name))); say('§SRSS-NO-NEW ' + now.rows.filter((r) => !J1(r)).length + ': ' + J(now.rows.filter((r) => !J1(r)).map((r) => r.name)));
  say('§SRSS-EXTRA ' + J(x)); const silentBase = base.rows.filter((r) => J1(r) && !aloud(r)).map((r) => r.name); say('§SRSS-RED commit=' + BASE + ' silent=' + J(silentBase) + ' of ' + base.rows.length);
  const bad = (f) => (rows) => { const b = rows.filter((r) => r.outcome === 'refused' && !f(r)); b.slice(0, 20).forEach((r) => say('    not so: ' + r.name + ' ' + J(r))); return !b.length; };
  const res = Witness('SAVE_REFUSED_SAYS_SO').population(() => judged)
    .schema({ type: 'object', required: ['window', 'name', 'outcome', 'status', 'error', 'named', 'missing', 'focus', 'strayNotes'], properties: { outcome: { enum: ['refused', 'saved'] } } })
    .invariant('R1 every refused save says so on the status line', (rows) => { const s = rows.filter((r) => !aloud(r)); s.forEach((r) => say('    silent: ' + J(r))); return !s.length; })
    .invariant('R2 the six named windows are judged', (rows) => Object.keys(NAMED).every((w) => rows.some((r) => r.window === Number(w))))
    .invariant('R1b the missing fields are named by the form\'s labels, in the form\'s order', bad((r) => !r.missing.length || plain(r.status) === plain(r.want)))
    .invariant('R4 the focus is in the first missing field', bad((r) => !r.first || r.focus === r.first))
    .invariant('R5 no note under a field not at fault', bad((r) => !r.strayNotes.length))
    .redControl(() => base.rows.filter(J1)).run(say);
  const T = [['R3 Organization * at sign-in: Sales Order names Organization', x.org === '*' && x.orgRow.status.indexOf(FILL) === 0 && x.orgRow.status.slice(FILL.length).split(', ').indexOf('Organization') >= 0],
    ['R6 one WARNING record at INFO, none kept at WARNING', x.level === 'WARNING' && x.atWarning === 0 && x.atInfo.length === 1 && x.atInfo[0][1] === 'org.compiere.model.GridTable.fireDataStatusEEvent' && x.atInfo[0][2].trim() === 'FillMandatory - ' + String(so && so.status).slice(FILL.length)],
    ['R7 a hook refusal says legacy\'s text and logs it twice, as PO.save and GridTable do', !!x.hook && x.hook.error === true && x.hook.status === 'Error: Net Days Must be a positive number!' && !x.hook.notes.length && x.hook.recs.length === 2 && x.hook.recs[0][1] === 'org.compiere.model.MPaymentTerm.save' && /^beforeSave - PO\[C_PaymentTerm_ID=0\]$/.test(x.hook.recs[0][2]) && x.hook.recs[1][2] === 'Error - Net Days Must be a positive number!'],
    ['RED Sales Order is among the silent ones of ' + BASE, silentBase.some((n) => /Sales Order/.test(n))], ['no page error', !x.errs.length]];
  T.forEach((t) => say('  ' + (t[1] ? 'PASS ' : 'FAIL ') + t[0])); const fail = res.fail + T.filter((t) => !t[1]).length, said = judged.filter((r) => r.outcome === 'refused' && aloud(r)).length;
  const aloudN = judged.filter((r) => r.outcome === 'refused').length;
  say('§SRSS_VERDICT ' + (!judged.length ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS') + ' said=' + said + ' of ' + aloudN + ' refused, saved=' + saved.length + ', windows with New=' + judged.length + ' failed=' + fail + ' red_silent=' + silentBase.length + ' of ' + base.rows.length);
  process.exit(!judged.length ? 2 : fail ? 1 : 0);
})().catch((e) => { say('§SRSS_VERDICT FAIL threw: ' + (e && (e.stack || e.message))); process.exit(1); });
function plain(t) { return t.replace(/\s+,/g, ','); }   // the form draws a blank between a label and its star
// said aloud = error style, and a field of the form or a refusal's own text after the message's first words
function aloud(r) { return r.outcome === 'saved' || (r.outcome === 'refused' && r.error && !/^Inserted/.test(r.status) && (r.named.length > 0 || /^[^:]+: *\S/.test(r.status))); }
