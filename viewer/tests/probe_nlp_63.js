// PROBE (not a gated witness) — NL coverage on the 63 authored questions, REAL DBs. Prints where each question lands so progress is visible:
//   ANS = answered · EMPTY = ran, found nothing (honest) · REFUSE = refused with a reason (needs=…) · ERROR = threw (a defect to fix)
// It cannot say an ANS is RIGHT — the witnesses do that (witness_nlp_guard / _scope / _suggest). Use it to see what moves after a change:
//   node viewer/tests/probe_nlp_63.js            (Terminal + HHS)   ·   node viewer/tests/probe_nlp_63.js Terminal
// The 63 questions are AUTHORED by me (viewer/tests/data/nlp_probe_63.json), NOT weighted by real use — the real weights come from A.nlpMissLog() / A.nlpUseLog().
// Baseline 2026-12-04 (Terminal): 49% answered before the guard; after: silent-wrong 25 -> 0. Read the output after every run.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const D = require(path.join(ROOT, 'viewer/decoder.js'));
const Q = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/nlp_probe_63.json'), 'utf8'));
const DBS = { Terminal: 'modeller/Terminal_meta.db', HHS: 'buildings/HHS_Office_Federated_extracted.db' };
(async () => {
  const SQL = await initSqlJs(), only = process.argv[2];
  for (const name of Object.keys(DBS)) {
    if (only && only !== name) continue;
    const db = new SQL.Database(fs.readFileSync(path.join(ROOT, DBS[name])));
    const col = q => { try { const r = db.exec(q); return r[0] ? r[0].values.map(v => v[0]) : []; } catch (e) { return []; } };
    const ctx = { storeys: col('SELECT DISTINCT storey FROM elements_meta WHERE storey IS NOT NULL'), classes: col('SELECT DISTINCT ifc_class FROM elements_meta'), materials: col('SELECT DISTINCT material_name FROM elements_meta WHERE material_name IS NOT NULL'), qtoUoms: col('SELECT DISTINCT uom FROM qto_cache'), storeyElev: Object.fromEntries((db.exec("SELECT name, center_z FROM spatial_structure WHERE type = 'IfcBuildingStorey' AND center_z IS NOT NULL")[0] || { values: [] }).values) };   // the same ctx nlp.js mines (G7)
    const exec = (s, p) => db.exec(s, p || []);
    const by = {}, rows = [];
    for (const { cat, q } of Q) {
      let st, why = '';
      try {
        const d = D.decode(q, ctx);
        if (d.refuse) { st = 'REFUSE'; why = d.needs; }
        else if (d.kind === 'none') { st = 'MISS'; why = d.desc; }
        else if (d.kind === 'cost') { st = 'ANS'; why = 'cost (priced lazily in the viewer)'; }
        else { const f = D.formatResult(d, exec, {}); st = /^No results/.test(f.summary) ? 'EMPTY' : 'ANS'; why = f.summary.slice(0, 70); }
      } catch (e) { st = 'ERROR'; why = e.message.slice(0, 70); }
      by[st] = (by[st] || 0) + 1; rows.push([st, cat, q, why]);
    }
    console.log('\n## ' + name + ' ' + JSON.stringify(by));
    rows.forEach(r => console.log(r[0].padEnd(6), r[1].padEnd(10), r[2].padEnd(52), '→', r[3]));
  }
})();
