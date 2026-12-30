#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-ROLE-ACCESS-TENANTS (bim-compiler build/erp/logs_s10/ra_SPEC.md). READ THE LOG (§RA lines), not the exit code. No screenshots.
// THE ISSUES: T1 a tenant's role lacks access legacy gives it (the Document Action button grey) · T2 a manual role is given access · T3 a second load adds rows again · T4 the heal gives back what an
//   administrator deleted · T5 rows a plugin staged for its own records make the role look served · P1 the user still sees the button grey · P2 a tenant arriving by the page's shard install stays without.
// ORACLE: the level rule of MRole.updateAccessRecords (org.adempiere.base/src/org/compiere/model/MRole.java :480-660), written out HERE, not taken from the port; N = what it admits from the dictionary.
// RA_BREAK=noheal (T1 P1 P2 FAIL) | manual (T2) | twice (T3) | always (T4) | stamp (T5). RA_SHARDS=<dir> takes shards from there. RA_NOPAGE=1 leaves P1 P2 out (they print INCONCLUSIVE).
// Run: ~/.cache/bim_bridge/browser_slot.sh node erp/tests/witness_role_access_tenants.js 2>&1 | tee <log>
// PROVES: erp/ad_role_access_overlay.js · erp/model_master.js updateAccessRecords
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
const ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..'), BREAK = process.env.RA_BREAK || '', J = JSON.stringify;
const say = console.log.bind(console), seen = [];
console.log = function () { const l = Array.prototype.join.call(arguments, ' '); if (/^§ROLE-ACCESS-HEAL/.test(l)) seen.push(l); };
let pass = 0, fail = 0, inc = 0;
const ok = (id, name, c, d) => { say('§RA ' + id + ' ' + (c === null ? 'INCONCLUSIVE' : c ? 'PASS' : 'FAIL') + ' ' + name + (d ? ' | ' + d : '')); c === null ? inc++ : c ? pass++ : fail++; };

const KINDS = ['window', 'process', 'form', 'workflow', 'document_action', 'infowindow'];
const KEY = { window: ['ad_window_id'], process: ['ad_process_id'], form: ['ad_form_id'], workflow: ['ad_workflow_id'], document_action: ['c_doctype_id', 'ad_ref_list_id'], infowindow: ['ad_infowindow_id'] };
const table = k => 'ad_' + k + '_access';
const LEVEL = lv => lv === 'S  ' ? ['4', '7', '6'] : lv === ' C ' ? ['7', '6', '3', '2'] : lv === ' CO' ? ['7', '6', '3', '2', '1'] : ['3', '1', '7'];
function admitted(q, kind, role) {
  const al = "('" + LEVEL(role.userlevel).join("','") + "')", c = Number(role.ad_client_id), org = ['S  ', ' C ', ' CO'].indexOf(role.userlevel) < 0;
  const sql = {
    window: "SELECT DISTINCT w.ad_window_id AS a FROM ad_window w JOIN ad_tab t ON t.ad_window_id=w.ad_window_id JOIN ad_table tt ON tt.ad_table_id=t.ad_table_id WHERE w.isactive='Y' AND t.seqno=(SELECT min(seqno) FROM ad_tab x WHERE x.ad_window_id=w.ad_window_id) AND tt.accesslevel IN " + al + (org ? " AND w.name NOT GLOB '*(all)*'" : ''),
    process: "SELECT ad_process_id AS a FROM ad_process WHERE isactive='Y' AND accesslevel IN " + al,
    form: "SELECT ad_form_id AS a FROM ad_form WHERE isactive='Y' AND accesslevel IN " + al,
    workflow: "SELECT ad_workflow_id AS a FROM ad_workflow WHERE isactive='Y' AND ad_client_id IN (0," + c + ') AND accesslevel IN ' + al,
    document_action: "SELECT d.c_doctype_id AS a, r.ad_ref_list_id AS b FROM c_doctype d JOIN ad_ref_list r ON r.ad_reference_id=135 WHERE d.isactive='Y' AND d.ad_client_id=" + c,
    infowindow: "SELECT i.ad_infowindow_id AS a FROM ad_infowindow i JOIN ad_table tt ON tt.ad_table_id=i.ad_table_id WHERE i.isactive='Y' AND i.ad_client_id IN (0," + c + ') AND tt.accesslevel IN ' + al }[kind];
  return q(sql).map(x => x.a + (x.b === undefined ? '' : '/' + x.b));
}
const present = (q, kind, roleId) => q('SELECT ' + KEY[kind].join(', ') + ' FROM ' + table(kind) + " WHERE isactive='Y' AND ad_role_id=" + Number(roleId)).map(x => KEY[kind].map(k => x[k]).join('/'));
const counts = (q, roleId) => KINDS.map(k => q('SELECT count(*) AS n FROM ' + table(k) + ' WHERE ad_role_id=' + Number(roleId))[0].n);

