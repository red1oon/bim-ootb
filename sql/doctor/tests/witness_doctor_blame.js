#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-LENS-BLAME + W-LENS-BLAME-INCONCLUSIVE (bim-compiler prompts/SQL_DOCTOR.md §D11.18). READ THE LOG after every run: every verdict is a §BLAME line; the exit code is not the evidence.
//   INCONCLUSIVE when nothing was judged.
// THE ISSUE it proves/disproves: BLAME in the page runs FORWARD from the immutable base over the signed sidecar's kernel_ops (the page's own shape, filled by the REAL KernelOps.commitGroup). It must
//   (a) name the transaction that PLANTED a fault, equal to the linear scan, within ceil(log2 N)+2 probes, and write nothing (base + sidecar bytes unchanged);           -> "blame names a bystander / writes"
//   (b) give the SAME culprit as the node journal path (tip bytes, reverse first);                                                                                        -> "the two front ends disagree"
//   (c) never invent a culprit: a finding already in the seed, a fault repaired before the tip, a group UNDONE or on a speculative BRANCH, and a history that does not rebuild the
//       books the user sees (round trip broken) all end INCONCLUSIVE with their own reason.                                                                              -> "a culprit invented; undone/branch ops counted"
// MUTANTS (BLAME_MUTANTS=1 runs each on a mirror copy of sql/doctor; each must make a named claim FAIL): bisect (the group before) -> A; undone (undone rows kept) -> U; roundtrip (no round-trip reason) -> T.
// Command: node sql/doctor/tests/witness_doctor_blame.js > /tmp/doctor_logs/blame.log 2>&1      (BLAME_CYCLES=12 by default)
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
var DIR = process.env.DOCTOR_DIR || path.join(__dirname, '..'), ROOT = path.join(__dirname, '..', '..', '..'), J = JSON.stringify;
var MUT = {
  bisect: { file: 'bisect.js', from: 'var en = rw.entries[hi - 1]; /*MUT-BISECT*/', to: 'var en = rw.entries[Math.max(0, hi - 2)];', kills: 'A' },
  undone: { file: 'inspect.js', from: "if (Number(r.undone) === 1 || (r.branch_id != null && r.branch_id !== '')) return;   // MUT-UNDONE", to: '', kills: 'U' },
  roundtrip: { file: 'blame.js', from: "b.roundTrip = false; }   // MUT-ROUNDTRIP", to: '}', kills: 'T' },
  foldcut: { file: 'fold_rewind.js', from: 'for (var i = 0; i < n; i++) Array.prototype.push', to: 'for (var i = 0; i < Math.min(n + 1, this.entries.length); i++) Array.prototype.push', kills: 'F' }
};
if (process.env.BLAME_MUTANTS === '1') return runMutants();
var Bk = require(path.join(DIR, 'books.js')), RW = require(path.join(DIR, 'rewind.js')), BI = require(path.join(DIR, 'bisect.js')), CH = require(path.join(DIR, 'checks.js')), IN = require(path.join(DIR, 'inspect.js')), BLM = require(path.join(DIR, 'blame.js'));
var ALL = { judged: 0, failed: 0 }, CASES = {}, say = function (s) { process.stdout.write(s + '\n'); };
function check(cs, key, rule, ok, info) { var c = CASES[cs] = CASES[cs] || { judged: 0, failed: 0 }; c.judged++; ALL.judged++; if (!ok) { c.failed++; ALL.failed++; } say('  §BLAME-CHECK case=' + cs + ' key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + J(info))); }
function verdict(cs) { var c = CASES[cs] || { judged: 0, failed: 0 }; say('§BLAME-' + cs + ' verdict=' + (!c.judged ? 'INCONCLUSIVE' : c.failed ? 'FAIL' : 'PASS') + ' judged=' + c.judged + ' failed=' + c.failed); }
var sha = function (b) { return crypto.createHash('sha256').update(Buffer.from(b)).digest('hex').slice(0, 16); };
var tk = function (f) { return f.target.table + '|' + f.target.key + '|' + (f.target.col || ''); };

(async function () {
  var B = await Bk.open(), P = Bk.pick(B), k = B.k, CYC = Number(process.env.BLAME_CYCLES || 12), t0 = Date.now();
  // the invoice to tamper: the first sales invoice of the first cycle; the plant goes in the MIDDLE of the history (honest cycles before and after it)
  Bk.salesCycle(B, P, 'b0');
  var inv = B.q("SELECT c_invoice_id AS id, totallines AS t FROM c_invoice WHERE issotrx='Y' ORDER BY c_invoice_id DESC LIMIT 1")[0];
  for (var c = 1; c < Math.floor(CYC / 2); c++) Bk.salesCycle(B, P, 'b' + c);
  B.raw('blame-total', [B.up('c_invoice', inv.id, { totallines: Number(inv.t) + 10 })]);
  var planted = k.journal.length;
  var invR = B.q("SELECT c_invoice_id AS id FROM c_invoice WHERE issotrx='Y' AND c_invoice_id<>? ORDER BY c_invoice_id DESC LIMIT 1", [inv.id])[0];   // ANOTHER invoice (the A plant also breaks DOC-GRAND on inv)
  B.raw('repaired-plant', [B.up('c_invoice', invR.id, { grandtotal: 1 })]); var repPlant = k.journal.length;   // a DOC-GRAND fault ...
  for (c = Math.floor(CYC / 2); c < CYC; c++) Bk.salesCycle(B, P, 'b' + c);
  var g0 = B.q('SELECT grandtotal AS g FROM c_invoice WHERE c_invoice_id=?', [invR.id])[0].g;
  B.raw('repair', [B.up('c_invoice', invR.id, { grandtotal: Number(B.k.journal[repPlant - 1].payload.ops[0].changes.grandtotal.old) })]);   // ... put back before the tip
  var bad = B.steps.filter(function (s) { return !s.ok; });
  await B.finish(); var SQL = B.SQL, E = k.journal, N = E.length;
  say('§BLAME-BUILD cycles=' + CYC + ' transactions=' + N + ' planted=#' + planted + ' repairedPlant=#' + repPlant + ' invoice=' + inv.id + ' failedSteps=' + bad.length + ' ms=' + (Date.now() - t0) + (bad.length ? ' ' + J(bad.slice(0, 2)) : ''));
  // the PAGE shape: the immutable base (the seed bytes) + the sidecar, filled by the REAL KernelOps.commitGroup (one gid per transaction)
  if (!global.window) global.window = {}; require(path.join(ROOT, 'erp', 'kernel_ops.js')); var KO = global.window.KernelOps, sdb = new SQL.Database();
  for (var gi = 0; gi < N; gi++) await KO.commitGroup(sdb, E[gi].payload.ops.map(function (o) { return { op_type: o.op_type, params: o }; }), { gid: 'g' + E[gi].seq });
  var rowsOf = function (db) { var r = db.exec(IN.KERNEL_OPS_SQL)[0], cols = r.columns; return r.values.map(function (v) { var o = {}; cols.forEach(function (cn, i) { o[cn] = v[i]; }); return o; }); };
  var KR = rowsOf(sdb), PE = IN.entriesFromKernelOps(KR), base = B.seedBytes, tip = Buffer.from(k.db.export());
  var shaBase0 = sha(base), shaSide0 = sha(sdb.export());
  say('§BLAME-SIDECAR rows=' + KR.length + ' groups=' + PE.length + ' (journal ' + N + ') baseBytes=' + base.length);
  var real = CH.run({ query: function (s, p) { return k.q(s, p || []); } }, { only: ['DOC-TOTALS', 'DOC-GRAND', 'LINE-ORPHAN'] });
  var finding = function (id, pred) { var r = real.ran.filter(function (x) { return x.id === id; })[0]; return r ? r.findings.filter(pred)[0] || null : null; };
  var fT = finding('DOC-TOTALS', function (f) { return f.target.table === 'c_invoice' && String(f.target.key) === String(inv.id); });
  var log2 = Math.ceil(Math.log2(N)) + 2;

  // ═══ A: the planted fault, blamed from the base (the page's way) ═══
  if (!fT) check('A', 'finding', 'the planted wrong total is a DOC-TOTALS finding on the real tip', false, { inv: inv.id });
  else {
    var rw = new RW.Rewinder(SQL, base, PE, { atStart: true }), r = BLM.blame(rw, 'DOC-TOTALS', tk(fT), { tipHasFinding: true });
    var good = function (x) { var rr = CH.run({ query: function (s, p) { return x.query(s, p); } }, { only: ['DOC-TOTALS'] }).ran[0]; return !rr.findings.some(function (f) { return tk(f) === tk(fT); }); };
    var lin = BI.linearScan(new RW.Rewinder(SQL, base, PE, { atStart: true }), good);
    say('§BLAME-A verdict=' + r.verdict + ' culprit=#' + r.seq + ' linear=#' + lin + ' planted=#' + planted + ' of ' + N + ' probes=' + r.probes + ' bound=' + log2 + ' ms=' + Math.round(r.ms) + ' reopened=' + (rw.stats.reopened || 0) + ' label="' + (r.card && r.card.label) + '"');
    check('A', 'culprit', 'blame from the base names the planted transaction == the linear scan', r.verdict === 'FOUND' && r.seq === planted && lin === planted, { v: r.verdict, seq: r.seq, lin: lin, why: r.why });
    check('A', 'probes', 'probes <= ceil(log2 N)+2 = ' + log2, r.probes <= log2, r.probes);
    check('A', 'card', 'the culprit card is that transaction (1 op on c_invoice)', !!r.card && r.card.seq === planted && r.card.tables.length === 1 && r.card.tables[0].table === 'c_invoice', r.card);
    var rj = BLM.blame(new RW.Rewinder(SQL, tip, E), 'DOC-TOTALS', tk(fT), { tipHasFinding: true });
    check('A', 'same-as-journal', 'the node journal path (tip bytes, reverse first) names the same transaction', rj.verdict === 'FOUND' && rj.seq === r.seq, { v: rj.verdict, seq: rj.seq });
    rw.close();
  }
  check('A', 'readonly', 'the base and the sidecar bytes are unchanged (sha256)', sha(base) === shaBase0 && sha(sdb.export()) === shaSide0, { base: [shaBase0, sha(base)] });
  verdict('A');

  // ═══ I: INCONCLUSIVE, never a culprit ═══
  var seedF = null; (function () {   // a finding that is in the books BEFORE the first transaction (the seed)
    var s0 = new SQL.Database(new Uint8Array(base)), at0 = CH.run({ query: function (s, p) { var st = s0.prepare(s), o = []; if (p && p.length) st.bind(p); while (st.step()) o.push(st.getAsObject()); st.free(); return o; } }, { only: ['LINE-ORPHAN'] }).ran[0];
    var keys = {}; at0.findings.forEach(function (f) { keys[tk(f)] = 1; }); s0.close();
    var lo = real.ran.filter(function (x) { return x.id === 'LINE-ORPHAN'; })[0]; seedF = lo.findings.filter(function (f) { return keys[tk(f)]; })[0] || null;
  })();
  if (!seedF) check('I', 'seed', 'a finding already in the seed exists to judge', false, 'none (vacuous)');
  else { var rs = BLM.blame(new RW.Rewinder(SQL, base, PE, { atStart: true }), 'LINE-ORPHAN', tk(seedF), { tipHasFinding: true }); say('§BLAME-I seed target=' + tk(seedF) + ' verdict=' + rs.verdict + ' why="' + rs.why + '"');
    check('I', 'seed', 'a finding already in the seed -> INCONCLUSIVE "already wrong before the first group"', rs.verdict === 'INCONCLUSIVE' && /before the first group/.test(rs.why || ''), rs); }
  var tkG = 'c_invoice|' + invR.id + '|';   // the DOC-GRAND fault planted and repaired before the tip: the real books do not show it
  var fG = finding('DOC-GRAND', function (f) { return f.target.table === 'c_invoice' && String(f.target.key) === String(invR.id); });
  var rr = BLM.blame(new RW.Rewinder(SQL, base, PE, { atStart: true }), 'DOC-GRAND', fG ? tk(fG) : tkG + 'grandtotal', { tipHasFinding: !!fG });
  say('§BLAME-I repaired verdict=' + rr.verdict + ' why="' + rr.why + '" realTipHasIt=' + !!fG + ' grandBeforeRepair=' + g0);
  check('I', 'repaired', 'a fault repaired before the tip -> INCONCLUSIVE "nothing to find" (the real tip does not show it)', !fG && rr.verdict === 'INCONCLUSIVE' && /right at the tip/.test(rr.why || ''), rr);
  verdict('I');

  // ═══ U: undone and branch ops are not the books ═══
  var gidP = 'g' + planted, cU = function (setSql) { var d = new SQL.Database(sdb.export()); d.run(setSql, [gidP]); var rows = rowsOf(d); d.close(); return IN.entriesFromKernelOps(rows); };
  [['undone', 'UPDATE kernel_ops SET undone=1 WHERE gid=?'], ['branch', "UPDATE kernel_ops SET branch_id='b-what-if' WHERE gid=?"]].forEach(function (u) {
    var PU = cU(u[1]); if (!fT) return check('U', u[0], 'needs the A finding', false, null);
    var ru = BLM.blame(new RW.Rewinder(SQL, base, PU, { atStart: true }), 'DOC-TOTALS', tk(fT), { tipHasFinding: false });
    say('§BLAME-U case=' + u[0] + ' groups=' + PU.length + ' (of ' + PE.length + ') verdict=' + ru.verdict + ' culprit=' + (ru.seq || '-') + ' why="' + ru.why + '"');
    check('U', u[0], 'the planted group marked ' + u[0] + ' is not replayed (' + (PE.length - 1) + ' groups) and blame names no culprit', PU.length === PE.length - 1 && ru.verdict === 'INCONCLUSIVE', { groups: PU.length, v: ru.verdict, seq: ru.seq });
  });
  verdict('U');

  // ═══ T: the round trip: a history that does not rebuild the books the user sees ═══
  if (fT) {
    var PT = PE.filter(function (e) { return e.meta.gid !== gidP; });   // the planted group missing from the history the page would replay
    var rt = BLM.blame(new RW.Rewinder(SQL, base, PT, { atStart: true }), 'DOC-TOTALS', tk(fT), { tipHasFinding: true });
    say('§BLAME-T verdict=' + rt.verdict + ' roundTrip=' + rt.roundTrip + ' why="' + rt.why + '"');
    check('T', 'roundtrip', 'the finding is in the user\'s books but not in the replay -> INCONCLUSIVE "does not rebuild the books you see", no culprit', rt.verdict === 'INCONCLUSIVE' && rt.roundTrip === false && /does not rebuild/.test(rt.why || ''), rt);
  } else check('T', 'roundtrip', 'needs the A finding', false, null);
  verdict('T');
  // ═══ F (§D11.20): the books after transaction n ARE the page's own fold (ledger_core _tipShadowOn over crud_core listTip, loaded here in node) ═══
  // a sidecar in the PAGE's shape on the SEED books: honest edits, a planted wrong total (UPDATE), honest, a CREATED orphan line with no key in the op (as the page writes it), honest
  var FR = require(path.join(DIR, 'fold_rewind.js')), CC = require(path.join(ROOT, 'erp', 'crud_core.js')), LCm = require(path.join(ROOT, 'erp', 'ledger_core.js'));
  var bdb = new SQL.Database(new Uint8Array(base)); global.__idmpDb = bdb;   // crud_core reads the table columns of the base (the page's __idmpDb)
  var LC = LCm.create({ core: CC, global: global }), fold = { on: function (db, sd) { return LC.tipShadowOn(db, LC.sideTables(sd), sd); }, off: function (db, h) { LC.tipShadowOff(db, h); } };
  var bq = function (s, p) { var st = bdb.prepare(s), o = []; if (p) st.bind(p); while (st.step()) o.push(st.getAsObject()); st.free(); return o; };
  var sInv = bq("SELECT h.c_invoice_id AS id, h.totallines AS t FROM c_invoice h WHERE EXISTS (SELECT 1 FROM c_invoiceline l WHERE l.c_invoice_id=h.c_invoice_id) AND ABS(COALESCE(h.totallines,0) - COALESCE((SELECT SUM(linenetamt) FROM c_invoiceline l WHERE l.c_invoice_id=h.c_invoice_id),0)) < 0.005 ORDER BY 1 LIMIT 2");
  var fdb = new SQL.Database(), G = [], hon = function (n) { return { op_type: 'CRUD_UPDATE', key: 'c_invoice', table: 'c_invoice', verb: 'update', id: sInv[1].id, changes: { description: { new: 'fold honest ' + n } } }; };
  var add = async function (ops) { await KO.commitGroup(fdb, ops.map(function (o) { return { op_type: o.op_type, params: o }; }), { gid: 'f' + (G.length + 1) }); G.push(G.length + 1); return G.length; };
  await add([hon(1)]); await add([hon(2)]);
  var fP = await add([{ op_type: 'CRUD_UPDATE', key: 'c_invoice', table: 'c_invoice', verb: 'update', id: sInv[0].id, changes: { totallines: { old: sInv[0].t, new: Number(sInv[0].t) + 10 } } }]);
  await add([hon(3)]);
  var fO = await add([{ op_type: 'CRUD_CREATE', key: 'c_invoiceline', table: 'c_invoiceline', verb: 'create', fields: { c_invoice_id: 999999991, line: 10, qtyinvoiced: 1, priceactual: 1, linenetamt: 1 }, stdDefaults: { actor: 100, clientId: 11, orgId: 11 } }]);
  await add([hon(4)]);
  var FE = IN.entriesFromKernelOps(rowsOf(fdb)), fside = fdb.export(), fsha0 = sha(fside);
  var frw = new FR.FoldRewinder(SQL, base, fside, FE, fold), tipQ = function (s, p) { return frw.query(s, p); };
  var fTip = CH.run({ query: tipQ }, { only: ['DOC-TOTALS', 'LINE-ORPHAN'] }), pick = function (id, pr) { var r = fTip.ran.filter(function (x) { return x.id === id; })[0]; return r ? r.findings.filter(pr)[0] || null : null; };
  var ffT = pick('DOC-TOTALS', function (f) { return f.target.table === 'c_invoice' && String(f.target.key) === String(sInv[0].id); }), ffO = pick('LINE-ORPHAN', function (f) { return f.target.table === 'c_invoiceline' && Number(f.target.key) < 0; });
  // the fold IS the books: at n = N the cut keeps every row, so the copy's c_invoice equals a direct tip shadow over the whole sidecar
  var d2 = new SQL.Database(new Uint8Array(base)), dh = LC.tipShadowOn(d2, LC.sideTables(fdb), fdb), dig = function (q) { return crypto.createHash('sha256').update(J(q('SELECT * FROM c_invoice ORDER BY c_invoice_id'))).digest('hex').slice(0, 16); };
  var dDirect = dig(function (s) { var st = d2.prepare(s), o = []; while (st.step()) o.push(st.getAsObject()); st.free(); return o; }), dFold = dig(tipQ); LC.tipShadowOff(d2, dh); d2.close();
  say('§BLAME-F groups=' + FE.length + ' planted=#' + fP + ' created=#' + fO + ' tipFindings: totals=' + !!ffT + ' orphan=' + (ffO ? tk(ffO) : 'none') + ' foldDigest=' + dFold + ' directDigest=' + dDirect + ' folds=' + frw.stats.folds);
  check('F', 'fold-is-books', 'at n = N the FoldRewinder\'s c_invoice equals a direct tip shadow of the whole sidecar (the fold IS the books)', dFold === dDirect, { dFold: dFold, dDirect: dDirect });
  var gF = function (id, f) { return function (x) { var rr = CH.run({ query: function (s, p) { return x.query(s, p); } }, { only: [id] }).ran[0]; return !rr.findings.some(function (g) { return tk(g) === tk(f); }); }; };
  [['update', 'DOC-TOTALS', ffT, fP], ['created', 'LINE-ORPHAN', ffO, fO]].forEach(function (c) {
    if (!c[2]) return check('F', c[0], 'the planted ' + c[0] + ' fault is a ' + c[1] + ' finding of the folded tip', false, 'not found');
    var r = BLM.blame(new FR.FoldRewinder(SQL, base, fside, FE, fold), c[1], tk(c[2]), { tipHasFinding: true }), lin = BI.linearScan(new FR.FoldRewinder(SQL, base, fside, FE, fold), gF(c[1], c[2]));
    say('§BLAME-F case=' + c[0] + ' target=' + tk(c[2]) + ' verdict=' + r.verdict + ' culprit=#' + r.seq + ' linear=#' + lin + ' planted=#' + c[3] + ' probes=' + r.probes + ' why=' + J(r.why || null));
    check('F', c[0], 'Blame on the page\'s fold names the planted ' + c[0] + ' group #' + c[3] + ' == the linear scan', r.verdict === 'FOUND' && r.seq === c[3] && lin === c[3], { v: r.verdict, seq: r.seq, lin: lin, why: r.why });
  });
  frw.close();
  check('F', 'readonly', 'the base and the sidecar bytes are unchanged (sha256)', sha(base) === shaBase0 && sha(fdb.export()) === fsha0, {});
  verdict('F');
  say('§BLAME-WITNESS-ALL verdict=' + (!ALL.judged ? 'INCONCLUSIVE' : ALL.failed ? 'FAIL' : 'PASS') + ' judged=' + ALL.judged + ' failed=' + ALL.failed + ' transactions=' + N + ' ms=' + (Date.now() - t0));
  process.exit(ALL.failed ? 1 : 0);
})().catch(function (e) { say('§BLAME-WITNESS-ALL verdict=CRASHED ' + (e && e.stack || e)); process.exit(3); });

function runMutants() {
  var HERE = path.join(__dirname, '..'), out = [];
  Object.keys(MUT).forEach(function (id) {
    var m = MUT[id], tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'blame-mut-')); fs.mkdirSync(path.join(tmp, 'sql'));
    cp.execFileSync('cp', ['-r', HERE, path.join(tmp, 'sql', 'doctor')]); fs.symlinkSync(path.join(ROOT, 'erp'), path.join(tmp, 'erp')); fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(tmp, 'node_modules'));
    var f = path.join(tmp, 'sql', 'doctor', m.file), txt = fs.readFileSync(f, 'utf8'), n = txt.split(m.from).length - 1;
    if (n !== 1) { console.log('§BLAME-MUTANT ' + id + ' NOT-APPLIED (matched ' + n + ')'); out.push('NA'); return; }
    fs.writeFileSync(f, txt.replace(m.from, function () { return m.to; }));
    var r = cp.spawnSync(process.execPath, [path.join(tmp, 'sql', 'doctor', 'tests', 'witness_doctor_blame.js')], { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000, env: Object.assign({}, process.env, { BLAME_MUTANTS: '', DOCTOR_DIR: path.join(tmp, 'sql', 'doctor') }) });
    var o = r.stdout || '', fails = o.split('\n').filter(function (l) { return l.indexOf('case=' + m.kills + ' ') >= 0 && / FAIL rule=/.test(l); }), crashed = !/§BLAME-WITNESS-ALL verdict=(PASS|FAIL)/.test(o);
    var v = crashed ? 'CRASHED' : fails.length ? 'CAUGHT' : 'SURVIVED'; out.push(v);
    console.log('§BLAME-MUTANT ' + id + ' ' + v + ' case=' + m.kills + ' ' + (fails[0] || '').trim().slice(0, 160));
    cp.execFileSync('rm', ['-rf', tmp]);
  });
  console.log('§BLAME-MUTANTS caught=' + out.filter(function (x) { return x === 'CAUGHT'; }).length + ' of ' + out.length + ' ' + J(out));
}
