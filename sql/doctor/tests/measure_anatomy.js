#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — SQL DOCTOR Phase 0 §D1 (bim-compiler prompts/SQL_DOCTOR.md). READ THE LOG after every run: every number is a §DOC-ANATOMY line; the exit code is not the evidence.
// MEASURES (no claim): the anatomy of the kernel's op groups on GardenWorld books made through the kernel's own API (sql/doctor/books.js): per group and per business cycle - ops, op types,
//   share of update columns with a recorded before-image, share flagged `reversible`, bytes (journal line / payload / page-tier kernel_ops rows via the real KernelOps.commitGroup), and the op kinds that
//   carry NO before-image (the limits of rewind). Command: node sql/doctor/tests/measure_anatomy.js 2>&1 | tee /tmp/doctor_logs/anatomy.log
'use strict';
var path = require('path'), D = path.join(__dirname, '..');
var Bk = require(path.join(D, 'books.js')), O = require(path.join(D, 'oplog.js')), RW = require(path.join(D, 'rewind.js')), IN = require(path.join(D, 'inspect.js')), CH = require(path.join(D, 'checks.js'));
(async function () {
  var B = await Bk.open(), say = B.quiet, k = B.k;
  var bk = Bk.standardBooks(B); await B.finish();
  B.steps.forEach(function (s) { if (!s.ok) say('§DOC-ANATOMY step-FAILED ' + s.name + ' ' + s.error); });
  var E = k.journal, ix = O.index(E), SQL = B.SQL;
  // ── page tier: the same groups through the REAL KernelOps.commitGroup into a scratch kernel_ops table ──
  require(path.join(D, '..', '..', 'erp', 'kernel_ops.js')); var KO = global.window.KernelOps, sdb = new SQL.Database(); KO.ensureTable ? KO.ensureTable(sdb) : null;
  var koRows = [];
  for (var i = 0; i < E.length; i++) { var ops = E[i].payload.ops.map(function (o) { return { op_type: o.op_type, params: o }; }); var r0 = await KO.commitGroup(sdb, ops, { gid: 'g' + E[i].seq }); koRows.push(r0.ids ? r0.ids.length : 0); }
  var vc = await KO.verifyChain(sdb);
  var koBytes = sdb.exec('SELECT gid, COUNT(*), SUM(LENGTH(parameters)), SUM(LENGTH(parameters)+LENGTH(COALESCE(prev_hash,\'\'))+LENGTH(COALESCE(op_hash,\'\'))+LENGTH(op_type)) FROM kernel_ops GROUP BY gid ORDER BY MIN(id)')[0].values;
  say('§DOC-ANATOMY pageTier kernel_ops rows=' + koBytes.reduce(function (a, r) { return a + r[1]; }, 0) + ' groups=' + koBytes.length + ' verifyChain=' + JSON.stringify({ ok: vc.ok, n: vc.checked || vc.entries || vc.n }));
  // ── per group ──
  // ── per TRANSACTION (= one committed op group): tables touched, rows per table, what meta carries, how many can be labelled ──
  var dd = new CH.Dict({ query: function (q, p) { return k.q(q, p || []); } }), dts = {}; dd.docTables().forEach(function (d) { dts[d.t] = d; });
  var cardOpts = { isDoc: function (t) { return !!dts[t]; }, docnoOf: function (t, id) { var r = k.q('SELECT documentno AS d FROM ' + t + ' WHERE ' + dts[t].key + '=?', [id])[0]; return r && r.d; } };
  var stripped = E.map(function (e) { return Object.assign({}, e, { meta: null }); }), six = O.index(stripped), metaKeys = {}, derivedBiz = 0, tabs = [], opsPer = [], rowsMax = [];
  E.forEach(function (e, n) {
    var c = IN.card(stripped, e.seq, six, cardOpts), nrows = {}; c.tables.forEach(function (t) { nrows[t.table] = t.rows.length; });
    Object.keys(e.meta || {}).forEach(function (m) { metaKeys[m] = (metaKeys[m] || 0) + 1; }); if (c.business) derivedBiz++;
    tabs.push(c.tables.length); opsPer.push(c.ops); rowsMax.push(Math.max.apply(null, Object.keys(nrows).map(function (t) { return nrows[t]; })));
    say('§DOC-ANATOMY txn=' + e.seq + ' step=' + (B.steps[n] || {}).name + ' tablesTouched=' + c.tables.length + ' ops=' + c.ops + ' rowsPerTable=' + JSON.stringify(nrows) + ' meta=' + JSON.stringify(e.meta) + ' derivedLabel="' + c.label + '"');
  });
  var sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
  say('§DOC-ANATOMY transactions=' + E.length + ' opsPerTxn(min/avg/max)=' + Math.min.apply(null, opsPer) + '/' + (sum(opsPer) / opsPer.length).toFixed(1) + '/' + Math.max.apply(null, opsPer) + ' tablesPerTxn(min/avg/max)=' + Math.min.apply(null, tabs) + '/' + (sum(tabs) / tabs.length).toFixed(1) + '/' + Math.max.apply(null, tabs) + ' metaKeys=' + JSON.stringify(metaKeys) + ' (books.js records {ws} on every call; the shipped callers record: ws_adinterface {ws,type,id[,action]}, request_email {process,documentNo}, the page kernel_ops rows none) derivedBusinessLabel=' + derivedBiz + '/' + E.length + ' (' + (derivedBiz / E.length * 100).toFixed(0) + '%) genericOnly=' + (E.length - derivedBiz));
  var tot = { ops: 0, create: 0, update: 0, del: 0, cols: 0, colsOld: 0, delRev: 0, delImg: 0, line: 0, payload: 0 }, noBefore = {}, kinds = {}, byTable = {};
  var cyc = { sales: { n: 0, ops: 0, line: 0, ko: 0 }, purchase: { n: 0, ops: 0, line: 0, ko: 0 }, move: { n: 0, ops: 0, line: 0, ko: 0 }, imp: { n: 0, ops: 0, line: 0, ko: 0 }, voidc: { n: 0, ops: 0, line: 0, ko: 0 } };
  E.forEach(function (e, n) {
    var rs = ix.res[n], g = { create: 0, update: 0, del: 0, cols: 0, colsOld: 0 }, line = JSON.stringify(e).length, payload = JSON.stringify(e.payload).length;
    rs.forEach(function (r) {
      kinds[r.raw.op_type] = (kinds[r.raw.op_type] || 0) + 1; byTable[r.table] = (byTable[r.table] || 0) + 1;
      if (r.kind === 'CREATE') g.create++; if (r.kind === 'DELETE') { g.del++; tot.delRev += r.raw.reversible === true ? 1 : 0; tot.delImg += O.rowImage(ix, r.table, r.id, n, r.i) ? 1 : 0; }
      if (r.kind === 'UPDATE') { g.update++; Object.keys(r.changes).forEach(function (c) { g.cols++; if (r.changes[c].hasOld) g.colsOld++; else { var kk = r.table + '.' + c; noBefore[kk] = (noBefore[kk] || 0) + 1; } }); }
    });
    var step = B.steps[n] || { name: '?' };
    say('§DOC-ANATOMY group=' + e.seq + ' step=' + step.name + ' ops=' + rs.length + ' create=' + g.create + ' update=' + g.update + ' delete=' + g.del + ' updateColumns=' + g.cols + ' withBefore=' + g.colsOld + ' journalLineBytes=' + line + ' payloadBytes=' + payload + ' kernelOpsRows=' + koBytes[n][1] + ' kernelOpsBytes=' + koBytes[n][3]);
    tot.ops += rs.length; tot.create += g.create; tot.update += g.update; tot.del += g.del; tot.cols += g.cols; tot.colsOld += g.colsOld; tot.line += line; tot.payload += payload;
    var cname = /^s1:/.test(step.name) ? 'sales' : /^p1:/.test(step.name) ? 'purchase' : /^m1:/.test(step.name) ? 'move' : /^i1:/.test(step.name) ? 'imp' : 'voidc';
    cyc[cname].n++; cyc[cname].ops += rs.length; cyc[cname].line += line; cyc[cname].ko += koBytes[n][3];
  });
  Object.keys(cyc).forEach(function (c) { say('§DOC-ANATOMY cycle=' + c + ' groups=' + cyc[c].n + ' ops=' + cyc[c].ops + ' journalBytes=' + cyc[c].line + ' kernelOpsBytes=' + cyc[c].ko); });
  var so = cyc.sales; say('§DOC-ANATOMY growth order->shipment->invoice->payment groups=' + so.n + ' ops=' + so.ops + ' journalBytes=' + so.line + ' kernelOpsBytes=' + so.ko + ' (one sales cycle)');
  say('§DOC-ANATOMY total groups=' + E.length + ' ops=' + tot.ops + ' create=' + tot.create + ' update=' + tot.update + ' delete=' + tot.del + ' opTypes=' + JSON.stringify(kinds) + ' journalBytes=' + tot.line + ' payloadBytes=' + tot.payload + ' bytesPerOp=' + (tot.line / tot.ops).toFixed(0));
  say('§DOC-ANATOMY beforeImage updateColumns=' + tot.cols + ' withRecordedOld=' + tot.colsOld + ' share=' + (tot.colsOld / tot.cols * 100).toFixed(1) + '% noBefore=' + (tot.cols - tot.colsOld));
  say('§DOC-ANATOMY reversibleFlag ops=' + tot.ops + ' flaggedReversible=' + tot.delRev + ' (only CRUD_DELETE carries the flag; CREATE/UPDATE carry none) deletes=' + tot.del + ' deletesWithRowImageInLog=' + tot.delImg);
  var nb = Object.keys(noBefore).sort(function (a, b) { return noBefore[b] - noBefore[a]; }); var colsAgg = {}; nb.forEach(function (x) { var c = x.split('.')[1]; colsAgg[c] = (colsAgg[c] || 0) + noBefore[x]; });
  say('§DOC-ANATOMY noBeforeImage byColumn=' + JSON.stringify(colsAgg) + ' distinct(table.col)=' + nb.length);
  say('§DOC-ANATOMY tablesTouched=' + Object.keys(byTable).length + ' top=' + JSON.stringify(Object.keys(byTable).sort(function (a, b) { return byTable[b] - byTable[a]; }).slice(0, 8).map(function (t) { return t + ':' + byTable[t]; })));
  // ── limits of rewind: rewinding the whole log, what could not be restored ──
  var tip = Buffer.from(k.db.export()), rw = new RW.Rewinder(SQL, tip, E); rw.goto(0);
  var lim = {}; rw.unrestorable.forEach(function (u) { var kk = u.col + (u.col === '*' ? '(delete)' : ''); lim[kk] = (lim[kk] || 0) + 1; });
  say('§DOC-ANATOMY rewindLimits unrestorableCells=' + rw.unrestorable.length + ' byColumn=' + JSON.stringify(lim) + ' businessColumnsLost=' + rw.unrestorable.filter(function (u) { return Bk.STAMPS.indexOf(u.col) < 0; }).length);
  say('§DOC-ANATOMY heapMB=' + (process.memoryUsage().heapUsed / 1048576).toFixed(0) + ' dbBytes=' + tip.length);
})().catch(function (e) { console.error('ERR', e.stack); process.exit(3); });
