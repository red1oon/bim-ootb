#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE - W-TENANT-COMPANY (bim-compiler prompts/MIGRATE_INSTALL_TENANT.md §TENANT-COMPANY). READ THE LOG: the §TCO lines and §TCO_VERDICT; the exit code is not evidence. No picture.
// THE ISSUE it proves or disproves: a migrated tenant offers New on a document it cannot complete. Tenant 13 "iDempiere" came with partners, products and orders, and with no warehouse, price, document type,
//   calendar or unit: the Sales Order offered no Warehouse for any of its Organizations.
// CLAIMS, on the real page, signed in to the tenant as its own administrator:
//   M1  for EVERY Organization the Sales Order offers, its Warehouse list is not empty.
//   M2  sales: order, shipment, invoice, payment; purchase: order, receipt, vendor invoice; each Completed, the last five Posted, with a partner and a product of the tenant's OWN orders. The two orders are made in
//       their windows by the user's own controls; the rest by the page's own processes and model (Generate Shipments 118, Generate Invoices 119, the document's action). Number, status and books are read from the tables.
//   M3  every row added for the tenant equals its source row, column by column. This witness reads the source itself (client 11 of `idempiere_test`, SELECT only) and works out the expected value from the source's own
//       foreign keys and dictionary: an id that names a row of the source client is that id + 1300000, any other cell is the source's cell, a UU is the salted one. Container down -> INCONCLUSIVE, never PASS.
//   M3R no reference of the tenant leads to another tenant's row (the seed as it was: 1,929 do).
//   M4  GardenWorld is unchanged: every table's rows of client 11, count and content, with and without the overlay.
//   M5  N = the document windows of the trade cycle in the dictionary (menu windows whose first tab stands on C_Order, M_InOut, C_Invoice, C_Payment or M_Movement): New, the mandatory fields filled from the tenant's
//       own data, Save: accepted.
// RED CONTROL: the same page without patches/tenant_13.sql (the seed as it was): M1 and M3R are measured there, and the contract's redControl is those measured rows. They must fail.
// TC_BREAK=norows (the file is not served) | cell (one cell of one added row changed) | garden (one GardenWorld cell changed): M1 / M3 / M4 must FAIL.
// Run: node devtools/code-facts/code-facts.js run erp/tests/witness_tenant_company.js
// PROVES: erp/ad_tenant_company_overlay.js ensure · erp/patches/tenant_13.sql · erp/patches/build_tenant_company.mjs · erp/boot_overlays.js arrived
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), url = require('url'), { execFileSync } = require('child_process');
const { Witness } = require('../../witness_kit/contract.js'), { goTab } = require('./tab_nav.js'), ROOT = path.join(__dirname, '..', '..'), BREAK = process.env.TC_BREAK || '', J = JSON.stringify;
const CL = 13, SRC = 11, OFF = 1300000, PGDB = process.env.IDEMPIERE_TEST_DB || 'idempiere_test', CONT = process.env.IDEMPIERE_PG_CONTAINER || 'postgres', USER = 'GardenAdmin', DOCS = ['c_order', 'm_inout', 'c_invoice', 'c_payment', 'm_movement'];
const ROWS = [], red = [], say = (t, d) => console.log('§TCO ' + t + ' ' + (typeof d === 'string' ? d : J(d)));
const row = (list, c, item, ok, got) => { list.push({ c, item: String(item), state: ok === null ? 'UNJUDGED' : ok ? 'OK' : 'BAD', got: String(got == null ? '' : got).slice(0, 400) }); };

