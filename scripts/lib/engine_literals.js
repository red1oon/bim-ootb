// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §AD-ALIGN SPEC, rows J1-J3 (JASAD roadmap letter X). Witness: scripts/tests/witness_ad_align_census.js
//   (W-AD-ALIGN-CENSUS). Read the log after every run: the §CODE_DICT_ENGINE line carries the evidence, the exit code does not.
// ISSUE: the ERP's window engine is ONE generic engine driven by the dictionary (AD-LAYER LAW); a table name written into it is a defect, and nothing saw one being added.
// WHAT:  the engine files are the ones <erp>/modules.json declares `"layer": "engine"` (a module row, or a page's `inline` row: then all its inline scripts). No list is held here.
//        A row per string literal equal to a table name of the Application Dictionary that the code COMPARES (=== == !== !=, case) or LISTS (2+ such names in an array, or as
//        keys of one object). By the parser: comments and other strings are not code. Class = what the line's own // comment says (LEGACY: <Class>.java:<line>, OURS: <why>).
'use strict';
const fs = require('fs'), path = require('path');
const paths = require('../../witness_kit/paths.js');
const PR = require('./page_refs.js'), ERP = require('./erp_schema.js');

const MANIFEST = 'erp/modules.json';
const OPS = new Set(['===', '==', '!==', '!=']);
const CLASSES = ['legacy_hardcode', 'ours', 'uncited'];

/** The engine files of a manifest (modules.json object), and the module rows that declare no layer. */
function engineFiles(m) {
  const files = new Set(), mods = (m && m.modules) || {};
  for (const [f, r] of Object.entries(mods)) if (r.layer === 'engine') files.add(f);
  for (const [k, r] of Object.entries((m && m.inline) || {})) if (r.layer === 'engine') files.add(k.split('#')[0]);
  return { files: [...files].sort(), undeclared: Object.values(mods).filter(r => !r.layer).length };
}

/** The JS pieces of a file: a .js file is one piece; a page is its inline scripts, each with the line it starts on. */
function pieces(file, src) {
  if (!file.endsWith('.html')) return [{ code: src, line0: 0 }];
  return PR.readHtml(src).inline.filter(b => !b.type || /javascript|module/i.test(b.type))
    .map(b => ({ code: src.slice(b.start, b.end), line0: src.slice(0, b.start).split('\n').length - 1 }));
}

function parse(espree, code) {
  const o = { ecmaVersion: 'latest', loc: true, comment: true, range: true };
  try { return espree.parse(code, Object.assign({ sourceType: 'script' }, o)); } catch (e) { return espree.parse(code, Object.assign({ sourceType: 'module' }, o)); }
}

/** The class of a line, from its own // comments. */
function classOf(comments) {
  for (const c of comments || []) {
    const l = /\bLEGACY:\s*([A-Za-z_]\w*\.java:\d+(?:-\d+)?)/.exec(c); if (l) return { cls: 'legacy_hardcode', citation: l[1] };
    const o = /\bOURS:\s*(\S.*)/.exec(c); if (o) return { cls: 'ours', citation: o[1].trim() };
  }
  return { cls: 'uncited', citation: '' };
}

/** The rows of ONE piece of JavaScript. tables = Set of lower-case table names. -> { rows:[{line, table, shape, list}], comments: Map line -> [text] } */
function readPiece(espree, code, tables) {
  const ast = parse(espree, code), rows = [], comments = new Map();
  for (const c of ast.comments) if (c.type === 'Line') { const l = c.loc.start.line; if (!comments.has(l)) comments.set(l, []); comments.get(l).push(c.value); }
  const str = n => !n ? null : n.type === 'Literal' && typeof n.value === 'string' ? n.value
    : n.type === 'TemplateLiteral' && !n.expressions.length ? n.quasis[0].value.cooked : null;
  const name = n => { const s = str(n); return s != null && tables.has(s.toLowerCase()) ? s : null; };
  const add = (n, table, shape, list) => rows.push({ line: n.loc.start.line, at: n.range[0], table, shape, list });
  (function walk(n) {
    if (n.type === 'BinaryExpression' && OPS.has(n.operator)) { for (const s of [n.left, n.right]) { const t = name(s); if (t) add(s, t, n.operator, null); } }
    else if (n.type === 'SwitchCase') { const t = name(n.test); if (t) add(n.test, t, 'case', null); }
    else if (n.type === 'ArrayExpression') { const hit = n.elements.filter(e => e && name(e)); if (hit.length > 1) hit.forEach(e => add(e, name(e), 'array', n.range[0])); }
    else if (n.type === 'ObjectExpression') {
      const key = p => p.type !== 'Property' || p.computed ? null : p.key.type === 'Identifier' ? (tables.has(p.key.name.toLowerCase()) ? p.key.name : null) : name(p.key);
      const hit = n.properties.filter(key); if (hit.length > 1) hit.forEach(p => add(p.key, key(p), 'object-key', n.range[0]));
    }
    for (const k of Object.keys(n)) { if (k === 'loc' || k === 'range' || k === 'comments') continue; const v = n[k];
      if (Array.isArray(v)) { for (const c of v) if (c && typeof c.type === 'string') walk(c); } else if (v && typeof v.type === 'string') walk(v); }
  })(ast);
  return { rows, comments };
}

