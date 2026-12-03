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
const LIB = {};

async function loadLib(name) {
  const rel = '../../sql/doctor/' + name;
  if (typeof process !== 'undefined' && process.versions && process.versions.node) {
    const { createRequire } = await import('node:module'), { fileURLToPath } = await import('node:url');
    return createRequire(import.meta.url)(fileURLToPath(new URL(rel, import.meta.url)));
  }
  const r = await fetch(new URL(rel, import.meta.url));
  if (!r.ok) throw new Error('SQL Doctor: ' + name + ' not reachable (HTTP ' + r.status + ')');
  const m = { exports: {} };
  new Function('module', 'exports', await r.text())(m, m.exports);
  return m.exports;
}

export async function activate(ctx) {
  try { LIB.C = await loadLib('checks.js'); LIB.L = await loadLib('check_links.js'); LIB.err = null; }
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
      let total = 0, inconclusive = 0;
      R.ran.forEach((r) => {
        total += r.found; if (r.verdict === 'INCONCLUSIVE') inconclusive++;
        this.addLog('[' + r.id + '] ' + r.verdict + ' judged=' + r.judged + ' found=' + r.found + (r.verdict === 'INCONCLUSIVE' ? ' (nothing to look at: not clean)' : '') + (r.crashed ? ' crashed: ' + r.crashed : ''));
        const k = C.CHECKS.find((c) => c.id === r.id).links;
        r.findings.forEach((f) => {
          const tid = D.tableId(f.target.table) || 0, rid = /^\d+$/.test(String(f.target.key)) ? Number(f.target.key) : 0;
          this.addLog(0, null, null, '[' + r.id + '] ' + f.detail + ' (' + f.target.table + ' ' + f.target.key + ')', tid, rid);
        });
        if (r.found > r.findings.length) this.addLog('[' + r.id + '] ... and ' + (r.found - r.findings.length) + ' more (the count is exact, the list is capped)');
        if (r.found && k) {
          this.addLog('[' + r.id + '] rule from: ' + (k.legacy.map((l) => l.file.split('/').pop() + ' ' + l.symbol).concat(k.notes).join(' | ') || 'none recorded'));
          this.addLog('[' + r.id + '] repair through: ' + (k.fix.process ? k.fix.process + ' (AD_Process ' + k.fix.id + ')' : k.fix.how) + ' - the doctor itself changes nothing');
        }
      });
      R.skipped.forEach((s) => this.addLog('[' + s.id + '] SKIPPED: ' + s.why));
      console.log('§DOCTOR-RUN ran=' + R.ran.length + ' skipped=' + R.skipped.length + ' findings=' + total + ' inconclusive=' + inconclusive + ' ms=' + Math.round(R.ms) + ' asOf=' + (this.AsOfDate || 'none') + ' ops=0');
      return 'SQL Doctor: ' + R.ran.length + ' checks ran (' + inconclusive + ' inconclusive), ' + R.skipped.length + ' skipped, ' + total + ' findings. Nothing was changed.';
    };
    return SQLDoctor;
  });
}
