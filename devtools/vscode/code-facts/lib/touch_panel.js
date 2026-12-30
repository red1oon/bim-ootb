// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md PART G, G12 slices S1 to S3 (decisions P-1 to P-7). Witness: tests/witness_codefacts_panel.js (W-CODEFACTS-PANEL).
// ISSUE: the dictionary answers in rows; a developer new to the code cannot SEE what a function concerns.
// WHAT:  for the function that holds a line: its `@touches` rows (the SAME saved question the terminal asks), its outline, and which shapes of a light model those rows light
//        (one element of each class of the Duplex sample; what a table means is devtools/code-facts/light_model.json). It shows what the code WOULD touch: nothing is run.
//        S2: an ERP table lights the DOCUMENT of the trade cycle its window belongs to. Table → window is the dictionary's (erp_model.gen.json: the Zoom window of AD_Table,
//        else the tabs that hold it); window → document is the hand-kept list (light_model.json "erp"). A window in no document = another module: listed, not drawn.
//        G14: a field of the shared object lights its OWNER, the file that sets it (derived from CF_FieldAccess, no hand list): blue = reads, orange = sets,
//        green = calls (the field holds a function and the row calls it: a CF_Call row). A field no file sets is listed, never placed.
//        build() returns ONE plain object; the webview only draws it. No network, no 3D, named by no page / sw.js. Read the witness log after every run.
'use strict';
const fs = require('fs'), path = require('path');
const codeDict = require('./code_dict');
/** The light model: the sample's classes (generated from the DB) and what each table means (kept by hand). */
function load(root) {
  const dir = path.join(root, 'devtools', 'code-facts'), read = n => JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8'));
  const gen = read('light_model.gen.json'), hand = read('light_model.json');
  const eg = read('erp_model.gen.json'), eh = hand.erp, groupOf = new Map();
  for (const g of eh.documents) for (const w of g.windows) groupOf.set(w, 'doc:' + g.id);
  for (const g of eh.beside) for (const w of g.windows) groupOf.set(w, 'beside:' + g.id);
  const ids = new Map(eh.documents.map(g => [g.id, 'doc:' + g.id]).concat(eh.beside.map(g => [g.id, 'beside:' + g.id])));
  return { source: gen.source, elements: gen.elements, classes: gen.classes, effects: hand.effects, tables: hand.tables,
    erp: { source: eg.source, windows: eg.windows, documents: eh.documents, beside: eh.beside, zoom: eg.zoom, byTab: eg.byTab, placed: eh.tables, groupOf, ids } };
}
/**
 * Where one ERP table stands on the trade cycle: its windows from the dictionary, each window's document from the hand list.
 * @returns {{shapes:{shape:string, windows:string[]}[], why:string}} no shape = not on the picture, `why` says the reason
 */
function placeErp(E, table) {
  const wins = E.zoom[table] || E.byTab[table];
  if (!wins) { const id = E.placed[table] && E.ids.get(E.placed[table]); return id ? { shapes: [{ shape: id, windows: [] }], why: '' } : { shapes: [], why: 'an ERP table on no window of the dictionary' }; }
  const by = new Map(); for (const w of wins) { const g = E.groupOf.get(w); if (g) by.set(g, (by.get(g) || []).concat(w)); }
  return by.size ? { shapes: [...by].map(([shape, windows]) => ({ shape, windows })), why: '' } : { shapes: [], why: 'an ERP table of another module (window ' + wins.slice(0, 3).join(', ') + (wins.length > 3 ? ' …' : '') + '): not on the trade cycle' };
}
const IS_TEST = /test|witness|probe|spike|poc/i;
/**
 * G14: field → the file that owns it (sets it). One read of the dictionary's write rows per opened dictionary.
 * Rank: a file of the app before a test · more EXACT writes · more writes · the file's name.
 * @returns {Map<string, {file:string, files:number}>}
 */
