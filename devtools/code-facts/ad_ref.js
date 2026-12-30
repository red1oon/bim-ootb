// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md letter V, V1 ("THE AD ANSWERS"). Witness: devtools/code-facts/tests/witness_ad_ref.js (W-AD-REF).
//   Read the log after every run: the §AD_REF lines carry the evidence, the exit code does not.
// ISSUE: the editor tools knew that a column EXISTS (its physical name, from the seed's CREATE). They read none of what the Application Dictionary says about it (name, help,
//        reference, list values, validation rule, callout, process, the windows that show it). The one reader that did, erp_hover.js stackFor, answered only on the running page.
// WHAT:  ASKED, NEVER COPIED. open() boots the headless kernel (erp/ws_kernel.js load(): the seed, its patch file and the boot overlays: the SAME database the page loads) and
//        answers from it at the moment of the question. No AD row is kept in a CF_ table or a generated file, so a table, column, list value or window staged later answers at
//        the next ask with no tool code. --ad <file> asks another dictionary (a saved tenant) with the same code registries.
//        ONE reader: what a column IS (reference, list, rule, callout, process, the code on it) is devtools/hover/erp_hover.js stackFor, the function the page's hover uses.
//        This file reads AD_Column for two other questions only: which columns a table has (their names) and which fields show a column.
//        The registration lines come from a fresh parse (devtools/hover/erp_sites.js), not from the git-ignored index file.
//        Rows out, with named columns (table-first). Read-only: SELECT only.
// LOG:   §AD_REF source= boot_ms= tables= columns= list_values= windows= sites=
'use strict';
const fs = require('fs'), path = require('path');

/** Rows of one SELECT on a sql.js Database, keys in lower case (the kernel's q() answers the same way). */
function fileQ(db) {
  return function (sql, params) { const st = db.prepare(sql), out = []; try { st.bind(params || []); while (st.step()) { const o = st.getAsObject(), r = {}; Object.keys(o).forEach(k => { r[k.toLowerCase()] = o[k]; }); out.push(r); } } finally { st.free(); } return out; };
}
const BOOT = {};   // root -> the kernel's load() promise
/** Run fn with console.log silent: the kernel's boot prints its own § lines, which are not this verb's answer. */
async function quietly(fn) { const l = console.log; console.log = () => {}; try { return await fn(); } finally { console.log = l; } }

/**
 * Open the Application Dictionary for asking.
 * @param {{root:string, ad?:string}} o  root = the bim-ootb tree; ad = another dictionary file (a saved tenant), else the app's own
 * @returns {Promise<{ok:boolean, why?:string, q?:function, ctx?:object, source?:string, bootMs?:number, line?:string}>}
 */
async function open(o) {
  const root = path.resolve(o.root), ERP = path.join(root, 'erp'), seed = path.join(ERP, 'ad_seed.db');
  if (!fs.existsSync(seed) || fs.statSync(seed).size < 100e3) return { ok: false, why: 'no Application Dictionary: ' + path.join('erp', 'ad_seed.db') + ' is missing or a pointer stub (see the Developer Guide, set-up)' };
  if (o.ad && !fs.existsSync(path.resolve(o.ad))) return { ok: false, why: 'no dictionary file at ' + o.ad };
  const P = require(path.join(root, 'witness_kit', 'paths.js'));
  if (!process.env.SQLJS) { try { process.env.SQLJS = P.nodeModule('sql.js'); } catch (e) { return { ok: false, why: 'sql.js is not installed: ' + (e && e.message) }; } }
  const t0 = Date.now(); let K, q, source = 'the app\'s own (seed + patch file + boot overlays)';
  // ONE kernel per process and tree: a second load() registers the model validators a second time (W-AD-REF A5 caught it: 51 layers where the page shows 36)
  try { K = await (BOOT[root] = BOOT[root] || quietly(async () => { const k = await require(path.join(ERP, 'ws_kernel.js')).load();
    fs.readdirSync(path.join(ERP, 'callouts')).filter(f => /\.js$/.test(f)).forEach(f => { try { require(path.join(ERP, 'callouts', f)); } catch (e) { /* a port that needs a browser-only global registers nothing here */ } });
    return k; }));
  } catch (e) { delete BOOT[root]; return { ok: false, why: 'the kernel did not start: ' + String(e && e.message || e).split('\n')[0] }; }
  q = K.q;
  if (o.ad) { const SQL = await require(process.env.SQLJS)(); q = fileQ(new SQL.Database(fs.readFileSync(path.resolve(o.ad)))); source = 'the file ' + path.basename(o.ad);
    try { q('SELECT 1 FROM ad_column LIMIT 1'); } catch (e) { return { ok: false, why: path.basename(o.ad) + ' holds no AD_Column table: not an Application Dictionary' }; } }
  const S = require(path.join(root, 'devtools', 'hover', 'erp_sites.js')).sites(root);
  const ctx = { q, callouts: require(path.join(ERP, 'ad_callout.js')), models: require(path.join(ERP, 'model_layer.js')), validators: require(path.join(ERP, 'ad_modelval.js')), processes: require(path.join(ERP, 'ad_process.js')),
    index: { root, entries: S.entries, legacy: S.legacy } };
  const n = t => { try { return q('SELECT count(*) AS n FROM ' + t)[0].n; } catch (e) { return '?'; } };
  const bootMs = Date.now() - t0;
  return { ok: true, q, ctx, source, bootMs, hover: require(path.join(root, 'devtools', 'hover', 'erp_hover.js')),
    line: '§AD_REF source=' + JSON.stringify(source) + ' boot_ms=' + bootMs + ' tables=' + n('ad_table') + ' columns=' + n('ad_column') + ' list_values=' + n('ad_ref_list') + ' windows=' + n('ad_window') + ' sites=' + S.entries.length };
}

