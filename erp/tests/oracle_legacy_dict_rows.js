#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — the oracle of W-NINJA-ROWS (bim-compiler prompts/SQLiteIDEMPIERE.md, the item after §G11). Writes tests/fixtures/legacy_dict_rows.json: what legacy puts in each cell of a NEW dictionary row.
//   init     = the setX(..) lines of setInitialDefaults of the class, read from the Java file (constants from its X_ file), each with file:line
//   ddl      = the columns that are NOT NULL or carry a DEFAULT, from information_schema of the stock database (never the pilot: tests write there)
//   rules    = what beforeSave, the legacy Ninja and "Create Fields" set on top. Each rule names file:line and a piece of that line; the oracle REFUSES to write when the line does not hold it.
//   std      = the rows of AD_Column of AD_Reference (table 102) legacy's Ninja copies for the standard columns
//   stock    = for each column of `init`: the most common value of the user-made rows (EntityType U) of the stock database, to compare
// Run: node erp/tests/oracle_legacy_dict_rows.js      (needs the Java source, ~/Projects/red1_plugins and docker postgres)
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const SRC = os.homedir() + '/idempiere-dev-setup/idempiere/', M = SRC + 'org.adempiere.base/src/org/compiere/model/', NJ = os.homedir() + '/Projects/red1_plugins/org.red1.ninja/src/org/ninja/', TCF = SRC + 'org.adempiere.base.process/src/org/compiere/process/TabCreateFields.java';
const q = s => cp.execFileSync('docker', ['exec', '-i', 'postgres', 'psql', '-U', 'postgres', '-d', 'idempiere', '-Atq', '-F', '\t', '-c', 'set search_path=adempiere; ' + s], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter(Boolean).map(l => l.split('\t'));
const CLASS = { ad_table: 'MTable', ad_column: 'MColumn', ad_window: 'MWindow', ad_tab: 'MTab', ad_field: 'MField', ad_menu: 'MMenu', ad_window_access: null, ad_treenodemm: null };   // MWindowAccess(MWindow, int) :92-99 calls super, not setInitialDefaults; MTree_NodeMM rows come from PO.insert_Tree's SQL
const lines = {}, L = f => lines[f] || (lines[f] = fs.readFileSync(f, 'utf8').split(/\r?\n/));
const init = {}, ddl = {};
Object.keys(CLASS).forEach(t => {
  ddl[t] = {}; q("select column_name, is_nullable, coalesce(column_default,'') from information_schema.columns where table_schema='adempiere' and table_name='" + t + "' and (is_nullable='NO' or column_default is not null) order by 1").forEach(r => {
    const d = r[2] || '', m = /^'((?:[^']|'')*)'::/.exec(d) || /^\(*(-?\d+(?:\.\d+)?)\)*(?:::\w+)?$/.exec(d); if (r[1] === 'YES' && !m) return;
    ddl[t][r[0]] = { nn: r[1] === 'NO' ? 1 : 0 }; if (m) ddl[t][r[0]].d = m[1]; else if (/now|timestamp/.test(d)) ddl[t][r[0]].d = '@now'; });
  init[t] = {}; if (!CLASS[t]) return; const f = M + CLASS[t] + '.java', a = L(f), X = L(M + 'X_AD_' + CLASS[t].slice(1) + '.java').concat(L(M + 'PO.java'), L(M + 'MEntityType.java')).join('\n'), i0 = a.findIndex(x => /private void setInitialDefaults\(\)/.test(x)); if (i0 < 0) throw new Error('no setInitialDefaults in ' + f);
  for (let i = i0 + 1; !/^\t}/.test(a[i]); i++) { const m = /^\s*set(\w+)\s*\(([^)]*)\)/.exec(a[i]); if (!m) continue; let v = m[2].trim(); v = v === 'true' ? 'Y' : v === 'false' ? 'N' : v === 'Env.ZERO' ? '0' : /^\d+$/.test(v) ? v : (new RegExp('String ' + v + ' = "([^"]*)"').exec(X) || [])[1]; if (v === undefined) throw new Error(f + ':' + (i + 1) + ' not read: ' + a[i]); init[t][m[1].toLowerCase()] = { v: v, src: CLASS[t] + '.java:' + (i + 1) }; }
});
// rules: [table, column, when, value, file, line, text on that line]; when = facts of the row, ALL must hold; a later rule wins. value null = empty in legacy
const R = [
  ['ad_table', 'accesslevel', '', '3', NJ + 'model/MRO_ModelMaker.java', 0, 'tablepo.setAccessLevel("3")'], ['ad_table', 'isdeleteable', '', 'Y', NJ + 'model/MRO_ModelMaker.java', 0, 'tablepo.setIsDeleteable(true)'],
  ['ad_table', 'isview', 'view', 'Y', M + 'MTable.java', 0, 'if (isView() && isDeleteable())'], ['ad_table', 'isdeleteable', 'view', 'N', M + 'MTable.java', 0, 'setIsDeleteable(false);'],
  ['ad_column', 'ismandatory', 'key', 'Y', NJ + 'utils/NewEmptyTable.java', 0, 'columnID.setIsMandatory(true)'], ['ad_column', 'iskey', 'key', 'Y', NJ + 'utils/NewEmptyTable.java', 0, 'columnID.setIsKey(true)'], ['ad_column', 'isparent', 'parent', 'Y', NJ + 'model/MRO_ModelMaker.java', 0, 'column.setIsParent(true)'],
  ['ad_column', 'isupdateable', 'key', 'N', M + 'MColumn.java', 457, 'if (isParent() || isKey())'], ['ad_column', 'isupdateable', 'parent', 'N', M + 'MColumn.java', 457, 'if (isParent() || isKey())'],
  ['ad_column', 'istoolbarbutton', '!button', 'N', M + 'MColumn.java', 412, 'setIsToolbarButton(ISTOOLBARBUTTON_Window)'],
  ['ad_column', 'isallowcopy', 'key', 'N', M + 'MColumn.java', 496, 'setIsAllowCopy(false)'], ['ad_column', 'isallowcopy', 'uu', 'N', M + 'MColumn.java', 496, 'setIsAllowCopy(false)'],
  ['ad_column', 'isidentifier', 'name', 'Y', NJ + 'utils/NewEmptyTable.java', 0, 'column.setIsIdentifier("Y".equals('], ['ad_column', 'ismandatory', 'mandatory', 'Y', NJ + 'utils/NewEmptyTable.java', 0, 'column.setIsMandatory(false)'],
  ['ad_column', '*', 'std', '@std', NJ + 'utils/NewEmptyTable.java', 0, 'PO.copyValues(col, dest)'],
  ['ad_field', 'iscentrallymaintained', '', 'N', NJ + 'utils/AddTable.java', 0, 'field.setIsCentrallyMaintained(false)'],
  ['ad_field', 'isdisplayed', 'key', 'N', TCF, 0, 'field.setIsDisplayed(false)'], ['ad_field', 'isdisplayed', 'uu', 'N', TCF, 0, 'uuidcolname.equalsIgnoreCase(field.getName())'],
  ['ad_field', 'isdisplayedgrid', 'key', 'N', TCF, 0, 'field.setIsDisplayedGrid(false)'], ['ad_field', 'isdisplayedgrid', 'uu', 'N', TCF, 0, 'field.setIsDisplayedGrid(false)'], ['ad_field', 'isdisplayedgrid', 'client', 'N', TCF, 0, 'if (! (accessLevel.equals(MTable.ACCESSLEVEL_All)'],
  ['ad_field', 'xposition', 'yesno', '2', TCF, 0, 'field.setXPosition(2)'], ['ad_field', 'xposition', 'button', '2', TCF, 0, 'field.setXPosition(2)'], ['ad_field', 'xposition', 'org', '4', TCF, 0, 'field.setXPosition(4)'],
  ['ad_field', 'columnspan', '', '2', TCF, 0, 'field.setColumnSpan(2)'], ['ad_field', 'columnspan', 'long', '5', TCF, 0, 'field.setColumnSpan(5)'], ['ad_field', 'numlines', 'text', '3', TCF, 0, 'field.setNumLines(3)'], ['ad_field', 'isreadonly', 'docstate', 'Y', TCF, 0, 'field.setIsReadOnly(true)'],
  ['ad_menu', 'issummary', 'summary', 'Y', M + 'MMenu.java', 0, 'if (isSummary() && getAction() != null)'], ['ad_treenodemm', 'ad_org_id', '', '0', M + 'PO.java', 0, 'SELECT t.AD_Client_ID, 0, \'Y\', getDate()']
];
const rules = R.map(r => { const a = L(r[4]), i = r[5] ? r[5] - 1 : a.findIndex(x => x.indexOf(r[6]) >= 0); if (i < 0 || a[i].indexOf(r[6]) < 0) throw new Error('not at its line: ' + r[6] + ' in ' + r[4] + ':' + (i + 1)); return { t: r[0], c: r[1], when: r[2], v: r[3], src: path.basename(r[4]) + ':' + (i + 1) }; });
const cc = Object.keys(ddl.ad_column).filter(c => !/^(ad_column_id|ad_table_id|created|createdby|updated|updatedby|ad_client_id|ad_org_id)$/.test(c)).concat(['fieldlength', 'defaultvalue', 'ad_reference_value_id', 'ad_element_id']);
const std = {}; q("select columnname," + cc.map(c => "coalesce(" + c + "::text,'')").join(',') + " from ad_column where ad_table_id=102 and columnname in ('AD_Client_ID','AD_Org_ID','IsActive','Created','CreatedBy','Updated','UpdatedBy','AD_Reference_UU')").forEach(r => { std[r[0]] = {}; cc.forEach((c, i) => { if (c !== 'entitytype' && r[i + 1] !== '') std[r[0]][c] = r[i + 1]; }); });
const stock = {}; Object.keys(init).forEach(t => { stock[t] = {}; Object.keys(init[t]).concat(Object.keys(ddl[t]).filter(c => ddl[t][c].d && ddl[t][c].d !== '@now')).forEach(c => { const w = t === 'ad_window_access' || t === 'ad_treenodemm' ? '1=1' : "entitytype='U'", r = q('select ' + c + '::text, count(*), (select count(*) from ' + t + ' where ' + w + ') from ' + t + ' where ' + w + ' group by 1 order by 2 desc limit 1')[0]; if (r) stock[t][c] = [r[0], Number(r[1]), Number(r[2])]; }); });
const elements = {}; q("select upper(columnname), columnname, name, coalesce(description,''), ad_element_id from ad_element where upper(columnname) in ('NAME','C_BPARTNER_ID','ISAPPROVED','DOCSTATUS','DOCACTION','PROCESSED','DOCUMENTNO')").forEach(r => { elements[r[0]] = { c: r[1], n: r[2], id: r[4] }; });
const out = { about: 'What legacy puts in each cell of a new dictionary row; written by oracle_legacy_dict_rows.js from the Java source and the stock database', autoroles: Number(q("select count(*) from ad_role where ismanual='N'")[0][0]), init, ddl, rules, std, elements, stock };
fs.writeFileSync(path.join(__dirname, 'fixtures', 'legacy_dict_rows.json'), JSON.stringify(out).replace(/("(?:init|ddl|rules|std|elements|stock|autoroles)":)/g, '\n$1') + '\n');
console.log('§NJ_ORACLE tables=' + Object.keys(ddl).length + ' not_null=' + Object.values(ddl).reduce((a, x) => a + Object.values(x).filter(y => y.nn).length, 0) + ' class_values=' + Object.values(init).reduce((a, x) => a + Object.keys(x).length, 0) + ' rules=' + rules.length + ' std=' + Object.keys(std).length + ' autoroles=' + out.autoroles);