function owners(st) {
  if (st._fieldOwners) return st._fieldOwners;
  const by = new Map(); let rows = [];
  try { rows = new st.Query('CF_FieldAccess', 'Mode=?').setParameters('W').setSelectColumns('FieldName', 'File', 'Certainty').list(); } catch (e) { rows = []; }   // a dictionary built before G13 has no Certainty
  for (const r of rows) { const f = by.get(r.FieldName) || by.set(r.FieldName, new Map()).get(r.FieldName), c = f.get(r.File) || f.set(r.File, { file: r.File, n: 0, exact: 0 }).get(r.File); c.n++; if (r.Certainty === 'EXACT') c.exact++; }
  const out = new Map();
  for (const [field, f] of by) { const list = [...f.values()].sort((a, b) => (IS_TEST.test(a.file) - IS_TEST.test(b.file)) || (b.exact - a.exact) || (b.n - a.n) || (a.file < b.file ? -1 : 1)); out.set(field, { file: list[0].file, files: list.length }); }
  return (st._fieldOwners = out);
}
const label = r => (r.What === 'tag' ? 'P ' + r.Name : r.What === 'module' ? r.Mode + ' ' + r.Name : r.Mode + ' ' + r.What + ' ' + r.Name);
/**
 * S3: the element classes one SQL statement names, when its text proves the statement concerns ONLY those. By the text alone, so it errs to the wide side:
 * every class literal must stand in a positive `ifc_class = 'X'` / `ifc_class IN ('X', …)`; a CASE, a UNION / EXCEPT / INTERSECT, any NOT, an outer join,
 * a class being SET, or an OR that joins anything but two such class tests means "not narrowed" (every shape lights, as before).
 * @returns {{narrow:boolean, classes:string[], why:string}}
 */