const flat = t => t == null ? '' : String(t).replace(/\s+/g, ' ').trim();
/** What a reference holds, in one cell: a list's values, or the table it points at. */
function holds(s) { return s.values ? s.values.map(v => v.value + '=' + v.name).join(', ') : s.target ? '-> ' + s.target : ''; }

/**
 * One column: what the dictionary says, then every layer of code that fires on it, in order (erp_hover.js stackFor).
 * @returns {Array<{Step,Kind,Name,Owner,At,Legacy,Note}>}  empty when the dictionary has no such column
 */
function column(D, table, col) {
  const s = D.hover.stackFor(table, col, D.ctx); if (!s.found) return [];
  const row = (Step, Kind, Name, Owner, At, Legacy, Note) => ({ Step, Kind, Name: flat(Name), Owner: flat(Owner), At: At || '', Legacy: Legacy || '', Note: flat(Note) });
  const out = [];
  s.layers.forEach((l, i) => {
    out.push(row(l.step, l.kind, l.name, l.owner, l.at, l.legacy, l.note));
    if (i === 0) {   // the dictionary's own words, under its row
      if (s.name) out.push(row('field', 'name', s.name, '', '', '', s.help));
      (s.values || []).forEach(v => out.push(row('field', 'value', v.value, '', '', '', v.name)));
      if (s.target) out.push(row('field', 'points at', s.target, '', '', '', 'ad ' + s.target + ' lists its columns'));
      windowsOfColumn(D, s.table, s.column).forEach(w => out.push(row('field', 'shown on', w.Window + ' > ' + w.Tab, '', '', '', w.Displayed === 'Y' ? '' : 'not displayed')));
    }
  });
  return out;
}
/** The windows and tabs that carry a field of this column. */
function windowsOfColumn(D, table, col) {
  return D.q("SELECT w.name AS window, tb.name AS tab, f.isdisplayed AS displayed FROM ad_field f JOIN ad_column c ON c.ad_column_id = f.ad_column_id JOIN ad_table t ON t.ad_table_id = c.ad_table_id " +
    "JOIN ad_tab tb ON tb.ad_tab_id = f.ad_tab_id JOIN ad_window w ON w.ad_window_id = tb.ad_window_id " +
    "WHERE lower(t.tablename) = ? AND lower(c.columnname) = ? AND f.isactive = 'Y' AND tb.isactive = 'Y' AND w.isactive = 'Y' ORDER BY w.name, tb.seqno", [String(table).toLowerCase(), String(col).toLowerCase()])
    .map(r => ({ Window: r.window, Tab: r.tab, Displayed: r.displayed }));
}
/** The names of a table's columns, in the dictionary's own order (NAMES only; what each column is comes from stackFor). */
function columnNames(D, table) {
  return D.q("SELECT c.columnname AS c FROM ad_column c JOIN ad_table t ON t.ad_table_id = c.ad_table_id WHERE lower(t.tablename) = ? AND c.isactive = 'Y' ORDER BY c.seqno, c.columnname", [String(table).toLowerCase()]).map(r => r.c);
}
/**
 * Every column of a table: what the dictionary says of each and how much code is registered on it.
 * @returns {Array<{Column,Name,Reference,Holds,Mandatory,OnChange,Rule,Button}>}
 */
function columns(D, table) {
  return columnNames(D, table).map(c => {
    const s = D.hover.stackFor(table, c, D.ctx), L = s.layers || [], of = step => L.filter(l => l.step === step);
    const names = a => a.map(l => l.name + (/^UNPORTED/.test(l.note || '') ? ' (UNPORTED)' : '')).join('; ');
    return { Column: s.column, Name: flat(s.name), Reference: flat(s.reference), Holds: holds(s), Mandatory: /(^| · )mandatory( · |$)/.test((L[0] && L[0].note) || '') ? 'Y' : '', OnChange: names(of('on change')), Rule: names(of('picker')), Button: names(of('button')) };
  });
}
/** The values of a List column. @returns {Array<{Value,Name}>} empty when the column is no list */
function list(D, table, col) { const s = D.hover.stackFor(table, col, D.ctx); return (s.values || []).map(v => ({ Value: v.value, Name: v.name })); }

