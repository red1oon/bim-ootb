#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: GPL-2.0-only
// ⚠ DO NOT REMOVE — W-LIBERO-MRP (spec prompts/mfg/LIBERO_MRP_SPEC.md). READ THE LOG after every run: verdict = §LMRP-VERDICT; the exit code alone is not evidence.
// THE ISSUES it proves/disproves (one claim each, numbered as the spec):
//   L1 a BOM line saved in the twin sets its component's M_Product.LowLevel = parent LowLevel + 1 (MPPProductBOMLine.afterSave :251-258) — MRP walks levels by it; without it
//      every BOM built in the twin (all of Civil Works) plans its components in the parent's level, before the parent's planned MO made their demand.
//   L1b the same save resets the parent's IsVerified when the BOM is the parent's default (:260-292) — legacy's other afterSave duty, ported with it.
//   L1c a lower existing LowLevel is never lowered (:254 "if lowlevel > product.getLowLevel()").
// Fixture (labelled): GardenWorld seed; Mulch (LowLevel 0 in the seed) added as a line of BOM 50006 (Fertilizer 50008, LowLevel 1, IsVerified Y); then the same component added
//   to BOM 50005 (Fertilizer#70, LowLevel 0) - its level must stay 2.
// Breaks (MUST exit 1): LMRP_BREAK=nolevel (the afterSave hook switched off -> L1/L1b red).
'use strict';
const fs = require('fs'), path = require('path');
if (!global.window) global.window = {}; if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
const ERP = path.join(__dirname, '..'), BREAK = process.env.LMRP_BREAK || '';
const SQLJS = process.env.SQLJS_DIR || path.join(ERP, '..', 'tests', 'node_modules', 'sql.js');
const _log = console.log, KLOG = []; console.log = function () { KLOG.push(Array.prototype.join.call(arguments, ' ')); };
let judged = 0, fails = 0;
function check(n, ok, info) { judged++; if (!ok) fails++; _log('  §LMRP ' + n + ' ' + (ok ? 'PASS' : 'FAIL') + ' ' + JSON.stringify(info)); }
(async function main() {
  const CANDS = [SQLJS, path.join(ERP, '..', 'node_modules', 'sql.js'), path.join(process.env.HOME || '', 'bim-ootb', 'node_modules', 'sql.js')];   // a worktree has no node_modules: the main checkout's, as witness_libero_mto.js
  const initSqlJs = require(CANDS.find((c) => fs.existsSync(c)) || 'sql.js');
  const SQL = await initSqlJs();
  const db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ERP, 'ad_seed.db'))));
  ['ad_seed.db.sql', 'mfg.sql'].forEach((pf) => fs.readFileSync(path.join(ERP, 'patches', pf), 'utf8').split(/;\s*\n/).forEach((st) => { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (st) try { db.run(st); } catch (e) { /* as the builder */ } }));
  const K = require(path.join(ERP, 'ws_kernel.js')), k = K.build(db), ML = k.ML;
  if (BREAK === 'nolevel') ML.registerModel('pp_product_bomline', { afterSave: () => null });
  _log('§LMRP-LOAD seed + patches, break=' + (BREAK || 'none'));
  const S = { clientId: 11, orgId: 50001, userId: 100, roleId: 102, warehouseId: 50002, actor: 'witness:libero-mrp' };
  function inTrx(fn) {
    const e = k.env(S); e.date = '2026-12-19 00:00:00'; e.now = '2026-12-19 09:00:00';
    const trx = new ML.Trx(k.q, e); let r;
    try { r = fn(trx) || { ok: true }; } catch (ex) { r = { ok: false, error: ex && ex.message }; }
    const ops = r.ok !== false ? trx.groupOps() : []; if (ops.length) k.commit(S, ops, { ws: 'libero-mrp' });
    (trx.log || []).filter((l) => /§BOMLINE/.test(l)).forEach((l) => _log('  ' + l));
    return r;
  }
  const one = (sql, p) => k.q(sql, p || [])[0] || null;
  const prod = (id) => one('SELECT m_product_id, value, lowlevel, isverified FROM m_product WHERE m_product_id=?', [id]);
  const mulch = one("SELECT m_product_id FROM m_product WHERE ad_client_id=11 AND value='Mulch'").m_product_id;
  const before = { mulch: prod(mulch), fert: prod(50008), fert70: prod(50007) };
  _log('§LMRP-FIXTURE Mulch=' + mulch + ' lowlevel=' + before.mulch.lowlevel + ' | Fertilizer 50008 lowlevel=' + before.fert.lowlevel + ' verified=' + before.fert.isverified + ' | Fertilizer#70 lowlevel=' + before.fert70.lowlevel);
  const addLine = (bomId) => inTrx((trx) => { const r = ML.save(trx, 'pp_product_bomline', null, ML.newPO(trx, 'pp_product_bomline', { pp_product_bom_id: bomId, m_product_id: mulch, qtybom: 1, isqtypercentage: 'N', componenttype: 'CO', c_uom_id: one('SELECT c_uom_id FROM m_product WHERE m_product_id=?', [mulch]).c_uom_id, validfrom: '2007-09-22 00:00:00', ad_org_id: 0 })); return r.ok ? { ok: true, row: r.row } : { ok: false, error: r.error }; });
  const r1 = addLine(50006);
  const a1 = { mulch: prod(mulch), fert: prod(50008) }, line1 = one('SELECT line FROM pp_product_bomline WHERE pp_product_bom_id=50006 AND m_product_id=?', [mulch]), maxOther = one('SELECT MAX(line) AS m FROM pp_product_bomline WHERE pp_product_bom_id=50006 AND m_product_id<>?', [mulch]);
  _log('§LMRP-SAVE BOM 50006 + Mulch ok=' + r1.ok + (r1.error ? ' error=' + r1.error : '') + ' line=' + (line1 && line1.line));
  check('L1 component LowLevel = parent(1)+1', r1.ok && Number(a1.mulch.lowlevel) === 2, { before: before.mulch.lowlevel, after: a1.mulch.lowlevel, parent: before.fert.lowlevel });
  check('L1d Line# = MAX(Line)+10 of the BOM (beforeSave :233-240)', line1 && Number(line1.line) === Number(maxOther.m) + 10, { line: line1 && line1.line, maxOther: maxOther.m });
  check('L1b parent IsVerified reset (default BOM, new line)', before.fert.isverified === 'Y' && a1.fert.isverified === 'N', { before: before.fert.isverified, after: a1.fert.isverified });
  const r2 = addLine(50005), a2 = prod(mulch);
  check('L1c an existing higher LowLevel is kept (parent level 0 -> 1 < 2)', r2.ok && Number(a2.lowlevel) === 2, { after: a2.lowlevel, ok: r2.ok, error: r2.error || null });
  const verdict = judged === 0 ? 'INCONCLUSIVE' : (fails ? 'FAIL' : 'PASS');
  _log('§LMRP-VERDICT ' + verdict + ' judged=' + judged + ' fails=' + fails + ' break=' + (BREAK || 'none'));
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch((e) => { _log('§LMRP-VERDICT INCONCLUSIVE error ' + (e && e.stack || e)); process.exit(2); });
