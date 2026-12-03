// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/SQL_DOCTOR.md §D10.14 (S3b). Witness: devtools/code-facts/tests/witness_doctor_story.js (W-DOCTOR-STORY). READ THE LOG: §DOCTOR_STORY lines.
// WHAT: a record's story from a kernel JOURNAL FILE (the JSONL `erp/ws_kernel.js` journalOf entries a host persists): every transaction that touched <table>:<key>, with who / when (as recorded by that clock, never proof)
//       / ws, and per column before -> after with its source (recorded | lineage | none). The story needs the ops only, never a database. ONE implementation: sql/doctor/oplog.js + inspect.js (also run by the Phase 0 witness
//       and the verb's sibling). READ-ONLY (the file is read, never opened for writing), no network, no clock.
'use strict';
const fs = require('fs'), path = require('path');
// run(root, { journal, record, limit }) -> { text, verdict }   verdict: DONE | INCONCLUSIVE | ERROR
function run(root, a) {
  const O = (() => { try { return { oplog: require(path.join(root, 'sql', 'doctor', 'oplog.js')), inspect: require(path.join(root, 'sql', 'doctor', 'inspect.js')), K: require(path.join(root, 'erp', 'ws_kernel.js')) }; } catch (e) { return null; } })();
  if (!O) return { text: 'INCONCLUSIVE: sql/doctor or erp/ws_kernel.js is not in this checkout (' + root + ')', verdict: 'INCONCLUSIVE' };
  const f = a.journal ? path.resolve(String(a.journal)) : null;
  if (!f || !fs.existsSync(f)) return { text: 'INCONCLUSIVE: no such journal file: ' + (a.journal || '(none given)'), verdict: 'INCONCLUSIVE' };
  let entries; try { entries = O.oplog.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return { text: 'INCONCLUSIVE: not a JSONL journal (' + e.message.slice(0, 80) + '): ' + f, verdict: 'INCONCLUSIVE' }; }
  if (!entries.length || !entries.every(e => e && typeof e === 'object' && e.seq != null && e.payload && Array.isArray(e.payload.ops))) return { text: 'INCONCLUSIVE: the file holds no journal entries (each line must be a kernel journal entry with seq and payload.ops): ' + f, verdict: 'INCONCLUSIVE' };
  const out = [], say = s => out.push(s), c = O.inspect.chain(entries, O.K.verifyJournal);
  say('§DOCTOR_STORY entries=' + entries.length + ' chain=' + (c.ok ? 'ok' : 'BROKEN(line ' + c.brokenAt + ', ' + c.why + ')') + ' file=' + f);
  const ix = O.oplog.index(entries), limit = a.limit != null ? Math.max(0, Number(a.limit)) : 10;
  if (!a.record) {
    const recs = O.inspect.records(entries, ix).map(r => ({ table: r[0], key: r[1], n: (ix.byRow.get(O.oplog.keyOf(r[0], r[1])) || []).length })).sort((x, y) => y.n - x.n || (x.table + x.key < y.table + y.key ? -1 : 1));
    say('records touched: ' + recs.length + ' (most-touched first; --record <table:key> for one story)');
    recs.slice(0, limit).forEach(r => say('  ' + r.table + ':' + r.key + '  ' + r.n + ' op(s)'));
    return { text: out.join('\n'), verdict: 'DONE', chain: c, records: recs.length };
  }
  const m = /^([A-Za-z_][A-Za-z0-9_]*):(.+)$/.exec(String(a.record));
  if (!m) return { text: out.concat('ERROR: --record must be <table:key>, e.g. c_invoice:100001 (got ' + a.record + ')').join('\n'), verdict: 'ERROR' };
  const st = O.inspect.story(entries, m[1], m[2], ix);
  if (!st.length) { say('no transaction in this journal touched ' + m[1].toLowerCase() + ':' + m[2]); return { text: out.join('\n'), verdict: 'DONE', story: [] }; }
  say(m[1].toLowerCase() + ':' + m[2] + ' was touched by ' + st.length + ' op(s):');
  st.forEach(g => {
    say('#' + g.seq + ' ' + (g.actor || '-') + ' ' + g.at + ' (as recorded by that clock) ws=' + (g.ws || '-') + ' ' + g.kind + ' ' + m[1].toLowerCase() + ' ' + m[2]);
    g.cols.forEach(cl => say('    ' + cl.col + ': ' + (cl.before === null || cl.before === undefined ? '(none)' : JSON.stringify(cl.before)) + ' -> ' + JSON.stringify(cl.after) + ' [' + cl.beforeSource + ']'));
    if (g.cell && g.cell[0]) say('    cell: ' + g.cell[0].sheet + '!' + g.cell[0].cell);
  });
  return { text: out.join('\n'), verdict: 'DONE', story: st, chain: c };
}
module.exports = { run };
