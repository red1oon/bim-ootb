#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-PROVE-PAGE (bim-compiler prompts/SQL_DOCTOR.md §D11.21). READ THE LOG: every verdict is a §PRV line; INCONCLUSIVE when nothing was judged; the exit code is not the evidence.
// THE ISSUE it proves/disproves: the "Flying Doctor" loop in the REAL page as the GardenWorld Admin. A BUG is planted in the page's model (the AFTER_SAVE of an invoice line puts +10 on its header's
//   TotalLines: "the unfixed code"); an invoice line is saved through the page's own save path (window.__crud.applyOp); the SQL Doctor finds DOC-TOTALS; Blame names that save; then
//   P1 control: Prove with the bug STILL in place says NOT OK (the finding is still there)                               -> "an OK that does not depend on the code (Prove reusing the recorded ops)"
//   P2 with the bug REMOVED (the fix) Prove says OK: the finding GONE, 0 new findings, and what the code changed names totallines recorded -> re-derived   -> "a fix that is not one called OK"
//   P3 the base and the live sidecar hash the same before and after Prove; ops=0                                       -> "Prove writes the user's books"
//   P4 Prove on a transaction that is not a window save (the doctor dialog's AD_PInstance group) is INCONCLUSIVE "not a window save"   -> "a guessed input"
// MUTANT (PROVE_MUTANT=noderive): Prove commits the RECORDED derived ops instead of the re-derived ones -> P2 must FAIL.
// Command: node erp/tests/witness_prove_page.js > /tmp/doctor_logs/prove_page.log 2>&1      (PROVE_MUTANTS=1 also runs the mutant as a child)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), cp = require('child_process');
const ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..'), say = (s) => process.stdout.write(s + '\n'), J = JSON.stringify, MUT = process.env.PROVE_MUTANT || '';
let judged = 0, failed = 0;
const check = (key, rule, ok, info) => { judged++; if (!ok) failed++; say('  §PRV-CHECK key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + J(info).slice(0, 700))); };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.css': 'text/css', '.wasm': 'application/wasm', '.sql': 'text/plain' };
const W = (ms) => new Promise((r) => setTimeout(r, ms));
if (process.env.PROVE_MUTANTS === '1') {
  const r = cp.spawnSync(process.execPath, [__filename], { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000, env: Object.assign({}, process.env, { PROVE_MUTANTS: '', PROVE_MUTANT: 'noderive' }) });
  const o = r.stdout || '', fail = o.split('\n').find((l) => /key=P2-fixed-is-ok FAIL/.test(l)), v = /§PRV verdict=/.test(o) ? (fail ? 'CAUGHT' : 'SURVIVED') : 'CRASHED';
  say('§PRV-MUTANT noderive ' + v + ' ' + (fail || '').trim().slice(0, 200)); process.exit(v === 'CAUGHT' ? 0 : 1);
}
const MUTS = { noderive: ['const hostP = JSON.parse(JSON.stringify(host)), groupOps = [hostP].concat(pr.ops, seqOps);   // MUT-NODERIVE-GROUP', 'const hostP = JSON.parse(JSON.stringify(host)), groupOps = [hostP].concat(recDerived, seqOps);'] };
(async () => {
  let PW; try { PW = require(require('../../witness_kit/paths.js').nodeModule('playwright')); } catch (e) { say('§PRV verdict=INCONCLUSIVE judged=0 why=' + e.message); process.exit(2); }
  const srv = await new Promise((r) => { const s = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); if (MUT && p === '/erp/plugins/sql_doctor_process.mjs') { const m = MUTS[MUT], t = String(b), n = t.split(m[0]).length - 1; if (n !== 1) { say('§PRV-MUTANT ' + MUT + ' NOT-APPLIED ' + n); process.exit(4); } b = Buffer.from(t.replace(m[0], m[1])); } res.end(b); }); }); s.listen(0, () => r(s)); });
  const port = srv.address().port, br = await PW.chromium.launch({ headless: true }), ctx = await br.newContext({ viewport: { width: 1280, height: 900 } }), logs = [], errs = [];
  const mk = async () => { const p = await ctx.newPage(); p.on('console', (m) => { const t = m.text(); if (/§DOCTOR-|§PROC-FOLLOWUP|§CRUD|§PROC_LOGS|§MODEL-AFTER-SAVE|§MODEL-ERR|§MODEL-SAVE|§PRV-BUG|§ZOOM /.test(t)) logs.push(t); }); p.on('pageerror', (e) => errs.push(e.message)); return p; };
  // 1. as System: start the plugin once and persist (an administrator's act, as W-DOCTOR-ACCESS-PAGE does)
  let pg = await mk(); await pg.goto('http://localhost:' + port + '/erp/idempiere.html?seed=ad_seed.db', { waitUntil: 'networkidle', timeout: 90000 });
  await pg.waitForSelector('#idmp-login-clients .idmp-login-user', { timeout: 40000 });
  await pg.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('System'))"); await pg.waitForSelector('#idmp-login-step1:visible');
  await pg.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('System'))"); await pg.waitForSelector('#idmp-login-step2:visible'); await pg.click('#idmp-login-ok');
  await pg.waitForFunction(() => document.querySelector('#idmp-tree') && document.querySelector('#idmp-tree').children.length > 0, null, { timeout: 40000 });
  await pg.evaluate(async () => { await window.PluginEngine._reg().startBundle('org.kernel.doctor'); await window.PluginEngine.persist(); }); await pg.close();
  // 2. as GardenWorld Admin
  pg = await mk(); await pg.goto('http://localhost:' + port + '/erp/idempiere.html?seed=ad_seed.db&login=GardenAdmin', { waitUntil: 'networkidle', timeout: 90000 });
  await pg.waitForFunction(() => window.__idmpFieldHelp && document.querySelector('#idmp-tree .idmp-row'), null, { timeout: 40000 }).catch(async () => { const u = await pg.$('#idmp-login-users .idmp-login-user:not(.disabled)'); if (u) { await u.click(); const o = await pg.$('#idmp-login-ok'); if (o) await o.click(); } await pg.waitForFunction(() => window.__idmpFieldHelp && document.querySelector('#idmp-tree .idmp-row'), null, { timeout: 40000 }); });
  // the BUG ("the unfixed code"): the model's AFTER_SAVE of an invoice line adds 10 to the header TotalLines it writes; window.__bug switches it (the "fix" = off)
  await pg.evaluate(() => { const ML = window.ModelLayer, orig = ML.run; window.__bug = true;
    ML.run = function (q, env, spec) { const r = orig.apply(this, arguments);
      if (spec && spec.table === 'c_invoiceline' && spec.timing === 'AFTER_SAVE' && r && r.ops) console.log('§PRV-BUG shape ' + JSON.stringify(r.ops.map((o) => ({ op_type: o.op_type, table: o.table, id: o.id, ch: o.changes && Object.keys(o.changes).slice(0, 6), tl: o.changes && o.changes.totallines }))).slice(0, 400));
      if (window.__bug && spec && spec.table === 'c_invoiceline' && spec.timing === 'AFTER_SAVE' && r && r.ops) r.ops.forEach((o) => { if (o.table === 'c_invoice' && o.changes && o.changes.totallines) { const c = o.changes.totallines; if (c && typeof c === 'object' && 'new' in c) c.new = Number(c.new) + 10; else o.changes.totallines = Number(c) + 10; console.log('§PRV-BUG planted totallines+10 on c_invoice ' + o.id); } });
      return r; }; });
  // a DRAFT invoice (the seed's GardenWorld invoices are all Completed, and a processed invoice's line save does not rewrite its header: measured, as legacy) - created through the page's own
  //   save path: a header copied from invoice 100 as Draft, then ONE line copied from its first line. The LINE create is the save under test (MInvoiceLine.afterSave -> updateHeaderTax).
  const apply = (op) => pg.evaluate((o) => new Promise((res) => { const d0 = window.__crud.kernelDb(), n0 = d0 ? d0.exec('SELECT COALESCE(MAX(id),0) FROM kernel_ops')[0].values[0][0] : 0;
    window.__crud.withSidecar(() => { window.__crud.applyOp(o); let k = 0; const t = setInterval(() => { const d = window.__crud.kernelDb(), n = d ? d.exec('SELECT COALESCE(MAX(id),0) FROM kernel_ops')[0].values[0][0] : 0; if (n > n0 || ++k > 150) { clearInterval(t); setTimeout(() => res({ first: n0 + 1, last: n }), 300); } }, 100); }); }), op);
  const tpl = await pg.evaluate(() => { const one = (s) => { const r = window.__idmpDb.exec(s); if (!r.length) return null; const o = {}; r[0].columns.forEach((c, i) => { o[c.toLowerCase()] = r[0].values[0][i]; }); return o; };
    return { h: one('SELECT * FROM c_invoice WHERE c_invoice_id=100'), l: one('SELECT * FROM c_invoiceline WHERE c_invoice_id=100 ORDER BY c_invoiceline_id LIMIT 1') }; });
  const strip = (o, drop) => { const c = {}; Object.keys(o).forEach((k) => { if (drop.indexOf(k) < 0 && o[k] != null) c[k] = o[k]; }); return c; };
  const hf = Object.assign(strip(tpl.h, ['c_invoice_id', 'c_invoice_uu', 'documentno', 'created', 'updated', 'dateprinted', 'ref_invoice_id', 'reversal_id', 'c_payment_id', 'c_cashline_id']), { docstatus: 'DR', docaction: 'CO', processed: 'N', posted: 'N', ispaid: 'N', totallines: 0, grandtotal: 0, documentno: 'PROVE-W1' });
  const ch = await apply({ op_type: 'CRUD_CREATE', key: 'c_invoice', table: 'c_invoice', verb: 'create', fields: hf, stdDefaults: { actor: 100, clientId: 11, orgId: hf.ad_org_id || 11 } });
  const invId = -ch.last;   // (a one-op group: its row is the last id; the first read can precede the sidecar hydration) the page's fold keys a created row -<kernel_ops id> (crud_core listTip)
  const lf = Object.assign(strip(tpl.l, ['c_invoiceline_id', 'c_invoiceline_uu', 'created', 'updated', 'c_invoice_id', 'm_inoutline_id', 'c_orderline_id', 'processed']), { c_invoice_id: invId, processed: 'N' });
  const sv = await apply({ op_type: 'CRUD_CREATE', key: 'c_invoiceline', table: 'c_invoiceline', verb: 'create', fields: lf, stdDefaults: { actor: 100, clientId: 11, orgId: lf.ad_org_id || 11 } });
  const line = [null, invId];
  const dbg = await pg.evaluate(() => window.__crud.withTipQuery((q) => ({ h: q('SELECT c_invoice_id, docstatus, processed, totallines FROM c_invoice WHERE c_invoice_id<0'), l: q('SELECT c_invoiceline_id, c_invoice_id, linenetamt, processed FROM c_invoiceline WHERE c_invoiceline_id<0'),
    k: window.__crud.kernelDb().exec("SELECT id, gid, op_type, json_extract(parameters,'$.table') FROM kernel_ops ORDER BY id")[0].values })));
  say('§PRV-DEBUG ' + J(dbg).slice(0, 900));
  say('§PRV-SAVE draftInvoice=' + invId + ' header_rows=' + J(ch) + ' line_rows=' + J(sv) + ' linenetamt=' + lf.linenetamt + ' log=' + J(logs.filter((t) => /§MODEL-AFTER-SAVE|§MODEL-ERR|§MODEL-SAVE|§PRV-BUG/.test(t)).slice(-4)));
  const runDoctor = async () => { await pg.evaluate(() => { const f = document.getElementById('idmp-menu-filter'); f.value = 'SQL Doctor'; f.dispatchEvent(new Event('input', { bubbles: true })); }); await W(300);
    await pg.evaluate(() => { const r = [].find.call(document.querySelectorAll('#idmp-tree .idmp-row.leaf'), (e) => e.offsetParent && /SQL Doctor/.test(e.textContent) && !/Blame|Prove/.test(e.textContent)); if (r) r.click(); }); await W(1200);
    await pg.evaluate(() => { const b = [].find.call(document.querySelectorAll('.idmp-procpane button'), (x) => /^run$/i.test(x.textContent.trim())); if (b) b.click(); }); await pg.waitForSelector('.idmp-procresult .pl-row', { timeout: 120000 }).catch(() => {}); await W(400); };
  const follow = async (rowRe, label, paneRe, tagRe) => { const n0 = logs.length; const hit = await pg.evaluate((a) => { const rx = new RegExp(a.re), row = [].find.call(document.querySelectorAll('.idmp-procresult .pl-row'), (r) => rx.test(r.textContent) && [].some.call(r.querySelectorAll('a.pl-follow'), (x) => x.textContent === a.label));
      if (!row) return null; const t = row.textContent; [].find.call(row.querySelectorAll('a.pl-follow'), (x) => x.textContent === a.label).click(); return t; }, { re: rowRe, label });
    if (!hit) return { hit: null, rows: [], line: '' };
    await pg.waitForFunction((p) => { const h = document.querySelector('.idmp-procresult h3'); return h && new RegExp(p).test(h.textContent) && document.querySelectorAll('.idmp-procresult .pl-row').length > 0; }, paneRe, { timeout: 180000 }).catch(() => {}); await W(600);
    for (let i = 0; i < 300 && !logs.slice(n0).some((t) => new RegExp(tagRe).test(t)); i++) await W(200);
    const rows = await pg.evaluate(() => [].map.call(document.querySelectorAll('.idmp-procresult .pl-row'), (r) => r.textContent));
    return { hit, rows, line: logs.slice(n0).filter((t) => new RegExp(tagRe).test(t)).pop() || '' }; };
  const hashes = () => pg.evaluate(async () => { const h = async (u8) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', u8))).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16); const d = window.__crud.kernelDb(); return { base: await h(window.__idmpDb.export()), sideRows: d.exec('SELECT COUNT(*), MAX(id) FROM kernel_ops')[0].values[0].join('/') }; });
  const loop = async (tag) => { await runDoctor();
    const bl = await follow('^\\[DOC-TOTALS\\] .*\\(c_invoice ' + line[1] + '\\)', 'Blame', 'Blame', '§DOCTOR-BLAME ');
    say('§PRV-' + tag + '-BLAME ' + (bl.line || 'NO BLAME (finding row ' + (bl.hit ? 'found' : 'NOT found') + ')')); bl.rows.forEach((r) => say('  §PRV-ROW ' + r));
    const h0 = await hashes(), pv = await follow('made by transaction', 'Prove', 'Prove', '§DOCTOR-PROVE '), h1 = await hashes();
    say('§PRV-' + tag + '-PROVE ' + (pv.line || 'NO PROVE (culprit row ' + (pv.hit ? 'found' : 'NOT found') + ')')); pv.rows.forEach((r) => say('  §PRV-ROW ' + r));
    return { bl, pv, h0, h1 }; };
  const bug = await loop('BUG');
  // P6 (§D11.23, asked by the owner for Film 7 v2: "it does not show any on the screen"): the finding of an invoice CREATED in the page is a LINK, and it opens that invoice (§ZOOM ... landed=true)
  await runDoctor(); const z0 = logs.length;
  const zl = await pg.evaluate((inv) => { const row = [].find.call(document.querySelectorAll('.idmp-procresult .pl-row'), (r) => r.textContent.indexOf('(c_invoice ' + inv + ')') >= 0), a = row && row.querySelector('a.pl-link'); if (!a) return null; const z = { w: a.dataset.zoomWindow, r: a.dataset.zoomRecord }; a.click(); return z; }, line[1]);
  for (let i = 0; i < 100 && !logs.slice(z0).some((t) => /§ZOOM /.test(t)); i++) await W(100);
  const zLine = logs.slice(z0).find((t) => /§ZOOM /.test(t)) || '';
  say('§PRV-P6 link=' + J(zl) + ' ' + zLine);
  check('P6-created-row-opens', 'the finding of the invoice created in the page is a link (record ' + line[1] + ') and it opens that invoice (landed=true)', !!zl && String(zl.r) === String(line[1]) && new RegExp('§ZOOM window=' + zl.w + ' \\S+=' + String(line[1]).replace('-', '\\-') + ' .*landed=true').test(zLine), { zl, zLine });
  check('P0-blame-names-the-save', 'with the bug in place the doctor finds DOC-TOTALS on invoice ' + line[1] + ' and Blame names a transaction', /verdict=FOUND/.test(bug.bl.line), bug.bl.line);
  check('P1-control-not-ok', 'Prove with the bug STILL in place says NOT OK: the finding is still there (gone=N)', /verdict=NOT-OK/.test(bug.pv.line) && /gone=N/.test(bug.pv.line), bug.pv.line);
  // P1b (found by the Film 7 v2 shoot): the reason given is the TRUE one - the code derives what was recorded; NOT "the wrong value comes with the saved record itself" (the line save does not carry totallines)
  check('P1b-control-reason', 'the control says "the code running now derives the same values as when it was saved", not that the saved record carries the wrong value', bug.pv.rows.some((r) => /derives the same values as when it was saved/.test(r)) && !bug.pv.rows.some((r) => /comes with the saved record itself/.test(r)), bug.pv.rows.slice(0, 2));
  await pg.evaluate(() => { window.__bug = false; });   // THE FIX (in the film: an edit in VS Code + a reload; here the planted wrapper is switched off)
  const fix = await loop('FIX');
  check('P2-fixed-is-ok', 'with the bug REMOVED Prove says OK: gone=Y, new=0, and what the code changed names totallines', /verdict=OK /.test(fix.pv.line) && /gone=Y/.test(fix.pv.line) && /new=0/.test(fix.pv.line) && /totallines/.test(fix.pv.line) && fix.pv.rows.some((r) => /what the code changed: .*totallines/.test(r)), fix.pv.line);
  check('P3-readonly', 'the base hashes the same and the live sidecar keeps its rows (count/max id) across both Proves; ops=0', bug.h0.base === bug.h1.base && bug.h0.sideRows === bug.h1.sideRows && fix.h0.base === fix.h1.base && fix.h0.sideRows === fix.h1.sideRows && /ops=0/.test(fix.pv.line), { bug: [bug.h0, bug.h1], fix: [fix.h0, fix.h1] });
  // P4: a transaction that is not a window save - the doctor dialog's own AD_PInstance group (its second op is a parameter row the save did not derive)
  const pin = await pg.evaluate(() => { const d = window.__crud.kernelDb(), r = d.exec("SELECT gid FROM kernel_ops WHERE undone=0 AND (branch_id IS NULL OR branch_id='') AND op_type IN ('CRUD_CREATE','CRUD_UPDATE','CRUD_DELETE') GROUP BY gid ORDER BY MIN(id)"), v = r.length ? r[0].values.map((x) => x[0]) : [];
    const t = d.exec("SELECT gid FROM kernel_ops WHERE json_extract(parameters,'$.table')='ad_pinstance' ORDER BY id LIMIT 1"); const g = t.length ? t[0].values[0][0] : null; return { pos: v.indexOf(g) + 1 }; });
  const n4 = logs.length; await pg.evaluate((a) => { const box = window.__idmpProcLogs.render([{ msg: 'probe' }], { name: 'p' }, { followUps: [{ line: 0, label: 'Prove', ad_process_id: 9550003, params: { Check: 'DOC-TOTALS', TableName: 'c_invoice', RecordKey: String(a.inv), ColumnName: 'totallines', TxnNo: a.pos } }] }); document.body.appendChild(box); box.querySelector('a.pl-follow').click(); }, { pos: pin.pos, inv: line[1] });
  for (let i = 0; i < 300 && !logs.slice(n4).some((t) => /§DOCTOR-PROVE /.test(t)); i++) await W(200);
  const l4 = logs.slice(n4).filter((t) => /§DOCTOR-PROVE /.test(t)).pop() || '';
  say('§PRV-P4 pinstanceTxn=' + pin.pos + ' ' + l4);
  check('P4-not-a-save-refused', 'Prove on the doctor dialog\'s AD_PInstance group (transaction ' + pin.pos + ') is INCONCLUSIVE "not a window save"', pin.pos > 0 && /verdict=INCONCLUSIVE/.test(l4) && /not a window save/.test(l4), { pin, l4 });
  check('P5-no-page-errors', '0 page errors across the run', errs.length === 0, errs.slice(0, 3));
  await br.close(); srv.close();
  say('§PRV verdict=' + (!judged ? 'INCONCLUSIVE' : failed ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + failed + (MUT ? ' MUTANT=' + MUT : ''));
  process.exit(failed ? 1 : 0);
})().catch((e) => { say('§PRV-CRASH ' + (e && e.stack || e)); process.exit(1); });
