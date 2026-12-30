// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — dev_tools.mjs: the "Developer Tools (VS Code)" System Admin process (bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md §F.42, owner 2026-12-03). READ THE LOG: §DEVTOOLS lines.
// WHAT IT STAGES (DICTIONARY DATA + one process class; the host has no code for it - AD-LAYER LAW §6): AD_Process 9560001 "Developer Tools (VS Code)" (class org.kernel.devtools.DeveloperTools, hot chunk
//   dev_tools_process.mjs). On a page served from localhost it (1) loads the hover overlay (devtools/hover/erp_hover.js) into the running page: no bookmarklet, no console paste;
//   (2) opens VS Code on the tree the page is served from, by a vscode://file/<root> link (the OS starts VS Code when it is not running; the root is read from devtools/hover/erp_index.json,
//   written by `node scripts/dev.js`). It REFUSES on any other host name: a dev tool is never active on a deployed site. It writes nothing. Three AD_Process_Para: LoadHover, OpenVSCode, LoadQuery
//   (PART G, G1b: the read-only port of iDempiere's Query, devtools/code-facts/query.js, in the page's console, bound to the live database).
//   AccessLevel 4 like Sequence Check; a menu leaf in General Rules; installed STOPPED (builtins.json installOnly): an admin starts it. Stop removes every row and the class.
// Id band 9560001-9560999 (no seed row, no other bundle).
const NOW = '2026-12-03 00:00:00';
const STD = { ad_client_id: 0, ad_org_id: 0, isactive: 'Y', created: NOW, createdby: 100, updated: NOW, updatedby: 100, entitytype: 'U' };
const P_ID = 9560001, M_PROC = 9560001, TREE = 10, PARENT = 155, ROLES = [[0, 0]];

const proc = Object.assign({ ad_process_id: P_ID, value: 'Developer_Tools', name: 'Developer Tools (VS Code)',
  description: 'Developer aid, localhost only: loads the field hover (every code layer behind a field) into this page and opens VS Code on the tree it is served from. Changes nothing.',
  help: 'Run it once per page load. Tick Load Hover to put the code-layer hover on this page (hover a field, then press 1-9 to open that layer in VS Code). Tick Open VS Code to start / focus VS Code on this tree (the OS opens the vscode:// link; VS Code is started when it is not running). It works only when this page is served from localhost; it needs the index written by: node scripts/dev.js. Tick Load Query to get the Query class in the browser console, asking this page\'s live database, read-only: new Query("AD_Window", "Name LIKE ?").setParameters("Sales%").list(). Nothing is changed.',
  accesslevel: '4', isreport: 'N', isdirectprint: 'N', classname: 'org.kernel.devtools.DeveloperTools', statistic_count: 0, statistic_seconds: 0, isbetafunctionality: 'N',
  isserverprocess: 'N', showhelp: 'Y', allowmultipleexecution: 'N' }, STD);
// [id, name, columnname, seq, ref, mandatory, length, default]
const PARA = [[9560011, 'Load the code-layer hover', 'LoadHover', 10, 20, 'N', 1, 'Y'], [9560012, 'Open VS Code on this tree', 'OpenVSCode', 20, 20, 'N', 1, 'Y'],
  [9560013, 'Load Query into the console', 'LoadQuery', 30, 20, 'N', 1, 'Y']]
  .map((r) => Object.assign({ ad_process_para_id: r[0], ad_process_id: P_ID, name: r[1], columnname: r[2], seqno: r[3], ad_reference_id: r[4], ad_val_rule_id: null, ismandatory: r[5], fieldlength: r[6],
    iscentrallymaintained: 'N', isrange: 'N', defaultvalue: r[7] }, STD));
const access = (id, role, client) => { const r = Object.assign({ ad_role_id: role, isreadwrite: 'Y', ad_process_id: id, ad_process_access_uu: 'dev-tools-process-' + role }, STD); r.ad_client_id = client; delete r.entitytype; return r; };
const menu = Object.assign({ ad_menu_id: M_PROC, name: 'Developer Tools (VS Code)', description: 'Load the code-layer hover and open VS Code on this tree (localhost only)', issummary: 'N', issotrx: 'Y', isreadonly: 'N',
  action: 'P', ad_process_id: P_ID, iscentrallymaintained: 'Y' }, STD);
const node = { ad_tree_id: TREE, node_id: M_PROC, parent_id: PARENT, seqno: 32, ad_client_id: 0, ad_org_id: 0, isactive: 'Y', created: NOW, createdby: 100, updated: NOW, updatedby: 100 };

export const manifest = {
  id: 'org.kernel.devtools',
  name: 'Developer Tools (VS Code hover + open)',
  version: '1.0.0',
  engineVersion: '>=0.9.0',
  requires: {},
  chunks: { hot: ['./dev_tools_process.mjs'] },
  dictionary: [
    { table: 'ad_process', idCol: 'ad_process_id', rows: [proc] },
    { table: 'ad_process_para', idCol: 'ad_process_para_id', rows: PARA },
    { table: 'ad_menu', idCol: 'ad_menu_id', rows: [menu] },
    { table: 'ad_treenodemm', idCol: 'node_id', rows: [node] },
    { table: 'ad_process_access', idCol: 'ad_process_access_uu', rows: ROLES.map((r) => access(P_ID, r[0], r[1])) }
  ]
};

export async function activate() { console.log('§DEVTOOLS-PLUGIN start process=' + P_ID + ' class=' + proc.classname + ' (dictionary staged by the host, refcounted)'); }
export async function deactivate() { console.log('§DEVTOOLS-PLUGIN stop process=' + P_ID); }