function classesNamed(sql) {
  const text = String(sql || ''), lits = text.match(/'Ifc[A-Za-z0-9]+'/g) || [];
  if (!lits.length) return { narrow: false, classes: [], why: 'no class named' };
  if (/\bCASE\b/i.test(text)) return { narrow: false, classes: [], why: 'a CASE' };
  if (/\bUNION\b/i.test(text)) return { narrow: false, classes: [], why: 'a UNION' };
  if (/\b(EXCEPT|INTERSECT)\b/i.test(text)) return { narrow: false, classes: [], why: 'an EXCEPT or INTERSECT' };
  if (/ifc_class\s*(!=|<>)/i.test(text) || /\bNOT\b/i.test(text.replace(/\bIS\s+NOT\s+NULL\b/gi, ''))) return { narrow: false, classes: [], why: 'a negative test' };
  if (/\b(LEFT|RIGHT|FULL|OUTER)\b\s+(OUTER\s+)?JOIN\b/i.test(text)) return { narrow: false, classes: [], why: 'an outer join' };
  if (/\$\{\}/.test(text.replace(/(=|<|>|,|\(|\bLIMIT|\bOFFSET|\bLIKE)\s*'?\$\{\}/gi, '$1 0'))) return { narrow: false, classes: [], why: 'a part of the statement is built at run time' };
  const set = /\bSET\b([\s\S]*?)(\bWHERE\b|$)/i.exec(text); if (set && /'Ifc[A-Za-z0-9]+'/.test(set[1])) return { narrow: false, classes: [], why: 'the class is being set, not tested' };
  const TEST = /(?:\b\w+\.)?\bifc_class\s*(?:=\s*'Ifc[A-Za-z0-9]+'|IN\s*\(\s*'Ifc[A-Za-z0-9]+'(?:\s*,\s*'Ifc[A-Za-z0-9]+')*\s*\))/gi;
  const found = []; const rest = text.replace(TEST, m => { (m.match(/'Ifc[A-Za-z0-9]+'/g) || []).forEach(c => found.push(c.slice(1, -1))); return ' \u00a7 '; });
  if (/'Ifc[A-Za-z0-9]+'/.test(rest)) return { narrow: false, classes: [], why: 'a class named outside a plain class test' };
  if (/\bOR\b/i.test(rest.replace(/\u00a7\s*\)*\s*\bOR\b\s*\(*\s*(?=\u00a7)/gi, ''))) return { narrow: false, classes: [], why: 'an OR with another test' };
  return { narrow: true, classes: [...new Set(found)].sort(), why: '' };
}
/**
 * Everything the panel shows for one place in the code.
 * @returns {{ok:boolean, why?:string, file:string, line:number, fn?:object, rows?:object[], steps?:object[], lit?:object[], notOnPicture?:object[], empty?:boolean, message?:string}}
 */
function build(st, model, file, line) {
  const fn = codeDict.functionAt(st, file, line);
  if (!fn) return { ok: false, why: 'no function', file, line, message: 'Line ' + line + ' of ' + file + ' is in no named function the Code Dictionary knows (top-level code, or a file outside viewer / modeller / erp / common).' };
  const asked = codeDict.ask(st, 'touches', [file, fn.Name]);   // ONE implementation: the saved question `code-facts q @touches <file> <function>`
  if (!asked.ok) return { ok: false, why: asked.why, file, line, fn, message: asked.why };
  const rows = asked.rows, steps = codeDict.outline(st, file, fn), lit = [], notOnPicture = [], seen = new Map();
  const erp = new Set(new st.Query('CF_Table', 'Source LIKE ?').setParameters('db:ad_seed.db%').setSelectColumns('Name').list().map(t => t.Name));
  // G14: the rows that are a call through the shared object, and the rows tied by name only
  const own = owners(st), q = (t, w, p, cols) => { try { return new st.Query(t, w).setParameters(...p).setSelectColumns(...cols).list(); } catch (e) { return []; } };
  const called = new Set(q('CF_Call', 'File=? AND FunctionName=? AND FunctionLine=? AND How=?', [file, fn.Name, fn.Line, 'shared object'], ['Line', 'Callee']).map(c => c.Line + '|' + String(c.Callee).replace(/^[^.]*\./, '')));
  const probable = new Set(q('CF_FieldAccess', 'File=? AND FunctionName=? AND FunctionLine=? AND Certainty=?', [file, fn.Name, fn.Line, 'PROBABLE'], ['Line', 'FieldName', 'Mode']).map(a => a.Line + '|' + a.FieldName + '|' + a.Mode));
  for (const r of rows) {
    if (r.What === 'field') {
      const o = own.get(r.Name);
      if (!o) { notOnPicture.push({ row: r, why: 'a field of the shared object that no file sets (read, no writer found)' }); continue; }
      const mode = r.Mode !== 'R' ? 'writes' : called.has(r.Line + '|' + r.Name) ? 'calls' : 'reads', k = 'own:' + o.file + '|' + mode;
      if (!seen.has(k)) { seen.set(k, { shape: 'own:' + o.file, effect: '', mode, fields: [], shared: [], probable: 0, because: [] }); lit.push(seen.get(k)); }
      const l = seen.get(k); if (!l.fields.includes(r.Name)) { l.fields.push(r.Name); if (o.files > 1) l.shared.push(r.Name + ' (set in ' + o.files + ' files)'); }
      l.effect = l.fields.join(', '); if (probable.has(r.Line + '|' + r.Name + '|' + r.Mode)) l.probable++;
      l.because.push({ Line: r.Line, Name: r.Name, Mode: r.Mode }); continue;
    }
    if (r.What !== 'table') { notOnPicture.push({ row: r, why: r.What === 'tag' ? 'a § line it prints' : 'a call into another module' }); continue; }
    const e = model.tables[r.Name], mode = r.Mode === 'R' ? 'reads' : 'writes';
    if (!e && erp.has(r.Name)) {
      const at = placeErp(model.erp, r.Name); if (!at.shapes.length) { notOnPicture.push({ row: r, why: at.why }); continue; }
      for (const a of at.shapes) { const eff = a.windows.join(' + ') || r.Name, k = a.shape + '|' + eff + '|' + mode; if (!seen.has(k)) { seen.set(k, { shape: a.shape, effect: eff, mode, windows: a.windows, because: [] }); lit.push(seen.get(k)); } seen.get(k).because.push({ Line: r.Line, Name: r.Name, Mode: r.Mode }); }
      continue;
    }
    if (!e) { notOnPicture.push({ row: r, why: 'no line for this table in devtools/code-facts/light_model.json' }); continue; }
    let shapes = e.on === 'elements' ? model.classes.map(c => c.ifc_class) : Array.isArray(e.on) ? e.on : ['chip:' + e.on], named = false, absent = [];
    if (e.on === 'elements' || Array.isArray(e.on)) {   // S3: the statement(s) of this row name their classes
      const sqls = new st.Query('CF_TableAccess', 'File=? AND Line=? AND TableName=?').setParameters(file, r.Line, r.Name).setSelectColumns('SqlText', 'Mode').list().filter(a => (a.Mode === 'R') === (r.Mode === 'R')).map(a => classesNamed(a.SqlText));
      if (sqls.length && sqls.every(c => c.narrow)) { const want = new Set([].concat(...sqls.map(c => c.classes))); named = true; absent = [...want].filter(c => !shapes.includes(c)).sort(); shapes = shapes.filter(c => want.has(c));
        if (!shapes.length) { notOnPicture.push({ row: r, why: 'its SQL names only classes the sample building does not hold (' + absent.join(', ') + ')' }); continue; } }
    }
    for (const s of shapes) { const k = s + '|' + e.effect + '|' + mode + '|' + named; if (!seen.has(k)) { seen.set(k, { shape: s, effect: e.effect, mode, named, absent: [], because: [] }); lit.push(seen.get(k)); }
      const l = seen.get(k); l.because.push({ Line: r.Line, Name: r.Name, Mode: r.Mode }); absent.forEach(c => { if (!l.absent.includes(c)) l.absent.push(c); }); }
  }
  const empty = rows.length === 0;
  return { ok: true, file, line, fn, rows, steps, lit, notOnPicture, empty,
    message: empty ? fn.Name + ' touches no table, shared field, § line or other module: it computes or draws with what it is handed. Read its steps below.' : '' };
}
/**
 * The panel's markup for one object, as strings (no DOM): the page puts each string into its place, the witness counts what is in them. ONE implementation:
 * the page carries this very function's text. It must stay self-contained (no outer name but its two arguments).
 * @returns {{head:string, msg:string, rows:string, owners:string, chips:string, shapes:string, docs:string, echips:string, off:string, steps:string}}
 */
function render(o, M) {
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var rows = o.rows || [], lit = o.lit || [];
  var tile = function (id, title, sub) {
    var mine = lit.filter(function (l) { return l.shape === id; }), modes = mine.map(function (l) { return l.mode; }).filter(function (m, i, a) { return a.indexOf(m) === i; });
    var tip = mine.map(function (l) { return l.mode + ' ' + l.effect + (M.effects[l.effect] ? ' (' + M.effects[l.effect] + ')' : '') + ' because of ' + l.because.map(function (b) { return b.Name + ' line ' + b.Line; }).join(', ') + (l.probable ? ' · ' + l.probable + ' tied by the name only' : '') + (l.shared && l.shared.length ? ' · ' + l.shared.join(', ') : '') + (l.named ? ' · the SQL names this class' + (l.absent && l.absent.length ? ' (and ' + l.absent.join(', ') + ', not in the sample)' : '') : ''); }).join('\n');
    return '<div class="shape' + (mine.length ? ' lit ' + modes.join(' ') : '') + '" data-shape="' + esc(id) + '" title="' + esc(tip) + '"><b>' + esc(title) + '</b><span class="muted">' + esc(sub) + '</span><div class="eff">' +
      mine.map(function (l) { return esc(l.mode + ': ' + l.effect + (l.named ? ' (named in the SQL)' : '') + (l.probable ? ' (' + l.probable + ' by name only)' : '')); }).join('<br>') + '</div></div>';
  };
  var ownFiles = lit.filter(function (l) { return l.shape.indexOf('own:') === 0; }).map(function (l) { return l.shape; }).filter(function (c, i, a) { return a.indexOf(c) === i; });
  var chips = lit.filter(function (l) { return l.shape.indexOf('chip:') === 0; }).map(function (l) { return l.shape; }).filter(function (c, i, a) { return a.indexOf(c) === i; });
  return {
    head: esc(o.fn ? o.fn.Name + '  ·  ' + o.file + ':' + o.fn.Line : o.file + ':' + o.line),
    msg: esc(o.message || ''),
    rows: rows.length ? '<tr><th>Line</th><th>What</th><th>Name</th><th>Mode</th></tr>' + rows.map(function (r, i) { return '<tr class="row" data-i="' + i + '" data-line="' + r.Line + '"><td>' + r.Line + '</td><td>' + esc(r.What) + '</td><td>' + esc(r.Name) + '</td><td>' + esc(r.Mode) + '</td></tr>'; }).join('') : '',
    owners: ownFiles.map(function (c) { var f = c.slice(4), i = f.lastIndexOf('/'); return tile(c, f.slice(i + 1), (i < 0 ? '' : f.slice(0, i) + ' · ') + (o.file === f ? 'this file' : 'sets these fields')); }).join(''),
    chips: chips.map(function (c) { return tile(c, c.slice(5), 'beside the building'); }).join(''),
    docs: M.erp.documents.map(function (d) { return tile('doc:' + d.id, d.title, d.windows.length + (d.windows.length === 1 ? ' window' : ' windows')); }).join('<span class="arrow">\u2192</span>'),
    echips: M.erp.beside.filter(function (b) { return lit.some(function (l) { return l.shape === 'beside:' + b.id; }); }).map(function (b) { return tile('beside:' + b.id, b.title, 'beside the cycle'); }).join(''),
    shapes: M.classes.map(function (c) { return tile(c.ifc_class, c.ifc_class.replace(/^Ifc/, ''), c.discipline + ' · ' + c.count + ' in the sample'); }).join(''),
    off: (o.notOnPicture || []).map(function (n) { return '<tr class="row off" data-line="' + n.row.Line + '"><td>' + n.row.Line + '</td><td>' + esc(n.row.What) + '</td><td>' + esc(n.row.Name) + '</td><td class="muted">' + esc(n.why) + '</td></tr>'; }).join(''),
    steps: (o.steps || []).map(function (s) { return '<div class="step row" data-line="' + s.Line + '">' + ('     ' + s.Line).slice(-5) + '  ' + esc(s.Step) + (s.Touches ? '   <span class="muted">' + esc(s.Touches) + '</span>' : '') + '</div>'; }).join('')
  };
}
/** The page's own script (also what the witness parses): the render function above, and the glue that puts its strings in place and reports clicks. */
function pageScript(model) {
  const data = JSON.stringify({ classes: model.classes, effects: model.effects, source: model.source, elements: model.elements, erp: { documents: model.erp.documents, beside: model.erp.beside.map(b => ({ id: b.id, title: b.title })), windows: model.erp.windows } }).replace(/</g, '\\u003c');
  return `const M=${data}, vs=acquireVsCodeApi(), $=i=>document.getElementById(i);
const render=${render.toString()};
$('esrc').textContent='(the documents of the trade cycle; a table stands on the window the dictionary gives it, of '+M.erp.windows+' windows; nothing is run)';
$('src').textContent='(one of each class of '+M.source.replace(/^.*\\//,'')+', '+M.elements+' elements; nothing is run)';
function draw(o){
  const r=render(o,M), rows=o.rows||[], lit=o.lit||[];
  $('head').innerHTML=r.head; $('msg').innerHTML=r.msg; $('rows').innerHTML=r.rows; $('chips').innerHTML=r.chips; $('shapes').innerHTML=r.shapes; $('docs').innerHTML=r.docs; $('owners').innerHTML=r.owners||'<span class="muted">no field of the shared object</span>'; $('echips').innerHTML=r.echips; $('off').innerHTML=r.off; $('steps').innerHTML=r.steps;
  document.querySelectorAll('[data-line]').forEach(el=>el.addEventListener('click',()=>{ vs.postMessage({open:{file:o.file,line:+el.dataset.line}});
    document.querySelectorAll('.sel').forEach(x=>x.classList.remove('sel')); el.classList.add('sel'); document.querySelectorAll('.focus').forEach(x=>x.classList.remove('focus'));
    const row=el.dataset.i!=null?rows[+el.dataset.i]:null; if(row) lit.filter(l=>l.because.some(b=>b.Line===row.Line&&b.Name===row.Name)).forEach(l=>{const t=document.querySelector('[data-shape="'+l.shape+'"]'); if(t)t.classList.add('focus');}); }));
}
window.addEventListener('message',e=>{ if(e.data&&e.data.touch) draw(e.data.touch); });
vs.postMessage({ready:true});`;
}
/** The panel's page: fixed markup and one inline script. No URL, no network (the CSP forbids every source but this page's own nonce). */
function html(model, nonce) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';">
<style>
body{font-family:var(--vscode-font-family,sans-serif);font-size:12px;color:var(--vscode-foreground,#ccc);padding:8px}
h3{margin:10px 0 4px;font-size:12px} .muted{opacity:.7} table{border-collapse:collapse;width:100%} td,th{text-align:left;padding:2px 6px;border-bottom:1px solid rgba(128,128,128,.25);white-space:nowrap}
.row{cursor:pointer} .row:hover{background:rgba(128,128,128,.18)} .sel{background:rgba(90,150,250,.25)}
.grid{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0} .shape{border:1px solid rgba(128,128,128,.5);border-radius:4px;padding:4px 6px;min-width:118px;opacity:.45}
.shape b{display:block} .shape.lit{opacity:1;border-width:2px} .shape.reads{border-color:#4a9be8;background:rgba(74,155,232,.14)} .shape.writes{border-color:#e0843a;background:rgba(224,132,58,.18)} .shape.calls{border-color:#59a86b;background:rgba(89,168,107,.16)}
.shape.focus{outline:2px solid var(--vscode-focusBorder,#fff)} .eff{font-size:11px} .step{font-family:var(--vscode-editor-font-family,monospace);white-space:pre}
.arrow{align-self:center;opacity:.6} .legend span{margin-right:12px} .sw{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;vertical-align:middle}
</style></head><body>
<div id="head" class="muted">Put the cursor inside a function.</div>
<div id="msg"></div>
<h3>What it touches</h3><table id="rows"></table>
<h3>On the building <span class="muted" id="src"></span></h3>
<div class="legend muted"><span><i class="sw" style="background:#e0843a"></i>writes</span><span><i class="sw" style="background:#4a9be8"></i>reads</span><span><i class="sw" style="background:#59a86b"></i>calls</span></div>
<div id="chips" class="grid"></div><div id="shapes" class="grid"></div>
<h3>On the trade cycle <span class="muted" id="esrc"></span></h3>
<div id="docs" class="grid"></div><div id="echips" class="grid"></div>
<h3>On the app <span class="muted">(a field of the shared object stands on the file that sets it; nothing is run)</span></h3>
<div id="owners" class="grid"></div>
<h3>Not on the picture</h3><table id="off"></table>
<h3>Its steps</h3><div id="steps"></div>
<script nonce="${nonce}">
${pageScript(model)}
</script></body></html>`;
}
module.exports = { load, build, render, pageScript, html, label, placeErp, classesNamed, owners };