// ── the source, read here and only read
function source() {
  const pg = (sql) => execFileSync('docker', ['exec', '-i', CONT, 'psql', '-U', 'adempiere', '-d', PGDB, '-tA', '-q'], { input: "SET search_path=adempiere; SET default_transaction_read_only=on;\n" + sql, maxBuffer: 1 << 29, stdio: ['pipe', 'pipe', 'pipe'] }).toString();
  const ref = {};
  pg(`SELECT lower(t.tablename)||' '||lower(c.columnname)||' '||coalesce(CASE WHEN c.ad_reference_id IN (18,30) THEN (SELECT lower(x.tablename) FROM ad_ref_table r JOIN ad_table x ON x.ad_table_id=r.ad_table_id WHERE r.ad_reference_id=c.ad_reference_value_id) END,
       CASE c.ad_reference_id WHEN 25 THEN 'c_validcombination' WHEN 35 THEN 'm_attributesetinstance' WHEN 31 THEN 'm_locator' WHEN 21 THEN 'c_location' ELSE regexp_replace(lower(c.columnname),'_id$','') END)
     FROM ad_column c JOIN ad_table t ON t.ad_table_id=c.ad_table_id WHERE c.ad_reference_id IN (18,19,21,25,30,31,35);
     SELECT con.conrelid::regclass::text||' '||a.attname||' '||con.confrelid::regclass::text FROM pg_constraint con JOIN pg_attribute a ON a.attrelid=con.conrelid AND a.attnum=con.conkey[1] WHERE con.contype='f' AND con.connamespace='adempiere'::regnamespace AND array_length(con.conkey,1)=1;`)
    .trim().split('\n').forEach(l => { const [t, c, x] = l.split(' '); if (c !== 'ad_client_id') (ref[t] = ref[t] || {})[c] = x; });   // the foreign keys come last: they win
  const has = new Set(pg("SELECT t.table_name FROM information_schema.tables t JOIN information_schema.columns c USING (table_schema,table_name) WHERE t.table_schema='adempiere' AND t.table_type='BASE TABLE' AND c.column_name=t.table_name||'_id';").trim().split('\n')), own = {};
  const rows = (tables) => { const out = {}; if (tables.length) pg(tables.map(t => `SELECT '${t} '||coalesce(json_agg(src_row),'[]') FROM ${t} src_row WHERE ad_client_id=${SRC};`).join('\n')).trim().split(/\n(?=[a-z_0-9]+ \[)/).forEach(l => { const i = l.indexOf(' '); out[l.slice(0, i)] = JSON.parse(l.slice(i + 1)); }); return out; };
  const load = (ts) => { const q = ts.filter(t => has.has(t) && !own[t]); if (q.length) pg(q.map(t => `SELECT '${t} '||coalesce(string_agg(${t}_id::text,','),'') FROM ${t} WHERE ad_client_id=${SRC};`).join('\n')).trim().split('\n').forEach(l => { const [t, v] = l.split(' '); own[t] = new Set((v || '').split(',')); }); };
  return { ref, rows, load, owns: (t, v) => !!(own[t] && own[t].has(String(v))) };
}
const norm = v => v == null ? null : v instanceof Uint8Array ? '\\x' + Buffer.from(v).toString('hex') : typeof v === 'string' ? (/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d/.test(v) ? v.replace('T', ' ') : v) : v;
const same = (a, b) => { a = norm(a); b = norm(b); if (a === b) return true; if (a == null || b == null) return false; const x = Number(a), y = Number(b); return String(a).trim() !== '' && String(b).trim() !== '' && isFinite(x) && isFinite(y) ? Math.abs(x - y) <= 1e-12 * Math.max(1, Math.abs(x)) : String(a) === String(b); };

(async () => {
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.sql': 'text/plain' };
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright')), B = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu'] }), errs = [];
  const { saltUUValue } = await import(url.pathToFileURL(path.join(ROOT, 'erp', 'plugins', 'odoo_migrate_form.mjs')).href);
  // the page with the tenant; without = the seed as it was. Signed in as the tenant's own administrator, who is a sales representative of its own: SuperUser is not, and a window that defaults the signed-in user
  //   as Sales Representative refuses that value, in GardenWorld too
  async function open(without) {
    const pg = await (await B.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' })).newPage(), log = []; pg.on('console', m => log.push(m.text())); pg.on('pageerror', e => { if (!/ResizeObserver/.test(e.message)) errs.push(e.message); });
    if (without) await pg.route('**/patches/tenant_13.sql*', r => r.fulfill({ status: 404, body: '' }));
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/erp/idempiere.html?lang=en_US', { waitUntil: 'load' });
    await pg.waitForFunction(() => !!window.__idmpDb && document.querySelector('#idmp-login-clients') && document.querySelector('#idmp-login-clients').children.length > 0, null, { timeout: 180000 });
    log.filter(l => /§TENANT_COMPANY|§BOOT_OVERLAY_ERR|§BOOT_OVERLAYS/.test(l)).forEach(l => say(without ? 'page-without' : 'page', l)); return { pg, log };
  }
  const signIn = async pg => {
    await pg.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('iDempiere'))"); await pg.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('" + USER + "'))"); await pg.waitForSelector('#idmp-login-step2:visible'); await pg.click('#idmp-login-ok');
    await pg.waitForFunction(() => document.querySelector('#idmp-tree') && document.querySelector('#idmp-tree').children.length > 0 && document.getElementById('idmp-login').style.display === 'none', null, { timeout: 60000 }); await pg.waitForTimeout(1500); };
  const base = (pg, sql) => pg.evaluate(s => { const r = window.__idmpDb.exec(s); return r.length ? r[0].values.map(v => { const o = {}; r[0].columns.forEach((c, i) => { o[c.toLowerCase()] = v[i]; }); return o; }) : []; }, sql);
  // the rows as the user has them: the base and this session's committed documents
  const Q = (pg, sql, p) => pg.evaluate(a => new Promise(res => { window.__crud.modelRun({ table: 'c_bpartner', timing: 'PROCESS', fn: trx => { try { res(trx.q(a[0], a[1])); } catch (e) { res({ err: e.message }); } return { ok: true }; } }, () => {}); }), [sql, p || []]);
  const openWindow = async (pg, w) => { await pg.evaluate(x => window.IdmpHost.zoom(x, null, null), w); await pg.waitForTimeout(2200); const k = pg.locator('#idmp-find-ov .fw-ok').first(); if (await k.count()) { await k.click(); await pg.waitForTimeout(1300); } };
  const press = async (pg, b) => { await pg.click('#idmp-toolbar [data-tb="' + b + '"]', { timeout: 10000 }); await pg.waitForTimeout(b === 'new' ? 2000 : 600); };
  const ORG = '#idmp-content [data-row="ad_org_id"] select', opts = (pg, sel) => pg.evaluate(s => { const e = document.querySelector(s); return e ? [...e.options].filter(o => o.value !== '').map(o => [o.value, o.text]) : null; }, sel);
  // M1, on either page
  async function m1(pg, list) {
    await openWindow(pg, 143); await press(pg, 'new'); const orgs = (await opts(pg, ORG) || []).filter(o => Number(o[0]) !== 0), per = {};
    for (const o of orgs) { await pg.selectOption(ORG, o[0]); await pg.waitForTimeout(900); const w = await opts(pg, '#idmp-content [data-row="m_warehouse_id"] select'); per[o[1]] = w ? w.length : -1; row(list, 'M1', o[1], !!w && w.length > 0, (w ? w.length : 'no list') + ' warehouses'); }
    say('M1 warehouses per Organization', per); await press(pg, 'ignore').catch(() => {}); return orgs.length; }
  // M3R: the references by the page's own dictionary of the source (foreign keys), counted in the page's base
  const foreign = async (pg, ref) => { let n = 0; const bad = {}; const tabs = new Set((await base(pg, "SELECT lower(name) AS n FROM sqlite_master WHERE type='table'")).map(r => r.n));
    const jobs = []; Object.keys(ref).filter(t => tabs.has(t)).forEach(t => Object.keys(ref[t]).forEach(c => { const x = ref[t][c]; if (tabs.has(x) && x !== 'ad_client') jobs.push([t, c, x]); }));
    (await pg.evaluate(([js, C]) => js.map(([t, c, x]) => { try { const r = window.__idmpDb.exec(`SELECT count(*), sum(p.ad_client_id NOT IN (0,${C})) FROM ${t} a JOIN ${x} p ON p.${x}_id=a.${c} WHERE a.ad_client_id=${C}` + (/^(c_doctype|ad_document_action_access)$/.test(t) ? ` AND coalesce(a.${t}_uu,'') NOT LIKE 'bimdoc-%'` : '')); return [t, c, r[0].values[0][0], r[0].values[0][1] || 0]; } catch (e) { return [t, c, 0, 0]; } }), [jobs, CL])).forEach(([t, c, k, o]) => { n += k; if (o) bad[t + '.' + c] = o; });
    return { n, bad, out: Object.values(bad).reduce((a, b) => a + b, 0) }; };
  const PLUG = (t, a) => ` AND coalesce(${a}${t}_uu,'') NOT LIKE 'bimdoc-%'`;   // the BIM Document plugin starts with the page and gives every company its own document type and the access to it: its rows, not the tenant's
  const garden = (pg, client) => pg.evaluate(C => { const o = {}; window.__idmpDb.exec("SELECT name FROM sqlite_master WHERE type='table'")[0].values.forEach(([t]) => { try { const r = window.__idmpDb.exec('SELECT * FROM "' + t + '" WHERE ad_client_id=' + C); if (!r.length) return; let h = 5381;
    const s = r[0].values.map(v => JSON.stringify(v)).sort().join('\n'); for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0; o[t.toLowerCase()] = r[0].values.length + ':' + h; } catch (e) { /* no client column */ } }); return o; }, client || SRC);

  let src = null, N5 = 0;
  try { src = source(); } catch (e) { say('source not readable, M3 is not judged', String(e.stderr || e.message).slice(0, 200)); }
  try {
    // ═══ the seed as it was: the red control
    const A = await open(true), gw0 = await garden(A.pg), had = new Set(Object.keys(await garden(A.pg, CL)));   // had: the tables the tenant had rows in before: not "added", M3R judges their references
    await signIn(A.pg); await m1(A.pg, red);
    if (src) { const f = await foreign(A.pg, src.ref); row(red, 'M3R', 'references', f.out === 0, f.out + ' of ' + f.n + ' lead to another tenant'); say('M3R without', { references: f.n, elsewhere: f.out }); }
    await A.pg.context().close();

    // ═══ the company
    const P = await open(BREAK === 'norows'), pg = P.pg;
    if (BREAK === 'cell') await pg.evaluate(() => window.__idmpDb.run("UPDATE m_warehouse SET name='changed' WHERE m_warehouse_id=1300103")); if (BREAK === 'garden') await pg.evaluate(() => window.__idmpDb.run("UPDATE m_warehouse SET name='changed' WHERE m_warehouse_id=103"));
    { const gw1 = await garden(pg), ks = Object.keys(Object.assign({}, gw0, gw1)); ks.forEach(t => row(ROWS, 'M4', t, gw0[t] === gw1[t], (gw0[t] || 'none') + ' / ' + (gw1[t] || 'none'))); say('M4 tables with GardenWorld rows', String(ks.length)); }
    // M3: before the page writes a document
    const tables = (await base(pg, "SELECT lower(name) AS n FROM sqlite_master WHERE type='table' ORDER BY 1")).map(r => r.n), mine = [], twin = {};
    for (const t of tables) { if (had.has(t)) continue; let r; try { r = await base(pg, 'SELECT * FROM "' + t + '" WHERE ad_client_id=' + CL + (/^(c_doctype|ad_document_action_access)$/.test(t) ? PLUG(t, '') : '')); } catch (e) { continue; } if (r.length) { mine.push(t); twin[t] = r; } }
    if (!src) row(ROWS, 'M3', 'source', null, 'the source database is not up'), row(ROWS, 'M3R', 'references', null, 'the source database is not up');
    else {
      if (!mine.length) row(ROWS, 'M3', 'added rows', false, 'the tenant got no row');
      const S = src.rows(mine); if (S.ad_preference) S.ad_preference = S.ad_preference.filter(r => r.ad_user_id == null);   // the company's defaults, not a user's screens
      const named = {}; Object.keys(src.ref).forEach(t => Object.keys(src.ref[t]).forEach(c => { named[c] = named[c] || src.ref[t][c]; }));
      const treeT = { EV: 'c_elementvalue', OO: 'ad_org', PJ: 'c_project', SR: 'c_salesregion', MC: 'c_campaign' }, tree = {}; src.rows(['ad_tree']).ad_tree.forEach(r => { tree[r.ad_tree_id] = treeT[r.treetype]; });
      src.load([...new Set(mine.concat(Object.values(treeT), ...mine.map(t => Object.values(src.ref[t] || {})), (S.ad_preference || []).map(r => named[String(r.attribute).toLowerCase()]).filter(Boolean)))]); let cells = 0, moved = 0, badN = 0, rowsN = 0;
      const to = (t, c, r) => t === 'ad_treenode' && /^(node|parent)_id$/.test(c) ? tree[r.ad_tree_id] : t === 'ad_treenodebp' && /^(node|parent)_id$/.test(c) ? 'c_bpartner' : t === 'ad_treenodepr' && /^(node|parent)_id$/.test(c) ? 'm_product' : c === t + '_id' ? t : t === 'ad_preference' && c === 'value' ? named[String(r.attribute).toLowerCase()] : (src.ref[t] || {})[c];
      const want = (t, c, r) => { const v = r[c]; if (c === 'ad_client_id') return CL; if (c === t + '_uu') return v == null ? null : saltUUValue(CL, v); const x = to(t, c, r); if (v != null && x && src.owns(x, v)) { moved++; return Number(v) + OFF; } return v; };
      for (const t of mine) {
        const cols = S[t] && S[t][0] ? Object.keys(S[t][0]) : [], uu = t + '_uu', have = new Set(Object.keys(twin[t][0])), lost = cols.filter(c => !have.has(c) && S[t].some(r => r[c] != null)), use = cols.filter(c => have.has(c)), bad = [];
        const exp = (S[t] || []).map(r => { const o = {}; use.forEach(c => { o[c] = want(t, c, r); }); return o; }), key = exp.length && exp.every(r => r[uu]) && have.has(uu) ? [uu] : have.has(t + '_id') ? [t + '_id'] : use.filter(c => /_id$/.test(c));
        const k = r => key.map(c => String(norm(r[c]))).join('|'), by = {}; twin[t].forEach(r => { by[k(r)] = r; });
        exp.forEach(e => { const g = by[k(e)]; if (!g) { bad.push('no row ' + k(e)); return; } use.forEach(c => { cells++; if (!same(e[c], g[c])) bad.push(c + ' ' + J(g[c]) + ' source says ' + J(e[c])); }); [...have].filter(c => !cols.includes(c) && g[c] != null && g[c] !== '').forEach(c => bad.push(c + ' is not in the source')); });
        if (twin[t].length !== exp.length) bad.push('rows ' + twin[t].length + ' source ' + exp.length); lost.forEach(c => bad.push('column ' + c + ' is not here'));
        rowsN += twin[t].length; badN += bad.length; row(ROWS, 'M3', t, !bad.length, twin[t].length + ' rows, mismatches=' + bad.length + (bad.length ? ' ' + bad.slice(0, 4).join(' ; ') : '')); }
      say('M3', { tables: mine.length, rows: rowsN, cells, ids_moved: moved, mismatches: badN }); say('M3 rows per table', mine.map(t => t + '=' + twin[t].length).join(' '));
      const f = await foreign(pg, src.ref); row(ROWS, 'M3R', 'references', f.n > 0 && f.out === 0, f.out + ' of ' + f.n + ' lead to another tenant ' + (f.out ? J(f.bad) : '')); say('M3R', { references: f.n, elsewhere: f.out }); }

    await signIn(pg); await m1(pg, ROWS);
    // what the tenant itself trades: the partner, organization, warehouse and a stocked product of its own orders
    const one = async (so) => (await base(pg, `SELECT o.ad_org_id AS org, o.m_warehouse_id AS wh, b.value AS bp, b.c_bpartner_id AS bpid, p.value AS prod, p.m_product_id AS pid FROM c_order o JOIN c_orderline l ON l.c_order_id=o.c_order_id JOIN c_bpartner b ON b.c_bpartner_id=o.c_bpartner_id
      JOIN m_product p ON p.m_product_id=l.m_product_id JOIN m_warehouse w ON w.m_warehouse_id=o.m_warehouse_id WHERE o.ad_client_id=${CL} AND o.issotrx='${so}' AND p.producttype='I' AND p.isstocked='Y' AND b.isactive='Y' AND b.${so === 'Y' ? 'iscustomer' : 'isvendor'}='Y'
      ORDER BY (SELECT coalesce(sum(s.qtyonhand),0) FROM m_storageonhand s JOIN m_locator c ON c.m_locator_id=s.m_locator_id WHERE s.m_product_id=p.m_product_id AND c.m_warehouse_id=o.m_warehouse_id) DESC, o.c_order_id LIMIT 1`))[0];
    const own = { Y: await one('Y'), N: await one('N') }; say('the tenant\'s own', own);
    const dt = async (w) => ((await base(pg, 'SELECT c_doctype_id AS d FROM c_doctype WHERE ad_client_id=' + CL + " AND isactive='Y' AND " + w + ' ORDER BY isdefault DESC, c_doctype_id LIMIT 1'))[0] || {}).d;
    const form = pg2 => pg2.evaluate(() => { const t = window.__crud.calloutTab(), v = window.__crud.formValues() || {}, out = []; document.querySelectorAll('#idmp-content .adf-cell').forEach(c => { const col = c.getAttribute('data-adf-col'), r = c.firstElementChild; if (!col || !r || r.style.display === 'none') return;
      const box = r.querySelector('[data-box-txt]'), e = box || r.querySelector('select[data-col],input[data-col],textarea[data-col]'), f = t && t.getField(col); if (!e) return; const val = v[col] !== undefined ? v[col] : v[col.toLowerCase()];
      out.push({ col: col.toLowerCase(), m: !!(f && f.isMandatory()), v: val == null ? '' : String(val), off: !!e.disabled, kind: box ? 'box' : e.tagName === 'SELECT' ? 'list' : e.type, n: e.tagName === 'SELECT' ? [...e.options].filter(o => o.value !== '').map(o => o.value) : [] }); }); return out; });
    const cell = c => '#idmp-content [data-row="' + c + '"]';
    async function put(c, x, v) { if (x.kind === 'box') { await pg.fill(cell(c) + ' [data-box-txt]', String(v)); await pg.keyboard.press('Tab'); } else if (x.kind === 'list') await pg.selectOption(cell(c) + ' select', String(v)); else { await pg.fill(cell(c) + ' input[data-col]', String(v)); await pg.keyboard.press('Tab'); } await pg.waitForTimeout(700); }
    // fill what is mandatory, empty and open to the user; prefer = the tenant's own value, else the first the field offers; then Save. -> the row it made, or what was missing
    async function saveNew(table, prefer) {
      const before = await Q(pg, `SELECT ${table}_id AS i FROM ${table} WHERE ad_client_id=${CL}`), ids = new Set(before.map(r => String(r.i))), did = {}, missing = [];
      for (const c of Object.keys(prefer)) { const x = (await form(pg)).filter(f => f.col === c)[0]; if (!x || x.off || x.v === String(prefer[c]) || prefer[c] == null) continue; if (x.kind === 'list' && !x.n.includes(String(prefer[c]))) { missing.push(c + ' does not offer ' + prefer[c]); continue; } await put(c, x, prefer[c]); did[c] = prefer[c]; }
      for (let i = 0; i < 12; i++) { const x = (await form(pg)).filter(f => f.m && !f.off && f.v === '' && !(f.col in did))[0]; if (!x) break; did[x.col] = null; if (x.kind === 'list' && x.n.length) { await put(x.col, x, x.n[0]); did[x.col] = x.n[0]; } else missing.push(x.col + (x.kind === 'list' ? ' offers nothing' : ' is empty')); }
      const mark = P.log.length; await press(pg, 'save'); let made = null;
      for (let i = 0; i < 16 && !made; i++) { await pg.waitForTimeout(500); made = (await Q(pg, `SELECT * FROM ${table} WHERE ad_client_id=${CL}`)).filter(r => !ids.has(String(r[table + '_id'])))[0] || null; if (!made && i > 5 && P.log.slice(mark).some(l => /§STATUS-LINE error=Y|§CRUD validate .*REJECT/.test(l))) break; }
      const said = made ? '' : P.log.slice(mark).filter(l => /§STATUS-LINE error=Y|§CRUD validate .*REJECT/.test(l)).pop() || ''; if (!made) await press(pg, 'ignore').catch(() => {}); return { made, missing, did, said: said.slice(0, 300) }; }
    const prefs = async (so, more) => Object.assign({ ad_org_id: own[so] && own[so].org, c_bpartner_id: own[so] && own[so].bp, m_warehouse_id: own[so] && own[so].wh }, more || {});

    // ═══ M5
    const W = await base(pg, `SELECT w.ad_window_id AS w, w.name AS n, lower(b.tablename) AS t, coalesce(t.whereclause,'') AS wc FROM ad_window w JOIN ad_tab t ON t.ad_window_id=w.ad_window_id JOIN ad_table b ON b.ad_table_id=t.ad_table_id WHERE w.isactive='Y' AND w.windowtype='T' AND t.isactive='Y' AND t.isreadonly='N' AND t.isinsertrecord='Y'
      AND lower(b.tablename) IN (${DOCS.map(t => "'" + t + "'").join(',')}) AND t.seqno=(SELECT min(x.seqno) FROM ad_tab x WHERE x.ad_window_id=w.ad_window_id AND x.isactive='Y') AND EXISTS (SELECT 1 FROM ad_menu m WHERE m.ad_window_id=w.ad_window_id AND m.isactive='Y') ORDER BY w.ad_window_id`);
    N5 = W.length; say('M5 windows', W.map(w => w.w + ' ' + w.n).join(' | ')); const orders = {};
    for (const w of W) { const so = w.wc ? (/'N'|'V/.test(w.wc) ? 'N' : 'Y') : 'Y', vendor = so === 'N'; let r;
      try { await openWindow(pg, w.w); await press(pg, 'new'); r = await saveNew(w.t, await prefs(so, w.w === 143 ? { c_doctypetarget_id: await dt("docbasetype='SOO' AND docsubtypeso='SO'") } : {})); } catch (e) { r = { made: null, missing: [String(e.message).split('\n')[0]], did: {}, said: '' }; }
      row(ROWS, 'M5', w.w + ' ' + w.n, !!r.made, r.made ? 'saved ' + (r.made.documentno || '') + ' ' + r.made.docstatus : 'missing=' + J(r.missing) + ' ' + r.said); say('M5 ' + w.w + ' ' + w.n, { vendor, saved: r.made ? r.made.documentno : null, missing: r.missing, filled: r.did, said: r.said });
      // the order windows go on to M2: a line, and the document action
      if (w.t === 'c_order') { orders[so] = { id: r.made && r.made.c_order_id }; if (r.made) { let l = {}, ran = false;
        try { if (await goTab(pg, { table: 'C_OrderLine' })) { await press(pg, 'new'); l = await saveNew('c_orderline', { m_product_id: own[so].prod, qtyentered: 2 }); } await goTab(pg, 0); await pg.waitForTimeout(800); ran = await require('./doc_action.js').run(pg, 'CO'); await pg.waitForTimeout(3500); } catch (e) { l.said = (l.said || '') + ' ' + String(e.message).split('\n')[0]; }
        say('M2 ' + w.n + ' line and action', { line: l.made ? [l.made.qtyentered, l.made.priceactual, l.made.linenetamt] : null, missing: l.missing, said: l.said, action: ran }); } }
      await pg.evaluate(() => Array.from(document.querySelectorAll('#idmp-wintabs .idmp-wintab .x')).forEach(x => x.click())); await pg.waitForTimeout(400); }

    // ═══ M2
    const tx = (label, fn, arg) => pg.evaluate(z => new Promise(res => { const fn = new Function('trx', 'ML', 'AP', 'a', 'return (' + z.src + ')(trx, ML, AP, a);'); let out = null;
      window.__crud.modelRun({ table: 'c_order', timing: 'PROCESS', fn: trx => { try { out = fn(trx, window.ModelLayer, window.AdProcess, z.arg); } catch (e) { out = { ok: false, error: 'threw: ' + e.message }; } return out && out.ok === false ? { ok: false, msg: out.error } : { ok: true }; } },
        m => { if (!out || out.ok === false || !m || !m.ops || !m.ops.length) { res(Object.assign({ ok: false }, out, { ok: false, error: (out && out.error) || 'nothing written' })); return; } window.__crud.applyOpGroup(m.ops, cr => res(Object.assign({}, out, { ok: !!(cr && cr.committed) })), m.observed); }); }), { src: fn.toString(), arg }).then(async r => { await pg.waitForTimeout(2500); say('M2 run ' + label, r); return r; });
    const today = await pg.evaluate(() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); });
    const facts = async (t, id) => { const r = await Q(pg, 'SELECT count(*) AS n, coalesce(sum(amtacctdr),0) AS d, coalesce(sum(amtacctcr),0) AS c FROM fact_acct WHERE ad_client_id=? AND ad_table_id=? AND record_id=?', [CL, t, id]); return r[0] || { n: 0 }; };
    const doc = async (name, table, tid, sql, p, why) => { const d = (await Q(pg, sql, p))[0], f = d && tid ? await facts(tid, d[table + '_id']) : null, ok = !!d && d.docstatus === 'CO' && (!tid || d.posted === 'Y' && f.n > 0 && Math.round(f.d * 100) === Math.round(f.c * 100));
      row(ROWS, 'M2', name, ok, d ? 'DocumentNo ' + d.documentno + ' DocStatus ' + d.docstatus + (tid ? ' Posted ' + d.posted + ' books ' + f.n + ' lines ' + Number(f.d).toFixed(2) + ' = ' + Number(f.c).toFixed(2) : '') + (d.grandtotal != null ? ' total ' + d.grandtotal : '') : 'not made: ' + why); say('M2 ' + name, ROWS[ROWS.length - 1].got); return ok ? d : null; };
    const so = await doc('sales order', 'c_order', 0, 'SELECT * FROM c_order WHERE c_order_id=?', [orders.Y && orders.Y.id || 0], 'the window did not save it');
    let s = so && await tx('Generate Shipments', (trx, ML, AP, a) => { const r = AP.runInTrx(trx, 118, { params: { AD_Client_ID: a.c, AD_Org_ID: a.o, M_Warehouse_ID: a.w, DocAction: 'CO', ConsolidateDocument: 'Y' } }); return { ok: !!(r && r.ok), error: r && !r.ok ? r.msg || r.error : null }; }, { c: CL, o: so.ad_org_id, w: so.m_warehouse_id });
    await doc('shipment', 'm_inout', 319, 'SELECT * FROM m_inout WHERE c_order_id=?', [so ? so.c_order_id : 0], s ? s.error : 'no order');
    s = so && await tx('Generate Invoices', (trx, ML, AP, a) => { const r = AP.runInTrx(trx, 119, { params: { AD_Client_ID: a.c, AD_Org_ID: a.o, DocAction: 'CO', ConsolidateDocument: 'Y', DateInvoiced: a.d } }); return { ok: !!(r && r.ok), error: r && !r.ok ? r.msg || r.error : null }; }, { c: CL, o: so.ad_org_id, d: today });
    const inv = await doc('invoice', 'c_invoice', 318, 'SELECT * FROM c_invoice WHERE c_order_id=?', [so ? so.c_order_id : 0], s ? s.error : 'no order');
    const mk = (trx, ML, AP, a) => { let last = null; for (const [t, f] of a.docs) { const v = {}; Object.keys(f).forEach(k => { v[k] = f[k] === '$' ? last.id : f[k]; }); const r = ML.save(trx, t, null, ML.newPO(trx, t, v)); if (!r.ok) return { ok: false, error: 'save ' + t + ': ' + r.error }; if (!last) last = { t, id: r.row[t + '_id'] }; } return { ok: true }; };
    const act = (trx, ML, AP, a) => { const r = ML.processIt(trx, a.t, a.id, 'CO'); return { ok: !!r.ok, error: r.ok ? null : r.msg || r.status }; };
    const newest = async t => ((await Q(pg, `SELECT ${t}_id AS i FROM ${t} WHERE ad_client_id=? AND docstatus='DR' ORDER BY abs(${t}_id) DESC`, [CL]))[0] || {}).i;
    async function make(t, docs) { const had = new Set((await Q(pg, `SELECT ${t}_id AS i FROM ${t} WHERE ad_client_id=?`, [CL])).map(r => String(r.i))); let r = await tx('save ' + t, mk, { docs }); if (!r.ok) return { id: 0, error: r.error };
      const id = ((await Q(pg, `SELECT ${t}_id AS i FROM ${t} WHERE ad_client_id=?`, [CL])).filter(x => !had.has(String(x.i)))[0] || {}).i; r = await tx('complete ' + t, act, { t, id }); return { id, error: r.error }; }
    const bank = (await base(pg, 'SELECT c_bankaccount_id AS b, c_currency_id AS c FROM c_bankaccount WHERE ad_client_id=' + CL + " AND isactive='Y' ORDER BY isdefault DESC, c_bankaccount_id LIMIT 1"))[0];
    s = inv && bank ? await make('c_payment', [['c_payment', { ad_org_id: inv.ad_org_id, c_doctype_id: await dt("docbasetype='ARR'"), c_bankaccount_id: bank.b, c_bpartner_id: inv.c_bpartner_id, c_invoice_id: inv.c_invoice_id, payamt: inv.grandtotal, isreceipt: 'Y', c_currency_id: inv.c_currency_id, datetrx: today, dateacct: today, docstatus: 'DR', docaction: 'CO' }]]) : { id: 0, error: inv ? 'no C_BankAccount' : 'no invoice' };
    if (await doc('payment', 'c_payment', 335, 'SELECT * FROM c_payment WHERE c_payment_id=?', [s.id], s.error)) { const p = (await Q(pg, 'SELECT ispaid FROM c_invoice WHERE c_invoice_id=?', [inv.c_invoice_id]))[0]; row(ROWS, 'M2', 'the invoice is paid', p.ispaid === 'Y', 'IsPaid ' + p.ispaid); }
    const po = await doc('purchase order', 'c_order', 0, 'SELECT * FROM c_order WHERE c_order_id=?', [orders.N && orders.N.id || 0], 'the window did not save it'), pl = po && (await Q(pg, 'SELECT * FROM c_orderline WHERE c_order_id=?', [po.c_order_id]))[0];
    const loc = po && (await base(pg, 'SELECT m_locator_id AS l FROM m_locator WHERE m_warehouse_id=' + po.m_warehouse_id + " AND isactive='Y' ORDER BY isdefault DESC, m_locator_id LIMIT 1"))[0];
    s = pl && loc ? await make('m_inout', [['m_inout', { ad_org_id: po.ad_org_id, c_order_id: po.c_order_id, c_doctype_id: await dt("docbasetype='MMR' AND issotrx='N'"), issotrx: 'N', movementtype: 'V+', movementdate: today, dateacct: today, dateordered: today, c_bpartner_id: po.c_bpartner_id, c_bpartner_location_id: po.c_bpartner_location_id, m_warehouse_id: po.m_warehouse_id, docstatus: 'DR', docaction: 'CO' }],
      ['m_inoutline', { m_inout_id: '$', ad_org_id: po.ad_org_id, line: 10, c_orderline_id: pl.c_orderline_id, m_product_id: pl.m_product_id, c_uom_id: pl.c_uom_id, qtyentered: pl.qtyentered, movementqty: pl.qtyordered, m_locator_id: loc.l }]]) : { id: 0, error: !po ? 'no order' : !pl ? 'the order has no line' : 'no M_Locator' };
    const rc = await doc('receipt', 'm_inout', 319, 'SELECT * FROM m_inout WHERE m_inout_id=?', [s.id], s.error), rl = rc && (await Q(pg, 'SELECT * FROM m_inoutline WHERE m_inout_id=?', [rc.m_inout_id]))[0];
    const api = await dt("docbasetype='API'");
    s = rl ? await make('c_invoice', [['c_invoice', { ad_org_id: po.ad_org_id, c_order_id: po.c_order_id, c_doctypetarget_id: api, c_doctype_id: api, issotrx: 'N', dateinvoiced: today, dateacct: today, c_bpartner_id: po.c_bpartner_id, c_bpartner_location_id: po.c_bpartner_location_id, m_pricelist_id: po.m_pricelist_id, c_currency_id: po.c_currency_id, c_paymentterm_id: po.c_paymentterm_id, paymentrule: po.paymentrule, docstatus: 'DR', docaction: 'CO' }],
      ['c_invoiceline', { c_invoice_id: '$', ad_org_id: po.ad_org_id, line: 10, c_orderline_id: pl.c_orderline_id, m_inoutline_id: rl.m_inoutline_id, m_product_id: pl.m_product_id, c_uom_id: pl.c_uom_id, qtyentered: pl.qtyentered, qtyinvoiced: pl.qtyordered, priceactual: pl.priceactual, priceentered: pl.priceentered, pricelist: pl.pricelist, c_tax_id: pl.c_tax_id }]]) : { id: 0, error: 'no receipt' };
    await doc('vendor invoice', 'c_invoice', 318, 'SELECT * FROM c_invoice WHERE c_invoice_id=?', [s.id], s.error);
    row(ROWS, 'M2', 'no page errors', errs.length === 0, errs.slice(0, 3).join(' | ') || 'none');
    fs.mkdirSync(path.join(ROOT, 'logs'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'logs', 'witness_tenant_company.page.log'), P.log.join('\n'));
  } catch (e) { say('THREW', String(e.stack || e).slice(0, 900)); row(ROWS, 'RUN', 'the run reached its end', false, String(e.message).split('\n')[0]); }
  await B.close(); srv.close();

  // ═══ the verdict
  const CLAIMS = { M1: 'every Organization of the order offers a Warehouse', M2: 'the trade cycle runs to its end on the tenant\'s own data', M3: 'every added row equals its source row', M3R: 'no reference leads to another tenant', M4: 'GardenWorld is unchanged', M5: 'every document window of the trade cycle takes a New record' };
  ROWS.filter(r => r.state !== 'OK').forEach(r => say(r.state + ' ' + r.c, r.item + ': ' + r.got));
  const of = (l, c) => l.filter(r => r.c === c); Object.keys(CLAIMS).forEach(c => { const l = of(ROWS, c), x = l.filter(r => r.state === 'OK').length; say('CLAIM ' + c + ' ' + (!l.length || l.some(r => r.state === 'UNJUDGED') ? 'INCONCLUSIVE' : x === l.length ? 'PASS' : 'FAIL'), x + ' of ' + l.length + ' ' + CLAIMS[c]); });
  say('M5 X of N', of(ROWS, 'M5').filter(r => r.state === 'OK').length + ' of ' + N5 + ' (N = the active menu windows of the dictionary whose first tab takes records of ' + DOCS.join(', ') + ')');
  say('RED CONTROL, the seed as it was', red.map(r => r.c + ' ' + r.item + ' ' + r.state + ' (' + r.got + ')').join(' ; '));
  const w = Witness('W-TENANT-COMPANY').population(() => ROWS.filter(r => r.state !== 'UNJUDGED')).schema({ type: 'object', required: ['c', 'item', 'state', 'got'], properties: { c: { type: 'string' }, item: { type: 'string' }, state: { enum: ['OK', 'BAD'] }, got: { type: 'string' } } });
  Object.keys(CLAIMS).forEach(c => w.invariant(c + ' ' + CLAIMS[c], rs => { const l = of(rs, c); return !l.length && of(ROWS, c).every(r => r.state === 'UNJUDGED') && of(ROWS, c).length > 0 || l.length > 0 && l.every(r => r.state === 'OK'); }));
  const k = w.invariant('the run reached its end', rs => !of(rs, 'RUN').length).redControl(rs => red.length ? rs.filter(r => r.c !== 'M1' && r.c !== 'M3R').concat(red) : rs).run();   // the measured rows of the seed as it was; none measured = a control that cannot fail, which the contract refuses
  const open0 = Object.keys(CLAIMS).filter(c => !of(ROWS, c).length || of(ROWS, c).some(r => r.state === 'UNJUDGED'));
  console.log('§TCO_VERDICT ' + (k.fail ? 'FAIL' : open0.length ? 'INCONCLUSIVE' : 'PASS') + ' verdict=' + (k.fail ? 'FAIL' : open0.length ? 'INCONCLUSIVE' : 'PASS') + ' pass=' + k.pass + ' fail=' + k.fail + ' judged=' + ROWS.filter(r => r.state !== 'UNJUDGED').length + (open0.length ? ' not_judged=' + open0.join(',') : '') + (BREAK ? ' break=' + BREAK : ''));
  process.exit(k.fail ? 1 : 0);
})().catch(e => { console.log('§TCO_VERDICT FAIL verdict=FAIL threw ' + String(e.stack || e).slice(0, 500)); process.exit(1); });
