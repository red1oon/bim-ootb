#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-REQPOST (bim-ootb prompts/FINANCIALS_GROUNDING.md §REQPOST-SPEC; TWIN CARDINAL RULE: completing a Requisition posts what legacy Doc_Requisition posts).
//   READ THE LOG after every run: every verdict is a §REQPOST line, the exit code is not the evidence. INCONCLUSIVE, never PASS, when a case was not judged.
//   REQPOST_BREAK=1 removes the Doc_Requisition class (DOC.m_requisition) from model_post: the witness must FAIL R1.
// THE ISSUE: completing a Requisition reached model_post.post() with no DOC.m_requisition -> "§MODEL-POST ... posted=N reason=\"no Doc class ported\"", Posted stayed 'N'. Legacy
//   Doc_Requisition.createFacts (acct/Doc_Requisition.java:121-155) returns an EMPTY fact list unless MAcctSchema.isCreateReservation() (CommitmentType 'B' or 'A', model/MAcctSchema.java:662-669),
//   so Doc.postLogic still writes Posted='Y' with no Fact_Acct; with a reservation schema it books DR P_Expense per line (LineNetAmt, schema currency) + ONE CR CommitmentOffset_Acct for the total,
//   PostingType 'R'. (The spec text said "B or R": the legacy constants are B = PO Commitment & Reservation, A = PO/SO Commitment & Reservation; 'R' is not a CommitmentType value.)
// Expected values are INDEPENDENT of the code under test: accounts by SQL over M_Product_Acct / C_AcctSchema_GL -> C_ValidCombination.Account_ID; amounts = Qty x PriceActual half-up to the price list
//   precision by decimal arithmetic on strings; commitment-type predicate from the legacy source.
// Cases: R1 CommitmentType N (and C, O, S: no reservation) -> Posted=Y, 0 Fact_Acct · R2 type B / A -> reservation facts, balanced · R3 second post is a no-op / repost replaces · R4 control: order + invoice unchanged.
// Command: node erp/tests/witness_reqpost.js        (REQPOST_ERP=<erp dir> runs against another tree)
'use strict';
var fs = require('fs'), path = require('path');
if (!global.window) global.window = {};
if (!global.crypto || !global.crypto.subtle) global.crypto = require('crypto').webcrypto;
var ERP = process.env.REQPOST_ERP || path.join(__dirname, '..'), BREAK = process.env.REQPOST_BREAK === '1';
var SQLJS_DIR = process.env.SQLJS_DIR || '/home/red1/bim-ootb/tests/node_modules/sql.js';
if (!process.env.SQLJS) process.env.SQLJS = SQLJS_DIR;
var initSqlJs = require(SQLJS_DIR);
var _log = console.log;
console.log = function () { };                                                                       // the kernel's own chatter; trx.log is read per run and echoed as §REQPOST-LOG
function say(s) { _log(s); }
var CASES = {}, ALL = { judged: 0, failed: 0 }, INC = 0;
function check(cs, key, rule, ok, info) {
  var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0 };
  c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; }
  say('  §REQPOST-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + JSON.stringify(info)));
}
function inconclusive(cs, key, why) { INC++; say('  §REQPOST-CHECK case=' + cs + ' key=' + key + ' INCONCLUSIVE ' + why); }
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0 }; say('§REQPOST-' + cs + ' verdict=' + (!c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : 'PASS') + ' judged=' + c.judged + ' failed=' + c.failed); }
function guard(cs, key, rule, fn) { try { fn(); } catch (e) { check(cs, key, rule, false, 'threw: ' + (e && (e.stack || e.message) || String(e))); } }
// decimal helpers on strings (no float)
function dec(s) { s = String(s); var neg = s[0] === '-'; if (neg) s = s.slice(1); var p = s.split('.'), f = p[1] || ''; return { n: BigInt((neg ? '-' : '') + (p[0] || '0') + f), k: f.length }; }
function mul(a, b) { var x = dec(a), y = dec(b); return { n: x.n * y.n, k: x.k + y.k }; }
function round(d, n) { if (d.k <= n) return d.n * 10n ** BigInt(n - d.k); var f = 10n ** BigInt(d.k - n), q = d.n / f, r = d.n % f; if (r < 0n) r = -r; if (r * 2n >= f) q += d.n < 0n ? -1n : 1n; return q; }
function fmt(i, n) { var neg = i < 0n, s = (neg ? -i : i).toString().padStart(n + 1, '0'); return (neg ? '-' : '') + s.slice(0, s.length - n) + (n ? '.' + s.slice(s.length - n) : ''); }
function eqNum(a, b) { return Math.abs(Number(a) - Number(b)) < 1e-9; }

