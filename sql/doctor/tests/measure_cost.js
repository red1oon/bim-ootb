#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — SQL DOCTOR Phase 0 §D3/§D7 (bim-compiler prompts/SQL_DOCTOR.md). READ THE LOG after every run: every number is a §DOC-COST line; the exit code is not the evidence.
// MEASURES (no claim) the cost of REWIND / BISECT / CHECK in the IN-ERP setting: the database is already in memory with its master data (the kernel's own sql.js db); the doctor takes ONE copy
//   (db.export + new Database) and works on that. Scale: 1, 5, 15, 30 sales cycles on top of the seed (3-4 transactions each), products rotated so stock lasts.
//   Per scale: transactions, ops, journal MB, copy ms, rewind-to-0 ms (per transaction, per MB of log), bisect probes+ms, a full check pass ms, heap MB.
// Command: node sql/doctor/tests/measure_cost.js 2>&1 | tee /tmp/doctor_logs/cost.log
'use strict';
var path = require('path'), D = path.join(__dirname, '..');
var Bk = require(path.join(D, 'books.js')), RW = require(path.join(D, 'rewind.js')), BI = require(path.join(D, 'bisect.js')), CH = require(path.join(D, 'checks.js')), O = require(path.join(D, 'oplog.js'));
var STEPS = (process.env.COST_SCALES || '1,5,15,30').split(',').map(Number);
(async function () {
  var B = await Bk.open(), say = B.quiet, k = B.k, P = Bk.pick(B), SQL = (await B.finish(), B.SQL);
  var prods = B.q("SELECT s.m_product_id AS id, SUM(s.qtyonhand) AS q, MIN(s.m_locator_id) AS loc FROM m_storageonhand s JOIN m_product p ON p.m_product_id=s.m_product_id WHERE p.ad_client_id=11 AND p.issold='Y' AND p.isactive='Y' GROUP BY 1 HAVING SUM(s.qtyonhand)>=30 ORDER BY 1");
  say('§DOC-COST setup productsWithStock>=30=' + prods.length + ' dbBytes=' + Buffer.from(k.db.export()).length);
  var done = 0, row = null;
  for (var si = 0; si < STEPS.length; si++) {
    while (done < STEPS[si]) {
      var pr = prods[Math.floor(done / 8) % prods.length], prow = B.q('SELECT * FROM m_product WHERE m_product_id=?', [pr.id])[0], wh = B.q('SELECT m_warehouse_id AS id, m_locator_id AS loc FROM m_locator WHERE m_locator_id=?', [pr.loc])[0];
      var P2 = Object.assign({}, P, { prod: prow, wh: wh }); var before = B.steps.length; Bk.salesCycle(B, P2, 'c' + done);
      var bad = B.steps.slice(before).filter(function (s) { return !s.ok; }); if (bad.length) say('§DOC-COST step-FAILED cycle=' + done + ' ' + bad.map(function (s) { return s.name + ':' + (s.error || '').slice(0, 80); }).join(' | '));
      done++;
    }
    var E = k.journal, ops = E.reduce(function (n, e) { return n + e.ops; }, 0), bytes = E.reduce(function (n, e) { return n + JSON.stringify(e).length; }, 0);
    if (global.gc) global.gc(); var h0 = process.memoryUsage().heapUsed;
    var t0 = process.hrtime.bigint(), tip = Buffer.from(k.db.export()), t1 = process.hrtime.bigint();
    var rw = new RW.Rewinder(SQL, tip, E), t2 = process.hrtime.bigint();
    rw.goto(0); var t3 = process.hrtime.bigint(); rw.goto(E.length); var t4 = process.hrtime.bigint();
    var ms = function (a, b) { return Number(b - a) / 1e6; };
    var target = E.length > 4 ? E[Math.floor(E.length * 0.6)] : E[0], N = E.length;
    // bisect: "the invoice grandtotal of the first sales invoice is not what it was at group 4": plant by predicate on a real value flip - a state predicate that flips at a known group (the 'ship' group of the middle cycle)
    var mid = Math.floor(N * 0.6), good = function (r) { return r.pos < mid; };   // a synthetic monotone predicate: right before transaction `mid`, wrong from it on (isolates the cost of rewinding, not of a SELECT)
    var tb0 = process.hrtime.bigint(), res = BI.bisect(rw, good), tb1 = process.hrtime.bigint();
    var rw2 = new RW.Rewinder(SQL, tip, E); var sel = function (r) { return r.query('SELECT COUNT(*) AS n FROM c_invoice')[0].n < 20 + Math.floor(done * 0.9); };
    var tc0 = process.hrtime.bigint(), cr = CH.run({ kind: 'copy', query: function (s, p) { return rw.query(s, p); } }, { asOf: '2026-12-02' }), tc1 = process.hrtime.bigint();
    var MB = bytes / 1048576, heap = (process.memoryUsage().heapUsed - h0) / 1048576;
    say('§DOC-COST scale=' + done + 'cycles transactions=' + N + ' ops=' + ops + ' journalMB=' + MB.toFixed(2) + ' copyMs(export+open)=' + (ms(t0, t1) + ms(t1, t2)).toFixed(0) + ' rewindTo0Ms=' + ms(t2, t3).toFixed(0) + ' perTxnMs=' + (ms(t2, t3) / N).toFixed(2) + ' perMBlogMs=' + (ms(t2, t3) / MB).toFixed(0) + ' replayToTipMs=' + ms(t3, t4).toFixed(0) + ' bisect(probes=' + res.probes + ' found=#' + res.seq + ' want=#' + mid + ')Ms=' + ms(tb0, tb1).toFixed(0) + ' fullCheckPassMs=' + ms(tc0, tc1).toFixed(0) + ' checksRan=' + cr.ran.length + ' heapDeltaMB=' + heap.toFixed(0) + ' rssMB=' + (process.memoryUsage().rss / 1048576).toFixed(0));
    if (res.verdict !== 'FOUND' || res.seq !== mid) say('§DOC-COST bisect MISMATCH ' + JSON.stringify({ v: res.verdict, seq: res.seq, mid: mid }));
    rw.close(); rw2.close();
  }
})().catch(function (e) { console.error('ERR', e.stack); process.exit(3); });
