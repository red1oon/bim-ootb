#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-BLAME-PAGE (bim-compiler prompts/SQL_DOCTOR.md §D11.18). READ THE LOG: every verdict is a §BLP line; INCONCLUSIVE when nothing was judged; the exit code is not the evidence.
// THE ISSUE it proves/disproves: in the REAL page (headless Chromium, the FTS5 sql.js build, the signed sidecar), as the GardenWorld Admin, a fault committed through the page's OWN commit path
//   (window.__crud.applyOpGroup, one signed group) is found by the SQL Doctor, its Blame link is clicked, and Blame must
//   B1 name THAT group (its position among the official groups, computed here by SQL on the sidecar, not by the library)      -> "blame names a bystander on the real page"
//   B2 write nothing: the base database and the sidecar hash the same before and after Blame                                   -> "blame writes to the user's books"
//   B3 a row CREATED in the page (synthetic key, standard defaults): Blame names ITS group, on the page's own fold (§D11.20; it was INCONCLUSIVE with the op replay)   -> "a created row cannot be blamed / a wrong culprit"
//   B4 the cost: ms + transactions from the §DOCTOR-BLAME line (logged, not judged against a budget)
// Command: node erp/tests/witness_blame_page.js > /tmp/doctor_logs/blame_page.log 2>&1
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..'), say = (s) => process.stdout.write(s + '\n'), J = JSON.stringify;
let judged = 0, failed = 0;
const check = (key, rule, ok, info) => { judged++; if (!ok) failed++; say('  §BLP-CHECK key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + J(info).slice(0, 600))); };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.css': 'text/css', '.wasm': 'application/wasm', '.sql': 'text/plain' };
const W = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  let PW; try { PW = require(require('../../witness_kit/paths.js').nodeModule('playwright')); } catch (e) { say('§BLP verdict=INCONCLUSIVE judged=0 why=' + e.message); process.exit(2); }
  const srv = await new Promise((r) => { const s = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); }); }); s.listen(0, () => r(s)); });
  const port = srv.address().port, br = await PW.chromium.launch({ headless: true }), ctx = await br.newContext({ viewport: { width: 1280, height: 900 } }), logs = [], errs = [];
  const mk = async () => { const p = await ctx.newPage(); p.on('console', (m) => { const t = m.text(); if (/§DOCTOR-|§PROC-FOLLOWUP|§CRUD-GROUP|§PROC_LOGS/.test(t)) logs.push(t); }); p.on('pageerror', (e) => errs.push(e.message)); return p; };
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
  const role = await pg.evaluate(() => window.APP && window.APP.roleId);
  // hydrate the sidecar and plant through the page's own commit path
  const commit = (ops) => pg.evaluate((o) => new Promise((res) => { window.__crud.withSidecar(() => window.__crud.applyOpGroup(o, (r) => res(r))); }), ops);
  const inv = await pg.evaluate(() => { const r = window.__idmpDb.exec("SELECT h.c_invoice_id, h.totallines FROM c_invoice h WHERE h.ad_client_id=11 AND EXISTS (SELECT 1 FROM c_invoiceline l WHERE l.c_invoice_id=h.c_invoice_id) AND ABS(COALESCE(h.totallines,0) - COALESCE((SELECT SUM(linenetamt) FROM c_invoiceline l WHERE l.c_invoice_id=h.c_invoice_id),0)) < 0.005 ORDER BY 1 LIMIT 2"); return r.length ? r[0].values : []; });
  if (inv.length < 2) { say('§BLP verdict=INCONCLUSIVE judged=0 why=no consistent GardenWorld invoice to plant on'); await br.close(); srv.close(); process.exit(2); }
  const honest = (n) => ({ op_type: 'CRUD_UPDATE', key: 'c_invoice', table: 'c_invoice', verb: 'update', id: inv[1][0], changes: { description: { new: 'blame page witness honest edit ' + n } } });
  const c1 = await commit([honest(1)]);
  const cP = await commit([{ op_type: 'CRUD_UPDATE', key: 'c_invoice', table: 'c_invoice', verb: 'update', id: inv[0][0], changes: { totallines: { old: inv[0][1], new: Number(inv[0][1]) + 10 } } }]);
  const c2 = await commit([honest(2)]);
  // the created-row case (B3): an invoice line pointing at an invoice that does not exist (LINE-ORPHAN), CREATED in the page
  const cO = await commit([{ op_type: 'CRUD_CREATE', key: 'c_invoiceline', table: 'c_invoiceline', verb: 'create', fields: { c_invoice_id: 999999991, line: 10, qtyinvoiced: 1, priceactual: 1, linenetamt: 1, ad_client_id: 11, ad_org_id: 11 } }]);
  const c3 = await commit([honest(3)]);
  say('§BLP-PLANT role=' + role + ' invoice=' + inv[0][0] + ' commits=' + J([c1, cP, c2, cO, c3].map((c) => c && { ok: c.committed, gid: c.gid, why: c.reason })));
  // the independent expectation: the position of a gid among the OFFICIAL groups (undone=0, no branch, CRUD), ordered by first row id - SQL on the sidecar, not the library
  const posOf = (gid) => pg.evaluate((g) => { const d = window.__crud.kernelDb(), r = d.exec("SELECT gid FROM kernel_ops WHERE undone=0 AND (branch_id IS NULL OR branch_id='') AND op_type IN ('CRUD_CREATE','CRUD_UPDATE','CRUD_DELETE') GROUP BY gid ORDER BY MIN(id)"); const v = r.length ? r[0].values.map((x) => x[0]) : []; return { pos: v.indexOf(g) + 1, of: v.length }; }, gid);
  const groups = () => pg.evaluate(() => { const d = window.__crud.kernelDb(), r = d.exec("SELECT gid, MIN(id) AS f, COUNT(*) AS n, group_concat(DISTINCT op_type) AS t, group_concat(DISTINCT json_extract(parameters,'$.table')) AS tb FROM kernel_ops WHERE undone=0 AND (branch_id IS NULL OR branch_id='') GROUP BY gid ORDER BY MIN(id)"); return r.length ? r[0].values.map((v) => v.slice(1).join('/')) : []; });
  say('§BLP-GROUPS before-doctor ' + J(await groups()));
  let expP = await posOf(cP.gid), expO = await posOf(cO.gid);
  const hashes = () => pg.evaluate(async () => { const h = async (u8) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', u8))).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16); return { base: await h(window.__idmpDb.export()), side: await h(window.__crud.kernelDb().export()) }; });
  // 3. run the doctor (menu leaf -> Run), then click Blame on a finding row
  const runDoctor = async () => { await pg.evaluate(() => { const f = document.getElementById('idmp-menu-filter'); f.value = 'SQL Doctor'; f.dispatchEvent(new Event('input', { bubbles: true })); }); await W(300);
    await pg.evaluate(() => { const r = [].find.call(document.querySelectorAll('#idmp-tree .idmp-row.leaf'), (e) => e.offsetParent && /SQL Doctor/.test(e.textContent) && !/Blame/.test(e.textContent)); if (r) r.click(); }); await W(1200);
    await pg.evaluate(() => { const b = [].find.call(document.querySelectorAll('.idmp-procpane button'), (x) => /^run$/i.test(x.textContent.trim())); if (b) b.click(); }); await pg.waitForSelector('.idmp-procresult .pl-row', { timeout: 120000 }).catch(() => {}); await W(400); };
  const blameRow = async (re) => { const n0 = logs.length; const hit = await pg.evaluate((src) => { const rx = new RegExp(src), row = [].find.call(document.querySelectorAll('.idmp-procresult .pl-row'), (r) => rx.test(r.textContent) && r.querySelector('a.pl-follow')); if (!row) return null; const t = row.textContent; row.querySelector('a.pl-follow').click(); return t; }, re);
    if (!hit) return { hit: null };
    await pg.waitForFunction(() => { const h = document.querySelector('.idmp-procresult h3'); return h && /Blame/.test(h.textContent) && document.querySelectorAll('.idmp-procresult .pl-row').length > 0; }, null, { timeout: 120000 }).catch(() => {}); await W(500);
    const rows = await pg.evaluate(() => [].map.call(document.querySelectorAll('.idmp-procresult .pl-row'), (r) => r.textContent));
    return { hit, rows, line: logs.slice(n0).filter((t) => /§DOCTOR-BLAME /.test(t)).pop() || '' }; };
  await runDoctor(); const h0 = await hashes();
  say('§BLP-GROUPS after-doctor ' + J(await groups())); expP = await posOf(cP.gid);   // the expectation is read at the moment Blame runs (a process run may itself record a group: logged above, never assumed)
  const dump = await pg.evaluate(() => { const h = document.querySelector('.idmp-procresult h3'); return { pane: h && h.textContent, rows: [].map.call(document.querySelectorAll('.idmp-procresult .pl-row'), (r) => r.textContent).filter((t) => /DOC-TOTALS|LINE-ORPHAN|c_invoice /.test(t)).slice(0, 8) }; });
  say('§BLP-DOCTOR ' + logs.filter((t) => /§DOCTOR-RUN|§PROC_LOGS/.test(t)).slice(-2).join(' | ') + ' pane=' + J(dump.pane)); dump.rows.forEach((r) => say('  §BLP-DROW ' + r));
  const bP = await blameRow('^\\[DOC-TOTALS\\] .*\\(c_invoice ' + inv[0][0] + '\\)');
  const h1 = await hashes();
  say('§BLP-B1 expected=' + J(expP) + ' clicked=' + J(bP.hit) + ' ' + (bP.line || 'NO §DOCTOR-BLAME LINE')); (bP.rows || []).forEach((r) => say('  §BLP-ROW ' + r));
  const mP = /culprit=(\d+) of=(\d+)/.exec(bP.line || '') || [];
  check('B1-culprit', 'Blame from the finding\'s link names the planted group: transaction ' + expP.pos + ' of ' + expP.of + ' (the sidecar\'s own order)', expP.pos > 0 && /verdict=FOUND/.test(bP.line) && Number(mP[1]) === expP.pos && Number(mP[2]) === expP.of && (bP.rows || []).some((r) => new RegExp('made by transaction ' + expP.pos + ' of ' + expP.of).test(r)), { expP, line: bP.line });
  check('B2-readonly', 'the base database and the sidecar hash the same before and after Blame; ops=0', h0.base === h1.base && h0.side === h1.side && /ops=0/.test(bP.line || ''), { h0, h1 });
  say('§BLP-GROUPS after-blame ' + J(await groups()));
  await runDoctor(); expO = await posOf(cO.gid); say('§BLP-GROUPS after-doctor-2 ' + J(await groups()));
  const bO = await blameRow('^\\[LINE-ORPHAN\\] .*c_invoiceline');
  const mO = /verdict=(\w+) culprit=(\S+) of=(\d+)/.exec(bO.line || '') || [];
  say('§BLP-B3 expected=' + J(expO) + ' clicked=' + J(bO.hit) + ' ' + (bO.line || 'NO §DOCTOR-BLAME LINE')); (bO.rows || []).forEach((r) => say('  §BLP-ROW ' + r));
  // §D11.20 tightened B3: the books after transaction n are the page's OWN fold, so a row CREATED in the page is FOUND at its group (it was INCONCLUSIVE with the op replay, §D11.18 RESULT (1))
  check('B3-created-row-found', 'for a row CREATED in the page Blame names its own group ' + expO.pos + ' of ' + expO.of + ' on the page\'s fold (measured: ' + (mO[1] || 'no run') + ' ' + (mO[2] || '') + ')', !!bO.hit && mO[1] === 'FOUND' && Number(mO[2]) === expO.pos && Number(mO[3]) === expO.of && /books=page-fold/.test(bO.line), { expO, line: bO.line, hit: bO.hit });
  // B6 (found by the Film 7 v2 shoot): the culprit's records are each named, a row CREATED in the page included (key -<kernel_ops id>), never skipped
  check('B6-created-row-named', 'Blame on the created orphan line names it: a "created by it: c_invoiceline -N" line (the planted UPDATE names "changed by it: c_invoice ' + inv[0][0] + '")', (bO.rows || []).some((r) => /created by it: c_invoiceline -\d+/.test(r)) && (bP.rows || []).some((r) => new RegExp('changed by it: c_invoice ' + inv[0][0] + ' ').test(r)), { bO: (bO.rows || []).slice(0, 4), bP: (bP.rows || []).slice(0, 4) });
  check('B1-page-fold', 'the B1 run used the page\'s own fold (books=page-fold), not the op replay', /books=page-fold/.test(bP.line || ''), bP.line);
  const cost = /of=(\d+) .*ms=(\d+)/.exec(bP.line || '') || [];
  say('§BLP-B4 transactions=' + (cost[1] || '?') + ' blame_ms=' + (cost[2] || '?') + ' (the in-page cost, logged, not judged)');
  check('B5-no-page-errors', '0 page errors across the run', errs.length === 0, errs.slice(0, 3));
  await br.close(); srv.close();
  say('§BLP verdict=' + (!judged ? 'INCONCLUSIVE' : failed ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + failed);
  process.exit(failed ? 1 : 0);
})().catch((e) => { say('§BLP-CRASH ' + (e && e.stack || e)); process.exit(1); });
