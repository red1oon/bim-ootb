// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — sql_doctor_process.mjs: HOT chunk of plugins/sql_doctor.mjs, the class org.kernel.doctor.SQLDoctor (AD_Process 9550001). READ THE LOG: §DOCTOR lines.
// Implementing bim-compiler prompts/SQL_DOCTOR.md §D9.1 + §D10.4 S2 — Witness: W-SQL-DOCTOR-PLUGIN (erp/tests/witness_sql_doctor_plugin.js).
// ONE implementation: the checks are sql/doctor/checks.js and the links sql/doctor/check_links.js (CommonJS, also run by the node witnesses). They are loaded ONCE in activate(): node by createRequire,
//   the page by fetch of the sibling folder + a function wrapper (the repo root is what the page is served from; the file needs the network once, a failed load says so and judges nothing).
// READ-ONLY: doIt() only calls trx.q (SELECT); it opens no write path and commits no op. A finding's AD_Table_ID + Record_ID is the zoom link (legacy AD_PInstance_Log). A check that judged nothing
//   is INCONCLUSIVE in the answer, never clean; a check that cannot run (DOC-STUCK without an As-Of date) is listed as skipped with its reason.
// The legacy source LINE is not known in the page (no legacy tree there): the log names file + symbol; the editor tools (code-facts doctor, S3) resolve the line.
export const CLASSNAME = 'org.kernel.doctor.SQLDoctor';
const LIB = { mods: {} };

async function loadLib(name) {
  const rel = '../../sql/doctor/' + name;
  if (typeof process !== 'undefined' && process.versions && process.versions.node) {
    const { createRequire } = await import('node:module'), { fileURLToPath } = await import('node:url');
    return createRequire(import.meta.url)(fileURLToPath(new URL(rel, import.meta.url)));
  }
  const r = await fetch(new URL(rel, import.meta.url));
  if (!r.ok) throw new Error('SQL Doctor: ' + name + ' not reachable (HTTP ' + r.status + ')');
  const m = { exports: {} };
  // the library's own require('./x.js') resolves to a sibling ALREADY loaded (LOAD_ORDER below); anything else is refused, never fetched behind the reader's back
  //   'path' / 'crypto' (oplog.js line 9): named here as EMPTY, because the page never calls their users (oplog.sha, check_links.verify are node-only); a call would throw, never return a wrong value
  const req = (p) => { if (p === 'path' || p === 'crypto') return {}; const k = String(p).split('/').pop(); if (!LIB.mods[k]) throw new Error('SQL Doctor: ' + name + ' requires ' + p + ' before it is loaded'); return LIB.mods[k]; };
  new Function('module', 'exports', 'require', await r.text())(m, m.exports, req);
  return m.exports;
}
// the doctor's library, in dependency order (blame -> bisect, inspect, checks; inspect/rewind -> oplog); the page's crypto-free paths only (oplog's sha is node-only and not called here)
const LOAD_ORDER = ['oplog.js', 'checks.js', 'check_links.js', 'inspect.js', 'rewind.js', 'fold_rewind.js', 'bisect.js', 'blame.js'];
// BLAME (§D11.18 2): the history of the host the process runs on. The page: the sql.js factory, the IMMUTABLE base (window.__idmpDb) and the signed sidecar (window.__crud.kernelDb()).
//   Absent -> null with the reason, and the process judges nothing (INCONCLUSIVE). A node witness provides the same three globals.
function history() {
  const g = typeof window !== 'undefined' ? window : globalThis, crud = g.__crud;
  const side = crud && typeof crud.kernelDb === 'function' ? crud.kernelDb() : null;
  if (!g.SQL || !g.__idmpDb) return { why: 'no sql.js factory or no base database on this host' };
  if (!side) return { why: 'no transaction history (the signed sidecar is not loaded): nothing was recorded since the starting books' };
  // the host's OWN fold of a cut sidecar (§D11.20: the page's books after transaction n ARE its tip shadows); absent -> the op replay (rewind.js), which does not rebuild rows CREATED in the page
  const fold = crud && typeof crud.foldAt === 'function' && typeof crud.unfold === 'function' ? { on: crud.foldAt, off: crud.unfold } : null;
  return { SQL: g.SQL, base: g.__idmpDb, side: side, fold: fold };
}
const B_ID = 9550002, V_ID = 9550003;

