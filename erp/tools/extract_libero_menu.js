#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: GPL-2.0-only
// ⚠ DO NOT REMOVE — prompts/mfg/LIBERO_BUNDLE_SLICE1_SPEC.md "FIX 2026-12-19 — the WHOLE legacy Libero menu". READ THE OUTPUT: §LIBERO-MENU-EXTRACT lines.
// Extracts the legacy Libero menu (AD_Menu 53014 = Manufacturing Management and its subtree in AD_Tree 10) from the reference iDempiere DB and rewrites the MENU block of
//   erp/plugins/libero_manufacturing.mjs: the twin's AD_Menu columns, ordered by id. A leaf whose target (window / process / form / workflow / info window) the twin seed lacks
//   is NOT staged and is listed in MENU_SKIPPED (named, not faked). Run once per legacy refresh: node erp/tools/extract_libero_menu.js [--db=idempiere] [--dry]
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ERP = path.join(__dirname, '..'), MJS = path.join(ERP, 'plugins', 'libero_manufacturing.mjs');
const args = process.argv.slice(2), DBN = ((args.find((a) => a.startsWith('--db=')) || '').slice(5)) || 'idempiere', DRY = args.includes('--dry');
const psql = (sql) => execFileSync('docker', ['exec', 'postgres', 'psql', '-U', 'adempiere', '-d', DBN, '-At', '-c', sql], { encoding: 'utf8', maxBuffer: 64 << 20 }).trim();
(async function () {
  let initSqlJs; try { initSqlJs = require('sql.js'); } catch (e) { initSqlJs = require(path.join(process.env.HOME, 'bim-ootb/tests/node_modules/sql.js')); }
  const SQL = await initSqlJs(), db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(ERP, 'ad_seed.db'))));
  ['ad_seed.db.sql', 'mfg.sql'].forEach((pf) => fs.readFileSync(path.join(ERP, 'patches', pf), 'utf8').split(/;\s*\n/).forEach((st) => { st = st.replace(/^\s*--[^\n]*\n?/gm, '').trim(); if (st) try { db.run(st); } catch (e) { /* as the page */ } }));
  const cols = db.exec('PRAGMA table_info(ad_menu)')[0].values.map((v) => String(v[1]).toLowerCase());
  const ids = psql('WITH RECURSIVE t(id) AS (SELECT 53014::numeric UNION SELECT n.node_id FROM ad_treenodemm n JOIN t ON n.parent_id=t.id WHERE n.ad_tree_id=10) SELECT string_agg(id::text, \',\' ORDER BY id) FROM t');
  const rows = JSON.parse(psql('SELECT json_agg(m ORDER BY m.ad_menu_id) FROM ad_menu m WHERE m.ad_menu_id IN (' + ids + ')'));
  const T = { W: ['ad_window', 'ad_window_id'], P: ['ad_process', 'ad_process_id'], R: ['ad_process', 'ad_process_id'], X: ['ad_form', 'ad_form_id'], F: ['ad_workflow', 'ad_workflow_id'], I: ['ad_infowindow', 'ad_infowindow_id'], T: ['ad_task', 'ad_task_id'] };
  const keep = [], skipped = [];
  rows.forEach((r0) => {
    const r = {}; cols.forEach((c) => { let v = r0[c] === undefined ? null : r0[c]; if (typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d/.test(v)) v = v.replace('T', ' ').slice(0, 19); r[c] = v; });
    const t = r.issummary === 'Y' ? null : T[r.action];
    if (t && r[t[1]] != null && !db.exec('SELECT 1 FROM ' + t[0] + ' WHERE ' + t[1] + '=' + Number(r[t[1]])).length) { skipped.push({ ad_menu_id: r.ad_menu_id, name: r.name, action: r.action, target: t[0] + ' ' + r[t[1]] }); return; }
    keep.push(r);
  });
  console.log('§LIBERO-MENU-EXTRACT db=' + DBN + ' legacy_rows=' + rows.length + ' folders=' + rows.filter((r) => r.issummary === 'Y').length + ' staged=' + keep.length + ' skipped=' + skipped.length + ' ' + JSON.stringify(skipped.map((s) => s.ad_menu_id + ':' + s.target)));
  const src = fs.readFileSync(MJS, 'utf8'), a = src.indexOf('const MENU = ['), b = src.indexOf('\n];\n', a);
  if (a < 0 || b < 0) throw new Error('MENU block not found in ' + MJS);
  const block = 'const MENU = ' + JSON.stringify(keep, null, 1) + ';\n// the legacy leaves NOT staged: their target is absent from the twin seed (extract_libero_menu.js); named, never faked\nexport const MENU_SKIPPED = ' + JSON.stringify(skipped) + ';\n';
  let out = src.slice(0, a) + block + src.slice(b + 4);
  out = out.replace(/\nexport const MENU_SKIPPED = .*;\n(?=[\s\S]*export const MENU_SKIPPED)/, '\n');   // re-run safe: one MENU_SKIPPED
  if (!DRY) fs.writeFileSync(MJS, out);
  console.log('§LIBERO-MENU-EXTRACT wrote=' + !DRY + ' ' + path.relative(process.cwd(), MJS) + ' bytes=' + out.length);
})().catch((e) => { console.log('§LIBERO-MENU-EXTRACT FAIL ' + (e && e.stack || e)); process.exit(1); });
