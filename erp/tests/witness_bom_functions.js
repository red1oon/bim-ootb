#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-BOM-FN (bim-compiler prompts/SQLiteIDEMPIERE.md §G15; CARDINAL RULE: a BOM product's price and quantity are what legacy's functions say). READ THE LOG after every run.
// THE ISSUE it proves or disproves: legacy's bomPriceStd / List / Limit and bomQtyOnHand / OnHandForReservation / Ordered / Reserved read M_Product_BOM, a VIEW over PP_Product_BOM(Line). The started kernel had
//   no such view: the read failed, an unpriced BOM product priced 0 and an unstocked one had 99999 on hand. W-FN-PARITY could not see it (it copies the view's rows in as a table).
// THE ORACLE: the pilot's own functions, called now, for every BOM product. Arm A = the shipped seed's rows; B = the pilot's base rows in the started kernel; C = as B with every BOM product unstocked, verified and
//   unpriced on BOTH sides (a transaction rolled back on the pilot), so that each walks its components. FALSIFIER: the view dropped = arm C must differ. INCONCLUSIVE without the pilot.
// PROVES: erp/ad_views_overlay.js ensure, erp/callouts/sqlfn.js
'use strict';
const cp = require('child_process'), path = require('path'), ERP = path.join(__dirname, '..'), say = (s) => console.log(s);
const PG = (sql) => { const r = cp.spawnSync('docker', ['exec', '-i', 'postgres', 'psql', '-U', 'adempiere', '-d', 'idempiere_pilot', '-qtA', '-v', 'ON_ERROR_STOP=1'], { input: 'set search_path=adempiere;' + sql, encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status !== 0) throw new Error('pilot: ' + String(r.stderr || r.error).slice(0, 200)); return r.stdout.trim(); };
const rowsOf = (sql) => JSON.parse(PG(`select coalesce(jsonb_agg(to_jsonb(row__)),'[]') from (${sql}) row__;`));
const PRICE = ['bompricestd', 'bompricelist', 'bompricelimit'], QTY = ['bomqtyonhand', 'bomqtyonhandforreservation', 'bomqtyordered', 'bomqtyreserved', 'bomqtyavailable'];
const TABLES = ['m_product', 'pp_product_bom', 'pp_product_bomline', 'm_productprice', 'm_storageonhand', 'm_storagereservation', 'm_locator', 'm_locatortype', 'm_warehouse', 'c_uom', 'm_package', 'm_packageline', 'm_inoutline'];
(async function main() {
  try { PG('select 1;'); } catch (e) { say('§BOMFN_VERDICT INCONCLUSIVE the pilot database does not answer'); process.exit(3); }
  if (!process.env.SQLJS) { try { process.env.SQLJS = require.resolve('sql.js'); } catch (e) { process.env.SQLJS = path.join(ERP, 'sqljs', 'sql-wasm.js'); } }
  const k = await require(path.join(ERP, 'ws_kernel.js')).load(); let failed = 0;
  const arm = (id, text, judged, bad, extra) => { const v = !judged ? 'INCONCLUSIVE' : bad.length ? 'FAIL' : 'PASS'; if (v !== 'PASS') failed++; say('§BOMFN arm=' + id + ' ' + v + ' equal=' + (judged - bad.length) + ' of ' + judged + ' ' + text + (extra || '') + (bad.length ? ' differ=' + bad.slice(0, 5).join(' ; ') : '')); return v; };
  const err = (v) => /^ERR /.test(String(v)), same = (a, b) => err(a) || err(b) ? err(a) && err(b) : (a == null || b == null) ? a == null && b == null : Math.abs(Number(a) - Number(b)) < 1e-9;
  const call = (c) => { try { return k.q('SELECT ' + c.sql + ' AS v')[0].v; } catch (e) { return 'ERR ' + e.message; } };
  // legacy's answers for a list of calls, in one statement; pre = what is changed first (rolled back)
  const legacy = (calls, pre) => { return JSON.parse(PG('begin;' + (pre || '') + "create function pg_temp.answer(s text) returns text language plpgsql as $$ declare v numeric; begin execute 'select '||s into v; return v::text; exception when others then return 'ERR '||sqlerrm; end $$;" +
    'select jsonb_agg(pg_temp.answer(s) order by i) from (values ' + calls.map((c, i) => '(' + i + ",'" + c.sql + "')").join(',') + ') t(i,s);rollback;')); };
  const judge = (id, text, calls, pre, quiet) => { const L = legacy(calls, pre), bad = []; let live = 0, refused = 0; calls.forEach((c, i) => { const t = call(c); if (err(L[i])) refused++; else if (L[i] != null && Number(L[i]) !== 0 && Number(L[i]) !== 99999) live++; if (!same(L[i], t)) bad.push(c.sql + ' legacy=' + L[i] + ' ours=' + t); }); if (quiet) return bad; arm(id, text, live ? calls.length : 0, bad, ' (' + live + ' of them neither 0 nor unlimited, ' + refused + ' an error of legacy)'); return bad; };
  const bomRows = (r) => JSON.stringify(r.map((x) => [x.m_product_id, x.m_productbom_id, Number(x.bomqty), x.isactive, x.bomtype, x.line]).sort());

  // K0: the view, product by product
  const P = rowsOf('select distinct m_product_id as p from m_product_bom order by 1').map((r) => r.p), bad0 = [], shared = [];
  const base = (p) => 'select l.pp_product_bomline_id i, l.m_product_id c, l.qtybom q, l.isactive a, l.line n, l.componenttype t, b.isactive ba, b.bomtype bt, b.bomuse bu from pp_product_bom b join pp_product_bomline l on l.pp_product_bom_id=b.pp_product_bom_id where b.m_product_id=' + p + ' order by 1';
  const other = P.filter((p) => { const f = (r) => JSON.stringify(r.map((x) => [x.i, x.c, Number(x.q), x.a, x.n, x.t, x.ba, x.bt, x.bu])); return f(rowsOf(base(p))) !== f(k.q(base(p))); });   // a BOM edited on the pilot since its seed: another input, not judged here (arms B and C judge it)
  P.filter((p) => !other.includes(p)).forEach((p) => { let t = []; try { t = k.q('SELECT * FROM m_product_bom WHERE m_product_id=?', [p]); } catch (e) { bad0.push(p + ' ' + e.message); return; } if (bomRows(rowsOf('select * from m_product_bom where m_product_id=' + p)) === bomRows(t)) shared.push(p); else bad0.push(String(p)); });
  arm('K0', 'BOM products of legacy with the same PP_Product_BOM rows on both sides have the same M_Product_BOM rows in the started kernel (seed)', P.length - other.length, bad0, other.length ? ' not_judged_other_input=' + other.join(',') : '');

  // A: seed rows, prices; a version is judged where the price rows of the BOM products and their components are the same on both sides
  const vers = rowsOf('select distinct m_pricelist_version_id v from m_productprice order by 1').map((r) => r.v), priceSql = (v) => 'select m_product_id p, pricestd s, pricelist l, pricelimit m, isactive a from m_productprice where m_pricelist_version_id=' + v + ' and m_product_id in (select m_product_id from m_product_bom union select m_productbom_id from m_product_bom)';
  const canon = (r) => JSON.stringify(r.map((x) => [x.p, Number(x.s), Number(x.l), Number(x.m), x.a]).sort()), okVers = vers.filter((v) => { const l = rowsOf(priceSql(v)), t = k.q(priceSql(v)); return l.length && canon(l) === canon(t); });
  const priceCalls = (ps, vs) => { const o = []; ps.forEach((p) => vs.forEach((v) => PRICE.forEach((f) => o.push({ sql: `${f}(${p},${v})` })))); return o; };
  if (okVers.length) judge('A', '3 price functions x ' + shared.length + ' BOM products x ' + okVers.length + ' of ' + vers.length + ' price list versions with the same rows on both sides, seed as shipped', priceCalls(shared, okVers));
  else arm('A', 'no price list version has the same rows on both sides', 0, []);

  // B: the pilot's own base rows in the kernel
  const put = (t) => { const cols = k.q('PRAGMA table_info(' + t + ')').map((c) => c.name.toLowerCase()), R = rowsOf('select * from ' + t); if (!cols.length) throw new Error('the kernel has no ' + t); k.db.run('DELETE FROM ' + t); if (!R.length) return 0;
    try { return fill(t, cols, R); } catch (e) { throw new Error(t + ': ' + e.message); } };
  const fill = (t, cols, R) => {
    const cs = Object.keys(R[0]).filter((c) => cols.includes(c)), st = k.db.prepare('INSERT INTO ' + t + ' (' + cs.map((c) => '"' + c + '"').join(',') + ') VALUES (' + cs.map(() => '?').join(',') + ')'); R.forEach((r) => st.run(cs.map((c) => typeof r[c] === 'string' && /^\d{4}-\d\d-\d\dT/.test(r[c]) ? r[c].slice(0, 19).replace('T', ' ') : r[c] === undefined ? null : r[c]))); st.free(); return R.length; };
  say('§BOMFN base rows of the pilot in the kernel: ' + TABLES.map((t) => t + '=' + put(t)).join(' '));
  const wh = rowsOf('select m_warehouse_id w from m_warehouse order by 1').map((r) => r.w), loc = rowsOf('select min(m_locator_id) l from m_locator group by m_warehouse_id order by 1').map((r) => r.l), calls = priceCalls(P, vers);
  P.forEach((p) => QTY.forEach((f) => { wh.forEach((w) => calls.push({ sql: `${f}(${p},${w},null)` })); loc.forEach((l) => calls.push({ sql: `${f}(${p},null,${l})` })); }));
  judge('B', '8 functions x ' + P.length + ' BOM products x ' + vers.length + ' price list versions / ' + wh.length + ' warehouses + ' + loc.length + ' locators, the pilot\'s rows', calls);

  // C: every BOM product walks its components
  const pre = "update m_product set isstocked='N', isverified='Y' where isbom='Y';update m_productprice set pricestd=0,pricelist=0,pricelimit=0 where m_product_id in (select m_product_id from m_product where isbom='Y');";
  k.run(pre.split(';').join(';\n')); judge('C', 'as B, every BOM product unstocked and unpriced on both sides', calls, pre);

  // PKG: the weight of a package from its lines
  const pkg = rowsOf('select m_package_id p, sum(lineweight) w from x_packagelineweight group by 1 order by 1'), badP = []; pkg.forEach((r) => { const t = k.q('SELECT SUM(LineWeight) AS s FROM X_PackageLineWeight plw WHERE plw.M_Package_ID=?', [r.p])[0].s; if (!same(r.w, t)) badP.push(r.p + ' legacy=' + r.w + ' ours=' + t); });
  arm('PKG', 'packages of the pilot have the weight PackageCreate reads', pkg.length, badP);

  k.run('DROP VIEW m_product_bom;\n'); const red = judge('F', '', calls, pre, true).length; say('§BOMFN falsifier="the view m_product_bom dropped" differ=' + red + ' of ' + calls.length + ' ' + (red ? 'RED' : 'NOT RED')); if (!red) failed++;
  say('§BOMFN_VERDICT ' + (failed ? 'FAIL' : 'PASS') + ' W-BOM-FN arms_not_passed=' + failed + ' bom_products=' + P.length + ' functions=8 calls=' + calls.length); process.exit(failed ? 1 : 0);
})().catch((e) => { say('§BOMFN_VERDICT FAIL crash ' + (e.stack || e)); process.exit(2); });