export async function activate(ctx) {
  try { LIB.mods = {}; for (const n of LOAD_ORDER) LIB.mods[n] = await loadLib(n); LIB.C = LIB.mods['checks.js']; LIB.L = LIB.mods['check_links.js']; LIB.err = null; }
  catch (e) { LIB.err = e && e.message || String(e); console.log('§DOCTOR-LIB FAIL ' + LIB.err); }
  console.log('§DOCTOR-LIB checks=' + (LIB.C ? LIB.C.CHECKS.length : 0) + ' links=' + (LIB.L ? Object.keys(LIB.L.LINKS).length : 0));
  const AP = ctx.process;
  AP.defineProcess(CLASSNAME, function (SvrProcess) {
    function SQLDoctor() { SvrProcess.call(this); this.Check = ''; this.AsOfDate = null; this.StuckDays = 30; }
    SQLDoctor.prototype = Object.create(SvrProcess.prototype);
    SQLDoctor.prototype.prepare = function () {
      const para = this.getParameter();
      for (let i = 0; i < para.length; i++) {
        const name = para[i].getParameterName(), pv = para[i].getParameter();
        if (pv == null || pv === '') continue;
        if (name === 'Check') this.Check = String(pv);
        else if (name === 'AsOfDate') this.AsOfDate = String(pv).slice(0, 10);
        else if (name === 'StuckDays') this.StuckDays = Number(pv);
      }
    };
    SQLDoctor.prototype.doIt = function () {
      if (LIB.err || !LIB.C) throw new Error('SQL Doctor library not loaded: ' + (LIB.err || 'unknown'));
      const C = LIB.C, L = LIB.L, trx = this.get_TrxName();
      const src = { query: function (sql, p) { return trx.q(sql, p || []); }, __dict: null };
      const only = this.Check.trim() ? this.Check.split(/[\s,;]+/).filter(Boolean).map((s) => s.toUpperCase()) : null;
      if (only) { const known = C.CHECKS.map((c) => c.id), bad = only.filter((x) => known.indexOf(x) < 0); if (bad.length) throw new Error('unknown check id: ' + bad.join(', ') + ' (known: ' + known.join(', ') + ')'); }
      L.attach(C.CHECKS);
      const R = C.run(src, { only: only, asOf: this.AsOfDate, stuckDays: this.StuckDays });
      const D = new C.Dict(src);
      let total = 0, inconclusive = 0; const follow = [];
      R.ran.forEach((r) => {
        total += r.found; if (r.verdict === 'INCONCLUSIVE') inconclusive++;
        this.addLog('[' + r.id + '] ' + r.verdict + ' judged=' + r.judged + ' found=' + r.found + (r.verdict === 'INCONCLUSIVE' ? ' (nothing to look at: not clean)' : '') + (r.crashed ? ' crashed: ' + r.crashed : ''));
        const k = C.CHECKS.find((c) => c.id === r.id).links;
        r.findings.forEach((f) => {
          const tid = D.tableId(f.target.table) || 0, rid = /^-?\d+$/.test(String(f.target.key)) ? Number(f.target.key) : 0;   // a row created in the page has the key -<kernel_ops id> (§D11.23)
          this.addLog(0, null, null, '[' + r.id + '] ' + f.detail + ' (' + f.target.table + ' ' + f.target.key + ')', tid, rid);
          // the follow-up on THIS line (§D11.18 3): Blame, with the finding's own check and target; the host offers it only to a role that can run it
          follow.push({ line: this.logs.length - 1, label: 'Blame', ad_process_id: B_ID, params: { Check: r.id, TableName: f.target.table, RecordKey: String(f.target.key), ColumnName: f.target.col || '' } });
        });
        if (r.found > r.findings.length) this.addLog('[' + r.id + '] ... and ' + (r.found - r.findings.length) + ' more (the count is exact, the list is capped)');
        if (r.found && k) {
          this.addLog('[' + r.id + '] rule from: ' + (k.legacy.map((l) => l.file.split('/').pop() + ' ' + l.symbol).concat(k.notes).join(' | ') || 'none recorded'));
          this.addLog('[' + r.id + '] repair through: ' + (k.fix.process ? k.fix.process + ' (AD_Process ' + k.fix.id + ')' : k.fix.how) + ' - the doctor itself changes nothing');
        }
      });
      R.skipped.forEach((s) => this.addLog('[' + s.id + '] SKIPPED: ' + s.why));
      if (follow.length) this.getProcessInfo().serializableObject = { followUps: follow };
      console.log('§DOCTOR-RUN ran=' + R.ran.length + ' skipped=' + R.skipped.length + ' findings=' + total + ' inconclusive=' + inconclusive + ' ms=' + Math.round(R.ms) + ' asOf=' + (this.AsOfDate || 'none') + ' ops=0');
      return 'SQL Doctor: ' + R.ran.length + ' checks ran (' + inconclusive + ' inconclusive), ' + R.skipped.length + ' skipped, ' + total + ' findings. Nothing was changed.';
    };
    return SQLDoctor;
  });
  // ── SQL Doctor Blame (AD_Process 9550002, §D11.18 2) ──
  AP.defineProcess('org.kernel.doctor.SQLDoctorBlame', function (SvrProcess) {
    function SQLDoctorBlame() { SvrProcess.call(this); this.Check = ''; this.TableName = ''; this.RecordKey = ''; this.ColumnName = ''; this.AsOfDate = null; }
    SQLDoctorBlame.prototype = Object.create(SvrProcess.prototype);
    SQLDoctorBlame.prototype.prepare = function () {
      const para = this.getParameter();
      for (let i = 0; i < para.length; i++) {
        const name = para[i].getParameterName(), pv = para[i].getParameter();
        if (pv == null || pv === '') continue;
        if (name === 'Check') this.Check = String(pv).trim().toUpperCase();
        else if (name === 'TableName') this.TableName = String(pv).trim().toLowerCase();
        else if (name === 'RecordKey') this.RecordKey = String(pv).trim();
        else if (name === 'ColumnName') this.ColumnName = String(pv).trim().toLowerCase();
        else if (name === 'AsOfDate') this.AsOfDate = String(pv).slice(0, 10);
      }
    };
    SQLDoctorBlame.prototype.doIt = function () {
      if (LIB.err || !LIB.mods['blame.js']) throw new Error('SQL Doctor library not loaded: ' + (LIB.err || 'unknown'));
      const C = LIB.C, M = LIB.mods, trx = this.get_TrxName(), self = this, id = this.Check, tkey = this.TableName + '|' + this.RecordKey + '|' + this.ColumnName;
      if (!C.CHECKS.some((c) => c.id === id)) throw new Error('unknown check id: ' + id + ' (known: ' + C.CHECKS.map((c) => c.id).join(', ') + ')');
      const opts = { only: [id], asOf: this.AsOfDate }, follow = []; this.getProcessInfo().serializableObject = { followUps: follow };   // filled in the async rest (the host reads it after pi.then)
      // 1. the books the user sees (the tip, read through the process Trx): is the finding there?
      const tip = C.run({ query: (sql, p) => trx.q(sql, p || []) }, opts).ran[0], seen = !!tip && tip.findings.some((f) => f.target.table + '|' + f.target.key + '|' + (f.target.col || '') === tkey);
      // 2. the replay runs AFTER the process step (the host awaits pi.then): copying the base inside doIt would drop the page's read-the-tip shadows mid-run (sql.js export() re-opens the database)
      this.getProcessInfo().then = function () {
        const h = history(), t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        if (!h.SQL) { self.addLog('[' + id + '] Blame INCONCLUSIVE: ' + h.why); console.log('§DOCTOR-BLAME check=' + id + ' target=' + tkey + ' verdict=INCONCLUSIVE why="' + h.why + '" ops=0'); return Promise.resolve({ ok: true, summary: 'SQL Doctor Blame: inconclusive (' + h.why + '). Nothing was changed.' }); }
        const rowsOf = (db) => { const r = db.exec(M['inspect.js'].KERNEL_OPS_SQL)[0]; if (!r) return []; return r.values.map((v) => { const o = {}; r.columns.forEach((cn, i) => { o[cn] = v[i]; }); return o; }); };
        const E = M['inspect.js'].entriesFromKernelOps(rowsOf(h.side)), bytes = h.base.export();
        const FR = M['fold_rewind.js'], rw = h.fold ? new FR.FoldRewinder(h.SQL, bytes, FR.sideBytesOf(h.SQL, h.side), E, h.fold) : new M['rewind.js'].Rewinder(h.SQL, bytes, E, { atStart: true });
        const D = new C.Dict({ query: (sql, p) => { const st = h.base.prepare(sql), o = []; try { if (p && p.length) st.bind(p); while (st.step()) o.push(st.getAsObject()); } finally { st.free(); } return o; } });   // AD_Table ids from the base (dictionary rows are base rows)
        let b; try { b = M['blame.js'].blame(rw, id, tkey, { tipHasFinding: seen, opts: { asOf: self.AsOfDate } }); } finally { rw.close(); }
        const N = E.length, bound = Math.ceil(Math.log2(Math.max(N, 1))) + 2, ms = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0);
        if (!seen) self.addLog('[' + id + '] the books you see do not show this finding now (' + tkey.replace(/\|$/, '') + ')');
        if (b.verdict === 'FOUND') {
          const c = b.card, when = typeof c.at === 'number' ? new Date(c.at).toISOString().replace('T', ' ').slice(0, 19) : String(c.at || '?');
          self.addLog('[' + id + '] made by transaction ' + c.seq + ' of ' + N + ': ' + c.label + ' (by ' + (c.actor || '?') + ', at ' + when + '): ' + c.ops + ' ops on ' + c.tables.map((t) => t.table).join(', '));
          if (h.fold) follow.push({ line: self.logs.length - 1, label: 'Prove', ad_process_id: V_ID, params: { Check: id, TableName: self.TableName, RecordKey: self.RecordKey, ColumnName: self.ColumnName, TxnNo: c.seq } });   // §D11.21: is it fixed by the code running now?
          // one line per op of the culprit, each with its record: a row CREATED in the page has no key in its op, the page's fold keys it -<kernel_ops id> (crud_core listTip), and the
          //   group's row ids are known (entries meta.rows) - so a created row is NAMED and linked, never skipped (found by the Film 7 v2 shoot, 2026-12-04: it was left out)
          let zl = 0; const en = E[c.seq - 1], rids = (en.meta && en.meta.rows) || [];
          M['oplog.js'].resolveEntry(en).forEach((r) => {
            const key = r.id != null && typeof r.id !== 'object' ? r.id : (h.fold && rids[r.i] != null ? -Number(rids[r.i]) : null);
            if (zl >= 10 || key == null || !/^-?\d+$/.test(String(key))) return; zl++;
            const cols = Object.keys(r.kind === 'CREATE' ? r.fields || {} : r.changes || {}).filter((x) => x !== 'updated' && x !== 'updatedby' && !/_uu$/.test(x)).slice(0, 6).join(', ');
            self.addLog(0, null, null, '[' + id + '] ' + (r.kind === 'CREATE' ? 'created' : r.kind === 'DELETE' ? 'deleted' : 'changed') + ' by it: ' + r.table + ' ' + key + (cols ? ' (' + cols + ')' : ''), D.tableId(r.table) || 0, Number(key));
          });
        } else self.addLog('[' + id + '] Blame INCONCLUSIVE: ' + b.why);
        self.addLog('[' + id + '] ' + b.probes + ' probes (bound ' + bound + ') over ' + N + ' transactions on a copy, ' + ms + ' ms. Nothing was changed.');
        console.log('§DOCTOR-BLAME check=' + id + ' target=' + tkey + ' seen=' + (seen ? 'Y' : 'N') + ' verdict=' + b.verdict + ' culprit=' + (b.seq || '-') + ' of=' + N + ' probes=' + b.probes + ' bound=' + bound + ' books=' + (h.fold ? 'page-fold folds=' + rw.stats.folds : 'op-replay reopened=' + (rw.stats.reopened || 0)) + ' ms=' + ms + ' baseBytes=' + bytes.length + ' ops=0' + (b.verdict === 'FOUND' ? '' : ' why="' + b.why + '"'));
        return Promise.resolve({ ok: true, summary: 'SQL Doctor Blame: ' + (b.verdict === 'FOUND' ? 'transaction ' + b.seq + ' of ' + N + ' made it' : 'inconclusive') + '. Nothing was changed.' });
      };
      return 'SQL Doctor Blame: replaying ' + id + ' for ' + tkey.replace(/\|$/, '');
    };
    return SQLDoctorBlame;
  });
  // ── SQL Doctor Prove (AD_Process 9550003, §D11.21): the culprit save re-derived with the code running NOW, on copies; OK = the finding gone + no new finding ──
  AP.defineProcess('org.kernel.doctor.SQLDoctorProve', function (SvrProcess) {
    function SQLDoctorProve() { SvrProcess.call(this); this.Check = ''; this.TableName = ''; this.RecordKey = ''; this.ColumnName = ''; this.TxnNo = 0; this.AsOfDate = null; }
    SQLDoctorProve.prototype = Object.create(SvrProcess.prototype);
    SQLDoctorProve.prototype.prepare = function () {
      const para = this.getParameter();
      for (let i = 0; i < para.length; i++) {
        const name = para[i].getParameterName(), pv = para[i].getParameter();
        if (pv == null || pv === '') continue;
        if (name === 'Check') this.Check = String(pv).trim().toUpperCase();
        else if (name === 'TableName') this.TableName = String(pv).trim().toLowerCase();
        else if (name === 'RecordKey') this.RecordKey = String(pv).trim();
        else if (name === 'ColumnName') this.ColumnName = String(pv).trim().toLowerCase();
        else if (name === 'TxnNo') this.TxnNo = Number(String(pv));
        else if (name === 'AsOfDate') this.AsOfDate = String(pv).slice(0, 10);
      }
    };
    SQLDoctorProve.prototype.doIt = function () {
      if (LIB.err || !LIB.mods['fold_rewind.js']) throw new Error('SQL Doctor library not loaded: ' + (LIB.err || 'unknown'));
      const C = LIB.C, M = LIB.mods, self = this, id = this.Check, n = this.TxnNo, tkey = this.TableName + '|' + this.RecordKey + '|' + this.ColumnName;
      if (!C.CHECKS.some((c) => c.id === id)) throw new Error('unknown check id: ' + id);
      const say = (m) => self.addLog('[' + id + '] ' + m), done = (v, sum, extra) => { console.log('§DOCTOR-PROVE check=' + id + ' target=' + tkey + ' txn=' + n + ' verdict=' + v + ' ' + (extra || '') + ' ops=0'); return { ok: true, summary: 'SQL Doctor Prove: ' + sum + '. Nothing was changed.' }; };
      this.getProcessInfo().then = async function () {
        const g = typeof window !== 'undefined' ? window : globalThis, h = history(), t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        if (!h.SQL || !h.fold || !g.__crud || typeof g.__crud.proveSave !== 'function' || !g.KernelOps) { say('Prove INCONCLUSIVE: ' + (h.why || 'this host offers no fold / proveSave / KernelOps')); return done('INCONCLUSIVE', 'inconclusive', 'why="no prove host"'); }
        const rowsOf = (db) => { const r = db.exec(M['inspect.js'].KERNEL_OPS_SQL)[0]; if (!r) return []; return r.values.map((v) => { const o = {}; r.columns.forEach((cn, i) => { o[cn] = v[i]; }); return o; }); };
        const E = M['inspect.js'].entriesFromKernelOps(rowsOf(h.side)), N = E.length;
        if (!(n >= 1 && n <= N)) { say('Prove INCONCLUSIVE: there is no transaction ' + n + ' (the history has ' + N + ')'); return done('INCONCLUSIVE', 'inconclusive', 'why="no such transaction"'); }
        const en = E[n - 1], ops = en.payload.ops, host = ops[0], key = (o) => (o.op_type || '?') + ':' + String(o.table).toLowerCase();
        if (!host || (host.op_type !== 'CRUD_CREATE' && host.op_type !== 'CRUD_UPDATE')) { say('Prove INCONCLUSIVE: transaction ' + n + ' does not start with a saved record: it is not a window save, its input is not recorded'); return done('INCONCLUSIVE', 'inconclusive', 'why="not a window save"'); }
        let tail = ops.length; while (tail > 1 && String(ops[tail - 1].table).toLowerCase() === 'ad_sequence') tail--;
        const recDerived = ops.slice(1, tail), seqOps = ops.slice(tail);
        const fr = new M['fold_rewind.js'].FoldRewinder(h.SQL, h.base.export(), M['fold_rewind.js'].sideBytesOf(h.SQL, h.side), E, h.fold);
        try {
          const tf = (q) => C.run({ query: q }, { asOf: self.AsOfDate }), keyOf = (f) => f.check + '|' + f.target.table + '|' + f.target.key + '|' + (f.target.col || '');
          const flat = (R) => { const o = []; R.ran.forEach((r) => r.findings.forEach((f) => o.push(Object.assign({ check: r.id }, f)))); return o; };
          fr.goto(n); const A = flat(tf((s2, p) => fr.query(s2, p)));                          // the books the recorded transaction made
          fr.goto(n - 1); const side0 = fr.side;
          const pr = g.__crud.proveSave(fr.db, side0, host, en.at);                          // the save re-derived with the code running NOW
          if (pr.refusal) { say('Prove: the code running now REFUSES this save: ' + pr.refusal); return done('NOT-OK', 'the save is refused by the code running now', 'why=' + JSON.stringify(pr.refusal)); }
          const shapeRec = recDerived.map(key).join(','), shapeNew = pr.ops.map(key).join(',');
          if (shapeRec !== shapeNew) { say('Prove INCONCLUSIVE: transaction ' + n + ' is not the save of its first record (its other ops are not what that save derives: recorded ' + (shapeRec || 'none') + ', derived now ' + (shapeNew || 'none') + '): its input is not recorded'); return done('INCONCLUSIVE', 'inconclusive', 'why="not a window save" recorded=' + JSON.stringify(shapeRec) + ' derived=' + JSON.stringify(shapeNew)); }
          const hostP = JSON.parse(JSON.stringify(host)), groupOps = [hostP].concat(pr.ops, seqOps);   // MUT-NODERIVE-GROUP
          const res = await fr.withGroup(g.KernelOps, groupOps, { gid: 'prove-' + n });
          // a row CREATED in the transaction has the synthetic key -<kernel_ops id> (crud_core listTip): map the recorded keys to the proved ones, op by op (the shapes are equal)
          const km = {}; (en.meta.rows || []).forEach((rid, i) => { if (groupOps[i] && groupOps[i].op_type === 'CRUD_CREATE' && res.ids[i] != null) km[String(-rid)] = String(-res.ids[i]); });
          const B = flat(tf((s2, p) => fr.query(s2, p))).map((f) => { const k2 = Object.keys(km).find((x) => km[x] === String(f.target.key)); return k2 ? Object.assign({}, f, { target: Object.assign({}, f.target, { key: k2 }) }) : f; });
          const inA = {}; A.forEach((f) => { inA[keyOf(f)] = 1; });
          const gone = !B.some((f) => f.check === id && f.target.table + '|' + f.target.key + '|' + (f.target.col || '') === tkey), fresh = B.filter((f) => !inA[keyOf(f)]);
          const changes = [];
          recDerived.forEach((o, i) => { const nw = pr.ops[i]; if (!nw) return; const a = o.changes || o.fields || {}, b = nw.changes || nw.fields || {};
            Object.keys(Object.assign({}, a, b)).forEach((c) => { if (c === 'updated' || c === 'updatedby' || /_uu$/.test(c)) return;   /* a *_uu is a fresh random id on every run (SQL_DOCTOR.md trap 9), never what the code changed */ const va = a[c] && typeof a[c] === 'object' && 'new' in a[c] ? a[c].new : a[c], vb = b[c] && typeof b[c] === 'object' && 'new' in b[c] ? b[c].new : b[c];
              if (JSON.stringify(va) !== JSON.stringify(vb)) changes.push(o.table + ' ' + (o.id != null && typeof o.id !== 'object' ? o.id : '(new)') + ' ' + c + ': ' + JSON.stringify(va) + ' -> ' + JSON.stringify(vb)); }); });
          const ok = gone && fresh.length === 0, ms = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0);
          // why it is still there, said only as far as it is known: the saved record itself carries the target column (the input is wrong), or the code running now derives what was recorded (no fix in the code that runs)
          const hostSets = String(host.table).toLowerCase() === self.TableName && !!self.ColumnName && Object.keys(host.changes || host.fields || {}).some((c) => c.toLowerCase() === self.ColumnName);
          say('Prove: transaction ' + n + ' of ' + N + ' re-derived with the code running now: the finding is ' + (gone ? 'GONE' : 'STILL THERE') + (gone || changes.length ? '' : hostSets ? ' (the wrong value comes with the saved record itself, not from the code)' : ' (the code running now derives the same values as when it was saved)'));
          say('what the code changed: ' + (changes.length ? changes.slice(0, 6).join('; ') : 'nothing (the same ops as recorded)'));
          say('new findings: ' + fresh.length + (fresh.length ? ' (' + fresh.slice(0, 4).map((f) => f.check + ' ' + f.target.table + ' ' + f.target.key).join(', ') + ')' : ''));
          say((ok ? 'OK' : 'NOT OK') + '. Checked on a copy in ' + ms + ' ms; nothing was changed.');
          return done(ok ? 'OK' : 'NOT-OK', ok ? 'OK, the finding is gone with the code running now' : 'NOT OK', 'gone=' + (gone ? 'Y' : 'N') + ' new=' + fresh.length + ' changed=' + JSON.stringify(changes.slice(0, 3)) + ' derived=' + pr.ops.length + ' of=' + N + ' ms=' + ms);
        } finally { fr.close(); }
      };
      return 'SQL Doctor Prove: re-deriving transaction ' + n + ' for ' + tkey.replace(/\|$/, '');
    };
    return SQLDoctorProve;
  });
}