/**
 * Read the engine files of a manifest.
 * @param {{manifest:object, tables:Set<string>, readFile:(f:string)=>string}} o
 * @returns {{files:string[], rows:{file,line,table,shape,cls,citation}[], lists:number, undeclared:number, errors:string[]}}
 */
function read(o) {
  const espree = require(paths.nodeModule('espree')), E = engineFiles(o.manifest), rows = [], lists = new Set(), errors = [];
  for (const file of E.files) {
    let ps; try { ps = pieces(file, o.readFile(file)); } catch (e) { errors.push(file + ': ' + e.message); continue; }
    for (const p of ps) {
      let r; try { r = readPiece(espree, p.code, o.tables); } catch (e) { errors.push(file + ':' + (p.line0 + (e.lineNumber || 1)) + ' does not parse: ' + e.message); continue; }
      r.rows.sort((a, b) => a.at - b.at);
      for (const x of r.rows) { const c = classOf(r.comments.get(x.line)); if (x.list != null) lists.add(file + '|' + p.line0 + '|' + x.list);
        rows.push({ file, line: p.line0 + x.line, table: x.table, shape: x.shape, cls: c.cls, citation: c.citation }); }
    }
  }
  rows.sort((a, b) => a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line);
  return { files: E.files, rows, lists: lists.size, undeclared: E.undeclared, errors };
}

/** For the dictionary: the tree's own manifest and the table names its started kernel's AD_Table holds. why = the reason nothing was judged. */
async function build(root) {
  const none = why => ({ files: [], rows: [], lists: 0, undeclared: 0, errors: [], why });
  let m; try { m = JSON.parse(fs.readFileSync(path.join(root, MANIFEST), 'utf8')); } catch (e) { return none('no ' + MANIFEST); }
  const E = engineFiles(m);
  if (!E.files.length) return Object.assign(none('no row of ' + MANIFEST + ' declares layer engine'), { undeclared: E.undeclared });
  const names = (await ERP.rows(root)).adTables || [];
  if (!names.length) return Object.assign(none('no AD_Table names: no dictionary could be asked'), { undeclared: E.undeclared });
  const r = read({ manifest: m, tables: new Set(names.map(n => n.toLowerCase())), readFile: f => fs.readFileSync(path.join(root, f), 'utf8') });
  r.why = r.errors.length ? 'an engine file could not be read: ' + r.errors[0] : '';
  return r;
}

const count = (e, c) => e.rows.filter(x => x.cls === c).length;
/** The §CODE_DICT_ENGINE line. A count that was not judged is NOT_JUDGED, never 0 (the ratchet then reads no number and FAILS). */
function line(e) {
  const n = v => e.why ? 'NOT_JUDGED' : v;
  return `§CODE_DICT_ENGINE engine_files=${e.files.length} engine_table_literals=${n(e.rows.length)} ` + CLASSES.map(c => c + '=' + n(count(e, c))).join(' ')
    + ` lists=${n(e.lists)} layer_undeclared=${e.undeclared}` + (e.why ? ' why=' + JSON.stringify(e.why) : '');
}

/** CF_EngineLiteral. modId = file -> CF_Module_ID (a page is no module: null). */
function tableRows(e, modId) {
  return (e ? e.rows : []).map((x, i) => ({ CF_EngineLiteral_ID: i + 1, CF_Module_ID: modId.get(x.file) || null, Name: path.basename(x.file) + ':' + x.line,
    File: x.file, Line: x.line, TableName: x.table, Shape: x.shape, Class: x.cls, Citation: x.citation }));
}
const COLS = ['CF_EngineLiteral_ID', 'CF_Module_ID', 'Name', 'File', 'Line', 'TableName', 'Shape', 'Class', 'Citation'];

module.exports = { MANIFEST, CLASSES, COLS, engineFiles, pieces, classOf, readPiece, read, build, line, tableRows };
