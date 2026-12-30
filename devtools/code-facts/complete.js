// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md I1 (completions from the dictionary). Witness: devtools/code-facts/tests/witness_complete.js
//   (W-COMPLETE). Read the log after every run: exit code is not evidence.
// ISSUE: while typing, nothing offers the names this code base already has: the tables of this app inside SQL, a table's columns, the shared object's
//   fields with the file that sets each, the § tags this file prints, the members other files use of a published module. Every row here is a row of
//   the Code Dictionary (asked through Query); where it has none, nothing is offered and the reason is said. No AI, no network, no guess.
// WHAT:  complete({ root, file, text, offset, Q }) -> { rows: [{ Label, Kind, Detail, Insert, From }], where, why }. The PLACE is found by the
//   tokenizer of espree (inside which string literal, after which token), never a regex over the line: a comment, or a string that is not SQL,
//   gets nothing. ONE lib: the terminal verb `code-facts complete` and the VS Code add-on's completion provider both call it.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const TOOL = path.join(__dirname, '..', '..');
let _espree = null; const espree = () => _espree || (_espree = require(require(path.join(TOOL, 'witness_kit', 'paths.js')).nodeModule('espree')));
const G = () => require(path.join(TOOL, 'scripts', 'gen_code_dict.js'));
const OPT = { range: true, comment: true, ecmaVersion: 'latest' };
const SHARED = /^(?:A|APP|app)$/;

