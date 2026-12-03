#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-DOCTOR-STORY (bim-compiler prompts/SQL_DOCTOR.md §D10.14, claims S1-S5). READ THE LOG: every verdict is a §DOCS line; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: "the story verb misses a transaction or invents a value, shows a tampered journal as fine, reports nothing as a story, or writes the journal".
// INDEPENDENT SIDE: (S1) the kernel's own journal verifier erp/ws_kernel.js verifyJournal; (S2) a walk of the RAW journal text written in THIS file (no oplog.js, no inspect.js).
// Books are made through the kernel by sql/doctor/books.js (sales + purchase cycle, movement, import, void). INCONCLUSIVE when the books could not be built.
// Command: node devtools/code-facts/tests/witness_doctor_story.js 2>&1 | tee /tmp/doctor_logs/story.log
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..', '..'), CF = path.join(ROOT, 'devtools', 'code-facts', 'code-facts.js'), LIBF = path.join(ROOT, 'devtools', 'vscode', 'code-facts', 'lib', 'doctor_story.js');
const say = (s) => process.stdout.write(s + '\n'); let judged = 0, failed = 0;
const ok = (key, rule, cond, info) => { judged++; if (!cond) failed++; say('  §DOCS-CHECK key=' + key + ' ' + (cond ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (cond ? '' : ' got=' + JSON.stringify(info).slice(0, 400))); };
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const cf = (args) => cp.spawnSync(process.execPath, [CF, ...args], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 27 });
(async () => {
  let B; try { const Bk = require(path.join(ROOT, 'sql', 'doctor', 'books.js')); B = await Bk.open(); Bk.standardBooks(B); } catch (e) { say('§DOCS verdict=INCONCLUSIVE judged=0 why=books not built: ' + (e && e.message)); process.exit(2); }
  const E = B.k.journal, text = E.map((e) => JSON.stringify(e)).join('\n'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'docs-')), J = path.join(tmp, 'j.jsonl'); fs.writeFileSync(J, text);
  const K = require(path.join(ROOT, 'erp', 'ws_kernel.js'));
  // ── S1: tampering is seen through the verb, at the line the kernel's own verifier names ──
  const good = cf(['story', J]); ok('S1-untouched-verifies', 'the untouched journal reports chain=ok', good.status === 0 && /§DOCTOR_STORY entries=\d+ chain=ok/.test(good.stdout), good.stdout.slice(0, 200));
  const lines = text.split('\n'), mutants = {
    edited: lines.map((l, i) => i === 3 ? l.replace(/(\d+(?:\.\d+)?)/, (m) => String(Number(m) + 1)) : l).join('\n'),       // one recorded number edited in line 4
    removed: lines.filter((_, i) => i !== 3).join('\n'),                                                                       // line 4 removed
    swapped: lines.map((l, i) => i === 3 ? lines[4] : i === 4 ? lines[3] : l).join('\n') };                                     // lines 4 and 5 swapped
  Object.keys(mutants).forEach((k) => { const f = path.join(tmp, k + '.jsonl'); fs.writeFileSync(f, mutants[k]); const v = K.verifyJournal(mutants[k]), r = cf(['story', f]), m = /chain=BROKEN\(line (\d+), ([^)]*)\)/.exec(r.stdout);
    ok('S1-' + k + '-seen', 'a journal with ' + k + ' content is reported BROKEN at the line the kernel\'s own verifier names (' + (v.ok ? 'verifier says ok' : 'line ' + v.brokenAt) + ')', !v.ok && !!m && Number(m[1]) === v.brokenAt, { verb: m && m[0], kernel: v.brokenAt }); });
  // ── S2: every explicit-id record's story equals an independent walk of the raw journal ──
  const S = require(LIBF), recs = new Map(), skippedOpRef = new Set();
  const idv = (v) => (v !== null && typeof v === 'object') ? null : String(v);
  E.forEach((en) => (en.payload.ops || []).forEach((o) => { const t = String(o.table || '').toLowerCase(); if (!t) return; let key = null, kind = null, cols = {};
    if (o.op_type === 'CRUD_CREATE') { kind = 'CREATE'; const pk = o.idCol || (Object.prototype.hasOwnProperty.call(o.fields || {}, t + '_id') ? t + '_id' : null); key = pk ? idv(o.fields[pk]) : null; Object.keys(o.fields || {}).forEach((c) => { cols[c] = o.fields[c]; }); }
    else if (o.op_type === 'CRUD_UPDATE') { kind = 'UPDATE'; key = idv(o.id); Object.keys(o.changes || {}).forEach((c) => { cols[c] = o.changes[c].new; }); }
    else if (o.op_type === 'CRUD_DELETE') { kind = 'DELETE'; key = idv(o.id); }
    else return;
    if (key === null) { skippedOpRef.add(t); return; }
    const k = t + ':' + key; if (!recs.has(k)) recs.set(k, []); recs.get(k).push({ seq: en.seq, kind, cols }); }));
  let n = 0, same = 0, colsJ = 0, opRefVals = 0; const bad = [];
  const judgeStory = (modPath) => { let nn = 0, ss = 0; const bb = [];
    recs.forEach((want, k) => { if (skippedOpRef.has(k.slice(0, k.indexOf(':')))) return; const [t, key] =   // a table some of whose ops name their row by {__opRef:n} cannot be walked without re-deriving the kernel's resolution: counted, not judged
       [k.slice(0, k.indexOf(':')), k.slice(k.indexOf(':') + 1)]; nn++; const r = (modPath ? require(modPath) : S).run(ROOT, { journal: J, record: k });
      const got = []; let cur = null; r.text.split('\n').forEach((l) => { const h = /^#(\d+) .* (CREATE|UPDATE|DELETE) \S+ \S+$/.exec(l); if (h) { cur = { seq: Number(h[1]), kind: h[2], cols: {} }; got.push(cur); return; } const c = /^    ([a-z0-9_*]+): .* -> (.*) \[(recorded|lineage|none)\]$/.exec(l); if (c && cur) cur.cols[c[1]] = c[2]; });
      let eq = got.length === want.length; if (eq) want.forEach((w, i) => { if (got[i].seq !== w.seq || got[i].kind !== w.kind) eq = false; Object.keys(w.cols).forEach((c) => { if (w.cols[c] !== null && typeof w.cols[c] === 'object' && w.cols[c].__opRef != null) { opRefVals++; return; }   // the story prints the id the ref RESOLVED to (more than the raw value); that resolution is Phase 0's I1
          colsJ++; if (got[i].cols[c] !== JSON.stringify(w.cols[c])) eq = false; }); });
      if (eq) ss++; else if (bb.length < 3) bb.push(k + ' got=' + got.length + ' want=' + want.length); });
    return { nn, ss, bb }; };
  const rr = judgeStory(null); n = rr.nn; same = rr.ss; bad.push(...rr.bb);
  say('§DOCS-S2 records_touched_explicit_id=' + n + ' equal=' + same + ' columns_compared=' + colsJ + ' opref_values_not_judged=' + opRefVals + ' tables_with_opref_ids_not_judged=' + [...skippedOpRef].sort().join(',').slice(0, 120));
  ok('S2-story-equals-independent-walk', 'for every record whose ops carry explicit ids the printed story (transactions, kinds, every column\'s after value) equals the walk of the raw journal (' + same + ' of ' + n + ' records; ' + colsJ + ' column values)', n > 0 && same === n, bad);
  // ── S3: refusals ──
  const plain = path.join(tmp, 'plain.txt'); fs.writeFileSync(plain, 'not json\nat all\n');
  const refuse = (key, rule, args, re) => { const r = cf(args), o = r.stdout + r.stderr; ok(key, rule, re.test(o) && !/ was touched by /.test(o), o.slice(0, 160)); };
  refuse('S3-missing', 'a missing file says INCONCLUSIVE', ['story', path.join(tmp, 'none.jsonl')], /INCONCLUSIVE: no such journal file/);
  refuse('S3-not-jsonl', 'a file that is not JSONL says INCONCLUSIVE', ['story', plain], /INCONCLUSIVE: not a JSONL journal/);
  refuse('S3-unknown-record', 'a record nothing touched says so, listing no transaction', ['story', J, '--record', 'c_invoice:99999999'], /no transaction in this journal touched c_invoice:99999999/);
  refuse('S3-bad-record', 'a malformed --record is an error naming the form', ['story', J, '--record', 'nonsense'], /ERROR: --record must be <table:key>/);
  // ── S4: no write ──
  const h0 = sha(J), m0 = fs.statSync(J).mtimeMs; cf(['story', J, '--record', [...recs.keys()][0]]);
  ok('S4-no-write', 'the journal file\'s sha256 and mtime are unchanged after the verb ran', sha(J) === h0 && fs.statSync(J).mtimeMs === m0, {});
  // ── S5: mutant (drop the first transaction of a record) with its control ──
  const src = fs.readFileSync(LIBF, 'utf8'), from = "st.forEach(g => {", to = "st.slice(1).forEach(g => {";
  const mk = (mut) => { const f = path.join(tmp, mut ? 'mut_story.js' : 'ctl_story.js'); fs.writeFileSync(f, mut ? src.replace(from, to) : src); return f; };
  if (src.split(from).length !== 2) ok('S5-rewrite-matches-once', 'the mutant rewrite matches exactly once', false, {});
  else { const ctl = judgeStory(mk(false)), mut = judgeStory(mk(true));
    ok('S5-control', 'the unmutated copy passes the same S2 judge (so a catch means something)', ctl.ss === ctl.nn, ctl);
    ok('S5-mutant-killed', 'a copy that drops the first transaction of a record is KILLED by S2 (' + mut.ss + ' of ' + mut.nn + ' still equal)', mut.ss < mut.nn, mut); }
  fs.rmSync(tmp, { recursive: true, force: true });
  say('§DOCS verdict=' + (!judged ? 'INCONCLUSIVE' : failed ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + failed);
  process.exit(failed ? 1 : 0);
})().catch((e) => { say('§DOCS-CRASH ' + (e && e.stack || e)); process.exit(1); });
