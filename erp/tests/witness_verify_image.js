#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-VERIFY-IMAGE. Spec: bim-compiler prompts/KERNEL_TIMEBOMB_AUDIT_2026-07-03.md §T0-FIX SPEC. READ THE LOG after every run: the verdict is the last §W-VERIFY-IMAGE line.
// THE ISSUE it proves/disproves: "ERP verify() cannot fail" — it used to replay the log twice and compare the two rebuilds with each other (always equal), so a projection
//   row changed OUTSIDE the log still read chainOk=true. Now it folds the log once and compares with the LIVE projection (imageOk) and names the first differing table.
//   Arms: CLEAN (real c_order/c_orderline rows through the log) · MUTANT (UPDATE outside the log; the RED CONTROL is the OLD two-replay verify, which MUST still say true) ·
//   UNDO (undone ops, projection re-folded -> no false alarm) · VACUOUS (empty -> INCONCLUSIVE, never PASS) · CHAIN (verifyAsync = imageOk AND the kernel_ops chain walk) ·
//   REAL (the PP_Order seed path the mfg witnesses use; a divergence there is a FINDING, reported, never weakened).
// Run: node erp/tests/witness_verify_image.js 2>&1 | tee /tmp/witness_verify_image.log
'use strict';
var fs = require('fs'), path = require('path');
if (!global.window) global.window = global;
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
var ERP = path.join(__dirname, '..');
var initSqlJs; try { initSqlJs = require('sql.js'); } catch (e) { initSqlJs = require('/home/red1/bim-ootb/node_modules/sql.js'); }
require(path.join(ERP, 'kernel_ops.js'));
var K = require(path.join(ERP, 'erp_kernel.js')), Seam = require(path.join(ERP, 'erp_seam.js')), S = require(path.join(ERP, 'mfg_snapshot.js')), KO = global.window.KernelOps;
S.register(K);
var checks = 0, fails = 0, inconclusive = 0, redDetected = false, findings = [];
var _log = console.log; function mute() { console.log = function () {}; } function unmute() { console.log = _log; }
function check(arm, name, ok, detail) { checks++; if (!ok) fails++; _log('  §W-VERIFY-IMAGE ' + arm + ' ' + (ok ? 'PASS' : 'FAIL') + ' ' + name + (detail ? ' — ' + detail : '')); return ok; }
// the judge: vacuous population -> INCONCLUSIVE (PRIMAL LAW 4), never PASS
function judge(r) { return r.vacuous ? 'INCONCLUSIVE' : (r.imageOk ? 'PASS' : 'FAIL'); }

// THE OLD verify, verbatim from erp_seam.js @ c61a84665 (the red control): two replays of the same log compared with each other.
function oldVerify(projDb, newDb) { var fa = newDb(), ra = K.replay(projDb, fa), fb = newDb(), rb = K.replay(projDb, fb); return { chainOk: ra.hash === rb.hash, len: ra.ops, tip: ra.hash }; }