(async function main() {
  const K = require(path.join(ERP, 'ws_kernel.js')), O = require(path.join(ERP, 'ad_role_access_overlay.js'));
  const initSql = require(process.env.SQLJS || (os.homedir() + '/bim-ootb/tests/node_modules/sql.js')), SQL = await initSql();
  K.shell({ skipOverlays: { 'ad_role_access_overlay.js': 1 } });
  const k = await K.load(), before = k.db.export();   // what a user has today: seed + patches + every other overlay
  const reader = db => sql => { const r = db.exec(sql); if (!r.length) return []; return r[0].values.map(v => { const o = {}; r[0].columns.forEach((c, i) => { o[c.toLowerCase()] = v[i]; }); return o; }); };
  const fresh = bytes => new SQL.Database(bytes);
  const heal = (db, o) => O.ensure(db, Object.assign(BREAK === 'noheal' ? { skip: true } : {}, o || {}));
  // every tenant shard the page offers (erp_picker.js manifest)
  const files = (fs.readFileSync(path.join(ERP, 'erp_picker.js'), 'utf8').match(/file: '[^']+\.db'/g) || []).map(s => s.slice(7, -1));
  const alt = process.env.RA_SHARDS;   // freshly generated shards (no access rows of their own) judged in place of the shipped ones
  const shards = files.map(f => { const p = alt && fs.existsSync(path.join(alt, f)) ? path.join(alt, f) : path.join(ERP, f); if (!fs.existsSync(p)) return { f, roles: [] }; const s = fresh(fs.readFileSync(p)), q = reader(s);
    return { f, db: s, roles: q('SELECT ad_role_id, ad_client_id, name, userlevel, ismanual, isactive FROM ad_role') }; });

  // an arrival: the shard's roles are taken out of the database and merged in again as installShard does (column intersection), then healed
  function arrive(shard) {
    const db = fresh(before), q = reader(db);
    shard.roles.forEach(r => KINDS.map(table).concat('ad_role').forEach(t => db.run('DELETE FROM ' + t + ' WHERE ad_role_id=' + Number(r.ad_role_id))));
    ['ad_role', 'ad_window_access'].forEach(t => { const have = q('PRAGMA table_info(' + t + ')').map(c => c.name.toLowerCase()), r = shard.db.exec('PRAGMA table_info(' + t + ')').length ? shard.db.exec('SELECT * FROM ' + t) : []; if (!r.length) return;
      const idx = r[0].columns.map((c, i) => [c, i]).filter(x => have.indexOf(x[0].toLowerCase()) >= 0);
      r[0].values.forEach(v => db.run('INSERT INTO ' + t + ' (' + idx.map(x => x[0]).join(',') + ') VALUES (' + idx.map(() => '?').join(',') + ')', idx.map(x => v[x[1]]))); });
    return db;
  }
  // T1: X of N per kind
  let judged = 0, missing = 0, extraAll = 0; const bad = [];
  for (const sh of shards) {
    const roles = sh.roles.filter(r => r.ismanual === 'N' && r.isactive === 'Y');
    if (!roles.length) { ok('T1', sh.f, null, 'shard missing or no active non-manual role'); continue; }
    for (const leg of ['resident', 'arrival']) {
      const db = leg === 'resident' ? fresh(before) : arrive(sh); heal(db); const q = reader(db), X = {}, N = {}, extra = {};
      roles.forEach(r => { const role = q('SELECT * FROM ad_role WHERE ad_role_id=' + Number(r.ad_role_id))[0];
        if (!role) { bad.push(sh.f + ' ' + leg + ' role ' + r.ad_role_id + ' absent'); missing++; return; }
        KINDS.forEach(kind => { const want = admitted(q, kind, role), have = new Set(present(q, kind, role.ad_role_id)), x = want.filter(w => have.has(w)).length, e = have.size - x;
          N[kind] = (N[kind] || 0) + want.length; X[kind] = (X[kind] || 0) + x; extra[kind] = (extra[kind] || 0) + e; judged += want.length; missing += want.length - x; extraAll += e;
          if (x !== want.length) bad.push(sh.f + ' ' + leg + ' role ' + role.ad_role_id + ' ' + kind + ' ' + x + '/' + want.length); }); });
      say('§RA-KIND ' + sh.f + ' ' + leg + ' roles=' + J(roles.map(r => r.ad_role_id)) + ' ' + KINDS.map(k2 => k2 + '=' + X[k2] + '/' + N[k2] + (extra[k2] ? '(+' + extra[k2] + ' beyond the rule)' : '')).join(' '));
    }
  }
  ok('T1', 'every active non-manual role of every tenant shard holds every row the level rule admits (resident in the seed, and arriving as a shard)', judged ? missing === 0 : null,
    (judged - missing) + ' of ' + judged + ' (role, record) pairs, ' + shards.length + ' shards' + (bad.length ? ' bad=' + bad.slice(0, 8).join(' ; ') : ''));
  say('§RA-OPEN rows beyond the level rule (the generators\' hand copy of window rows, in the shipped shards and seed; the heal only adds): ' + extraAll);
  // T2 manual roles
  { const db = fresh(before), q = reader(db), manual = shards.reduce((a, s) => a.concat(s.roles.filter(r => r.ismanual === 'Y')), []), had = manual.map(r => counts(q, r.ad_role_id));
    heal(db); if (BREAK === 'manual' && manual.length) db.run('INSERT INTO ad_process_access (ad_process_id, ad_role_id, isactive) VALUES (104,' + Number(manual[0].ad_role_id) + ",'Y')");
    ok('T2', 'a manual role of a shard gets nothing', manual.length ? J(had) === J(manual.map(r => counts(q, r.ad_role_id))) : null, J(manual.map(r => r.ad_role_id)) + ' before ' + J(had) + ' after ' + J(manual.map(r => counts(q, r.ad_role_id)))); }
  // T3 second load of the persisted database
  { const a = fresh(before), first = heal(a), b = fresh(a.export()), q = reader(b);
    if (BREAK === 'twice') b.run('DELETE FROM ad_form_access WHERE rowid=(SELECT max(rowid) FROM ad_form_access)');   // a second load with work left, over every role
    const second = heal(b, { all: BREAK === 'twice' });
    const dup = KINDS.reduce((n, kind) => n + q('SELECT count(*) AS n FROM (SELECT 1 FROM ' + table(kind) + ' GROUP BY ad_role_id, ' + KEY[kind].join(', ') + ' HAVING count(*)>1)')[0].n, 0);
    const added = o => Object.values(o.added).reduce((n, x) => n + x, 0);
    ok('T3', 'a second load adds 0 rows and leaves no duplicate (role, record) pair', added(first) ? added(second) === 0 && dup === 0 : null, 'first +' + added(first) + ' (' + first.healed + ' roles of ' + first.roles + ', ' + J(first.added) + ') second +' + added(second) + ' duplicates=' + dup); }
  // T4 an administrator's delete stays; T5 a plugin's own rows do not count as access given
  const odoo = shards.map(s => s.roles.filter(r => r.ad_client_id > 0 && r.ismanual === 'N')).filter(r => r.length)[0];
  if (!odoo) { ok('T4', 'delete stays', null, 'no tenant role'); ok('T5', 'plugin rows', null, 'no tenant role'); }
  else { const rid = Number(odoo[0].ad_role_id), has = (q, pid) => q('SELECT count(*) AS n FROM ad_process_access WHERE ad_role_id=' + rid + ' AND ad_process_id=' + pid)[0].n;
    { const db = fresh(before), q = reader(db); heal(db); const pid = q('SELECT ad_process_id AS p FROM ad_process_access WHERE ad_role_id=' + rid + ' LIMIT 1')[0];
      if (!pid) ok('T4', 'delete stays', null, 'role ' + rid + ' has no process row');
      else { db.run('DELETE FROM ad_process_access WHERE ad_role_id=' + rid + ' AND ad_process_id=' + pid.p); heal(db, { all: BREAK === 'always' }); ok('T4', 'a row an administrator deleted from a served role stays deleted at the next load', has(q, pid.p) === 0, 'role ' + rid + ' process ' + pid.p + ' rows=' + has(q, pid.p)); } }
    { const db = fresh(before), q = reader(db); db.run('INSERT INTO ad_process_access (ad_process_id, ad_role_id, isactive, ad_process_access_uu) VALUES (104,' + rid + ",'Y'," + (BREAK === 'stamp' ? 'NULL' : "'x.bundle:ad_process_id:104:role:" + rid + "'") + ')'); heal(db);
      const n = q('SELECT count(*) AS n FROM ad_process_access WHERE ad_role_id=' + rid)[0].n; ok('T5', 'a role holding only a plugin\'s staged row is still served', n > 1 && has(q, 104) === 1, 'role ' + rid + ' process rows=' + n + ' process 104 rows=' + has(q, 104)); } }
  if (process.env.RA_NOPAGE) { ok('P1', 'page', null, 'RA_NOPAGE'); ok('P2', 'page', null, 'RA_NOPAGE'); }
  else await page();
  say('§RA_VERDICT ' + (fail ? 'FAIL' : inc ? 'INCONCLUSIVE' : 'PASS') + ' pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + (BREAK ? ' break=' + BREAK : ''));
  process.exit(fail ? 1 : inc ? 3 : 0);

  async function page() {
    const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright')), DA = require('./doc_action.js');
    const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm' };
    const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
    await new Promise(r => srv.listen(0, r));
    const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu'] }), p = await browser.newPage({ viewport: { width: 1280, height: 800 } }), logs = [], errs = [];
    p.on('console', m => logs.push(m.text())); p.on('pageerror', e => errs.push(e.message));
    if (BREAK === 'noheal') await p.route('**/ad_role_access_overlay.js*', r => r.fulfill({ contentType: 'text/javascript', body: '' }));
    try {
      await p.goto('http://localhost:' + srv.address().port + '/erp/idempiere.html?seed=ad_seed.db&window=143&shard=12-odoo.db&login=Odoo', { waitUntil: 'networkidle' });
      await require('./legacy_open.js').showAllRows(p); await p.waitForTimeout(1500);
      const sql = s => p.evaluate(x => { const r = window.__idmpDb.exec(x); return r.length ? r[0].values : []; }, s);
      const role = Number(await p.evaluate(() => window.APP.roleId)), pid = Number((await sql("SELECT ad_process_id FROM ad_column WHERE columnname='DocAction' AND ad_table_id=259"))[0][0]);
      const order = (await sql("SELECT c_order_id FROM c_order WHERE ad_client_id=12 AND docstatus IN ('DR','IP') ORDER BY 1 LIMIT 1"))[0];
      if (!order) ok('P1', 'page', null, 'no open order on the Odoo tenant');
      else { await p.evaluate(i => { const tr = document.querySelector('.idmp-grid tbody tr[data-ad-record="' + i + '"]'); if (tr) tr.click(); }, order[0]); await p.waitForSelector(DA.BTN, { timeout: 15000 }).catch(() => null);
        const btn = await p.evaluate(s => { const b = document.querySelector(s); return b ? { text: b.textContent.trim(), off: b.disabled } : null; }, DA.BTN), grants = (await sql('SELECT count(*) FROM ad_process_access WHERE ad_role_id=' + role + ' AND ad_process_id=' + pid))[0][0];
        ok('P1', 'the Odoo tenant\'s document form: the Document Action button is enabled for its role', btn ? !btn.off : null, J({ role, order: order[0], process: pid, grants, btn, heal: logs.filter(l => /^§ROLE-ACCESS-HEAL/.test(l)).map(l => l.slice(0, 160)) })); }
      // P2: the tenant arrives by the page's own shard install (it is inside the seed, so it is taken out first)
      const n0 = logs.length;
      const res = await p.evaluate(async () => { const d = window.__idmpDb; ['ad_window_access', 'ad_process_access', 'ad_form_access', 'ad_workflow_access', 'ad_document_action_access', 'ad_infowindow_access', 'ad_role'].forEach(t => d.run('DELETE FROM ' + t + ' WHERE ad_role_id=12000')); d.run('DELETE FROM ad_client WHERE ad_client_id=12'); const r = await window.idmpInstallShard('12-odoo.db'); return { ok: r.ok, rows: r.mRow, already: !!r.already }; });
      const served = (await sql('SELECT count(*) FROM ad_process_access WHERE ad_role_id=12000'))[0][0];
      ok('P2', 'a tenant arriving by the page\'s shard install has its role served at once', res.ok && !res.already && res.rows > 0 ? served > 0 : null, J({ res, processRows: served, heal: logs.slice(n0).filter(l => /^§ROLE-ACCESS-HEAL/.test(l)).map(l => l.slice(0, 160)) }));
      ok('E', 'no page errors', !errs.length, errs.slice(0, 3).join(' | '));
    } catch (e) { ok('P1', 'page run', false, String(e.stack || e).slice(0, 600)); }
    finally { await browser.close(); srv.close(); }
  }
})().catch(e => { say('§RA_VERDICT FAIL threw ' + (e && e.stack || e)); process.exit(1); });
