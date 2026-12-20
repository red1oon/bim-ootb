#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-GT-VIEW-READONLY (bim-compiler prompts/JASAD_ROADMAP.md D1; the owner, 2026-12-20: "a read only is governed at
//   AD Table level as a View"). Read the log after every run: exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: "a tab whose table is a VIEW (AD_Table.IsView='Y') still offers New or Delete because only AD_Tab.IsReadOnly
//   is read". Legacy: GridTab.java:155 m_mTable.setReadOnly(m_vo.IsReadOnly || m_vo.IsView); GridTabVO.java:150-151 reads AD_Table.IsView.
// PROVES: erp/ad_gridtab.js isReadOnly
// POPULATION: every active tab of every active window that holds at least one tab on a view, from erp/ad_seed.db (N from the dictionary, not a
//   list), each opened through the REAL erp/ad_parser.js getTabs + erp/ad_gridtab.js open / canInsert / canDelete.
// Independent side: hand SQL on the seed (AD_Table.IsView, AD_Tab.IsReadOnly / IsInsertRecord, AD_Table.IsDeleteable) gives what each tab must say.
// RED CONTROL: the old rule (read-only = AD_Tab.IsReadOnly only) offers New on a view tab; the same judge refuses it.
// Command: node erp/tests/witness_gridtab_view_readonly.js
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), paths = require(path.join(ROOT, 'witness_kit', 'paths.js'));
const { Witness } = require(path.join(ROOT, 'witness_kit', 'contract.js'));
const say = s => process.stdout.write(s + '\n');
(async () => {
  const seedFile = path.join(ROOT, 'erp', 'ad_seed.db');
  if (!fs.existsSync(seedFile) || fs.statSync(seedFile).size < 100e3) { say('§GT_VIEW_RO verdict=INCONCLUSIVE (no erp/ad_seed.db data here: an LFS pointer or missing)'); process.exit(1); }
  const SQL = await require(paths.nodeModule('sql.js'))(), db = new SQL.Database(new Uint8Array(fs.readFileSync(seedFile)));
  const all = (q, p) => { const r = db.exec(q, p || [])[0]; return r ? r.values.map(v => Object.fromEntries(r.columns.map((c, i) => [c, v[i]]))) : []; };
  const AP = require(path.join(ROOT, 'erp', 'ad_parser.js')), GT = require(path.join(ROOT, 'erp', 'ad_gridtab.js'));
  const keep = console.log; console.log = () => {};   // the AD parser prints a line per tab
  const rows = [];
  try {
    AP.init(db);
    const wins = all("SELECT DISTINCT t.AD_Window_ID AS w FROM AD_Tab t JOIN AD_Table b ON b.AD_Table_ID=t.AD_Table_ID JOIN AD_Window w ON w.AD_Window_ID=t.AD_Window_ID " +
      "WHERE b.IsView='Y' AND t.IsActive='Y' AND w.IsActive='Y' ORDER BY 1").map(r => r.w);
    for (const w of wins) {
      const tabs = AP.getTabs(db, w);
      tabs.forEach((tab, i) => {
        const hand = all('SELECT b.IsView AS v, t.IsReadOnly AS ro, t.IsInsertRecord AS ins, b.IsDeleteable AS del FROM AD_Tab t JOIN AD_Table b ON b.AD_Table_ID=t.AD_Table_ID WHERE t.AD_Tab_ID=?', [tab.id])[0] || {};
        const tm = GT.open(db, tabs, i);
        const old = tm && Object.assign({}, tm, { isReadOnly: !!tab.isReadOnly });   // the rule before this fix
        rows.push({ window: w, tab: String(tab.name), table: String(tab.tableName), view: hand.v === 'Y', tabReadOnly: hand.ro === 'Y',
          canInsert: GT.canInsert(tm, {}), canDelete: GT.canDelete(tm, null),
          oldInsert: GT.canInsert(old, {}), oldDelete: GT.canDelete(old, null),
          handInsert: hand.v !== 'Y' && hand.ro !== 'Y' && hand.ins !== 'N', handDelete: hand.v !== 'Y' && hand.ro !== 'Y' && hand.del !== 'N' });
      });
    }
  } finally { console.log = keep; }
  const views = rows.filter(r => r.view), plain = rows.filter(r => !r.view);
  const viewsRefuse = views.filter(r => !r.canInsert && !r.canDelete).length, oldOffered = views.filter(r => r.oldInsert || r.oldDelete);
  const plainSame = plain.filter(r => r.canInsert === r.oldInsert && r.canDelete === r.oldDelete).length;
  const handSame = rows.filter(r => r.canInsert === r.handInsert && r.canDelete === r.handDelete).length;
  for (const r of oldOffered) say(`  §GT_VIEW_RO_CHANGED window=${r.window} tab="${r.tab}" table=${r.table} AD_Tab.IsReadOnly=${r.tabReadOnly ? 'Y' : 'N'} before: new=${r.oldInsert} delete=${r.oldDelete} now: new=${r.canInsert} delete=${r.canDelete}`);
  const res = Witness('GT_VIEW_READONLY')
    .population(() => rows)
    .schema({ type: 'object', required: ['tab', 'table', 'view', 'canInsert', 'canDelete'], properties: { tab: { type: 'string' }, table: { type: 'string', minLength: 1 }, view: { type: 'boolean' }, canInsert: { type: 'boolean' }, canDelete: { type: 'boolean' } } })
    .invariant('every tab on a view refuses New and Delete (GridTab.java:155)', rs => rs.filter(r => r.view).every(r => !r.canInsert && !r.canDelete))
    .invariant('a tab on a table is judged as before (the fix reaches views only)', rs => rs.filter(r => !r.view).every(r => r.canInsert === r.oldInsert && r.canDelete === r.oldDelete))
    .invariant('New / Delete = the hand SQL on the seed, every tab', rs => rs.every(r => r.canInsert === r.handInsert && r.canDelete === r.handDelete))
    .redControl(rs => rs.map(r => Object.assign({}, r, { canInsert: r.oldInsert, canDelete: r.oldDelete })))
    .run();
  const verdict = !views.length ? 'INCONCLUSIVE' : (res.fail === 0 && viewsRefuse === views.length && plainSame === plain.length && handSame === rows.length && oldOffered.length > 0) ? 'PASS' : 'FAIL';
  say(`§GT_VIEW_RO windows=${new Set(rows.map(r => r.window)).size} tabs=${rows.length} view_tabs=${views.length} refuse=${viewsRefuse}/${views.length} changed=${oldOffered.length} plain_same=${plainSame}/${plain.length} hand_same=${handSame}/${rows.length} red=${oldOffered.length ? 'detected' : 'NOT-detected'} verdict=${verdict}`);
  process.exitCode = verdict === 'PASS' ? 0 : 1;
})().catch(e => { say('§GT_VIEW_RO verdict=FAIL error=' + (e && e.stack || e)); process.exitCode = 1; });