(async function () {
  var SQL = await initSqlJs();
  var seed = new SQL.Database(fs.readFileSync(path.join(ERP, 'ad_seed.db')));
  function rows(db, sql, p) { var s = db.prepare(sql), r = []; try { if (p) s.bind(p); while (s.step()) { var o = s.getAsObject(), k = {}; Object.keys(o).forEach(function (x) { k[x.toLowerCase()] = o[x]; }); r.push(k); } } finally { s.free(); } return r; }
  var newDb = function () { return new SQL.Database(); };
  var WFMC = { transitions: [['DR', 'CO', 'CO']] };
  var q = function (db) { return function (sql, p) { return K.query(db, sql, p); }; };
  function mkSeam(db, withChain) { return Seam.makeSeam({ projDb: db, adQ: function () { return []; }, wfmc: WFMC, newDb: newDb, chainVerify: withChain ? function (d) { return KO.verifyChain(d); } : undefined }); }

  // ── a real projection through the log: real c_order + c_orderline rows from the shipped seed (ad_seed.db), each order = CREATE_DOCUMENT + lines + SET_STATUS ──
  var ORD = rows(seed, 'SELECT * FROM c_order ORDER BY c_order_id LIMIT 3');
  function load(n) {
    var db = newDb(); mute(); K.initProjection(db);
    ORD.slice(0, n).forEach(function (o, i) {
      var lines = rows(seed, 'SELECT * FROM c_orderline WHERE c_order_id=? ORDER BY line LIMIT 4', [o.c_order_id]), docUuid = 'DOC:C_Order@from' + o.c_order_id;
      K.register('C_Order', 'CO' + i, function () {
        var ops = [{ op_type: 'CREATE_DOCUMENT', table: 'C_Order', source_id: o.c_order_id, doc_status: 'DR', documentno: o.documentno, grandtotal: o.grandtotal }];
        lines.forEach(function (l) { ops.push({ op_type: 'CREATE_LINE', table: 'C_OrderLine', source_line_id: l.c_orderline_id, line_no: l.line, linenetamt: l.linenetamt }); });
        ops.push({ op_type: 'SET_STATUS', table: 'C_Order', id: o.c_order_id, doc_status: 'CO', uuid: docUuid });
        return ops;
      });
      var r = K.dispatch(db, { wfmc: { transitions: [['DR', 'CO' + i, 'CO']] }, guards: [], query: q(db), actor: 'user:witness', baseTs: 1000 + i * 100 }, { docType: 'C_Order', action: 'CO' + i, status: 'DR' });
      if (!r.ok) throw new Error('fixture dispatch failed: ' + r.stage + ' ' + r.reason);
    });
    unmute(); return db;
  }
  // refold(db): rebuild db's projection tables from its own log (what a host does after undo) - replay into a scratch DB, copy the rows over.
  function refold(db) {
    var f = newDb(); mute(); K.replay(db, f); unmute();
    K.PROJECTION_TABLES.forEach(function (t) {
      db.run('DELETE FROM ' + t);
      K.query(f, 'SELECT * FROM ' + t).forEach(function (row) { var cols = Object.keys(row); db.run('INSERT INTO ' + t + ' (' + cols.join(',') + ') VALUES (' + cols.map(function () { return '?'; }).join(',') + ')', cols.map(function (k) { return row[k]; })); });
    });
    if (f.close) f.close();
  }
  function count(db, t) { return K.query(db, 'SELECT COUNT(*) AS c FROM ' + t)[0].c; }

  _log('═══ W-VERIFY-IMAGE — verify() compares the log-fold with the LIVE projection, and can fail ═══');

  // 1. CLEAN
  var live = load(3), seam = mkSeam(live); var c = seam.verify();
  _log('§W-VERIFY-IMAGE CLEAN docs=' + count(live, 'documents') + ' lines=' + count(live, 'document_lines') + ' ops=' + c.len + ' imageOk=' + c.imageOk + ' chainOk=' + c.chainOk + ' live=' + c.liveHash + ' replay=' + c.replayHash);
  if (c.vacuous || !count(live, 'documents')) { inconclusive++; _log('  §W-VERIFY-IMAGE CLEAN INCONCLUSIVE — empty population'); }
  check('CLEAN', 'real seed orders through the log: imageOk and chainOk true, population non-empty', c.imageOk === true && c.chainOk === true && judge(c) === 'PASS' && count(live, 'documents') === 3 && count(live, 'document_lines') > 3, 'documents=' + count(live, 'documents'));
  check('CLEAN', 'result carries len/tip/liveHash/replayHash and no firstDiff', c.len > 0 && c.tip === c.replayHash && c.liveHash === c.replayHash && c.firstDiff === null);

  // 2. MUTANT — one projection row changed DIRECTLY in projDb (outside the log)
  var tgt = K.query(live, 'SELECT id FROM documents ORDER BY id LIMIT 1')[0].id;
  live.run("UPDATE documents SET doc_status='XX' WHERE id=?", [tgt]);
  var m = seam.verify();
  var old = oldVerify(live, newDb);
  _log('§W-VERIFY-IMAGE MUTANT new: imageOk=' + m.imageOk + ' chainOk=' + m.chainOk + ' firstDiff=' + JSON.stringify(m.firstDiff) + ' | RED CONTROL old two-replay verify on the SAME tampered DB: chainOk=' + old.chainOk);
  check('MUTANT', 'new verify catches the out-of-log UPDATE: imageOk=false, chainOk=false, judge=FAIL', m.imageOk === false && m.chainOk === false && judge(m) === 'FAIL');
  check('MUTANT', 'it names the table that differs (documents) with row counts on both sides', !!m.firstDiff && m.firstDiff.table === 'documents' && m.firstDiff.liveRows === 3 && m.firstDiff.replayRows === 3, JSON.stringify(m.firstDiff));
  // RED CONTROL: the old verify must be blind. If it is NOT, this witness is WRONG, not PASS.
  redDetected = old.chainOk === true;
  check('MUTANT-RED', 'RED CONTROL: the OLD verify reports chainOk=true on the tampered DB (proves it was blind)', redDetected, 'old chainOk=' + old.chainOk);
  if (!redDetected) _log('  §W-VERIFY-IMAGE WRONG — the red control did not behave as the spec says; the witness proves nothing');
  // a second mutant: a ROW ADDED outside the log (replay has fewer rows than live)
  live.run("UPDATE documents SET doc_status='CO' WHERE id=?", [tgt]);     // restore the first tamper
  live.run("INSERT INTO items (id, parent_id, type, metadata) VALUES ('rogue', NULL, 'X', '{}')");
  var m2 = seam.verify();
  check('MUTANT', 'a row inserted outside the log is caught and names items (live 1 row vs replay 0)', m2.imageOk === false && !!m2.firstDiff && m2.firstDiff.table === 'items' && m2.firstDiff.liveRows === 1 && m2.firstDiff.replayRows === 0, JSON.stringify(m2.firstDiff));
  live.run("DELETE FROM items WHERE id='rogue'");
  var back = seam.verify();
  check('MUTANT', 'restoring the projection returns imageOk=true (the verdict follows the data, it is not stuck)', back.imageOk === true);

  // 3. UNDO — newest op(s) undone by the shipped verb (KernelOps.undoOp), projection re-folded from the log
  var u = load(3), useam = mkSeam(u), before = count(u, 'document_lines'), undone = 0;
  mute(); while (undone < 6) { var x = KO.undoOp(u); if (!x) break; undone++; } unmute();   // order #3 = CREATE_DOCUMENT + lines + SET_STATUS: undo the newest 6 ops
  var stale = useam.verify();
  refold(u);
  var after = useam.verify();
  _log('§W-VERIFY-IMAGE UNDO undone=' + undone + ' lines ' + before + '->' + count(u, 'document_lines') + ' | before re-fold imageOk=' + stale.imageOk + ' (undo flag flipped, projection not yet) | after re-fold imageOk=' + after.imageOk);
  check('UNDO', 'undone ops + projection re-folded from the log: imageOk=true (no false alarm), and the undo really removed rows', after.imageOk === true && count(u, 'document_lines') < before && undone > 0);
  check('UNDO', 'an undo flag with the projection NOT re-folded is caught (imageOk=false) - the verdict is not blind to undone=1', stale.imageOk === false);

  // 4. VACUOUS — empty log, empty projection
  var e = newDb(); mute(); K.initProjection(e); unmute(); var ev = mkSeam(e).verify();
  _log('§W-VERIFY-IMAGE VACUOUS ops=' + ev.len + ' imageOk=' + ev.imageOk + ' vacuous=' + ev.vacuous + ' judge=' + judge(ev));
  check('VACUOUS', 'empty log + empty projection: judge is INCONCLUSIVE, never PASS', judge(ev) === 'INCONCLUSIVE' && ev.vacuous === true);
  check('VACUOUS', 'a populated projection is NOT vacuous (the flag is not stuck on)', c.vacuous === false);

  // 5. CHAIN — verifyAsync: chainOk = imageOk AND the kernel_ops chain walk (reused, not a third checker)
  var ch = load(2), cseam = mkSeam(ch, true);
  mute(); await KO.sealChain(ch); unmute(); var v1 = await cseam.verifyAsync();
  check('CHAIN', 'sealed log + matching projection: verifyAsync chainOk=true, chain.ok=true', v1.chainOk === true && v1.imageOk === true && !!v1.chain && v1.chain.ok === true, 'chain=' + JSON.stringify(v1.chain && { ok: v1.chain.ok, len: v1.chain.len }));
  ch.run("UPDATE documents SET doc_status='XX' WHERE id=(SELECT id FROM documents LIMIT 1)");
  var v2 = await cseam.verifyAsync();
  check('CHAIN', 'projection tampered, chain intact: chain.ok=true but chainOk=false (image half fails)', v2.chain.ok === true && v2.imageOk === false && v2.chainOk === false);
  refold(ch);   // projection back to the log-fold, so only the LOG tamper below is in play
  ch.run("UPDATE kernel_ops SET parameters = REPLACE(parameters, 'DR', 'ZZ') WHERE id=(SELECT MIN(id) FROM kernel_ops)");
  var v3 = await cseam.verifyAsync();
  check('CHAIN', 'log row tampered after sealing: the chain walk fails and chainOk=false', v3.chain.ok === false && v3.chainOk === false, 'chain=' + JSON.stringify({ ok: v3.chain.ok, why: v3.chain.why, brokeAt: v3.chain.brokeAt }));

  // 6. REAL — the PP_Order path the existing mfg witnesses use (witness_mfg_whatif.js): BOM master rows are written straight into `items` (outside the log), orders go through dispatch
  var rl = newDb(); mute(); K.initProjection(rl);
  var ORDS = rows(seed, 'SELECT * FROM pp_order WHERE pp_order_id IN (50000,50001) ORDER BY 1');
  [50004, 50005].forEach(function (id) {
    rows(seed, 'SELECT * FROM pp_product_bom WHERE pp_product_bom_id=?', [id]).forEach(function (r) { rl.run('INSERT OR REPLACE INTO items (id, parent_id, type, metadata) VALUES (?,?,?,?)', ['PP_Product_BOM#' + id, null, 'PP_Product_BOM', JSON.stringify(r)]); });
    rows(seed, 'SELECT * FROM pp_product_bomline WHERE pp_product_bom_id=? ORDER BY line', [id]).forEach(function (r) { rl.run('INSERT OR REPLACE INTO items (id, parent_id, type, metadata) VALUES (?,?,?,?)', ['PP_Product_BOMLine#' + r.pp_product_bomline_id, 'PP_Product_BOM#' + id, 'PP_Product_BOMLine', JSON.stringify(r)]); });
  });
  var seededItems = count(rl, 'items');
  ORDS.forEach(function (o) { K.dispatch(rl, { wfmc: S.WFMC, guards: [], query: q(rl), actor: 'user:planner', baseTs: 1000 }, { docType: 'PP_Order', action: 'CR', status: 'NEW',
    order: { docno: o.documentno, product: o.m_product_id, qty: o.qtyordered, bomId: o.pp_product_bom_id, warehouseId: o.m_warehouse_id, asOf: o.datestartschedule,
      attrs: { dateordered: o.dateordered, datepromised: o.datepromised, datestartschedule: o.datestartschedule, datefinishschedule: o.datefinishschedule, s_resource_id: o.s_resource_id, ad_org_id: o.ad_org_id, ad_client_id: o.ad_client_id } } }); });
  unmute();
  var rseam = mkSeam(rl); var rv = rseam.verify();
  _log('§W-VERIFY-IMAGE REAL pp_orders=' + ORDS.length + ' bomItemsSeededOutsideLog=' + seededItems + ' imageOk=' + rv.imageOk + ' vacuous=' + rv.vacuous + ' firstDiff=' + JSON.stringify(rv.firstDiff));
  if (rv.vacuous || !ORDS.length) { inconclusive++; _log('  §W-VERIFY-IMAGE REAL INCONCLUSIVE — empty population'); }
  else if (!rv.imageOk) {
    findings.push('REAL: shipped mfg seed path leaves projection != log-fold at table ' + (rv.firstDiff && rv.firstDiff.table) + ' (live ' + (rv.firstDiff && rv.firstDiff.liveRows) + ' rows vs replay ' + (rv.firstDiff && rv.firstDiff.replayRows) + ') - BOM master rows are INSERTed straight into the projection (audit §T9: runtime writes outside the log)');
    _log('  §W-VERIFY-IMAGE FINDING ' + findings[0]);
    // pin the explanation: remove ONLY those out-of-log rows -> the divergence must vanish (else the finding is mis-attributed)
    rl.run("DELETE FROM items WHERE type IN ('PP_Product_BOM','PP_Product_BOMLine')");
    var rv2 = rseam.verify();
    check('REAL', 'FINDING explained: with the out-of-log BOM rows removed the live projection equals the log-fold (imageOk=true)', rv2.imageOk === true, 'firstDiff=' + JSON.stringify(rv2.firstDiff));
  } else { _log('  §W-VERIFY-IMAGE REAL imageOk=true on the shipped path (no divergence)'); }

  // 7. KANBAN-PATH — the live host's write path (kanban_host.js): seam.dispatch -> SET_STATUS through the kernel, on a fresh projection. Must be imageOk=true or verify() would cry wolf in production.
  var kb = newDb(); mute(); K.initProjection(kb);
  K.register('C_Order', 'CO', function (doc, c) { return [{ op_type: 'SET_STATUS', table: doc.table, id: doc.id, doc_status: c.to, uuid: doc.uuid }]; });
  var kseam = Seam.makeSeam({ projDb: kb, adQ: function () { return []; }, wfmc: { transitions: [['DR', 'CO', 'CO'], ['CO', 'RE', 'RE']] }, newDb: newDb });
  var kctx = { actor: 'device:k1', role: { actions: ['C_Order:CO', 'C_Order:RE'] }, allowOrgs: '*' };
  K.register('C_Order', 'RE', function (doc, c) { return [{ op_type: 'SET_STATUS', table: doc.table, id: doc.id, doc_status: c.to, uuid: doc.uuid }]; });
  var kr = ORD.map(function (o, i) { return kseam.dispatch({ docType: 'C_Order', table: 'C_Order', action: 'CO', status: 'DR', id: o.c_order_id, uuid: 'DOC:C_Order#' + o.c_order_id, baseTs: 2000 + i }, kctx); });
  kr.push(kseam.dispatch({ docType: 'C_Order', table: 'C_Order', action: 'RE', status: 'CO', id: ORD[0].c_order_id, uuid: 'DOC:C_Order#' + ORD[0].c_order_id, baseTs: 2100 }, kctx));
  unmute();
  var kv = kseam.verify();
  _log('§W-VERIFY-IMAGE KANBAN-PATH dispatched=' + kr.filter(function (r) { return r.ok; }).length + '/' + kr.length + ' imageOk=' + kv.imageOk + ' vacuous=' + kv.vacuous + ' ops=' + kv.len + (kr.every(function (r) { return r.ok; }) ? '' : ' rejected=' + JSON.stringify(kr.filter(function (r) { return !r.ok; }))));
  if (kv.vacuous || !kr.every(function (r) { return r.ok; })) { inconclusive++; _log('  §W-VERIFY-IMAGE KANBAN-PATH INCONCLUSIVE — nothing dispatched'); }
  check('KANBAN-PATH', 'documents moved through seam.dispatch (the live kanban write path): imageOk=true, no false alarm', kv.imageOk === true && kv.vacuous === false && kr.every(function (r) { return r.ok; }));

  // verdict
  var verdict = fails > 0 || !redDetected ? 'FAIL' : (inconclusive > 0 ? 'INCONCLUSIVE' : 'PASS');
  if (findings.length) _log('§W-VERIFY-IMAGE findings=' + findings.length + ' (reported, not weakened)');
  _log('§W-VERIFY-IMAGE checks=' + checks + ' fail=' + fails + ' inconclusive=' + inconclusive + ' red=' + (redDetected ? 'detected' : 'MISSED') + ' verdict=' + verdict);
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(function (e) { console.log = _log; _log('§W-VERIFY-IMAGE CRASH ' + (e && e.stack || e)); _log('§W-VERIFY-IMAGE checks=' + checks + ' fail=' + (fails + 1) + ' inconclusive=' + inconclusive + ' red=' + (redDetected ? 'detected' : 'MISSED') + ' verdict=FAIL'); process.exit(2); });
