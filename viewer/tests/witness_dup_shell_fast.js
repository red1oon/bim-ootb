#!/usr/bin/env node
// # ⚠ DO NOT REMOVE — W-DUP-SHELL-FAST (bim-compiler prompts/BROWSER_SCALE_GROWTH.md §DUP_SHELL_FAST, 2026-12-11)
// ISSUE it proves or disproves: "§DUP_SHELL freezes the page for 20+ s before the first box" (owner, live LTU: "stuck after meta
// loading"; measured 18.4 s in find() on LTU, 26.6 M pairs visited for 2,925 candidates) — AND that the faster search changes NO
// answer. For each real DB pair: the OLD find() (a copy of dup_shell.js from a given commit) and the NEW one run on the same rows
// with the same mesh reader; their results (candidates, every pair with its verdict and IoU, the hidden set) must be byte-identical.
//   WRONG any difference, or NEW not faster.  INCONCLUSIVE no DB judged, or 0 candidates everywhere.  PASS otherwise.
// USE: node viewer/tests/witness_dup_shell_fast.js OLD_DUP_SHELL_JS  META1 GEO1 [META2 GEO2 …]       Read the log after every run.
'use strict';
const fs = require('fs'), path = require('path');
const initSqlJs = require(path.join(__dirname, '../../node_modules/sql.js'));
const NEW = require('../dup_shell.js');
const [OLDPATH, ...dbs] = process.argv.slice(2);
const OLD = require(path.resolve(OLDPATH));
(async () => {
  const SQL = await initSqlJs(); let judged = 0, anyCand = 0, bad = [];
  for (let i = 0; i + 1 < dbs.length; i += 2) {
    const meta = new SQL.Database(fs.readFileSync(dbs[i])), geo = new SQL.Database(fs.readFileSync(dbs[i + 1]));
    const tc = (t) => meta.exec(`PRAGMA table_info(${t})`)[0].values.map(r => r[1]);
    const mcol = tc('elements_meta'), tcol = tc('element_transforms');
    const q = `SELECT m.guid,i.geometry_hash,m.material_rgba,m.discipline,t.center_x,t.center_y,t.center_z,t.rotation_x,t.rotation_y,t.rotation_z,m.storey,m.ifc_class,m.element_name` +
      (tcol.includes('bbox_x') ? ',t.bbox_x,t.bbox_y,t.bbox_z' : ',NULL,NULL,NULL') + (mcol.includes('material_name') ? ',m.material_name' : ',NULL') +
      ` FROM elements_meta m JOIN element_instances i ON m.guid=i.guid JOIN element_transforms t ON t.guid=m.guid WHERE i.geometry_hash IS NOT NULL AND m.ifc_class!='IfcOpeningElement'`;
    const rows = meta.exec(q)[0].values;
    const verts = (h) => { const g = geo.exec('SELECT vertices FROM component_geometries WHERE geometry_hash = ?', [h]); if (!g.length || !g[0].values[0][0]) return null; const b = g[0].values[0][0]; return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
    let t = Date.now(); const o = OLD.find(rows, verts); const tOld = Date.now() - t;
    t = Date.now(); const n = NEW.find(rows, verts); const tNew = Date.now() - t;
    const strip = (r) => JSON.stringify({ candidates: r.candidates, meshesRead: r.meshesRead, pairs: r.pairs, hidden: Object.keys(r.hidden).sort() });
    const same = strip(o) === strip(n), name = path.basename(dbs[i]);
    if (n.pairs.length) {   // red control on REAL data: one verdict flipped must be caught by the same comparison
      const m = JSON.parse(JSON.stringify(n)); m.pairs[0].verdict = m.pairs[0].verdict === 'hidden' ? 'different-shape' : 'hidden';
      if (strip(m) === strip(n)) bad.push(name + ' red control not detected');
    }
    judged++; if (o.candidates) anyCand++;
    if (!same) bad.push(name + ' results differ');
    if (o.candidates && tNew >= tOld) bad.push(name + ' not faster');
    console.log(`§W_DUP_FAST_DB db=${name} rows=${rows.length} candidates=${o.candidates}/${n.candidates} hidden=${Object.keys(o.hidden).length}/${Object.keys(n.hidden).length} identical=${same} oldMs=${tOld} newMs=${tNew}`);
  }
  const v = bad.length ? 'WRONG' : (!judged || !anyCand) ? 'INCONCLUSIVE' : 'PASS';
  console.log(`§W_DUP_FAST_VERDICT ${v} dbs=${judged} withCandidates=${anyCand}` + (bad.length ? ' failed=' + bad.join(' | ') : ''));
  process.exit(v === 'PASS' ? 0 : v === 'WRONG' ? 1 : 2);
})();