/** Where a user meets a table. @returns {Array<{Menu,Window,Tab,Level,ReadOnly}>} */
function windowsOf(D, table) {
  return D.q("SELECT (SELECT m.name FROM ad_menu m WHERE m.ad_window_id = w.ad_window_id AND m.isactive = 'Y' ORDER BY m.ad_menu_id LIMIT 1) AS menu, w.name AS window, tb.name AS tab, tb.tablevel AS level, tb.isreadonly AS readonly " +
    "FROM ad_tab tb JOIN ad_window w ON w.ad_window_id = tb.ad_window_id JOIN ad_table t ON t.ad_table_id = tb.ad_table_id WHERE lower(t.tablename) = ? AND tb.isactive = 'Y' AND w.isactive = 'Y' ORDER BY w.name, tb.seqno", [String(table).toLowerCase()])
    .map(r => ({ Menu: r.menu || '(not on the menu)', Window: r.window, Tab: r.tab, Level: r.level, ReadOnly: r.readonly }));
}
/** The tabs of one window (its exact name, any letter case). */
function tabsOf(D, window) {
  return D.q("SELECT w.name AS window, tb.name AS tab, tb.tablevel AS level, t.tablename AS t, tb.seqno FROM ad_tab tb JOIN ad_window w ON w.ad_window_id = tb.ad_window_id JOIN ad_table t ON t.ad_table_id = tb.ad_table_id " +
    "WHERE lower(w.name) = ? AND tb.isactive = 'Y' AND w.isactive = 'Y' ORDER BY w.ad_window_id, tb.seqno", [String(window).toLowerCase()]);
}
/** Window names that hold the words, when no window has exactly that name. */
function windowsLike(D, words) { return D.q("SELECT name FROM ad_window WHERE isactive = 'Y' AND lower(name) LIKE ? ORDER BY name LIMIT 20", ['%' + String(words).toLowerCase() + '%']).map(r => r.name); }

/** The statements of the Code Dictionary on a table: { reads, writes, files:[...] } (Q = a Query bound to the Code Dictionary). */
function codeOn(Q, table) {
  const rows = new Q('CF_TableAccess', 'lower(TableName)=?').setParameters(String(table).toLowerCase()).setSelectColumns('File', 'Mode').list();
  const files = {}; rows.forEach(r => { files[r.File] = (files[r.File] || 0) + (r.Mode === 'W' ? 1 : 0); });   // a file is ranked by its WRITES (a CREATE is not one)
  return { reads: rows.filter(r => r.Mode === 'R').length, writes: rows.filter(r => r.Mode === 'W').length, files: Object.keys(files).sort((a, b) => files[b] - files[a] || (a < b ? -1 : 1)), topWriter: Object.keys(files).filter(f => files[f] > 0).sort((a, b) => files[b] - files[a] || (a < b ? -1 : 1))[0] || '' };
}
/**
 * From a window to the code: each tab, its table, the statements on it, the code registered on its columns.
 * @returns {Array<{Tab,Level,Table,Reads,Writes,Files,TopWriter,OnChange,OnSave,Buttons}>}  empty when no window has that name
 */
function codeOfWindow(D, Q, window) {
  return tabsOf(D, window).map(tb => {
    const code = codeOn(Q, tb.t), kinds = { 'on change': {}, 'on save': {}, button: {} };
    columnNames(D, tb.t).forEach(c => D.hover.stackFor(tb.t, c, D.ctx).layers.forEach(l => { if (kinds[l.step] && !/^UNPORTED/.test(l.note || '')) kinds[l.step][l.kind + ':' + l.name] = 1; }));
    return { Tab: tb.tab, Level: tb.level, Table: tb.t, Reads: code.reads, Writes: code.writes, Files: code.files.length, TopWriter: code.topWriter, OnChange: Object.keys(kinds['on change']).length, OnSave: Object.keys(kinds['on save']).length, Buttons: Object.keys(kinds.button).length };
  });
}
/**
 * From a file to the business: the dictionary tables it touches, by a statement (Mode R / W / DDL) or by a REGISTRATION (Mode "on save": a model, a doc action or a validator
 * of that table; "on change": a callout of one of its columns), and the windows and tabs that show them. A file of the generic engine names no table: it has no row.
 * @returns {Array<{Table,Mode,Places,Window,Tab}>}
 */
