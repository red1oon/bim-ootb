#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-GENESIS-ACCESS (bim-compiler build/erp/logs_s11/ga_SPEC.md, §AD-ALIGN C). READ THE LOG (§GA lines), not the exit code. INCONCLUSIVE when nothing was judged.
// THE ISSUES: A1 a role of a client made by genesis lacks an access row MRole.updateAccessRecords gives it, or holds one beyond the level rule (or its flags / org / user rows are not MSetup's)
//   · A2 it differs from the role legacy's own Initial Client Setup made on the pilot · A3 the second implementation (grantFullAccess) is still in the code · A4 a workflow-bound or an
//   info-window-bound menu entry stays closed to it (the two kinds the old copy skipped).
//   · A5 the role page offers it other organisations, or stands on another one, than legacy's does at the first sign-in.
// ORACLES: A5 = fixtures/legacy_signin_org.json (oracle_legacy_signin_org.js) · A1 = the level rule of MRole.java:529-640 written out HERE, not taken from the port; A2 = fixtures/genesis_roles_pilot_1000000.json, the pilot's client 1000000 (GA_RECORD=1 reads it again, read only).
// GA_BREAK=A1 | A2 | A3 | A4 | A5 turns that row FAIL. Run: node erp/tests/witness_genesis_access.js 2>&1 | tee <log>
// PROVES: erp/ad_role_access_overlay.js rolesCreated · erp/model_master.js roleAfterNew · erp/genesis.js birthTenant
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
const ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..'), FIX = path.join(__dirname, 'fixtures', 'genesis_roles_pilot_1000000.json'), BREAK = process.env.GA_BREAK || '', J = JSON.stringify;
const say = console.log.bind(console); console.log = l => { if (/^§GENESIS-ROLES/.test(l)) say(l); };
let pass = 0, fail = 0, inc = 0;
const ok = (id, name, c, d) => { say('§GA ' + id + ' ' + (c === null ? 'INCONCLUSIVE' : c ? 'PASS' : 'FAIL') + ' ' + name + (d ? ' | ' + d : '')); c === null ? inc++ : c ? pass++ : fail++; };

const KINDS = ['window', 'process', 'form', 'workflow', 'document_action', 'infowindow'];
// (GLOB: Postgres LIKE is case-sensitive, SQLite's is not)
const LEVEL = { 'S  ': "'4','7','6'", ' C ': "'7','6','3','2'", ' CO': "'7','6','3','2','1'", '  O': "'3','1','7'" };
// the rows the rule admits, as text keys; a document action is keyed by the type's NAME (each client has its own C_DocType_ID)
const RULE = (kind, level, client) => { const al = '(' + LEVEL[level] + ')'; return {
  window: "SELECT DISTINCT w.ad_window_id AS k FROM ad_window w JOIN ad_tab t ON t.ad_window_id=w.ad_window_id JOIN ad_table tt ON tt.ad_table_id=t.ad_table_id WHERE w.isactive='Y' AND t.seqno=(SELECT min(seqno) FROM ad_tab x WHERE x.ad_window_id=w.ad_window_id) AND tt.accesslevel IN " + al + (level === '  O' ? " AND w.name NOT GLOB '*(all)*'" : ''),
  process: "SELECT ad_process_id AS k FROM ad_process WHERE isactive='Y' AND accesslevel IN " + al,
  form: "SELECT ad_form_id AS k FROM ad_form WHERE isactive='Y' AND accesslevel IN " + al,
  workflow: "SELECT ad_workflow_id AS k FROM ad_workflow WHERE isactive='Y' AND ad_client_id IN (0," + client + ') AND accesslevel IN ' + al,
  document_action: "SELECT d.name || '/' || r.ad_ref_list_id AS k FROM c_doctype d JOIN ad_ref_list r ON r.ad_reference_id=135 WHERE d.isactive='Y' AND d.ad_client_id=" + client,
  infowindow: "SELECT i.ad_infowindow_id AS k FROM ad_infowindow i JOIN ad_table tt ON tt.ad_table_id=i.ad_table_id WHERE i.isactive='Y' AND i.ad_client_id IN (0," + client + ') AND tt.accesslevel IN ' + al }[kind]; };
const HELD = (kind, role) => kind === 'document_action'
  ? "SELECT d.name || '/' || a.ad_ref_list_id AS k FROM ad_document_action_access a JOIN c_doctype d ON d.c_doctype_id=a.c_doctype_id WHERE a.isactive='Y' AND a.ad_role_id=" + role
  : 'SELECT ad_' + kind + '_id AS k FROM ad_' + kind + "_access WHERE isactive='Y' AND ad_role_id=" + role;