(async function main() {
  var SQL = await initSqlJs({ locateFile: function (f) { return path.join(SQLJS_DIR, 'dist', f); } });
  var db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ERP, 'ad_seed.db'))));
  fs.readFileSync(path.join(ERP, 'patches/ad_seed.db.sql'), 'utf8').split(/;\s*\n/).forEach(function (st) { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (!st) return; try { db.run(st); } catch (e) {} });
  var K = require(path.join(ERP, 'ws_kernel.js')), k = K.build(db), ML = k.ML;
  require(path.join(ERP, 'model_requisition.js'));
  var MP = require(path.join(ERP, 'model_post.js'));
  if (BREAK) delete MP.DOC.m_requisition;                                                          // the break switch: no Doc_Requisition (the state before this change)
  var S = { clientId: 11, orgId: 11, userId: 100, roleId: 102, warehouseId: 103, actor: 'witness:reqpost' };
  function q(sql, p) { return k.q(sql, p || []); }
  function one(sql, p) { return q(sql, p)[0] || null; }
  function commit(fn) {
    var trx = new ML.Trx(k.q, k.env(S)), r;
    try { r = fn(trx, ML) || { ok: true }; } catch (ex) { r = { ok: false, error: 'model threw: ' + (ex && ex.message) }; trx.say('§MODEL-ERR ' + (ex && ex.stack || ex)); }
    var ok = r.ok !== false, ops = ok ? trx.groupOps() : []; if (ok && ops.length) k.commit(S, ops, { ws: 'reqpost' });
    return Object.assign({}, r, { ok: ok, log: trx.log || [] });
  }
  function lastId(t) { return one('SELECT MAX(' + t + '_id) AS m FROM ' + t).m; }
  function mk(table, f) {
    var r = commit(function (trx) { var sv = ML.save(trx, table, null, ML.newPO(trx, table, Object.assign({ ad_client_id: 11, ad_org_id: 11 }, f))); return { ok: sv.ok, error: sv.error }; });
    if (!r.ok) throw new Error('fixture ' + table + ' refused: ' + r.error);
    return lastId(table);
  }
  var DAY = String(k.env(S).date || '').slice(0, 10);
  say('§REQPOST-LOAD erp=' + ERP + ' break=' + (BREAK ? 1 : 0) + ' day=' + DAY);
  var schemas = q("SELECT c_acctschema_id AS id, commitmenttype AS ct, c_currency_id AS cur FROM c_acctschema WHERE ad_client_id=11 AND isactive='Y' ORDER BY c_acctschema_id");
  say('§REQPOST-SCHEMAS ' + schemas.map(function (s) { return s.id + ':type=' + s.ct + ':cur=' + s.cur; }).join(' '));
  function setType(types) { schemas.forEach(function (s, i) { db.run('UPDATE c_acctschema SET commitmenttype=? WHERE c_acctschema_id=?', [types[i % types.length], s.id]); }); }
  function vcAcct(vcId) { var r = vcId == null ? null : one('SELECT account_id AS a FROM c_validcombination WHERE c_validcombination_id=?', [vcId]); return r ? Number(r.a) : null; }
  // a requisition of two product lines; the amount is the independent decimal Qty x PriceActual at the price list precision
  var LINES = [{ p: 128, qty: '2', price: '10.505' }, { p: 139, qty: '3', price: '7.25' }];
  function newReq(tag) {
    var id = mk('m_requisition', { documentno: 'REQPOST-' + tag + '-' + process.pid, description: 'REQPOST ' + tag, datedoc: DAY + ' 00:00:00', daterequired: DAY + ' 00:00:00', ad_user_id: 100, m_pricelist_id: 101, m_warehouse_id: 103, c_doctype_id: 127, priorityrule: '5' });
    LINES.forEach(function (l, i) { mk('m_requisitionline', { m_requisition_id: id, line: (i + 1) * 10, m_product_id: l.p, qty: l.qty, priceactual: l.price }); });
    return id;
  }
  function complete(id) {
    var r = commit(function (trx) { var x = ML.processIt(trx, 'm_requisition', id, 'CO'); return { ok: x.ok, msg: x.msg }; });
    say('  §REQPOST-LOG req=' + id + ' ' + r.log.filter(function (l) { return /§MODEL-POST/.test(l); }).join(' | '));
    return r;
  }
  function factsOf(id) { return q('SELECT * FROM fact_acct WHERE ad_table_id=702 AND record_id=? ORDER BY c_acctschema_id, fact_acct_id', [id]); }
  var prec = Number((one('SELECT priceprecision AS p FROM m_pricelist WHERE m_pricelist_id=101') || {}).p);
  var expAmt = LINES.map(function (l) { return fmt(round(mul(l.qty, l.price), prec), prec); });
  var expTotal = fmt(expAmt.reduce(function (a, s) { return a + dec(s).n; }, 0n), prec);
  say('§REQPOST-EXPECT precision=' + prec + ' lines=' + expAmt.join(',') + ' total=' + expTotal);

  // ═══ R1 no reservation commitment type -> Posted=Y and NO Fact_Acct (legacy: empty facts list, Doc.postLogic still marks it posted) ═══
  ['N', 'C', 'O', 'S'].forEach(function (t) {
    guard('R1', 'type-' + t, 'CommitmentType ' + t, function () {
      setType([t]);
      var id = newReq('R1' + t), r = complete(id), rq = one('SELECT docstatus AS s, posted AS p FROM m_requisition WHERE m_requisition_id=?', [id]), F = factsOf(id);
      say('§REQPOST-RUN case=R1 type=' + t + ' req=' + id + ' docstatus=' + rq.s + ' posted=' + rq.p + ' facts=' + F.length);
      check('R1', 'completed-' + t, 'type ' + t + ': the requisition completes (CO)', r.ok && rq.s === 'CO', rq);
      check('R1', 'posted-' + t, 'type ' + t + ': Posted=Y (Doc.postLogic with an empty facts list; was N "no Doc class ported")', rq.p === 'Y', rq);
      check('R1', 'nofacts-' + t, 'type ' + t + ': 0 Fact_Acct rows (isCreateReservation false, Doc_Requisition.java:134)', F.length === 0, { n: F.length });
    });
  });
  verdict('R1');

  // ═══ R2 reservation commitment type -> DR P_Expense per line + one CR CommitmentOffset, PostingType R, balanced ═══
  function judgeReservation(cs, id) {
    var rq = one('SELECT docstatus AS s, posted AS p, datedoc AS d FROM m_requisition WHERE m_requisition_id=?', [id]), F = factsOf(id);
    say('§REQPOST-RUN case=' + cs + ' req=' + id + ' docstatus=' + rq.s + ' posted=' + rq.p + ' facts=' + F.length);
    F.forEach(function (f) { say('  §REQPOST-FACT case=' + cs + ' schema=' + f.c_acctschema_id + ' acct=' + f.account_id + ' dr=' + f.amtacctdr + ' cr=' + f.amtacctcr + ' src=' + f.amtsourcedr + '/' + f.amtsourcecr + ' cur=' + f.c_currency_id + ' type=' + f.postingtype + ' line=' + f.line_id + ' dateacct=' + f.dateacct + ' period=' + f.c_period_id + ' desc="' + f.description + '"'); });
    check(cs, 'posted', 'the completed requisition is Posted=Y', rq.s === 'CO' && rq.p === 'Y', rq);
    check(cs, 'count', (LINES.length + 1) + ' fact lines per active schema (' + schemas.length + ' schemas): one DR per line + the offset (Doc_Requisition.createFacts :136-149)', F.length === (LINES.length + 1) * schemas.length, { n: F.length });
    var lineRows = q('SELECT m_requisitionline_id AS id, m_product_id AS p, linenetamt AS amt FROM m_requisitionline WHERE m_requisition_id=? ORDER BY line', [id]);
    schemas.forEach(function (s) {
      var mine = F.filter(function (f) { return Number(f.c_acctschema_id) === Number(s.id); }), drs = mine.filter(function (f) { return Number(f.amtacctdr) !== 0; }), crs = mine.filter(function (f) { return Number(f.amtacctcr) !== 0; });
      var offVc = (one('SELECT commitmentoffset_acct AS a FROM c_acctschema_gl WHERE c_acctschema_id=?', [s.id]) || {}).a, offAcct = vcAcct(offVc);
      lineRows.forEach(function (lr, i) {
        var pa = one('SELECT p_expense_acct AS a FROM m_product_acct WHERE m_product_id=? AND c_acctschema_id=?', [lr.p, s.id]), exp = vcAcct(pa && pa.a), d = drs.filter(function (f) { return String(f.line_id) === String(lr.id); })[0];
        check(cs, 'dr-' + s.id + '-' + (i + 1), 'schema ' + s.id + ' line ' + (i + 1) + ': DR account ' + exp + ' (M_Product_Acct.P_Expense) = ' + expAmt[i] + ' (Qty x PriceActual = LineNetAmt ' + lr.amt + ') in currency ' + s.cur + ', PostingType R, DateAcct = DateDoc, 702',
          !!d && Number(d.account_id) === exp && eqNum(d.amtacctdr, expAmt[i]) && eqNum(d.amtsourcedr, expAmt[i]) && eqNum(lr.amt, expAmt[i]) && Number(d.c_currency_id) === Number(s.cur) && d.postingtype === 'R' && eqNum(d.amtacctcr, 0)
          && String(d.dateacct).slice(0, 10) === String(rq.d).slice(0, 10) && Number(d.ad_table_id) === 702 && d.c_period_id != null, d);
      });
      check(cs, 'cr-' + s.id, 'schema ' + s.id + ': ONE CR on CommitmentOffset account ' + offAcct + ' (C_AcctSchema_GL) = total ' + expTotal + ', no line, PostingType R', crs.length === 1 && Number(crs[0].account_id) === offAcct && eqNum(crs[0].amtacctcr, expTotal) && eqNum(crs[0].amtsourcecr, expTotal) && crs[0].postingtype === 'R' && (crs[0].line_id == null || crs[0].line_id === ''), crs);
      function dsum(col) { return fmt(mine.reduce(function (a, f) { return a + round(dec(String(f[col])), prec); }, 0n), prec); }   // decimal sum of the stored amounts
      var sumDr = dsum('amtacctdr'), sumCr = dsum('amtacctcr');
      check(cs, 'balanced-' + s.id, 'schema ' + s.id + ': DR total ' + sumDr + ' == CR total ' + sumCr + ' == ' + expTotal + ' (balanced)', sumDr === sumCr && sumDr === expTotal, { sumDr: sumDr, sumCr: sumCr });
    });
    return F;
  }
  var R2ID = null;
  guard('R2', 'B', 'both schemas CommitmentType B', function () {
    setType(['B']); R2ID = newReq('R2B'); complete(R2ID); judgeReservation('R2', R2ID);
  });
  guard('R2', 'A', 'schemas A / B (PO/SO Commitment & Reservation)', function () {
    setType(['A', 'B']); var id = newReq('R2A'); complete(id); judgeReservation('R2', id);
  });
  guard('R2', 'noOffset', 'reservation schema without CommitmentOffset_Acct -> legacy status E (:144-148), no facts at all (all-or-none)', function () {
    setType(['B']); var sid = schemas[schemas.length - 1].id, keep = one('SELECT commitmentoffset_acct AS a FROM c_acctschema_gl WHERE c_acctschema_id=?', [sid]).a;
    db.run('UPDATE c_acctschema_gl SET commitmentoffset_acct=NULL WHERE c_acctschema_id=?', [sid]);
    var id = newReq('R2E'); complete(id);
    var rq = one('SELECT posted AS p FROM m_requisition WHERE m_requisition_id=?', [id]), F = factsOf(id);
    db.run('UPDATE c_acctschema_gl SET commitmentoffset_acct=? WHERE c_acctschema_id=?', [keep, sid]);
    say('§REQPOST-RUN case=R2 noOffset req=' + id + ' posted=' + rq.p + ' facts=' + F.length);
    check('R2', 'noOffset', 'Posted=E and 0 Fact_Acct (the savepoint rolls every schema back)', rq.p === 'E' && F.length === 0, { posted: rq.p, n: F.length });
  });
  verdict('R2');

  // ═══ R3 a posted requisition is not re-posted by a second path (Doc.java:568-575); a deliberate repost replaces, never doubles ═══
  guard('R3', 'again', 'the R2 requisition posted again', function () {
    if (!R2ID) { inconclusive('R3', 'again', 'R2 produced no requisition'); return; }
    var before = factsOf(R2ID), ids = before.map(function (f) { return String(f.fact_acct_id); });
    if (!before.length) { inconclusive('R3', 'again', 'R2 requisition has no facts to protect (nothing judged)'); return; }
    var r = commit(function (trx) { var d = trx.get('m_requisition', R2ID), x = MP.post(trx, 'm_requisition', d, { repost: false }); return { ok: true, res: x }; });
    var after = factsOf(R2ID);
    say('  §REQPOST-LOG case=R3 ' + r.log.filter(function (l) { return /§MODEL-POST/.test(l); }).join(' | '));
    check('R3', 'noop', 'post(repost=false) on a Posted=Y requisition: AlreadyPosted, returns false, the same ' + before.length + ' Fact_Acct rows (same ids)', r.res === false && /AlreadyPosted/.test(r.log.join('\n')) && after.length === before.length && after.every(function (f, i) { return String(f.fact_acct_id) === ids[i]; }), { res: r.res, n: after.length });
    var r2 = commit(function (trx) { var d = trx.get('m_requisition', R2ID), x = MP.post(trx, 'm_requisition', d, { repost: true }); return { ok: true, res: x }; });
    var re = factsOf(R2ID);
    check('R3', 'repost', 'a deliberate repost (Doc.deleteAcct :768-802) replaces the facts: count stays ' + before.length + ', never doubles', r2.res === true && re.length === before.length, { res: r2.res, n: re.length });
  });
  verdict('R3');

  // ═══ R4 control: posting of an order and an invoice is untouched. Expected = the rows the seed already holds (legacy-recorded) / Doc_Order's empty facts ═══
  guard('R4', 'invoice', 'a seed invoice with legacy-recorded Fact_Acct, reposted', function () {
    setType(['N']);
    var inv = one("SELECT c_invoice_id AS id FROM c_invoice WHERE ad_client_id=11 AND docstatus='CO' AND c_invoice_id IN (SELECT record_id FROM fact_acct WHERE ad_table_id=318) ORDER BY c_invoice_id");
    if (!inv) { inconclusive('R4', 'invoice', 'no posted seed invoice'); return; }
    var seedN = one('SELECT COUNT(*) AS n FROM fact_acct WHERE ad_table_id=318 AND record_id=?', [inv.id]).n;
    var r = commit(function (trx) { var d = trx.get('c_invoice', inv.id), x = MP.post(trx, 'c_invoice', d, { repost: true }); return { ok: true, res: x }; });
    var n = one('SELECT COUNT(*) AS n FROM fact_acct WHERE ad_table_id=318 AND record_id=?', [inv.id]).n;
    say('§REQPOST-RUN case=R4 invoice=' + inv.id + ' seedFacts=' + seedN + ' repostFacts=' + n + ' res=' + r.res);
    check('R4', 'invoice', 'invoice ' + inv.id + ' reposted: ' + seedN + ' Fact_Acct rows as in the seed', r.res === true && Number(n) === Number(seedN) && seedN > 0, { res: r.res, n: n, seedN: seedN });
  });
  guard('R4', 'order', 'a completed seed order posted', function () {
    var o = one("SELECT c_order_id AS id FROM c_order WHERE ad_client_id=11 AND docstatus='CO' ORDER BY c_order_id");
    if (!o) { inconclusive('R4', 'order', 'no completed seed order'); return; }
    var r = commit(function (trx) { var d = trx.get('c_order', o.id), x = MP.post(trx, 'c_order', d, { repost: true }); return { ok: true, res: x }; });
    var n = one('SELECT COUNT(*) AS n FROM fact_acct WHERE ad_table_id=259 AND record_id=?', [o.id]).n, po = one('SELECT posted AS p FROM c_order WHERE c_order_id=?', [o.id]).p;
    say('§REQPOST-RUN case=R4 order=' + o.id + ' facts=' + n + ' posted=' + po + ' res=' + r.res);
    check('R4', 'order', 'order ' + o.id + ' posts as before (Doc_Order: no commitment type here -> Posted=Y, 0 facts)', r.res === true && Number(n) === 0 && po === 'Y', { res: r.res, n: n, p: po });
  });
  verdict('R4');

  var need = ['R1', 'R2', 'R3', 'R4'], v = ALL.failed ? 'FAIL' : (ALL.judged && !INC && need.every(function (c) { return CASES[c] && CASES[c].judged; })) ? 'PASS' : 'INCONCLUSIVE';
  say('§REQPOST-VERDICT ' + v + ' judged=' + ALL.judged + ' failed=' + ALL.failed + ' inconclusive=' + INC + (BREAK ? ' (BREAK: FAIL expected)' : ''));
  process.exit(v === 'PASS' ? 0 : 1);
})().catch(function (e) { _log('§REQPOST-ERROR ' + (e && e.stack || e)); process.exit(2); });