function windowOf(D, Q, file) {
  const by = {}, add = (t, mode) => { const k = String(t).toLowerCase() + '|' + mode; by[k] = (by[k] || 0) + 1; };
  new Q('CF_TableAccess', 'File=?').setParameters(file).setSelectColumns('TableName', 'Mode').list().forEach(r => add(r.TableName, r.Mode));
  ((D.ctx.index && D.ctx.index.entries) || []).filter(e => e.file === file).forEach(e => {   // the registration sites of this file (a fresh parse: devtools/hover/erp_sites.js)
    if (e.kind === 'model' || e.kind === 'docaction' || e.kind === 'validator') add(e.key, 'on save');
    else if (e.kind === 'column-callout') add(String(e.key).split('|')[0], 'on change'); });
  const out = [];
  const rank = { 'on save': 0, 'on change': 1, W: 2, DDL: 3, R: 4 }, tm = k => { const i = k.lastIndexOf('|'); return [k.slice(0, i), k.slice(i + 1)]; };   // what the file DOES to the business first, what it only reads last
  Object.keys(by).sort((a, b) => (rank[tm(a)[1]] - rank[tm(b)[1]]) || by[b] - by[a] || (a < b ? -1 : 1)).forEach(k => { const t = tm(k)[0], mode = tm(k)[1], w = windowsOf(D, t);
    if (!w.length) { if (D.q('SELECT 1 AS x FROM ad_table WHERE lower(tablename) = ?', [t]).length) out.push({ Table: t, Mode: mode, Places: by[k], Window: '(in the dictionary, on no window)', Tab: '' }); return; }   // a table the dictionary does not hold is not the business side: left out
    w.forEach(x => out.push({ Table: t, Mode: mode, Places: by[k], Window: x.Window, Tab: x.Tab })); });
  return out;
}

/**
 * What the dictionary names and no JavaScript is registered for: callouts and button processes, X of N per kind.
 * N is the DICTIONARY's alone: a class that legacy's own jars lack (legacy refuses it too) is counted like any other (the parity lane's W-FA-CHECK tells those apart for one module).
 * Each column is asked of stackFor (so "registered" is the engine's own answer); this function only names the columns that carry a callout or a process.
 * @returns {Array<{Kind,Name,Ported,Columns,Example}>}  one summary row per kind, then one row per unported name
 */
function unported(D) {
  const cols = D.q("SELECT t.tablename AS t, c.columnname AS c FROM ad_column c JOIN ad_table t ON t.ad_table_id = c.ad_table_id WHERE c.isactive = 'Y' AND ((c.callout IS NOT NULL AND c.callout <> '') OR c.ad_process_id IS NOT NULL) ORDER BY 1, 2");
  const by = {};   // kind|name -> { kind, name, ported, columns, example }
  cols.forEach(x => D.hover.stackFor(x.t, x.c, D.ctx).layers.forEach(l => {
    if (l.step !== 'on change' && l.step !== 'button') return; if (l.kind === 'column-callout') return;   // a per-column callout is registered by our code, the dictionary does not name it
    if (l.kind === 'process' && /^no Java class/.test(l.note || '')) return;                                // a workflow or nothing: the dictionary names no class to port
    const kind = l.kind === 'handler' ? 'callout' : l.kind, name = l.kind === 'process' ? (l.classname || l.name) : (l.cmd || l.name), k = kind + '|' + name;
    const e = by[k] = by[k] || { kind, name, ported: !/^UNPORTED/.test(l.note || ''), columns: 0, example: x.t + '.' + x.c }; e.columns++; }));
  const all = Object.keys(by).map(k => by[k]), out = [];
  ['callout', 'process'].forEach(kind => { const a = all.filter(e => e.kind === kind), p = a.filter(e => e.ported).length;
    out.push({ Kind: kind, Name: '(all the dictionary names)', Ported: p + ' of ' + a.length, Columns: a.reduce((n, e) => n + e.columns, 0), Example: '' }); });
  all.filter(e => !e.ported).sort((a, b) => a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : b.columns - a.columns || (a.name < b.name ? -1 : 1)).forEach(e => out.push({ Kind: e.kind, Name: e.name, Ported: 'N', Columns: e.columns, Example: e.example }));
  return out;
}
/** The names a saved question or a typed expression may call as AD.<name>(…): each returns rows. */
function api(D, Q) {
  return { column: (t, c) => column(D, t, c), columns: t => columns(D, t), list: (t, c) => list(D, t, c), windowsOf: t => windowsOf(D, t), codeOfWindow: w => codeOfWindow(D, Q, w), windowOf: f => windowOf(D, Q, f), windowsLike: w => windowsLike(D, w), unported: () => unported(D) };
}
module.exports = { open, column, columns, list, windowsOf, codeOfWindow, windowOf, windowsLike, codeOn, columnNames, unported, api };