/** The tokens of the text, tolerant of the one string still being typed (an unclosed quote at the cursor). */
function tokens(text, offset) {
  for (const t of [text, text.slice(0, offset) + '"', text.slice(0, offset) + "'", text.slice(0, offset) + '`']) { try { return espree().tokenize(t, Object.assign({ sourceType: 'script' }, OPT)); } catch (e) { /* the next try */ } }
  return null;
}
/** Where the cursor stands: { kind: 'comment' | 'string' | 'member' | 'code', … } */
function placeOf(text, offset) {
  const tk = tokens(text, offset); if (!tk) return { kind: 'unparsed' };
  if ((tk.comments || []).some(c => c.range[0] < offset && offset <= c.range[1])) return { kind: 'comment' };
  const at = tk.find(t => t.range[0] < offset && offset < t.range[1] + (t.type === 'String' || t.type === 'Template' ? 0 : 1));
  if (at && (at.type === 'String' || at.type === 'Template')) { const raw = text.slice(at.range[0] + 1, offset); return { kind: 'string', before: raw, token: at }; }
  // after `Name.` or `Name.par|`
  const i = tk.findIndex(t => t.range[1] >= offset), prev = k => tk[k];
  let k = i < 0 ? tk.length - 1 : i; if (tk[k] && tk[k].range[0] >= offset) k--;
  let partial = '';
  if (tk[k] && tk[k].type === 'Identifier' && tk[k].range[1] === offset && tk[k - 1] && tk[k - 1].value === '.') { partial = tk[k].value; k--; }
  if (tk[k] && tk[k].value === '.' && tk[k].range[1] <= offset && prev(k - 1) && prev(k - 1).type === 'Identifier' && !(prev(k - 2) && prev(k - 2).value === '.')) return { kind: 'member', object: prev(k - 1).value, partial };
  return { kind: 'code' };
}
/** The dictionary is of this file: built at this HEAD and after the file's last change. -> null or the reason it is not */
function staleFor(Q, root, file) {
  let head = '', gen = ''; try { head = (new Q('CF_Meta', 'Name=?').setParameters('head').first() || {}).Value || ''; gen = (new Q('CF_Meta', 'Name=?').setParameters('generated').first() || {}).Value || ''; } catch (e) { return 'not a Code Dictionary'; }
  let now = ''; try { now = cp.execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { /* no git */ }
  if (head && now && head !== now) return 'the dictionary is older than this tree (built at ' + head.slice(0, 9) + '): run Build';
  try { if (gen && fs.statSync(path.join(root, file)).mtimeMs > Date.parse(gen)) return 'the dictionary is older than this file: run Build'; } catch (e) { /* a new file */ }
  return null;
}
const appOf = file => String(file).split('/')[0];
const SQLKW = /\b(FROM|JOIN|INTO|UPDATE|TABLE)\s+([A-Za-z_][\w]*)?$/i;

/**
 * @param {{root:string, file:string, text:string, offset:number, Q:Function, stale?:boolean}} o  Q = a Query bound to the Code Dictionary
 */
function complete(o) {
  const out = { rows: [], where: '', why: '' }, file = o.file, app = appOf(file), Q = o.Q;
  const pl = placeOf(o.text, o.offset); out.where = pl.kind;
  if (pl.kind === 'comment') { out.why = 'a comment: nothing is offered'; return out; }
  if (pl.kind === 'unparsed' || pl.kind === 'code') { out.why = pl.kind === 'unparsed' ? 'the text around the cursor does not tokenize' : 'no dictionary place here'; return out; }
  if (o.stale !== false) { const st = staleFor(Q, o.root, file); if (st) { out.why = st; out.stale = true; return out; } }
  if (pl.kind === 'string') {
    const before = pl.before, whole = o.text.slice(pl.token.range[0] + 1, pl.token.range[1] - 1);
    const tm = /§([A-Z0-9_-]*)$/.exec(before);   // a § tag anywhere in a string (the dictionary's tag-site rule): the ones this file prints first, then the app's
    if (tm) {
      const partial = tm[1], mine = new Q('CF_TagSite', 'File=?').setParameters(file).setSelectColumns('TagName').list().map(r => r.TagName);
      const appTags = new Q('CF_Tag', 'Apps LIKE ?').setParameters('%' + app + '%').setSelectColumns('Name', 'Sites').setOrderBy('Sites DESC, Name').list();
      const seen = new Set(); for (const t of [...new Set(mine)].map(n => ({ Name: n, mine: true })).concat(appTags)) { if (seen.has(t.Name) || !t.Name.slice(1).startsWith(partial)) continue; seen.add(t.Name);
        out.rows.push({ Label: t.Name, Kind: 'tag', Detail: t.mine ? 'printed in this file' : 'printed in ' + app + ' (' + t.Sites + ' places)', Insert: t.Name.slice(1), From: 'CF_TagSite / CF_Tag' }); }
      return out;
    }
    // JASAD V2: a column or a list value. The place and its ONE table come from ad_editor.js (the statement's own aliases; "which table? a, b" otherwise);
    //   out.ad asks the caller to fill Detail / the list's values from the Application Dictionary (ad_editor.complete).
    //   Asked BEFORE the single string is judged: ad_editor reads the whole '+' statement, so a piece such as " AND docstatus='" is SQL too.
    const AE = require('./ad_editor.js'), ad = AE.spot(o.text, o.offset, AE.holdsOf(Q), 'type');
    if (ad && ad.table) out.ad = ad;
    if (ad && ad.kind === 'value') { out.where = 'sql value'; out.why = ad.table ? 'the values come from the Application Dictionary' : ad.why; return out; }
    if (ad && (ad.kind === 'column' || ad.kind === 'untied')) {
      out.where = 'sql column'; if (!ad.table) { out.why = ad.why; return out; }
      const partial = ad.partial.toLowerCase(), cols = AE.physicalOf(Q)(ad.table);
      for (const col of cols) if (col.toLowerCase().startsWith(partial)) out.rows.push({ Label: col, Kind: 'column', Detail: 'a column of ' + ad.table, Insert: col, From: 'CF_Table.Columns' });
      if (!out.rows.length) out.why = cols.length ? 'no column of ' + ad.table + ' starts so' : 'the columns of ' + ad.table + ' are not in a reference database here'; return out;
    }
    // SQL = the extractor's START, with the first keyword in UPPER case (measured 2026-12-21: 1,390 of the code's SQL strings start so; the one
    // that does not is the prose "Select design to open:"); the same choice as the extractor's CONTROL list: prose says "Select", SQL says SELECT
    const isSql = x => G().START.test(x) && /^\s*[A-Z]+\b/.test(x);
    if (!isSql(whole) && !isSql(before)) { out.why = 'a string that is not SQL: nothing is offered'; out.where = 'plain string'; return out; }
    out.where = 'sql';
    const m = SQLKW.exec(before);
    if (m) {   // a table name: this app's tables, most used first
      const partial = (m[2] || '').toLowerCase();
      for (const t of new Q('CF_Table', "Apps LIKE ? AND Kind NOT IN ('run-time name','none')").setParameters('%' + app + '%').setSelectColumns('Name', 'Readers', 'Writers').setOrderBy('Readers + Writers DESC, Name').list())
        if (t.Name.toLowerCase().startsWith(partial)) out.rows.push({ Label: t.Name, Kind: 'table', Detail: t.Writers + ' writers, ' + t.Readers + ' readers', Insert: t.Name, From: 'CF_Table' });
      out.where = 'sql table'; return out;
    }
    out.why = 'not a place for a table or a column';
    return out;
  }
  // member: the shared object (tied in this file) or a published module
  if (SHARED.test(pl.object)) {
    const tied = new Q('CF_FieldAccess', 'File=?').setParameters(file).count() > 0;
    if (!tied) { out.why = pl.object + ' is not tied to the shared object in this file (no field row): nothing is offered'; return out; }
    const owner = new Map(); new Q('CF_FieldAccess', "Mode='W'").setSelectColumns('FieldName', 'File').list().forEach(r => { const m = owner.get(r.FieldName) || new Map(); m.set(r.File, (m.get(r.File) || 0) + 1); owner.set(r.FieldName, m); });
    for (const f of new Q('CF_Field', 'Apps LIKE ?').setParameters('%' + app + '%').setSelectColumns('Name', 'Writers', 'Readers').setOrderBy('Writers + Readers DESC, Name').list()) {
      if (!f.Name.startsWith(pl.partial)) continue; const w = owner.get(f.Name), top = w ? [...w].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0] : null;
      out.rows.push({ Label: f.Name, Kind: 'field', Detail: top ? 'set in ' + top : 'read, set nowhere (phantom)', Insert: f.Name, From: 'CF_Field / CF_FieldAccess' }); }
    out.where = 'shared field'; return out;
  }
  const g = new Q('CF_Global', 'Name=?').setParameters(pl.object).first();
  if (!g) { out.why = pl.object + ' is not a published module the dictionary knows'; return out; }
  const by = new Map(); new Q('CF_GlobalUse', 'GlobalName=?').setParameters(pl.object).setSelectColumns('Member', 'File').list().forEach(r => { const m = by.get(r.Member) || { n: 0, files: new Set() }; m.n++; m.files.add(r.File); by.set(r.Member, m); });
  for (const [mem, m] of [...by].sort((a, b) => b[1].n - a[1].n || (a[0] < b[0] ? -1 : 1))) if (mem.startsWith(pl.partial)) out.rows.push({ Label: mem, Kind: 'member', Detail: 'used ' + m.n + ' times in ' + m.files.size + ' files', Insert: mem, From: 'CF_GlobalUse' });
  out.where = 'module member'; if (!out.rows.length) out.why = 'no other file uses a member of ' + pl.object; return out;
}
module.exports = { complete, placeOf, staleFor, tokens };
