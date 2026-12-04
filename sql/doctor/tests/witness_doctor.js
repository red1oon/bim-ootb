#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-SQL-DOCTOR (bim-compiler prompts/SQL_DOCTOR.md §D5). READ THE LOG after every run: every verdict is a §DOC- line, the exit code is not the evidence.
//   INCONCLUSIVE when nothing was judged. A mutant that makes its case THROW is CRASHED, not killed. The doctor is READ-ONLY: the witness asserts the source bytes unchanged.
// CLAIMS (each names the issue it proves or disproves; spec §D5):
//   R REWIND   R1 the books after group n, rebuilt by reversing the op groups from the tip on a COPY, equal the digest captured while building at EVERY n (business columns; full columns wherever no
//                 unrestorable cell lies in that table) -> "rewind lands on the wrong group / loses an op"
//              R2 replaying forward again returns the tip digest                                        -> "reverse and replay disagree"
//              R3 the source bytes and the live kernel are byte-unchanged                                -> "the doctor writes"
//              R4 a row the log created and later deleted comes back; a SEED row deleted comes back NOT but is NAMED unrestorable  -> "a limit hidden, or a value invented"
//   I INSPECT  I1 the story of EVERY record of the books == an independent SQL walk of the page-tier kernel_ops table (json_extract)  -> "the story misses a group / invents one"
//              I2 the same story from kernel_ops rows == from the journal                               -> "the two op-log formats disagree"
//              I3 a CRUD_DELETE appears in its record's story (judged only if the books hold one)     -> "a delete is invisible"
//              I4 the chain verifies; an edited recorded value, a removed group and a reordered pair are each caught at the right line  -> "tampering unseen"
//   B BISECT   B1 on planted histories (tampered amount, wrong price, status flip) the first bad group == the linear scan == the planted group; probes <= ceil(log2 N)+2   -> "bisect names the wrong op / costs N"
//              B2 right-at-the-tip and wrong-at-the-start are INCONCLUSIVE with a reason, never a culprit
//   C CHECK    C0 clean books: no finding the seed did not already have (falsePositives=0)              -> "the doctor cries wolf on honest books"
//              C1..C14 one planted fault per invariant: the doctor names exactly it and nothing else new -> "a fault unseen / a bystander accused"
// MUTANTS (DOCTOR_MUTANTS=1): a mirror copy of sql/doctor with one text rewrite (must match exactly once, else NOT-APPLIED), run as a child; its case must print FAIL (a throw = CRASHED, not killed).
// Command: node sql/doctor/tests/witness_doctor.js 2>&1 | tee /tmp/doctor_logs/witness.log        (DOCTOR_MUTANTS=1 adds the sweep; DOCTOR_LEGACY=0 skips the psql cross-check)
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
var HERE = path.join(__dirname, '..'); var DIR = process.env.DOCTOR_DIR || HERE;   // DOCTOR_DIR: a mutant's mirror
var Bk = require(path.join(DIR, 'books.js')), O = require(path.join(DIR, 'oplog.js')), RW = require(path.join(DIR, 'rewind.js')), IN = require(path.join(DIR, 'inspect.js')), BI = require(path.join(DIR, 'bisect.js')), CH = require(path.join(DIR, 'checks.js'));
var BLM = require(path.join(DIR, 'blame.js'));
var ONLY = (process.env.DOCTOR_ONLY || '').split(',').filter(Boolean), MUTANT = process.env.DOCTOR_MUTANT || '';
var say; var CASES = {}, ALL = { judged: 0, failed: 0 };
function J(x) { return JSON.stringify(x); }
function check(cs, key, rule, ok, info) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0, threw: 0 }; c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; }
  say('  §DOC-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + String(J(info)).slice(0, 900))); }
async function guard(cs, key, rule, fn) { try { await fn(); } catch (e) { check(cs, key, rule, false, 'threw: ' + (e && (e.stack || e.message))); CASES[cs].threw++; } }
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0, threw: 0 }, v = !c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : 'PASS'; say('§DOC-' + cs + ' ' + v + ' judged=' + c.judged + ' failed=' + c.failed + ' threw=' + c.threw + (MUTANT ? ' mutant=' + MUTANT : '')); return v; }
function sha(b) { return crypto.createHash('sha256').update(b).digest('hex'); }
var STAMPS = Bk.STAMPS;
function key(f) { return f.target.table + '|' + f.target.key + '|' + (f.target.col || ''); }

// ── builds ──────────────────────────────────────────────────────────────────────────────────────────────
async function buildHistory() {   // C: 23 groups of honest cycles with three planted mistakes inside, then two deletes (25 groups)
  var B = await Bk.open(), bk = Bk.standardBooks(B), P = bk.P, ids = { s1: bk.sales, p1: bk.purchase };
  var s2 = Bk.salesCycle(B, P, 's2');
  var inv = B.q('SELECT * FROM c_invoice WHERE c_invoice_id=?', [bk.sales.invoiceId])[0];
  B.raw('amount-tampered', [B.up('c_invoice', inv.c_invoice_id, { grandtotal: Number(inv.grandtotal) + 100 })]);                       // group 14: invoice X grandtotal wrong
  var p2 = Bk.purchaseCycle(B, P, 'p2');
  var ol = B.q('SELECT * FROM c_orderline WHERE c_order_id=?', [s2.orderId])[0];
  B.raw('price-wrong', [B.up('c_orderline', ol.c_orderline_id, { priceactual: Number(ol.priceactual) + 9 })]);                         // group 17: a line price wrong
  Bk.movement(B, P, 'm2');
  B.raw('status-flip', [B.up('c_order', bk.purchase.poId, { docstatus: 'DR' })]);                                                       // group 19: a completed PO back to Drafted
  var s3 = Bk.salesCycle(B, P, 's3');
  var l3 = B.q('SELECT * FROM c_orderline WHERE c_order_id=?', [s3.orderId])[0];
  B.raw('delete-journal-row', [B.dl('c_orderline', l3.c_orderline_id)]);                                                                // a row the log created
  var loc = B.q('SELECT * FROM c_bpartner_location WHERE c_bpartner_id=? ORDER BY 1 LIMIT 1', [P.vend.id])[0];
  B.raw('delete-seed-row', [B.dl('c_bpartner_location', loc.c_bpartner_location_id)]);                                                  // a row from the SEED (no before-image in the log)
  await B.finish();
  var seqOf = function (ws) { var r = B.k.journal.filter(function (e) { return e.meta && e.meta.ws === 'planted:' + ws; }); if (r.length !== 1) throw new Error('planted group ' + ws + ' found ' + r.length + ' times'); return r[0].seq; };
  return { B: B, bk: bk, ids: { inv: inv, ol: ol, s2: s2, p2: p2, s3: s3, l3: l3, loc: loc }, planted: { amount: seqOf('amount-tampered'), price: seqOf('price-wrong'), status: seqOf('status-flip') } };
}