// what the dictionary itself holds, access or not: a difference is excused only for a record the other side does not have
const DICT = (kind, client) => kind === 'document_action'
  ? "SELECT d.name || '/' || r.ad_ref_list_id AS k FROM c_doctype d JOIN ad_ref_list r ON r.ad_reference_id=135 WHERE d.ad_client_id=" + client
  : 'SELECT ad_' + kind + '_id AS k FROM ad_' + kind;
const FLAGS = ['userlevel', 'preferencetype', 'isshowacct', 'isaccessadvanced', 'isclientadministrator', 'ismanual', 'isaccessallorgs', 'iscanexport', 'iscanreport', 'ischangelog', 'ispersonalaccess', 'ispersonallock', 'overwritepricelimit', 'isuseuserorgaccess', 'ismasterrole', 'ad_org_id'];
const minus = (a, b) => { const s = new Set(b); return a.filter(x => !s.has(x)); };

function record() {
  const pg = sql => cp.execFileSync('docker', ['exec', '-i', 'postgres', 'psql', '-U', 'postgres', '-d', 'idempiere_pilot', '-At', '-F', '|', '-c', 'set search_path=adempiere', '-c', sql], { encoding: 'utf8' }).split('\n').filter(l => l && l !== 'SET');
  const o = { source: 'postgres idempiere_pilot, AD_Client_ID=1000000, made by legacy Initial Client Setup 2026-10-12 (read only)', dict: {}, roles: {} };
  KINDS.forEach(k => { o.dict[k] = pg(DICT(k, 1000000)).sort(); });
  [['Admin', 1000000], ['User', 1000001]].forEach(([n, id]) => { const r = o.roles[n] = { held: {}, flags: {} }; KINDS.forEach(k => { r.held[k] = pg(HELD(k, id)).sort(); });
    FLAGS.forEach(f => { r.flags[f] = pg('SELECT ' + f + ' FROM ad_role WHERE ad_role_id=' + id)[0]; });
    r.orgs = pg("SELECT CASE WHEN ad_org_id=0 THEN '0' ELSE 'org' END FROM ad_role_orgaccess WHERE ad_role_id=" + id).sort();
    r.users = pg("SELECT CASE WHEN ad_user_id=100 THEN 'SuperUser' WHEN ad_user_id=1000000 THEN 'client user' ELSE 'org user' END || ' @' || CASE WHEN ad_org_id=0 THEN '0' ELSE 'org' END FROM ad_user_roles WHERE ad_role_id=" + id).sort(); });
  // the workflows of the menu's 'F' entries: the twin's dictionary does not hold them (A4 puts them in its own copy)
  o.menuWorkflows = pg("SELECT DISTINCT w.ad_workflow_id, w.value, w.name, w.accesslevel, w.workflowtype, w.isactive FROM ad_menu m JOIN ad_workflow w ON w.ad_workflow_id=m.ad_workflow_id WHERE m.isactive='Y' AND m.action='F' ORDER BY 1").map(l => l.split('|'));
  fs.writeFileSync(FIX, J(o) + '\n'); say('§GA-RECORD ' + path.relative(ROOT, FIX));
}

