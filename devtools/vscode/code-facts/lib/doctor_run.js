// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/SQL_DOCTOR.md §D10.10 (S3). Witness: devtools/code-facts/tests/witness_doctor_verb.js (W-DOCTOR-VERB). READ THE LOG: §DOCTOR_VERB lines.
// WHAT: the SQL Doctor's CHECK half for a developer's SQLite file. ONE implementation: it loads sql/doctor/checks.js + check_links.js (the library the in-page process and the node witnesses run);
//       the database is made from the file's BYTES in a sql.js memory copy (the repo's own erp/sqljs), so the file is never opened for writing. No network, no clock (an As-Of date is an argument).
// OUT:  text. Per check `[ID] VERDICT judged=n found=m`; per finding `[ID] detail (table key)`; per check that found something: the legacy rule as `file:line symbol  vscode://file/<abs>:<line>`
//       (the line RESOLVED by check_links.resolve against the legacy tree; a missing tree is said, never guessed), notes, and the ERP process that repairs it. INCONCLUSIVE / SKIPPED are said.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');

function load(root) {
  const d = path.join(root, 'sql', 'doctor');
  if (!fs.existsSync(path.join(d, 'checks.js'))) return null;
  return { C: require(path.join(d, 'checks.js')), L: require(path.join(d, 'check_links.js')) };
}
async function openDb(root, bytes) {
  const wasm = path.join(root, 'erp', 'sqljs', 'sql-wasm.wasm'), js = path.join(root, 'erp', 'sqljs', 'sql-wasm.js');
  const SQL = await require(js)({ wasmBinary: fs.readFileSync(wasm) });
  return new SQL.Database(bytes);
}
// run(root, a) -> { text, lines, results:[{id,verdict,judged,found,findings,links:[{file,symbol,line,url}]}], verdict }   a = { db, check, as_of, stuck_days, legacy_root, limit }
async function run(root, a) {
  const out = []; const say = s => out.push(s);
  const L0 = load(root);
  if (!L0) return { text: 'INCONCLUSIVE: sql/doctor is not in this checkout (' + root + ')', results: [], verdict: 'INCONCLUSIVE' };
  const dbFile = a.db ? path.resolve(String(a.db)) : null;
  if (!dbFile || !fs.existsSync(dbFile)) return { text: 'INCONCLUSIVE: no such database file: ' + (a.db || '(none given)'), results: [], verdict: 'INCONCLUSIVE' };
  const bytes = fs.readFileSync(dbFile);
  if (bytes.length < 16 || bytes.slice(0, 15).toString('latin1') !== 'SQLite format 3') return { text: 'INCONCLUSIVE: not a SQLite database: ' + dbFile, results: [], verdict: 'INCONCLUSIVE' };
  let db; try { db = await openDb(root, new Uint8Array(bytes)); } catch (e) { return { text: 'INCONCLUSIVE: the database could not be opened: ' + e.message, results: [], verdict: 'INCONCLUSIVE' }; }
  const q = (sql, p) => { const st = db.prepare(sql), rows = []; try { st.bind(p || []); while (st.step()) rows.push(st.getAsObject()); } finally { st.free(); } return rows; };
  try { q("SELECT 1 FROM ad_table LIMIT 1"); q("SELECT 1 FROM ad_column LIMIT 1"); }
  catch (e) { return { text: 'INCONCLUSIVE: the database has no dictionary (ad_table / ad_column): the doctor reads the rules from it. ' + e.message, results: [], verdict: 'INCONCLUSIVE' }; }
  const { C, L } = L0, known = C.CHECKS.map(c => c.id);
  const only = a.check ? String(a.check).split(/[\s,;]+/).filter(Boolean).map(s => s.toUpperCase()) : null;
  if (only) { const bad = only.filter(x => known.indexOf(x) < 0); if (bad.length) return { text: 'ERROR: unknown check id: ' + bad.join(', ') + ' (known: ' + known.join(', ') + ')', results: [], verdict: 'ERROR' }; }
  L.attach(C.CHECKS);
  const legacyRoot = path.resolve(a.legacy_root || process.env.LEGACY_ROOT || path.join(os.homedir(), 'idempiere-dev-setup', 'idempiere'));
  const haveLegacy = fs.existsSync(path.join(legacyRoot, 'org.adempiere.base'));
  const limit = a.limit != null ? Math.max(0, Number(a.limit)) : 20;
  let erpIndex = null; try { erpIndex = JSON.parse(fs.readFileSync(path.join(root, 'devtools', 'hover', 'erp_index.json'), 'utf8')); } catch (e) { erpIndex = null; }
  const R = C.run({ query: q, __dict: null }, { only, asOf: a.as_of || null, stuckDays: a.stuck_days != null ? Number(a.stuck_days) : 30 });
  const results = []; let total = 0, inconc = 0;
  say('§DOCTOR_VERB db=' + dbFile + ' bytes=' + bytes.length + ' checks=' + (only ? only.join(',') : 'all') + ' asOf=' + (a.as_of || 'none') + ' legacyTree=' + (haveLegacy ? legacyRoot : 'NOT FOUND'));
  R.ran.forEach(r => {
    total += r.found; if (r.verdict === 'INCONCLUSIVE') inconc++;
    say('[' + r.id + '] ' + r.verdict + ' judged=' + r.judged + ' found=' + r.found + (r.verdict === 'INCONCLUSIVE' ? ' (nothing to look at: not clean)' : '') + (r.crashed ? ' crashed: ' + r.crashed : ''));
    r.findings.slice(0, limit).forEach(f => say('  [' + r.id + '] ' + f.detail + ' (' + f.target.table + ' ' + f.target.key + ')'));
    if (r.found > Math.min(limit, r.findings.length)) say('  [' + r.id + '] ... ' + (r.found - Math.min(limit, r.findings.length)) + ' more (count exact; --limit N to show more)');
    const k = C.CHECKS.find(c => c.id === r.id).links, links = [];
    if (r.found && k) {
      k.legacy.forEach(l => {
        if (!haveLegacy) { say('  rule: ' + l.file + ' ' + l.symbol + '  (legacy tree not found: no line, no link; --legacy-root DIR)'); links.push({ file: l.file, symbol: l.symbol, line: null, url: null }); return; }
        const x = L.resolve(l, legacyRoot);
        if (!x.ok) { say('  rule: ' + l.file + ' ' + l.symbol + '  (' + x.why + ' in this legacy tree)'); links.push({ file: l.file, symbol: l.symbol, line: null, url: null, why: x.why }); return; }
        const abs = path.join(legacyRoot, l.file), url = 'vscode://file' + (abs.charAt(0) === '/' ? '' : '/') + abs + ':' + x.line;
        say('  rule: ' + l.file.split('/').pop() + ':' + x.line + ' ' + l.symbol + '  ' + url); links.push({ file: l.file, symbol: l.symbol, line: x.line, url });
      });
      // J2: the ERP code that owns each table the findings are on (the hover lane's relation, via ownerSites; never guessed)
      const tabs = []; r.findings.forEach(f => { if (tabs.indexOf(f.target.table) < 0) tabs.push(f.target.table); });
      tabs.slice(0, 3).forEach(t => {
        if (!erpIndex) { say('  code: erp index not found (node scripts/dev.js writes it)'); return; }
        const sites = L.ownerSites(erpIndex, t); if (!sites.length) { say('  code: ' + t + ': none registered in the ERP index'); return; }
        if (sites.length > 6) say('  code: ' + t + ': (' + sites.length + ' registrations, the first 6 shown; ' + (sites.length - 6) + ' more)');
        sites.slice(0, 6).forEach(x => { const url = 'vscode://file' + (String(erpIndex.root).charAt(0) === '/' ? '' : '/') + erpIndex.root + '/' + x.at; say('  code: ' + t + ': ' + x.kind + ' ' + x.name + ' ' + x.at + '  ' + url); links.push({ file: x.at.replace(/:\d+$/, ''), symbol: x.name, line: Number(x.at.split(':').pop()), url, kind: 'erp' }); });
      });
      k.notes.forEach(n => say('  note: ' + n));
      say('  repair through: ' + (k.fix.process ? k.fix.process + ' (AD_Process ' + k.fix.id + ')' : k.fix.how) + ' (the doctor changes nothing)');
    }
    results.push({ id: r.id, verdict: r.verdict, judged: r.judged, found: r.found, findings: r.findings, links });
  });
  R.skipped.forEach(s => say('[' + s.id + '] SKIPPED: ' + s.why));
  const verdict = results.length ? 'DONE' : 'INCONCLUSIVE';
  say('§DOCTOR_VERB_SUMMARY ran=' + R.ran.length + ' skipped=' + R.skipped.length + ' findings=' + total + ' inconclusive=' + inconc + ' verdict=' + verdict + ' (read-only: the file was not opened for writing)');
  db.close();
  return { text: out.join('\n'), results, verdict, skipped: R.skipped };
}
module.exports = { run };
