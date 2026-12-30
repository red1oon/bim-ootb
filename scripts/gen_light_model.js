#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// scripts/gen_light_model.js — the light model of the Code Facts touch panel: one row per element class of the Duplex sample.
// Spec: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md PART G, G12 (P-3: the shapes are READ from the sample DB, not listed by hand). Issue: bim-ootb #4188.
// Dev-side only: writes devtools/code-facts/light_model.gen.json (committed, small); named by no page, loader or sw.js. `--check` = fail when the file is not what the DB gives.
'use strict';
const fs = require('fs'), path = require('path');
const paths = require('../witness_kit/paths.js');
const SAMPLE = 'buildings/Duplex_extracted.db';
/** The classes of the sample, from the DB itself. @returns {Promise<{source:string, elements:number, classes:object[]}|null>} null when the DB is not on this machine */
async function read(root) {
  const file = [path.join(root, SAMPLE), paths.home('bim-ootb', SAMPLE)].find(f => fs.existsSync(f) && fs.statSync(f).size > 100e3);   // a worktree holds few building DBs: the shared checkout's is read too
  if (!file) return null;
  const SQL = await require(paths.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(file));
  const rows = db.exec("SELECT ifc_class, COUNT(*) n, (SELECT discipline FROM elements_meta d WHERE d.ifc_class = m.ifc_class GROUP BY discipline ORDER BY COUNT(*) DESC, discipline LIMIT 1), MIN(guid) FROM elements_meta m GROUP BY ifc_class ORDER BY ifc_class")[0].values;
  const name = g => { const r = db.exec('SELECT element_name FROM elements_meta WHERE guid = ?', [g])[0]; return r ? String(r.values[0][0] || '') : ''; };
  const classes = rows.map(r => ({ ifc_class: r[0], count: r[1], discipline: r[2] || '', sample_guid: r[3], sample_name: name(r[3]) }));
  db.close();
  return { source: SAMPLE, elements: classes.reduce((n, c) => n + c.count, 0), classes };
}
const OUT = root => path.join(root, 'devtools', 'code-facts', 'light_model.gen.json');
const text = m => JSON.stringify(m, null, 1) + '\n';
module.exports = { read, OUT, SAMPLE, text };
if (require.main === module) (async () => {
  const root = paths.ootb(), m = await read(root);
  if (!m) { console.log('§LIGHT_MODEL verdict=INCONCLUSIVE reason="' + SAMPLE + ' is not on this machine"'); process.exit(process.argv.includes('--check') ? 0 : 1); }
  const out = OUT(root), same = fs.existsSync(out) && fs.readFileSync(out, 'utf8') === text(m);
  if (process.argv.includes('--check')) { console.log(`§LIGHT_MODEL classes=${m.classes.length} elements=${m.elements} file_current=${same ? 'Y' : 'N'} verdict=${same ? 'PASS' : 'FAIL'}`); process.exit(same ? 0 : 1); }
  fs.writeFileSync(out, text(m)); console.log(`§LIGHT_MODEL classes=${m.classes.length} elements=${m.elements} wrote=${path.relative(root, out)} changed=${same ? 'N' : 'Y'}`);
})().catch(e => { console.error(e); process.exit(1); });
