#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE: W-COURSE-TENANT (prompts/SPEC_ERP_COURSE_FAULTS.md D and C). READ THE LOG: the §COURSE_TENANT lines; the exit code is not the evidence.
// ISSUE D: a company made by Initial Tenant Setup taxed its sales at 9 percent; legacy makes its tax with 0 (MSetup.java:1252). A company is born, merged, and sells 2 x 1.00: the order must come to 2.00.
// ISSUE C: a new Document Type got no Document Action Access, so a document of that type offered no action (MDocType.afterSave :352-383). A type is saved new as a copy of Material Movement, through the model layer,
//   and its rows are counted against the dictionary: actions of reference 135 x the tenant's roles that are not manual; then the actions a movement of that type offers, then the type's deletion (:385-393).
// PROVES: erp/genesis.js birthTenant, erp/model_master.js docTypeAfterNew, erp/model_master.js docTypeBeforeDelete
// Command: node erp/tests/witness_course_tenant.js      (ERP_DIR=<another erp folder> judges that code: the red run is the code before the mend)
'use strict';
const fs = require('fs'), path = require('path'), ERP = process.env.ERP_DIR || path.join(__dirname, '..'), need = (f) => require(path.join(ERP, f)), say = (s) => process.stdout.write(s + '\n');
let judged = 0, failed = 0;
const check = (key, ok, info) => { judged++; if (!ok) failed++; say('  §COURSE_TENANT-CHECK ' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' ' + JSON.stringify(info)); };
(async () => {
  const log = console.log; console.log = () => {};
  const wasm = fs.readFileSync(path.join(ERP, 'sqljs', 'sql-wasm.wasm')), K = need('ws_kernel.js'); K.shell({ sqljs: () => need('sqljs/sql-wasm.js')({ wasmBinary: wasm }) });
  const k = await K.load(), db = k.db, ML = k.ML, q = (s, p) => k.q(s, p || []); console.log = log;
  // ── D: the new company
  const G = need('genesis.js'), shim = { prepare: (sql) => ({ all: () => q(sql), run: (row) => { const b = {}; Object.keys(row || {}).forEach((x) => { b['@' + x] = row[x] == null ? null : row[x]; }); const s = db.prepare(sql); try { s.bind(b); s.step(); } finally { s.free(); } } }) };
  const born = G.birthTenant({ clientName: 'Course Co', currencyId: 100, currencyIso: 'USD', currencyPrecision: 2, adminUser: 'courseAdmin', dateAcct: '2026-11-09', countryId: 100 });
  const rb = G.rebandGenesis(born, { clientId: G.nextClientId(shim) }), R = rb.refs, C = R.clientId; G.mergeGenesisInto(rb.groups, shim, { now: '2026-11-09 09:00:00', user: 100, initialDefaults: ML.initialDefaultsOf });
  const tax = q('SELECT name, rate, isdefault FROM c_tax WHERE ad_client_id=?', [C]); check('D1 the new company has one tax, Standard, 0 percent', tax.length === 1 && tax[0].name === 'Standard' && Number(tax[0].rate) === 0, tax);
  const SO = q("SELECT c_doctype_id AS d FROM c_doctype WHERE ad_client_id=? AND docbasetype='SOO' AND docsubtypeso='SO'", [C])[0].d, WH = q('SELECT m_warehouse_id AS w FROM m_warehouse WHERE ad_client_id=?', [C])[0].w, day = '2026-11-09 00:00:00';
  const S = { clientId: C, orgId: R.orgId, userId: 100, roleId: R.roleAdminId, actor: 'witness:course', warehouseId: WH };
  const sale = k.inTrx(S, null, (trx) => {
    const o = ML.newPO(trx, 'c_order', { ad_org_id: R.orgId, c_doctypetarget_id: SO, c_doctype_id: SO, c_bpartner_id: R.bpartnerId, c_bpartner_location_id: R.bpLocationId, bill_bpartner_id: R.bpartnerId, bill_location_id: R.bpLocationId, m_pricelist_id: R.priceListId, c_paymentterm_id: R.paymentTermId, c_currency_id: 100, m_warehouse_id: WH, issotrx: 'Y', docstatus: 'DR', docaction: 'CO', dateordered: day, dateacct: day, datepromised: day });
    const a = ML.save(trx, 'c_order', null, o); if (!a.ok) return { ok: false, error: 'order: ' + a.error };
    const b = ML.save(trx, 'c_orderline', null, ML.newPO(trx, 'c_orderline', { c_order_id: a.row.c_order_id, ad_org_id: R.orgId, line: 10, m_product_id: R.productId, c_uom_id: 100, qtyentered: 2, qtyordered: 2, m_warehouse_id: WH, c_currency_id: 100 })); return { ok: b.ok, error: b.error };
  });
  const od = q('SELECT totallines AS t, grandtotal AS g FROM c_order WHERE ad_client_id=?', [C])[0]; check('D2 its first sale of 2 x 1.00 comes to 2.00', sale.ok && !!od && Number(od.t) === 2 && Number(od.g) === 2, { ok: sale.ok, error: sale.error, order: od });
  // ── C: a new document type of GardenWorld, one of its roles made manual for the test
  const GW = { clientId: 11, orgId: 0, userId: 101, roleId: 102, actor: 'witness:course' }, roles = (w) => q('SELECT ad_role_id AS r FROM ad_role WHERE ' + w + ' ORDER BY 1').map((x) => x.r), manual = roles("ad_client_id=11 AND ismanual='N' AND ad_role_id<>102")[0];
  db.run("UPDATE ad_role SET ismanual='Y' WHERE ad_role_id=?", [manual]);
  const acts = q('SELECT COUNT(*) AS n FROM ad_ref_list WHERE ad_reference_id=135')[0].n, auto = roles("ad_client_id=11 AND ismanual='N'"), others = roles('ad_client_id<>11'), src = q('SELECT * FROM c_doctype WHERE c_doctype_id=143')[0];
  const copy = Object.assign({}, src, { name: 'Course move', printname: 'Course move' }); ['c_doctype_id', 'c_doctype_uu', 'created', 'createdby', 'updated', 'updatedby'].forEach((c) => { delete copy[c]; });
  const mk = k.inTrx(GW, null, (trx) => { const s = ML.save(trx, 'c_doctype', null, ML.newPO(trx, 'c_doctype', copy)); return { ok: s.ok, error: s.error }; }), id = mk.ok ? q("SELECT c_doctype_id AS i FROM c_doctype WHERE name='Course move'")[0].i : null;
  const acc = () => q('SELECT ad_role_id AS r, ad_ref_list_id AS a, ad_client_id AS c, ad_org_id AS o, isactive AS y, ad_document_action_access_uu AS u FROM ad_document_action_access WHERE c_doctype_id=?', [id]), A = acc(), of = (l) => A.filter((x) => l.indexOf(x.r) >= 0).length;
  check('C1 every automatic role of the tenant holds every action', mk.ok && acts > 5 && auto.length > 0 && auto.every((r) => of([r]) === acts) && A.every((x) => x.c === 11 && x.o === 0 && x.y === 'Y'), { saved: mk.ok, error: mk.error, actions: acts, roles: auto, rows: A.length, want: acts * auto.length });
  check('C2 a manual role and another tenant\'s role hold none', mk.ok && A.length > 0 && of([manual]) === 0 && of(others) === 0, { manual, rows: A.length, ofManual: of([manual]), ofOthers: of(others) });
  check('C3 each row has its own UUID', A.length > 0 && new Set(A.map((x) => x.u)).size === A.length && A.every((x) => x.u), { rows: A.length, uuids: new Set(A.map((x) => x.u)).size });
  const DA = need('doc_actions.js'), b3 = { prepare: (s) => ({ get: (...p) => q(s, p)[0], all: (...p) => q(s, p) }) }, offer = (dt) => DA.legal(b3, 323, { docstatus: 'DR', c_doctype_id: dt, dateacct: null, ad_client_id: 11, ad_org_id: 11 }, { roleId: 102, clientId: 11 }).offered;
  const want = offer(143), got = offer(id); check('C4 a movement of the new type offers the actions of Material Movement', want.length > 0 && String(got) === String(want), { want, got });
  const rm = mk.ok ? k.inTrx(GW, null, (trx) => { const r = ML.remove(trx, 'c_doctype', trx.get('c_doctype', id)); return { ok: r.ok !== false, error: r.error }; }) : { ok: false };
  check('C5 deleting the type takes its rows away, and no other type\'s', A.length > 0 && rm.ok && acc().length === 0 && offer(143).length === want.length && !q('SELECT 1 AS x FROM c_doctype WHERE c_doctype_id=?', [id]).length, { deleted: rm.ok, error: rm.error, left: acc().length });
  say('§COURSE_TENANT verdict=' + (!judged ? 'INCONCLUSIVE' : failed ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + failed); process.exit(failed ? 1 : 0);
})().catch((e) => { say('§COURSE_TENANT verdict=INCONCLUSIVE crash ' + (e.stack || e)); process.exit(2); });