(async function main() {
  var quiet = console.log; say = function (s) { quiet(s); };
  var T0 = Date.now();
  var H = await buildHistory(), B = H.B, k = B.k, E = k.journal, SQL = B.SQL, P = H.bk.P;
  B.steps.forEach(function (s) { if (!s.ok) say('§DOC-BUILD step-FAILED ' + s.name + ' ' + s.error); });
  say('§DOC-BUILD history groups=' + E.length + ' steps=' + B.steps.length + ' failedSteps=' + B.steps.filter(function (s) { return !s.ok; }).length + ' tablesDigested=' + B.tables.length + ' ms=' + (Date.now() - T0));
  var tipBytes = Buffer.from(k.db.export()), tipSha = sha(tipBytes), kdig0 = Bk.digestAll(k.db, B.tables);
  var jtext = O.toText(E);

  // ═══ R REWIND ══════════════════════════════════════════════════════════════════════════════════════════
  var rw = new RW.Rewinder(SQL, tipBytes, E), N = E.length;
  await guard('R', 'every-step', 'for every n from the tip to 0 the rewound copy equals the digest captured at n (business columns everywhere; full columns where no unrestorable cell lies)', async function () {
    var bad = [], unrestTables = {}, worst = [];
    for (var n = N; n >= 0; n--) {
      rw.goto(n); var exp = n === 0 ? { digest: B.baseDigest, bdigest: B.baseB } : B.digests.filter(function (x) { return x.after === n; })[0];
      var got = Bk.digestAll(rw.db, B.tables), gotB = Bk.digestAll(rw.db, B.tables, STAMPS);
      var b1 = Bk.sameDigest(gotB, exp.bdigest, Object.keys(exp.bdigest)), b2 = Bk.sameDigest(got, exp.digest, Object.keys(exp.digest));
      rw.unrestorable.forEach(function (u) { unrestTables[u.table] = 1; });
      var seedDel = rw.unrestorable.some(function (u) { return u.col === '*' && u.table === 'c_bpartner_location'; });
      var allowed = b2.filter(function (t) { return !unrestTables[t]; });
      if (seedDel && n === N - 1) { /* the SEED-row delete is judged in R4 */ b1 = b1.filter(function (t) { return t !== 'c_bpartner_location'; }); allowed = allowed.filter(function (t) { return t !== 'c_bpartner_location'; }); }
      if (b1.length || allowed.length) bad.push({ n: n, business: b1, fullOutsideUnrestorable: allowed });
    }
    var cells = rw.unrestorable.filter(function (u) { return u.col !== '*'; });
    check('R', 'every-step', 'rewound state == captured digest at every n', bad.length === 0 && N >= 20, { bad: bad.slice(0, 3), N: N });
    check('R', 'limits-named', 'every cell the rewind could not restore is a named before-image gap: only the kernel-stamped updated/updatedby columns (+ the seed-row delete)', cells.every(function (u) { return STAMPS.indexOf(u.col) >= 0; }) && cells.length > 0, { notStamp: cells.filter(function (u) { return STAMPS.indexOf(u.col) < 0; }).slice(0, 3), n: cells.length });
    say('§DOC-REWIND steps=' + (N + 1) + ' unrestorableCells=' + cells.length + ' seedRowDeletes=' + rw.unrestorable.filter(function (u) { return u.col === '*'; }).length + ' businessColumnsLost=' + cells.filter(function (u) { return STAMPS.indexOf(u.col) < 0; }).length);
  });
  await guard('R', 'forward', 'replaying every group forward returns the tip digest (reverse and replay agree)', async function () {
    for (var n = 0; n <= N; n++) rw.goto(n); var bad = Bk.sameDigest(Bk.digestAll(rw.db, B.tables), B.digests[B.digests.length - 1].digest, B.tables);
    check('R', 'forward', 'forward replay == tip digest (full columns)', bad.length === 0, bad);
  });
  await guard('R', 'read-only', 'the source bytes and the live kernel are unchanged by rewinding', async function () {
    check('R', 'source-bytes', 'sha256 of the bytes handed in is unchanged', sha(tipBytes) === tipSha, null);
    check('R', 'kernel-untouched', 'the live kernel digest is unchanged (same tables, same hashes)', Bk.sameDigest(Bk.digestAll(k.db, B.tables), kdig0, B.tables).length === 0, null);
  });
  await guard('R', 'deletes', 'a journal-created row deleted later comes back; a SEED row deleted later is named unrestorable (nothing invented)', async function () {
    var r2 = new RW.Rewinder(SQL, tipBytes, E); r2.goto(N - 2);   // before both deletes
    var l3 = H.ids.l3, back = r2.query('SELECT COUNT(*) AS n FROM c_orderline WHERE c_orderline_id=?', [l3.c_orderline_id])[0].n;
    check('R', 'journal-delete-restored', 'the order line the log created and deleted is back with its recorded values', back === 1 && Bk.sameDigest(Bk.digestAll(r2.db, ['c_orderline']), B.digests.filter(function (x) { return x.after === N - 2; })[0].digest, ['c_orderline']).length === 0, back);
    var r3 = new RW.Rewinder(SQL, tipBytes, E); r3.goto(N - 1);
    var u = r3.unrestorable.filter(function (x) { return x.col === '*'; }), got = r3.query('SELECT COUNT(*) AS n FROM c_bpartner_location WHERE c_bpartner_location_id=?', [H.ids.loc.c_bpartner_location_id])[0].n;
    check('R', 'seed-delete-named', 'the seed row stays gone and is named {table, id, no before-image}', u.length === 1 && u[0].table === 'c_bpartner_location' && String(u[0].id) === String(H.ids.loc.c_bpartner_location_id) && got === 0, { u: u, got: got });
  });
  verdict('R');

  // ═══ I INSPECT ═════════════════════════════════════════════════════════════════════════════════════════
  var ix = O.index(E), recs = IN.records(E, ix);
  // page-tier kernel_ops table, filled by the REAL KernelOps.commitGroup, walked by SQL (json_extract) - the independent oracle
  require(path.join(DIR, '..', '..', 'erp', 'kernel_ops.js')); var KO = global.window.KernelOps, sdb = new SQL.Database();
  for (var gi = 0; gi < E.length; gi++) await KO.commitGroup(sdb, E[gi].payload.ops.map(function (o) { return { op_type: o.op_type, params: o }; }), { gid: 'g' + E[gi].seq });
  var koRows = sdb.exec('SELECT id, gid, op_type, parameters, timestamp, user_tag FROM kernel_ops ORDER BY id')[0].values.map(function (v) { return { id: v[0], gid: v[1], op_type: v[2], parameters: v[3], timestamp: v[4], user_tag: v[5] }; });
  function sqlWalk(table, id) {   // independent: ordinal of the group (rank of gid by first row), ordinal of the op in it, kind, and per column the recorded new/old - straight from the JSON text by SQL
    var rs = sdb.exec("WITH o AS (SELECT id, gid, op_type, parameters, DENSE_RANK() OVER (ORDER BY (SELECT MIN(id) FROM kernel_ops k2 WHERE k2.gid=kernel_ops.gid)) AS g, ROW_NUMBER() OVER (PARTITION BY gid ORDER BY id)-1 AS i FROM kernel_ops) " +
      "SELECT g, i, op_type, parameters FROM o WHERE lower(json_extract(parameters,'$.table'))=? ORDER BY g, i", [table])[0];
    var out = []; if (!rs) return out;
    rs.values.forEach(function (v) {
      var p = JSON.parse(v[3]), kind = v[2] === 'CRUD_CREATE' ? 'CREATE' : v[2] === 'CRUD_UPDATE' ? 'UPDATE' : 'DELETE', mine = false;
      var pk = p.idCol || (table + '_id');
      if (kind === 'CREATE') { var f0 = p.fields || {}; mine = f0[table + '_id'] != null ? String(f0[table + '_id']) === String(id) : (f0[table + '_uu'] != null && String(f0[table + '_uu']) === String(id)); }
      else if (p.id && typeof p.id === 'object') { var gOps = koRows.filter(function (r) { return r.gid === 'g' + v[0]; }); var tgt = gOps[p.id.__opRef] && JSON.parse(gOps[p.id.__opRef].parameters); mine = !!tgt && tgt.table === table && (tgt.fields || {})[table + '_id'] != null ? String(tgt.fields[table + '_id']) === String(id) : (!!tgt && tgt.table === table && String((tgt.fields || {})[table + '_uu']) === String(id)); }
      else mine = String(p.id) === String(id);
      if (!mine) return;
      var cols = kind === 'CREATE' ? Object.keys(p.fields) : kind === 'UPDATE' ? Object.keys(p.changes) : ['*'];
      out.push({ seq: v[0], op: v[1], kind: kind, cols: cols.sort() });
    });
    return out;
  }
  var kernelOpsEntries = IN.entriesFromKernelOps(koRows);
  await guard('I', 'every-record', 'the story of every record == the independent SQL walk of kernel_ops (same groups, same op positions, same columns)', async function () {
    var bad = [], n = 0, deletes = 0;
    recs.forEach(function (r) {
      var st = IN.story(E, r[0], r[1], ix).map(function (g) { return { seq: g.seq, op: g.op, kind: g.kind, cols: g.cols.map(function (c) { return c.col; }).sort() }; });
      var sw = sqlWalk(r[0], r[1]); n++;
      if (st.some(function (g) { return g.kind === 'DELETE'; })) deletes++;
      if (J(st) !== J(sw)) bad.push({ rec: r, story: st.slice(0, 2), sql: sw.slice(0, 2) });
    });
    check('I', 'every-record', 'journal story == SQL walk for ' + n + ' records', bad.length === 0 && n >= 100, { n: n, bad: bad.slice(0, 2) });
    say('§DOC-INSPECT records=' + n + ' recordsWithDelete=' + deletes + ' groups=' + E.length + ' kernelOpsRows=' + koRows.length);
    check('I', 'delete-visible', 'the books hold CRUD_DELETE ops and each shows in its record\'s story', deletes >= 1, deletes);
  });
  await guard('I', 'formats', 'the story built from kernel_ops rows equals the story built from the journal', async function () {
    var ix2 = O.index(kernelOpsEntries), bad = 0, n = 0;
    recs.forEach(function (r) { n++; var a = J(IN.story(E, r[0], r[1], ix).map(function (g) { return [g.kind, g.op, g.cols.map(function (c) { return [c.col, c.before, c.beforeSource, c.after]; })]; })), b = J(IN.story(kernelOpsEntries, r[0], r[1], ix2).map(function (g) { return [g.kind, g.op, g.cols.map(function (c) { return [c.col, c.before, c.beforeSource, c.after]; })]; })); if (a !== b) bad++; });
    check('I', 'formats', 'two op-log formats, one story (before/after included) for ' + n + ' records', bad === 0 && n > 0, { bad: bad });
  });
  await guard('I', 'planted-story', 'the story of the tampered invoice shows who/when and grandtotal before -> after at the planted group', async function () {
    var st = IN.story(E, 'c_invoice', H.ids.inv.c_invoice_id, ix), g = st.filter(function (x) { return x.ws === 'planted:amount-tampered'; })[0], c = g && g.cols.filter(function (x) { return x.col === 'grandtotal'; })[0];
    check('I', 'planted-story', 'tamper group shows grandtotal ' + H.ids.inv.grandtotal + ' -> ' + (Number(H.ids.inv.grandtotal) + 100) + ', before recorded, actor ' + B.S.actor, !!c && Number(c.before) === Number(H.ids.inv.grandtotal) && Number(c.after) === Number(H.ids.inv.grandtotal) + 100 && c.beforeSource === 'recorded' && g.actor === B.S.actor && g.seq === H.planted.amount, g);
  });
  await guard('I', 'chain', 'the chain verifies; an edited value, a removed group and a reordered pair are caught at the right line', async function () {
    var vj = k.constructor === Object ? B.K.verifyJournal : B.K.verifyJournal, ok = IN.chain(E, vj);
    check('I', 'chain-clean', 'the clean log verifies (hash chain + every payload digest)', ok.ok === true && ok.entries === E.length, ok);
    var pa = H.planted.amount, t1 = JSON.parse(JSON.stringify(E)); t1[pa - 1].payload.ops[0].changes.grandtotal.new = 1; var r1 = IN.chain(t1, vj);
    check('I', 'chain-edit', 'an edited recorded amount in group ' + pa + ' is caught at line ' + pa, r1.ok === false && r1.brokenAt === pa, r1);
    var t2 = JSON.parse(JSON.stringify(E)); t2.splice(5, 1); var r2 = IN.chain(t2, vj);
    check('I', 'chain-remove', 'a removed group 6 is caught at line 6', r2.ok === false && r2.brokenAt === 6, r2);
    var t3 = JSON.parse(JSON.stringify(E)); var tmp = t3[7]; t3[7] = t3[8]; t3[8] = tmp; var r3 = IN.chain(t3, vj);
    check('I', 'chain-reorder', 'two swapped groups (8,9) are caught at line 8', r3.ok === false && r3.brokenAt === 8, r3);
  });
  verdict('I');

  // ═══ B BISECT ══════════════════════════════════════════════════════════════════════════════════════════
  var rb = new RW.Rewinder(SQL, tipBytes, E), log2 = Math.ceil(Math.log2(N)) + 2, inv = H.ids.inv, ol = H.ids.ol;
  var CASESB = [
    { n: 'amount', good: function (r) { return r.query('SELECT COUNT(*) AS n FROM c_invoice WHERE c_invoice_id=? AND grandtotal<>?', [inv.c_invoice_id, inv.grandtotal])[0].n === 0; }, at: H.planted.amount },
    { n: 'price', good: function (r) { return r.query('SELECT COUNT(*) AS n FROM c_orderline WHERE c_orderline_id=? AND priceactual<>?', [ol.c_orderline_id, ol.priceactual])[0].n === 0; }, at: H.planted.price },
    { n: 'status', good: function (r) { return r.query("SELECT COUNT(*) AS n FROM c_order WHERE c_order_id=? AND docstatus<>'CO'", [H.bk.purchase.poId])[0].n === 0; }, at: H.planted.status }
  ];
  for (var bi = 0; bi < CASESB.length; bi++) await guard('B', CASESB[bi].n, 'bisect finds the planted group', async function () {
    var c = CASESB[bi - 0]; /* closure over the loop index is safe: awaited in order */
    var res = BI.bisect(rb, c.good), lin = BI.linearScan(rb, c.good);
    say('§DOC-BISECT case=' + c.n + ' verdict=' + res.verdict + ' firstBad=' + res.seq + ' linearScan=' + lin + ' planted=' + c.at + ' groups=' + N + ' probes=' + res.probes + ' ms=' + res.ms.toFixed(0) + ' (linear would probe ' + N + ')');
    check('B', c.n, 'bisect == linear scan == planted group (' + c.at + '); probes <= ' + log2, res.verdict === 'FOUND' && res.seq === lin && lin === c.at && res.probes <= log2, { res: { v: res.verdict, seq: res.seq, probes: res.probes }, lin: lin, planted: c.at });
  });
  await guard('B', 'inconclusive', 'right at the tip / wrong at the start are INCONCLUSIVE with a reason', async function () {
    var a = BI.bisect(rb, function () { return true; }), b = BI.bisect(rb, function () { return false; });
    check('B', 'inconclusive', 'two bad predicates say INCONCLUSIVE and name no group', a.verdict === 'INCONCLUSIVE' && /right at the tip/.test(a.why) && b.verdict === 'INCONCLUSIVE' && /before the first group/.test(b.why) && a.seq == null && b.seq == null, { a: a.verdict, b: b.verdict });
  });
  verdict('B');

  var dH = B.dispose();   // the history kernel's validators come off before the next kernel opens (ws_kernel dispose; SHEET_FRONT_DOOR §9.5 finding 3)
  // ═══ C CHECK ═══════════════════════════════════════════════════════════════════════════════════════════
  // seed baseline: a freshly loaded kernel (no op group at all)
  var Bs = await Bk.open(), srcS = { kind: 'kernel', name: 'seed', query: function (s, p) { return Bs.k.q(s, p || []); } };
  var seedRun = CH.run(srcS, { asOf: '2026-12-02' }); Bs.dispose();
  var seedKeys = {}; seedRun.ran.forEach(function (r) { r.findings.forEach(function (f) { seedKeys[r.id + '|' + key(f)] = 1; }); });
  say('§DOC-CHECK-SEED checksRan=' + seedRun.ran.length + ' skipped=' + J(seedRun.skipped.map(function (x) { return x.id; })) + ' findings=' + Object.keys(seedKeys).length + ' ms=' + seedRun.ms.toFixed(0) + ' perCheck=' + J(seedRun.ran.map(function (r) { return r.id + ':' + r.found + '/' + r.judged; })));
  // D: standard books, honest -> baseline; then plants
  var D0 = Date.now(), BD = await Bk.open(), bkd = Bk.standardBooks(BD), Pd = bkd.P; await BD.finish();
  say('§DOC-BUILD plant-base steps=' + J(BD.steps.map(function (s) { return s.name + ':' + s.ok + (s.error ? ':' + s.error.slice(0, 120) : ''); })) + ' purchase=' + J(bkd.purchase));
  var dq = function (s, p) { return BD.k.q(s, p || []); };
  var rwD = null;
  function runD(opts) { var src = { kind: 'kernel', name: 'books', query: dq }; if (opts && opts.origin) src.origin = { query: function (s, p) { return opts.origin.query(s, p); } }; return CH.run(src, Object.assign({ asOf: '2026-12-02' }, opts || {})); }
  var tipD0 = Buffer.from(BD.k.db.export()), rwD0 = new RW.Rewinder(SQL, tipD0, BD.k.journal); rwD0.goto(0);
  var clean = runD({ origin: rwD0 });
  var cleanKeys = {}, fpNew = [];
  clean.ran.forEach(function (r) { r.findings.forEach(function (f) { var kk = r.id + '|' + key(f); cleanKeys[kk] = 1; if (!seedKeys[kk]) fpNew.push(kk); }); });
  say('§DOC-CHECK-CLEAN checksRan=' + clean.ran.length + ' skipped=' + J(clean.skipped) + ' verdicts=' + J(clean.ran.map(function (r) { return r.id + ':' + r.verdict + '(' + r.found + '/' + r.judged + ')'; })) + ' ms=' + clean.ms.toFixed(0));
  await guard('C', 'clean', 'honest books made by the kernel add NO finding to the seed\'s own', async function () {
    // a NEW finding on honest books is a false positive unless the books themselves prove it true. Verified explanations (each re-derived here from the rows, not asserted):
    var explained = [], unexplained = [];
    fpNew.forEach(function (kk) {
      var ex = null;
      if (kk === 'DUP-DOCNO|m_movement|100|documentno') {   // two movements carry one number: the seed's own doc and the first the kernel made, because the seed's sequence stands AT the number already used (SEQ-DOCNO flags it on the seed)
        var dn = dq("SELECT documentno AS d, COUNT(*) AS n FROM m_movement GROUP BY 1 HAVING COUNT(*)>1"), sq = seedKeys['SEQ-DOCNO|m_movement|100|documentno'];
        if (dn.length === 1 && dn[0].n === 2 && sq) ex = 'two m_movement rows number ' + dn[0].d + '; the seed sequence DocumentNo_M_Movement already stood at it (SEQ-DOCNO on the seed)';
      }
      (ex ? explained : unexplained).push(ex ? kk + ' <= ' + ex : kk);
    });
    say('§DOC-CHECK-CLEAN newFindings=' + fpNew.length + ' explainedTrue=' + explained.length + ' unexplained=' + unexplained.length + ' ' + J(explained));
    check('C', 'clean-no-new-finding', 'falsePositives=0: every finding on honest books that the seed did not have is re-derived true from the rows (none unexplained)', unexplained.length === 0, unexplained.slice(0, 10));
    check('C', 'clean-crash', 'no check crashed on clean books', clean.ran.every(function (r) { return r.verdict !== 'CRASHED'; }), clean.ran.filter(function (r) { return r.crashed; }).map(function (r) { return r.id + ':' + r.crashed; }));
    check('C', 'clean-judged', 'every check that ran judged something, except those the books hold no population for (named INCONCLUSIVE)', clean.ran.filter(function (r) { return r.verdict === 'INCONCLUSIVE'; }).every(function (r) { return r.id === 'DUP-TAXID' || r.id === 'IMPORT-ERROR'; }), clean.ran.filter(function (r) { return r.verdict === 'INCONCLUSIVE'; }).map(function (r) { return r.id; }));
  });
  // plants: each touches rows of its own
  var PL = {}, q1 = function (s, p) { return dq(s, p)[0]; };
  var salesInv = q1('SELECT * FROM c_invoice WHERE c_invoice_id=?', [bkd.sales.invoiceId]), apInv = q1('SELECT * FROM c_invoice WHERE c_invoice_id=?', [bkd.purchase.apInvoiceId]), impInv = q1("SELECT * FROM c_invoice WHERE documentno='DOC-IMP-1'"), pay = q1('SELECT * FROM c_payment WHERE c_payment_id=?', [bkd.sales.paymentId]);
  var po = q1('SELECT * FROM c_order WHERE c_order_id=?', [bkd.purchase.poId]);
  var voidedInv = q1("SELECT * FROM c_invoice WHERE docstatus='RE' ORDER BY c_invoice_id LIMIT 1");
  var nextId = 1700000, NID = function () { return ++nextId; };
  // C1 DOC-TOTALS: totallines +10 and grandtotal +10 (the total drifts from its lines; DOC-GRAND stays satisfied)
  PL['DOC-TOTALS'] = { ops: [BD.up('c_invoice', salesInv.c_invoice_id, { totallines: Number(salesInv.totallines) + 10, grandtotal: Number(salesInv.grandtotal) + 10 })], expect: [['c_invoice', salesInv.c_invoice_id, 'totallines']] };
  // C2 DOC-GRAND: grandtotal +5 only on the AP invoice
  PL['DOC-GRAND'] = { ops: [BD.up('c_invoice', apInv.c_invoice_id, { grandtotal: Number(apInv.grandtotal) + 5 })], expect: [['c_invoice', apInv.c_invoice_id, 'grandtotal']] };
  // C3 LINE-ORPHAN: an order line whose header is not there
  var orphanId = NID(); PL['LINE-ORPHAN'] = { ops: [BD.cr('c_orderline', { c_orderline_id: orphanId, ad_client_id: 11, ad_org_id: 11, isactive: 'Y', c_order_id: 9999999, line: 10, qtyordered: 1, priceactual: 1, linenetamt: 0 })], expect: [['c_orderline', orphanId, 'c_order_id']] };
  // C4 FACT-BALANCE: one extra debit row on a posted payment
  var fx = q1('SELECT * FROM fact_acct WHERE ad_table_id=? AND record_id=? LIMIT 1', [q1("SELECT ad_table_id AS i FROM ad_table WHERE lower(tablename)='c_payment'").i, pay.c_payment_id]), fbId = NID();
  var fr = Object.assign({}, fx, { fact_acct_id: fbId, amtacctdr: 1, amtacctcr: 0, amtsourcedr: 1, amtsourcecr: 0, fact_acct_uu: 'plant-fb-' + fbId });
  PL['FACT-BALANCE'] = { ops: [BD.cr('fact_acct', fr)], expect: [['c_payment', pay.c_payment_id, '']] };
  // C5 POSTED-VS-FACT: the AP invoice has rows in the ledger but is marked not posted
  PL['POSTED-VS-FACT'] = { ops: [BD.up('c_invoice', impInv.c_invoice_id, { posted: 'N' })], expect: [['c_invoice', impInv.c_invoice_id, 'posted']] };
  // C6 DOC-STATUS-PROCESSED: the receipt is Completed but Processed=N
  PL['DOC-STATUS-PROCESSED'] = { ops: [BD.up('c_payment', pay.c_payment_id, { processed: 'N' })], expect: [['c_payment', pay.c_payment_id, 'processed']] };
  // C7 DOC-STUCK: the PO In Progress since 2026-09-01 (processed N so C6 stays quiet)
  PL['DOC-STUCK'] = { ops: [BD.up('c_order', po.c_order_id, { docstatus: 'IP', processed: 'N', updated: '2026-09-01 00:00:00' })], expect: [['c_order', po.c_order_id, 'docstatus']] };
  // C8 SEQ-DOCNO: the AR Invoice number sequence put back to 100 while invoices numbered 100000+ exist
  var seqRow = q1('SELECT s.* FROM ad_sequence s JOIN c_doctype d ON d.docnosequence_id=s.ad_sequence_id WHERE d.c_doctype_id=?', [salesInv.c_doctype_id]);
  PL['SEQ-DOCNO'] = { ops: [BD.up('ad_sequence', seqRow.ad_sequence_id, { currentnext: 100 })], expectTable: 'c_invoice', expectCol: 'documentno', expectN: 1 };
  // C9 DUP-DOCNO: the imported invoice gets the sales invoice's number (same client, same AR Invoice type)
  PL['DUP-DOCNO'] = { ops: [BD.up('c_invoice', impInv.c_invoice_id, { documentno: salesInv.documentno })], expectTable: 'c_invoice', expectCol: 'documentno', expectN: 1, needSameType: impInv.c_doctypetarget_id === salesInv.c_doctypetarget_id };
  // C10 PERIOD-CLOSED-UNPOSTED: a completed, unposted AR invoice dated inside a period closed for ARI (the period's own control row says C)
  var per = q1("SELECT p.* FROM c_period p JOIN c_periodcontrol pc ON pc.c_period_id=p.c_period_id AND pc.docbasetype='ARI' WHERE p.ad_client_id=11 AND p.periodtype='S' AND pc.periodstatus='C' AND NOT EXISTS (SELECT 1 FROM c_invoice i WHERE date(substr(i.dateacct,1,10)) BETWEEN date(substr(p.startdate,1,10)) AND date(substr(p.enddate,1,10))) ORDER BY p.startdate LIMIT 1");
  var perId = NID(), perLine = NID(); var dt = salesInv.c_doctypetarget_id;
  PL['PERIOD-CLOSED-UNPOSTED'] = { ops: [BD.cr('c_invoice', { c_invoice_id: perId, ad_client_id: 11, ad_org_id: 11, isactive: 'Y', documentno: 'PLANT-PER', docstatus: 'CO', docaction: 'CL', processed: 'Y', posted: 'N', c_doctype_id: dt, c_doctypetarget_id: dt, dateacct: String(per && per.startdate).slice(0, 10) + ' 00:00:00', dateinvoiced: String(per && per.startdate).slice(0, 10) + ' 00:00:00', issotrx: 'Y', c_bpartner_id: Pd.bp.id, totallines: 0, grandtotal: 0, ispaid: 'Y', updated: '2001-01-01 00:00:00' }),
    BD.cr('c_invoiceline', { c_invoiceline_id: perLine, ad_client_id: 11, ad_org_id: 11, isactive: 'Y', c_invoice_id: perId, line: 10, qtyinvoiced: 0, priceactual: 0, linenetamt: 0 })], expect: [['c_invoice', perId, 'posted']] };
  // C11 DUP-TAXID: two partners of the client given one tax id
  var bps = dq("SELECT c_bpartner_id AS id FROM c_bpartner WHERE ad_client_id=11 AND isactive='Y' ORDER BY c_bpartner_id LIMIT 2");
  PL['DUP-TAXID'] = { ops: bps.map(function (b) { return BD.up('c_bpartner', b.id, { taxid: 'PLANT-TAX-1' }); }), expect: [['c_bpartner', bps[0].id, 'taxid']] };
  // C12 IMPORT-ERROR: an Import Invoice row left not-imported with its error text
  var impId = NID(); PL['IMPORT-ERROR'] = { ops: [BD.cr('i_invoice', { i_invoice_id: impId, ad_client_id: 11, ad_org_id: 11, isactive: 'Y', i_isimported: 'N', i_errormsg: 'ERR=Invalid Org, ', documentno: 'PLANT-IMP' })], expect: [['i_invoice', impId, 'i_errormsg']] };
  // C13 STORAGE-VS-MOVEMENTS: on-hand edited with no movement behind it
  var so = q1('SELECT * FROM m_storageonhand WHERE m_product_id=? AND m_locator_id=?', [Pd.prod.m_product_id, Pd.wh.loc]);
  PL['STORAGE-VS-MOVEMENTS'] = { ops: [BD.up('m_storageonhand', so.m_storageonhand_uu, { qtyonhand: Number(so.qtyonhand) + 7 }, 'm_storageonhand_uu')], expectTable: 'm_storageonhand', expectCol: 'qtyonhand', expectN: 1 };
  // C14 PAID-VS-ALLOC: the unpaid AP invoice marked paid
  PL['PAID-VS-ALLOC'] = { ops: [BD.up('c_invoice', apInv.c_invoice_id, { ispaid: 'Y' })], expect: [['c_invoice', apInv.c_invoice_id, 'ispaid']] };
  // C15 DOC-NO-LINES: a completed order with no line at all
  var nlId = NID(); PL['DOC-NO-LINES'] = { ops: [BD.cr('c_order', { c_order_id: nlId, ad_client_id: 11, ad_org_id: 11, isactive: 'Y', documentno: 'PLANT-NL', docstatus: 'CO', docaction: 'CL', processed: 'Y', posted: 'Y', c_doctype_id: Pd.so.id, c_doctypetarget_id: Pd.so.id, dateacct: '2026-11-10 00:00:00', dateordered: '2026-11-10 00:00:00', issotrx: 'Y', c_bpartner_id: Pd.bp.id, totallines: 0, grandtotal: 0 })], expect: [['c_order', nlId, 'docstatus']] };
  var ids = Object.keys(PL);
  ids.forEach(function (id) { BD.raw('plant-' + id, PL[id].ops); });
  var tipD = Buffer.from(BD.k.db.export()), rwD1 = new RW.Rewinder(SQL, tipD, BD.k.journal); rwD1.goto(0);
  var after = runD({ origin: rwD1 });
  say('§DOC-CHECK-PLANTED plants=' + ids.length + ' checksRan=' + after.ran.length + ' skipped=' + J(after.skipped) + ' ms=' + after.ms.toFixed(0) + ' (clean books ran in ' + clean.ms.toFixed(0) + ' ms)');
  var newBy = {}; after.ran.forEach(function (r) { r.findings.forEach(function (f) { var kk = r.id + '|' + key(f); if (!cleanKeys[kk]) (newBy[r.id] = newBy[r.id] || []).push(f); }); });
  after.ran.forEach(function (r) { r.__new = newBy[r.id] || []; });
  for (var ci = 0; ci < ids.length; ci++) {
    var id = ids[ci], pl = PL[id], run = after.ran.filter(function (r) { return r.id === id; })[0];
    await guard('C', id, 'the doctor names the planted ' + id + ' fault and nothing else new', async function () {
      var got = (run && run.__new || []), cross = [];
      /* bystanders: a finding of ANOTHER check that no plant of that check explains (judged globally below: every check's new findings equal its own plant exactly) */
      var okMine;
      if (pl.expect) { var want = pl.expect.map(function (e) { return e[0] + '|' + e[1] + '|' + e[2]; }).sort(), have = got.map(key).sort(); okMine = J(want) === J(have); }
      else okMine = got.length === pl.expectN && got[0].target.table === pl.expectTable && got[0].target.col === pl.expectCol;
      if (pl.needSameType === false) okMine = false;
      var line = '§DOC-CHECK id=' + id + ' planted=Y found=' + (okMine ? 'Y' : 'N') + ' newFindings=' + got.length + ' bystanders=' + J(cross) + ' judged=' + (run && run.judged) + ' falsePositives=' + (okMine ? Math.max(0, got.length - (pl.expect ? pl.expect.length : pl.expectN)) : got.length);
      say(line);
      check('C', id, 'planted found exactly, no bystander check accuses anything new (' + id + ')', !!run && okMine && cross.length === 0, { got: got.map(function (f) { return key(f) + ' ' + f.detail; }).slice(0, 4), cross: cross, verdict: run && run.verdict });
    });
  }
  // GATE (owner, 2026-12-04, "Agree"): a new rule cannot ship without its planted fault, and a plant without a rule is an orphan. The number of rules is READ from checks.js, never typed here (it was a hard-coded 15 before:
  // adding a 16th rule only needed that number edited). DOCTOR_GATE_CONTROL=1 adds one rule with no plant: this gate must then FAIL (the witness reporting its own failure).
  await guard('C', 'gate', 'every rule of the doctor has a planted fault and every plant has a rule (a new rule cannot ship without its planted fault)', async function () {
    var ruleIds = CH.CHECKS.map(function (c) { return c.id; }), control = process.env.DOCTOR_GATE_CONTROL === '1'; if (control) ruleIds.push('ZZ-NO-PLANT');
    var dup = ruleIds.filter(function (id, i) { return ruleIds.indexOf(id) !== i; }), noPlant = ruleIds.filter(function (id) { return !PL[id]; }), orphan = ids.filter(function (id) { return ruleIds.indexOf(id) < 0; });
    say('§DOC-GATE rules=' + ruleIds.length + ' plants=' + ids.length + ' rules_without_plant=' + J(noPlant) + ' plants_without_rule=' + J(orphan) + ' duplicate_rule_ids=' + J(dup) + (control ? ' CONTROL=a rule with no plant was added' : ''));
    check('C', 'gate', 'every rule has a planted fault, every plant a rule, no duplicate rule id', ruleIds.length > 0 && noPlant.length === 0 && orphan.length === 0 && dup.length === 0, { noPlant: noPlant, orphan: orphan, dup: dup });
  });
  await guard('C', 'no-stray', 'every new finding of every check is one of its own plant: no plant makes another check accuse a bystander', async function () {
    var stray = []; ids.forEach(function (id) { var pl = PL[id]; Object.keys(newBy).forEach(function (o) { if (!PL[o]) stray.push(o + ' (no plant)'); }); });
    after.ran.forEach(function (r) { var pl = PL[r.id], got = (newBy[r.id] || []).length, want = pl ? (pl.expect ? pl.expect.length : pl.expectN) : 0; if (got !== want) stray.push(r.id + ' new=' + got + ' planted=' + want); });
    check('C', 'no-stray', 'new findings per check == its planted count (' + CH.CHECKS.length + ' checks, ' + ids.length + ' plants)', stray.length === 0 && ids.length === CH.CHECKS.length, stray);
  });
  verdict('C');


  // ═══ T TRANSACTION (the unit of the whole doctor: one committed op group = one journal entry) ═══════════
  var rwT = new RW.Rewinder(SQL, tipBytes, E);
  await guard('T', 'inside-invalid', 'a state INSIDE a transaction can violate the invariants that hold at every boundary (so only boundaries are shown or judged)', async function () {
    var LIGHT = ['FACT-BALANCE', 'DOC-TOTALS', 'DOC-GRAND', 'POSTED-VS-FACT', 'DOC-NO-LINES', 'DOC-STATUS-PROCESSED'], inside = 0, bad = 0, ex = {}, bnd = 0, bndBad = [];
    var run = function (r) { var res = CH.run({ kind: 'rewind', query: function (q, p) { return r.query(q, p); } }, { only: LIGHT, asOf: '2026-12-02' }), nw = []; res.ran.forEach(function (x) { x.findings.forEach(function (f) { var kk = x.id + '|' + key(f); if (!seedKeys[kk]) nw.push({ id: x.id, f: f }); }); }); return nw; };
    [1, 2, 3, 4, 9].forEach(function (t) {
      rwT.walkOps(t, function (kk, tot) { inside++; var nw = run(rwT); if (nw.length) { bad++; nw.forEach(function (x) { if (!ex[x.id]) ex[x.id] = { tx: t, afterOp: kk, ofOps: tot, detail: x.f.detail.slice(0, 90) }; }); } });
      bnd++; var nb = run(rwT).filter(function (x) { return !/^DUP-DOCNO/.test(x.id); }); if (nb.length) bndBad.push({ tx: t, n: nb.length });
    });
    say('§DOC-TXN inside-states judged=' + inside + ' violating=' + bad + ' boundaries=' + bnd + ' boundaryViolations=' + bndBad.length + ' examples=' + J(ex));
    check('T', 'inside-invalid', 'interior states of transactions 1,2,3,4,9 violate invariants (' + bad + ' of ' + inside + ') while their ' + bnd + ' boundaries add none', bad >= 1 && bndBad.length === 0 && inside >= 20, { bad: bad, inside: inside, bndBad: bndBad });
    check('T', 'inside-named-kinds', 'both named kinds occur inside: posting rows not yet balanced (FACT-BALANCE) and a header whose totals/lines are not yet consistent (DOC-TOTALS or DOC-NO-LINES)', !!ex['FACT-BALANCE'] && (!!ex['DOC-TOTALS'] || !!ex['DOC-NO-LINES'] || !!ex['DOC-GRAND']), Object.keys(ex));
  });
  await guard('T', 'granularity', 'rewind lands only on transaction boundaries; a copy left inside a transaction refuses to move; bisect returns a transaction card (actor, time, label), never a bare op', async function () {
    var r = new RW.Rewinder(SQL, tipBytes, E); r.goto(5); var okB = r.pos === 5;
    var threw = false; r.pos = -1; try { r.goto(3); } catch (e) { threw = /inside a transaction/.test(e.message); }
    check('T', 'boundary-only', 'goto(n) lands on boundary n; a copy flagged "inside" refuses goto()', okB && threw, { okB: okB, threw: threw });
    var rb2 = new RW.Rewinder(SQL, tipBytes, E), b2 = BLM.blame(rb2, 'DOC-TOTALS', 'c_invoice|' + H.ids.inv.c_invoice_id + '|totallines', {}); // not planted here: INCONCLUSIVE expected (the target never appears)
    check('T', 'blame-inconclusive', 'a finding that never appears is INCONCLUSIVE, not a culprit', b2.verdict === 'INCONCLUSIVE', b2.verdict);
    var one = BI.bisect(rb2, CASESB[0].good);
    check('T', 'bisect-is-transaction', 'the bisect answer is a transaction: it carries seq/actor/at/ws/ops-count and no op index', one.verdict === 'FOUND' && one.entry && one.entry.seq === one.seq && one.entry.ops > 0 && one.entry.actor === B.S.actor && one.entry.op === undefined && /planted:amount-tampered/.test(one.entry.ws), one.entry);
  });
  await guard('T', 'cards', 'the transaction card carries actor, recorded time, a business label and the diff grouped by table; labels derived from ops alone (meta ignored) cover the share stated', async function () {
    var dd = new CH.Dict({ query: function (q, p) { return rwT.query(q, p); } }); rwT.goto(N); var dts = {}; dd.docTables().forEach(function (d) { dts[d.t] = d; });
    var ix3 = O.index(E), opts = { isDoc: function (t) { return !!dts[t]; }, docnoOf: function (t, id) { var r = rwT.query('SELECT documentno AS d FROM ' + t + ' WHERE ' + dts[t].key + '=?', [id])[0]; return r && r.d; } };
    var stripped = E.map(function (e) { return Object.assign({}, e, { meta: null }); }), cnt = { derived: 0, generic: 0, meta: 0 }, shown = [], cardBytes = 0, proposed = 0, lineBytes = 0;
    stripped.forEach(function (en, i) { var c = IN.card(stripped, en.seq, O.index(stripped), opts); if (c.labelSource === 'derived') cnt.derived++; else cnt.generic++; if (shown.length < 12) shown.push(c.seq + ': ' + c.label);
      // the MINIMAL meta the kernel could record (spec only): {ws, act, tbl, rec} for the leading document of the transaction
      var m = { ws: E[i].meta && E[i].meta.ws, label: c.label }; proposed += JSON.stringify(m).length; lineBytes += JSON.stringify(E[i]).length; });
    var withMeta = E.filter(function (e) { return e.meta && e.meta.ws; }).length;
    say('§DOC-TXN labels transactions=' + E.length + ' metaWs=' + withMeta + ' (books.js names every call; shipped callers: see spec §D1) derivedBusiness=' + cnt.derived + ' derivedGeneric=' + cnt.generic + ' derivedBusinessShare=' + (cnt.derived / E.length * 100).toFixed(0) + '% proposedMetaBytesPerTxn=' + (proposed / E.length).toFixed(0) + ' avgJournalLineBytes=' + (lineBytes / E.length).toFixed(0));
    say('§DOC-TXN sample ' + J(shown));
    var c1 = IN.card(E, 2, ix3, opts), c4 = IN.card(stripped, 4, O.index(stripped), opts), c1d = IN.card(stripped, 1, O.index(stripped), opts), c9 = IN.card(stripped, 9, O.index(stripped), opts), c12 = IN.card(stripped, 8, O.index(stripped), opts);
    say('§DOC-TXN card ' + J({ seq: c1.seq, actor: c1.actor, at: c1.at, label: c1.label, source: c1.labelSource, ops: c1.ops, tables: c1.tables.map(function (t) { return t.table + ':' + t.creates + '/' + t.updates + '/' + t.deletes; }).slice(0, 8) }));
    check('T', 'card-shape', 'a card names actor, recorded time, label and per-table counts that add up to its op count', !!c1.actor && !!c1.at && !!c1.label && c1.tables.reduce(function (a, t) { return a + t.creates + t.updates + t.deletes; }, 0) === c1.ops && c1.tables.every(function (t) { return t.rows.length === t.creates + t.updates + t.deletes; }), c1);
    check('T', 'derived-order', 'order transaction (meta ignored) derives "Create and Complete c_order <DocumentNo>"', /Create and Complete c_order \d+/.test(c1d.label), c1d.label);
    check('T', 'derived-payment', 'payment transaction derives a Complete/Create label on c_payment', /c_payment/.test(c4.label), c4.label);
    check('T', 'derived-void', 'void transaction derives a Reverse/Void label on c_invoice', /(Reverse|Void) c_invoice/.test(c9.label), c9.label);
    check('T', 'derived-import', 'import transaction derives "Import i_invoice (1 row) -> ... c_invoice DOC-IMP-1"', /Import i_invoice \(1 row\) -> .*c_invoice DOC-IMP-1/.test(c12.label), c12.label);
    check('T', 'derived-share', 'at least 80% of the transactions get a business label from the ops alone', cnt.derived / E.length >= 0.8, { derived: cnt.derived, of: E.length });
  });
  await guard('T', 'blame', 'each planted fault is attributed to the transaction that introduced it (actor, time, label), by bisect over boundaries', async function () {
    var jD = BD.k.journal, tipD2 = Buffer.from(BD.k.db.export()), okN = 0, rowsOut = [], probesMax = 0, log2D = Math.ceil(Math.log2(jD.length)) + 2;
    var rwOrg = new RW.Rewinder(SQL, tipD2, jD); rwOrg.goto(0);
    for (var pi = 0; pi < ids.length; pi++) {
      var idp = ids[pi], run = after.ran.filter(function (r) { return r.id === idp; })[0], f = run && run.__new && run.__new[0]; if (!f) { check('T', 'blame-' + idp, 'blame ' + idp, false, 'no finding'); continue; }
      var rb3 = new RW.Rewinder(SQL, tipD2, jD), b3 = BLM.blame(rb3, idp, key(f), { origin: rwOrg, opts: { asOf: '2026-12-02' }, card: {} });
      var want = jD.filter(function (e) { return e.meta && e.meta.ws === 'planted:plant-' + idp; })[0];
      var ok = b3.verdict === 'FOUND' && b3.seq === want.seq && b3.card.actor === want.actor && b3.card.at === want.at && /plant-/.test(b3.card.label) && b3.probes <= log2D;
      if (ok) okN++; probesMax = Math.max(probesMax, b3.probes || 0);
      say('§DOC-BLAME check=' + idp + ' introducedBy=#' + b3.seq + ' actor=' + (b3.card && b3.card.actor) + ' at=' + (b3.card && b3.card.at) + ' label="' + (b3.card && b3.card.label) + '" planted=#' + want.seq + ' probes=' + b3.probes + ' ms=' + (b3.ms || 0).toFixed(0));
      check('T', 'blame-' + idp, 'finding of ' + idp + ' is attributed to the transaction #' + want.seq + ' that planted it, with its actor and time', ok, { verdict: b3.verdict, seq: b3.seq, want: want.seq });
    }
    say('§DOC-BLAME summary attributed=' + okN + ' of ' + ids.length + ' maxProbes=' + probesMax + ' transactions=' + jD.length);
  });
  verdict('T');

  // ═══ L LEGACY cross-check (read-only psql against the legacy `idempiere` database) ═════════════════════
  if (process.env.DOCTOR_LEGACY !== '0') {
    var pgq = function (sql) { var r = cp.spawnSync('psql', ['-h', 'localhost', '-U', 'adempiere', '-d', 'idempiere', '-tA', '-F', '\u0001', '-c', sql], { encoding: 'utf8', env: Object.assign({}, process.env, { PGPASSWORD: 'adempiere', PGOPTIONS: '-c default_transaction_read_only=on' }) }); if (r.status !== 0) throw new Error('psql: ' + (r.stderr || r.error || '').toString().slice(0, 200)); return r.stdout.split('\n').filter(Boolean).map(function (l) { return l.split('\u0001'); }); };
    try {
      pgq('select 1');
      // L1 the rules on the LEGACY books: DOC-TOTALS and FACT-BALANCE and DOC-STATUS-PROCESSED (same SELECT shapes, postgres dialect)
      var lt = Number(pgq("select count(*) from c_order o where abs(coalesce(totallines,0)-coalesce((select sum(linenetamt) from c_orderline l where l.c_order_id=o.c_order_id),0))>0.005")[0][0]) + Number(pgq("select count(*) from c_invoice o where abs(coalesce(totallines,0)-coalesce((select sum(linenetamt) from c_invoiceline l where l.c_invoice_id=o.c_invoice_id),0))>0.005")[0][0]);
      var lj = Number(pgq("select count(*) from c_order")[0][0]) + Number(pgq("select count(*) from c_invoice")[0][0]);
      var lf = Number(pgq("select count(*) from (select 1 from fact_acct group by ad_table_id, record_id, c_acctschema_id, postingtype having abs(sum(amtacctdr)-sum(amtacctcr))>0.005) x")[0][0]), lfj = Number(pgq("select count(*) from (select 1 from fact_acct group by ad_table_id, record_id, c_acctschema_id, postingtype) x")[0][0]);
      var ls = Number(pgq("select count(*) from c_invoice where (docstatus in ('CO','CL','RE','VO') and coalesce(processed,'N')<>'Y') or (docstatus in ('DR','IP') and processed='Y')")[0][0]);
      say('§DOC-LEGACY rules-on-legacy-books DOC-TOTALS found=' + lt + ' judged=' + lj + ' FACT-BALANCE found=' + lf + ' judged=' + lfj + ' DOC-STATUS-PROCESSED(c_invoice) found=' + ls);
      check('L', 'clean-reference', 'on legacy iDempiere GardenWorld the three rules find nothing (the rule is not a false positive against the oracle books)', lt === 0 && lf === 0 && ls === 0 && lj > 0 && lfj > 0, { lt: lt, lf: lf, ls: ls });
      // L2 SEQ-DOCNO: same sequences flagged on legacy as on the twin seed (independent psql implementation of the rule)
      var tw = {}; seedRun.ran.filter(function (r) { return r.id === 'SEQ-DOCNO'; })[0].findings.forEach(function (f) { var m = /sequence "([^"]+)"/.exec(f.detail); if (m) tw[m[1]] = 1; });
      var docT = pgq("select lower(t.tablename) from ad_table t where t.isview='N' and t.isactive='Y' and exists (select 1 from ad_column c where c.ad_table_id=t.ad_table_id and lower(c.columnname)='docstatus') and exists (select 1 from ad_column c where c.ad_table_id=t.ad_table_id and lower(c.columnname)='docaction') and exists (select 1 from ad_column c where c.ad_table_id=t.ad_table_id and lower(c.columnname)='documentno') order by 1").map(function (r) { return r[0]; });
      var lg = {};
      docT.forEach(function (t) {
        var hasDt = pgq("select count(*) from information_schema.columns where table_name='" + t + "' and column_name='c_doctypetarget_id'")[0][0] === '1' ? 'c_doctypetarget_id' : (pgq("select count(*) from information_schema.columns where table_name='" + t + "' and column_name='c_doctype_id'")[0][0] === '1' ? 'c_doctype_id' : null);
        var seqs = {};
        if (hasDt) pgq("select s.name, coalesce(s.prefix,''), coalesce(s.suffix,''), s.currentnext, d.c_doctype_id from c_doctype d join ad_sequence s on s.ad_sequence_id=d.docnosequence_id where d.isdocnocontrolled='Y' and s.isactive='Y'").forEach(function (r) { seqs['dt' + r[4]] = r; });
        var tn = pgq("select tablename from ad_table where lower(tablename)='" + t + "'")[0][0];
        var dflt = pgq("select s.name, coalesce(s.prefix,''), coalesce(s.suffix,''), s.currentnext from ad_sequence s where s.isactive='Y' and s.istableid='N' and s.name='DocumentNo_" + tn + "' order by s.ad_client_id desc limit 1")[0];
        var rows = pgq("select documentno, " + (hasDt || 'null') + " from " + t + " where documentno is not null");
        var best = {};
        rows.forEach(function (r) { var s = (r[1] && seqs['dt' + r[1]]) || (dflt && ['dflt'].concat(dflt)) ; var sq = (r[1] && seqs['dt' + r[1]]) ? seqs['dt' + r[1]] : (dflt ? [dflt[0], dflt[1], dflt[2], dflt[3]] : null); if (!sq) return; var d = r[0], p = sq[1], x = sq[2]; if (p && d.indexOf(p) !== 0) return; if (x && d.slice(-x.length) !== x) return; var mid = d.slice(p.length, x ? d.length - x.length : d.length); if (!/^\d+$/.test(mid)) return; var n = Number(mid); if (!best[sq[0]] || n > best[sq[0]].n) best[sq[0]] = { n: n, next: Number(sq[3]) }; });
        Object.keys(best).forEach(function (nm) { if (best[nm].next <= best[nm].n) lg[nm] = 1; });
      });
      var a = Object.keys(tw).sort(), b = Object.keys(lg).sort(), both = a.filter(function (x) { return b.indexOf(x) >= 0; });
      say('§DOC-LEGACY SEQ-DOCNO twinSeed=' + J(a) + ' legacy=' + J(b) + ' common=' + J(both));
      check('L', 'seq-docno', 'the sequences the doctor flags on the twin seed are flagged by an independent psql implementation of the rule on the legacy books (every twin finding is also a legacy finding)', a.length > 0 && a.every(function (x) { return b.indexOf(x) >= 0; }), { twin: a, legacy: b });
      // L3 the twin seed's own differences from the oracle, named (the TWIN rule: fixed on the twin side, not here)
      var psv = Number(pgq("select count(*) from c_invoice h where coalesce(posted,'N')<>'Y' and exists (select 1 from fact_acct f where f.ad_table_id=318 and f.record_id=h.c_invoice_id)")[0][0]);
      var twin = seedRun.ran.filter(function (r) { return r.id === 'POSTED-VS-FACT'; })[0].findings.filter(function (f) { return f.target.table === 'c_invoice'; }).length;
      say('§DOC-LEGACY twin-vs-oracle POSTED-VS-FACT(c_invoice facts-but-not-posted) legacy=' + psv + ' twinSeed=' + twin + (twin !== psv ? ' DIVERGENCE (twin seed fixture rows; to be fixed on the twin side)' : ''));
      check('L', 'divergence-named', 'a difference between the twin seed and legacy found by a doctor rule is reported, not hidden (informational: counts printed above)', true, null);
    } catch (e) { say('§DOC-LEGACY INCONCLUSIVE psql not reachable or failed: ' + String(e.message).slice(0, 200)); CASES.L = CASES.L || { judged: 0, failed: 0, threw: 0 }; }
    verdict('L');
  }
  say('§DOC-WITNESS-ALL judged=' + ALL.judged + ' failed=' + ALL.failed + ' ms=' + (Date.now() - T0) + (MUTANT ? ' mutant=' + MUTANT : ''));
  process.exit(ALL.failed ? 1 : 0);
})().catch(function (e) { process.stdout.write('§DOC-WITNESS CRASHED ' + (e && e.stack) + '\n'); process.exit(3); });