(async function main() {
  if (process.env.GA_RECORD) record();
  const K = require(path.join(ERP, 'ws_kernel.js')), k = await K.load(), db = k.db, G = require(path.join(ERP, 'genesis.js')), O = require(path.join(ERP, 'ad_role_access_overlay.js')), S = require(path.join(ERP, 'idmp_session.js'));
  global.window.AdAccess = require(path.join(ERP, 'ad_access.js'));
  const q = sql => k.q(sql, []), keys = sql => q(sql).map(r => String(r.k)).sort();
  // the page's own install (idempiere.html installGenesis): birth, re-band, merge with the save defaults, then the roles' afterSave
  const shim = G.b3(db);
  function birth(name) {
    const born = G.birthTenant({ clientName: name, currencyId: 100, currencyIso: 'USD', currencyPrecision: 2, adminUser: 'accessAdmin', dateAcct: '2026-12-25', countryId: 100 });
    const rb = G.rebandGenesis(born, { clientId: G.nextClientId(shim) });
    G.mergeGenesisInto(rb.groups, shim, { now: '2026-12-25 09:00:00', user: 100, initialDefaults: k.ML.initialDefaultsOf });
    O.rolesCreated(db, rb.refs.clientId, rb.refs.orgId);
    return { R: rb.refs, roles: q('SELECT * FROM ad_role WHERE ad_client_id=' + rb.refs.clientId + ' ORDER BY ad_role_id').map(r => Object.assign(r, { short: r.name.replace(name + ' ', '') })) };
  }
  const { R, roles } = birth('Access Co'), CID = R.clientId;
  const page = fs.readFileSync(path.join(ERP, 'idempiere.html'), 'utf8'), wired = /mergeGenesisInto\([\s\S]{0,600}AdRoleAccessOverlay\.rolesCreated\(db, newId, rb\.refs\.orgId\)/.test(page);
  const cut = (kind, role) => db.run('DELETE FROM ad_' + kind + '_access WHERE rowid=(SELECT min(rowid) FROM ad_' + kind + '_access WHERE ad_role_id=' + role + ')');
  if (BREAK === 'A1') { cut('workflow', roles[0].ad_role_id); db.run("INSERT INTO ad_process_access (ad_process_id, ad_role_id, ad_client_id, ad_org_id, isactive) SELECT ad_process_id," + roles[1].ad_role_id + ',' + CID + ",0,'Y' FROM ad_process WHERE isactive='Y' AND accesslevel='4' LIMIT 1"); }
  if (BREAK === 'A2') cut('window', roles[1].ad_role_id);

  // ── A1 ──
  let n = 0, x = 0, beyond = 0, equal = 0, dup = 0, judged = 0; const bad = [];
  roles.forEach(r => { const line = KINDS.map(kind => { const want = keys(RULE(kind, r.userlevel, CID)), have = keys(HELD(kind, r.ad_role_id)), lack = minus(want, have).length, more = minus(have, want).length;
    n += want.length; x += want.length - lack; beyond += more; dup += have.length - new Set(have).size; if (want.length) judged++; if (!lack && !more && have.length === want.length) equal++; else bad.push(r.short + ' ' + kind + ' lack=' + lack + ' beyond=' + more);
    return kind + '=' + have.length + '/' + want.length; });
    say('§GA-KIND role=' + r.ad_role_id + ' ' + r.short + ' level=' + J(r.userlevel) + ' ' + line.join(' ')); });
  const N = 2 * KINDS.length;
  ok('A1', 'every role of a client made by genesis holds exactly the rows the level rule admits', judged === 0 ? null : roles.length === 2 && judged === N && equal === N && dup === 0 && wired,
    equal + ' of ' + N + ' (role, kind) equal, ' + x + ' of ' + n + ' rows, beyond=' + beyond + ' duplicates=' + dup + ' pageWired=' + wired + (bad.length ? ' bad=' + bad.join(' ; ') : ''));

  // ── A2 ──
  const L = fs.existsSync(FIX) ? JSON.parse(fs.readFileSync(FIX, 'utf8')) : null;
  if (!L || !roles.length) ok('A2', 'against the pilot', null, 'no fixture or no role');
  else { let same = 0, unexcused = 0, shared = 0, cells = 0, cellsOk = 0; const diff = [], only = {};
    roles.forEach(r => { const P = L.roles[r.short], line = [];
      KINDS.forEach(kind => { const have = keys(HELD(kind, r.ad_role_id)), leg = P.held[kind], mine = keys(DICT(kind, CID)), theirs = L.dict[kind];
        const legacyOnly = minus(leg, have), twinOnly = minus(have, leg), notHere = legacyOnly.filter(i => mine.indexOf(i) < 0), notThere = twinOnly.filter(i => theirs.indexOf(i) < 0), u = legacyOnly.length - notHere.length + twinOnly.length - notThere.length;
        only[kind] = only[kind] || { pilotOnly: new Set(), twinOnly: new Set() }; notHere.forEach(i => only[kind].pilotOnly.add(i)); notThere.forEach(i => only[kind].twinOnly.add(i));
        shared += have.length - twinOnly.length; unexcused += u; if (!u) same++; else diff.push(r.short + ' ' + kind + ' pilot has, twin not ' + J(minus(legacyOnly, notHere).slice(0, 5)) + ' twin has, pilot not ' + J(minus(twinOnly, notThere).slice(0, 5)));
        line.push(kind + ' twin=' + have.length + ' pilot=' + leg.length + ' unshared=' + notHere.length + '/' + notThere.length); });
      say('§GA-PILOT ' + r.short + ' ' + line.join(' · '));
      const org = i => Number(i) === 0 ? '0' : Number(i) === R.orgId ? 'org' : '?' + i;
      const orgs = q('SELECT ad_org_id AS o FROM ad_role_orgaccess WHERE ad_role_id=' + r.ad_role_id).map(o => org(o.o)).sort(), users = q('SELECT ad_user_id AS u, ad_org_id AS o FROM ad_user_roles WHERE ad_role_id=' + r.ad_role_id).map(u => (u.u === 100 ? 'SuperUser' : u.u === R.userId ? 'client user' : '?') + ' @' + org(u.o)).sort();
      FLAGS.forEach(f => { cells++; if (String(r[f] == null ? '' : r[f]) === String(P.flags[f] || '')) cellsOk++; else diff.push(r.short + '.' + f + ' twin=' + J(r[f]) + ' pilot=' + J(P.flags[f])); });
      cells++; if (J(orgs) === J(P.orgs)) cellsOk++; else diff.push(r.short + ' org access twin=' + J(orgs) + ' pilot=' + J(P.orgs));
      const wantUsers = P.users.filter(u => !/^org user/.test(u)); cells++; if (J(users) === J(wantUsers)) cellsOk++; else diff.push(r.short + ' users twin=' + J(users) + ' pilot=' + J(wantUsers));
      if (wantUsers.length !== P.users.length) say('§GA-OPEN ' + r.short + ' legacy also gives it to the org user, a second user genesis does not make'); });
    KINDS.forEach(kind => { const o = only[kind], name = s => { const a = Array.from(s); return a.length + (a.length ? ' ' + J(kind === 'document_action' ? Array.from(new Set(a.map(i => i.split('/')[0]))) : a) : ''); }; if (o.pilotOnly.size || o.twinOnly.size) say('§GA-UNSHARED ' + kind + ' not in the twin\'s dictionary: ' + name(o.pilotOnly) + ' · not in the pilot\'s: ' + name(o.twinOnly)); });
    ok('A2', 'the same rows as the roles legacy\'s Initial Client Setup made on the pilot, dictionary records one side lacks aside', shared ? same === N && unexcused === 0 && cellsOk === cells : null,
      same + ' of ' + N + ' (role, kind) equal, shared rows=' + shared + ' unexplained=' + unexcused + ', role cells ' + cellsOk + ' of ' + cells + (diff.length ? ' diff=' + diff.slice(0, 8).join(' ; ') : '')); }

  // ── A3 ──
  let files = 0; const hits = [], word = 'grantFull' + 'Access';
  (function walk(d) { fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p); return; }
    if (!/\.(js|mjs|html|json|sh|py|sql|md)$/.test(e.name) || p === __filename) return; files++; if (fs.readFileSync(p, 'utf8').indexOf(word) >= 0) hits.push(path.relative(ROOT, p)); }); }).call(null, ERP);
  (function walk(d) { fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p); return; } if (!/\.(js|mjs|json|sh|py)$/.test(e.name)) return; files++; if (fs.readFileSync(p, 'utf8').indexOf(word) >= 0) hits.push(path.relative(ROOT, p)); }); }).call(null, path.join(ROOT, 'scripts'));
  if (BREAK === 'A3') hits.push('(planted)');
  ok('A3', word + ' is gone from erp/ and scripts/', files > 100 ? hits.length === 0 && G[word] === undefined : null, hits.length + ' references in ' + files + ' files ' + J(hits));

  // ── A4: the menu's own gate (idmp_session.js accessibleLeaves + scopeMenu) ──
  // every 'F' menu entry points to a workflow the twin's dictionary does not hold; the pilot's rows go into this copy, then a second client is born
  const absent = (L && L.menuWorkflows || []).filter(w => !q('SELECT 1 AS x FROM ad_workflow WHERE ad_workflow_id=' + w[0]).length);
  absent.forEach(w => db.run("INSERT INTO ad_workflow (ad_workflow_id, value, name, accesslevel, workflowtype, isactive, ad_client_id, ad_org_id) VALUES (?,?,?,?,?,?,0,0)", w));
  say('§GA-OPEN workflows of the menu that the shipped dictionary does not hold, put into this copy from the pilot for A4: ' + absent.length + ' ' + J(absent.map(w => Number(w[0]))));
  const two = birth('Access Two').roles;
  if (BREAK === 'A4') two.forEach(r => ['workflow', 'infowindow'].forEach(t => db.run('DELETE FROM ad_' + t + '_access WHERE ad_role_id=' + r.ad_role_id)));
  const leaves = q("SELECT m.ad_menu_id AS id, m.name, m.action, m.ad_workflow_id AS wf, m.ad_infowindow_id AS iw, coalesce(w.accesslevel, t.accesslevel) AS lv FROM ad_menu m LEFT JOIN ad_workflow w ON w.ad_workflow_id=m.ad_workflow_id LEFT JOIN ad_infowindow i ON i.ad_infowindow_id=m.ad_infowindow_id LEFT JOIN ad_table t ON t.ad_table_id=i.ad_table_id WHERE m.isactive='Y' AND ((m.action='F' AND m.ad_workflow_id>0) OR (m.action='I' AND m.ad_infowindow_id>0))");
  const nodes = leaves.map(m => ({ name: m.name, action: m.action, workflowId: m.wf, infoWindowId: m.iw })), shown = sets => S.scopeMenu(nodes, {}, null, null, sets).tree.map(t => t.name).sort();
  [['F', 'workflow'], ['I', 'info window']].forEach(([act, label]) => { const mine = leaves.filter(m => m.action === act), names = new Set(mine.map(m => m.name)); let right = 0, some = 0, judgedGate = 0; const txt = [];
    two.forEach(r => { const sets = S.accessibleLeaves(db, r.ad_role_id), got = shown(sets).filter(x => names.has(x)), admit = mine.filter(m => m.lv != null && LEVEL[r.userlevel].indexOf(m.lv) >= 0).map(m => m.name).sort();
      if (sets.workflow && sets.info) judgedGate++; if (J(got) === J(admit)) right++; if (got.length) some++; txt.push(r.short + ' ' + got.length + ' of ' + mine.length + ' (rule ' + admit.length + ')'); });
    const none = shown({ workflow: {}, info: {}, task: null }).length;   // a role without a row of these kinds, as genesis left it
    ok('A4', 'both roles open exactly the ' + label + '-bound menu entries their level admits (without the rows: ' + none + ')', mine.length && judgedGate === 2 ? right === 2 && some === 2 && none === 0 : null, txt.join(' · ')); });

  // ── A5: the role page of a first sign-in (no stored preference = the first of the list, RolePanel.java:679-727) ──
  const LO = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'legacy_signin_org.json'), 'utf8')).users, a5 = []; let a5ok = 0, a5n = 0;
  if (BREAK === 'A5') db.run('DELETE FROM ad_role_orgaccess WHERE ad_org_id=0 AND ad_role_id=' + roles[0].ad_role_id);
  roles.forEach(r => { const u = Object.keys(LO).filter(x => x.slice(-r.short.length) === r.short)[0], leg = u && LO[u].filter(c => c.row === 'Org')[0]; if (!leg || !leg.items.length) return; a5n++;
    const name = x => x === '*' ? '*' : 'org', want = { items: leg.items.map(name), on: name(leg.value) }, list = S.loginOrgs(db, r.ad_role_id, R.userId), got = { items: list.map(o => o.id === R.orgId ? 'org' : o.name), on: list.length ? (list[0].id === R.orgId ? 'org' : list[0].name) : null };
    if (J(got) === J(want)) a5ok++; a5.push(r.short + ' ' + J(got) + (J(got) === J(want) ? '' : ' legacy ' + J(want))); });
  const firstOfList = /syncOrg = function \(\) \{ fill\(sel\.org, SES\.loginOrgs\(/.test(page) && !q("SELECT 1 AS x FROM ad_preference WHERE attribute='Organization' AND ad_user_id=" + R.userId).length;
  ok('A5', 'the first sign-in of a new client\'s roles offers the organisations legacy offers, in its order, and stands on the same one', a5n ? a5n === 2 && a5ok === 2 && firstOfList : null, a5ok + ' of ' + a5n + ' · ' + a5.join(' · ') + ' pageTakesFirst=' + firstOfList);

  say('§GA_VERDICT ' + (fail ? 'FAIL' : inc ? 'INCONCLUSIVE' : 'PASS') + ' pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + (BREAK ? ' break=' + BREAK : ''));
  process.exit(fail ? 1 : inc ? 3 : 0);
})().catch(e => { say('§GA_VERDICT FAIL threw ' + (e && e.stack || e)); process.exit(1); });
