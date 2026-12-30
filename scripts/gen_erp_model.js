#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// scripts/gen_erp_model.js — the ERP half of the Code Facts touch panel's light model: which WINDOW each ERP table belongs to, read from the dictionary.
// Spec: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md PART G, G12 slice S2; issue bim-ootb #4191 (P-3: tables are placed through the dictionary, not a hand list).
// The window of a table is what iDempiere itself opens on Zoom: AD_Table.AD_Window_ID, and PO_Window_ID for the purchase side
// (legacy: org.compiere.model.MTable / GridTable zoom). A table with no such window falls back to the windows whose active tab holds it (AD_Tab).
// Dev-side only: writes devtools/code-facts/erp_model.gen.json (committed, small); named by no page, loader or sw.js. `--check` = fail when the file is not what the DB gives.
'use strict';
const fs = require('fs'), path = require('path');
const paths = require('../witness_kit/paths.js');
const SEED = 'erp/ad_seed.db';
/** table (lower case) → its windows, from the dictionary. @returns {Promise<{source:string, windows:number, zoom:Object<string,string[]>, byTab:Object<string,string[]>}|null>} null when the seed is not on this machine */
async function read(root) {
  const file = [path.join(root, SEED), paths.home('bim-ootb', SEED)].find(f => fs.existsSync(f) && fs.statSync(f).size > 100e3);
  if (!file) return null;
  const SQL = await require(paths.nodeModule('sql.js'))(), db = new SQL.Database(fs.readFileSync(file));
  const all = sql => { const r = db.exec(sql)[0]; return r ? r.values : []; };
  const zoom = {}, byTab = {};
  for (const [t, w, pw] of all("SELECT lower(t.tablename), w.name, pw.name FROM ad_table t JOIN ad_window w ON w.ad_window_id = t.ad_window_id AND w.isactive = 'Y' LEFT JOIN ad_window pw ON pw.ad_window_id = t.po_window_id AND pw.isactive = 'Y' WHERE t.isactive = 'Y' ORDER BY 1"))
    zoom[t] = pw && pw !== w ? [w, pw] : [w];
  for (const [t, w] of all("SELECT DISTINCT lower(t.tablename), w.name FROM ad_table t JOIN ad_tab a ON a.ad_table_id = t.ad_table_id AND a.isactive = 'Y' JOIN ad_window w ON w.ad_window_id = a.ad_window_id AND w.isactive = 'Y' WHERE t.isactive = 'Y' ORDER BY 1, 2"))
    if (!zoom[t]) (byTab[t] = byTab[t] || []).push(w);
  const windows = all("SELECT COUNT(*) FROM ad_window WHERE isactive = 'Y'")[0][0];
  db.close();
  return { source: SEED, windows, zoom, byTab };
}
const OUT = root => path.join(root, 'devtools', 'code-facts', 'erp_model.gen.json');
const map = o => '{\n' + Object.keys(o).map(k => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(o[k])).join(',\n') + '\n }';
const text = m => `{\n "source": ${JSON.stringify(m.source)},\n "windows": ${m.windows},\n "zoom": ${map(m.zoom)},\n "byTab": ${map(m.byTab)}\n}\n`;   // one table per line: a diff shows the table that moved
module.exports = { read, OUT, SEED, text };
if (require.main === module) (async () => {
  const root = paths.ootb(), m = await read(root);
  if (!m) { console.log('§ERP_MODEL verdict=INCONCLUSIVE reason="' + SEED + ' is not on this machine"'); process.exit(process.argv.includes('--check') ? 0 : 1); }
  const out = OUT(root), same = fs.existsSync(out) && fs.readFileSync(out, 'utf8') === text(m), n = Object.keys(m.zoom).length, nt = Object.keys(m.byTab).length;
  if (process.argv.includes('--check')) { console.log(`§ERP_MODEL windows=${m.windows} tables_by_zoom=${n} tables_by_tab=${nt} file_current=${same ? 'Y' : 'N'} verdict=${same ? 'PASS' : 'FAIL'}`); process.exit(same ? 0 : 1); }
  fs.writeFileSync(out, text(m)); console.log(`§ERP_MODEL windows=${m.windows} tables_by_zoom=${n} tables_by_tab=${nt} wrote=${path.relative(root, out)} changed=${same ? 'N' : 'Y'}`);
})().catch(e => { console.error(e); process.exit(1); });
