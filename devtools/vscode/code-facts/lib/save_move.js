// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md AA1 (the save move in the editor). Witness: devtools/code-facts/tests/witness_save_move.js (W-SAVE-MOVE).
// ISSUE: moving a hand-written save to common/dict_save.js needed three terminal commands (keep the old statement, record why one stays, run the save test).
// WHAT:  the editor side of those, over the SAME scripts, one implementation each: keep() and recordStays() run scripts/dict_save_freeze.js; prove() runs
//        common/tests/witness_dict_save.js and puts each FAIL on its line; write() builds the DictSave call from the frozen row (callFor), and edits ONLY when
//        the engine's own sqlOf of that call gives back the frozen statement. A shape it cannot prove equal is refused with why. `vscode` is passed in.
'use strict';
const path = require('path'), fs = require('fs'), cp = require('child_process');

const squash = s => String(s).replace(/\s+/g, '').toUpperCase();
const PAIR = /^\s*([A-Za-z_]\w*)\s*=\s*\?\s*$/;
const names = (text, sep) => { const out = text.split(sep).map(p => (PAIR.exec(p) || [])[1]); return out.every(Boolean) ? out : null; };

/** The DictSave call of one frozen row. -> { verb, table, cols, where, text(db) } or { why }. DictSave = common/dict_save.js of the tree (its sqlOf judges). */
function callFor(row, DictSave) {
  if (row.via !== 'run') return { why: 'a prepared statement runs in a loop: write DictSave.prepare by hand' };
  const sql = String(row.sql).trim(); let verb, table, cols = [], where = [], m;
  if ((m = /^UPDATE\s+(\w+)\s+SET\s+(.+?)\s+WHERE\s+(.+)$/i.exec(sql))) { verb = 'update'; table = m[1]; cols = names(m[2], ','); where = names(m[3], /\s+AND\s+/i); }
  else if ((m = /^INSERT(\s+OR\s+REPLACE|\s+OR\s+IGNORE)?\s+INTO\s+(\w+)\s*\(([^)]+)\)\s*VALUES\s*\(\s*\?(\s*,\s*\?)*\s*\)$/i.exec(sql))) {
    verb = !m[1] ? 'insert' : /REPLACE/i.test(m[1]) ? 'replace' : 'insertIgnore'; table = m[2]; cols = m[3].split(',').map(c => c.trim()); }
  else if ((m = /^DELETE\s+FROM\s+(\w+)(\s+WHERE\s+(.+))?$/i.exec(sql))) { verb = m[2] ? 'remove' : 'clear'; table = m[1]; cols = m[2] ? names(m[3], /\s+AND\s+/i) : []; }
  else return { why: 'not a shape the engine writes (a value or a condition is inside the SQL, or an insert names no column)' };
  if (!cols || !where) return { why: 'a condition or a value is written inside the SQL' };
  const args = row.args || [];
  if (args.length !== cols.length + where.length) return { why: (cols.length + where.length) + ' columns but ' + args.length + ' values' };
  let made; try { made = DictSave.sqlOf(verb, table, cols, where); } catch (e) { return { why: e.message }; }
  if (squash(made) !== squash(sql)) return { why: 'the engine would write "' + made + '", not the old statement' };
  const obj = (keys, vals) => '{ ' + keys.map((k, i) => k + ': ' + vals[i]).join(', ') + ' }';
  const a = verb === 'clear' ? '' : ', ' + obj(cols, args.slice(0, cols.length)) + (verb === 'update' ? ', ' + obj(where, args.slice(cols.length)) : '');
  return { verb, table, cols, where, sql: made, text: db => 'DictSave.' + verb + '(' + db + ", '" + table + "'" + a + ')' };
}

const sitesFile = root => path.join(root, 'common', 'tests', 'dict_save_sites.json');
const relOf = (root, p) => path.relative(root, p).split(path.sep).join('/');
const node = (root, args, done) => cp.execFile(process.execPath, args, { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20, env: Object.assign({}, process.env, { ELECTRON_RUN_AS_NODE: '1' }) }, (err, so, se) => done(String(so || '') + String(se || '') + (err && err.signal ? '\nstopped by ' + err.signal : ''), err ? (err.code == null ? 1 : err.code) : 0));
const run = (root, args) => new Promise(res => node(root, args, (text, code) => res({ text, code })));

/** Runs the freeze script (the ONE writer of the frozen rows) and says its own line. extra = ['--rev','HEAD','--stays',why] or []. */
async function freeze(vscode, out, root, rel, line, extra) {
  const r = await run(root, [path.join(root, 'scripts', 'dict_save_freeze.js')].concat(extra, [rel + ':' + line]));
  out.appendLine(r.text.trim());
  const said = r.text.split('\n').find(l => /^\s+(FROZEN|STAYS|REFUSED)\s/.test(l)) || r.text.trim().split('\n').pop();
  if (/^\s+(FROZEN|STAYS)\s/.test(said)) vscode.window.showInformationMessage('Code Facts: ' + said.trim()); else vscode.window.showWarningMessage('Code Facts: ' + said.trim());
  return { ok: r.code === 0, said: said.trim() };
}
const here = (vscode, root) => { const ed = vscode.window.activeTextEditor; return ed && ed.document ? { ed, rel: relOf(root, ed.document.uri.fsPath), line: ed.selection.active.line + 1 } : null; };
async function keep(vscode, out, root) {
  const h = here(vscode, root); if (!h) { vscode.window.showWarningMessage('Code Facts: open the file and put the cursor on the save'); return null; }
  if (h.ed.document.isDirty) await h.ed.document.save();
  return freeze(vscode, out, root, h.rel, h.line, []);
}

/** Replaces the hand-written statement on the cursor's line with the DictSave call of its frozen row: one undoable edit. */
async function write(vscode, out, root) {
  const refuse = why => { out.appendLine('§SAVE_MOVE refused ' + why); vscode.window.showWarningMessage('Code Facts: ' + why); return { ok: false, why }; };
  const h = here(vscode, root); if (!h) return refuse('open the file and put the cursor on the save');
  let rows; try { rows = JSON.parse(fs.readFileSync(sitesFile(root), 'utf8')).sites; } catch (e) { return refuse('no list of kept statements: keep the old statement first'); }
  const FZ = require(path.join(root, 'scripts', 'dict_save_freeze.js')), DictSave = require(path.join(root, 'common', 'dict_save.js'));
  const src = h.ed.document.getText(), hits = FZ.hitsOn(src, h.line);
  if (hits.length !== 1) return refuse(hits.length ? 'this line holds ' + hits.length + ' saves: move them by hand' : 'no db.run of a literal statement on this line');
  const row = rows.slice().reverse().find(r => r.file === h.rel && r.line === h.line && squash(r.sql) === squash(hits[0].sql));
  if (!row) return refuse('the old statement of this line is not kept yet: run "Move a save 1" first');
  const c = callFor(row, DictSave); if (c.why) return refuse(c.why);
  const n = hits[0].n, db = src.slice(n.callee.object.range[0], n.callee.object.range[1]), text = c.text(db);
  const doc = h.ed.document, range = new vscode.Range(doc.positionAt(n.range[0]).line, doc.positionAt(n.range[0]).character, doc.positionAt(n.range[1]).line, doc.positionAt(n.range[1]).character);
  await h.ed.edit(b => b.replace(range, text));
  out.appendLine('§SAVE_MOVE wrote ' + h.rel + ':' + h.line + ' ' + text + ' same_sql=Y');
  vscode.window.showInformationMessage('Code Facts: written as ' + c.verb + ' on ' + c.table + '; the engine writes the old statement. Save, then prove.');
  return { ok: true, text };
}

/** The lines of W-DICT-SAVE that matter: the counts, the verdict, and each FAIL with the file:line it names. */
function readProof(text) {
  const get = k => { const all = [...text.matchAll(new RegExp('\\b' + k + '=([\\w/-]+)', 'g'))]; return all.length ? all[all.length - 1][1] : null; };
  const fails = text.split('\n').filter(l => /^\s+FAIL /.test(l)).map(l => { const m = /([\w./-]+\.js):(\d+)/.exec(l); return { text: l.trim(), file: m ? m[1] : null, line: m ? +m[2] : 0, left: /left beside a moved one/.test(l) && !!m }; });
  return { moved: get('moved_proved'), same: get('text_same'), verdict: get('verdict'), fails };
}
async function prove(vscode, out, root, diag) {
  const r = await run(root, [path.join(root, 'common', 'tests', 'witness_dict_save.js')]), p = readProof(r.text);
  diag.clear(); const by = new Map();
  for (const f of p.fails) { if (!f.file) continue; const d = new vscode.Diagnostic(new vscode.Range(f.line - 1, 0, f.line - 1, 200), f.text.replace(/^FAIL /, ''), vscode.DiagnosticSeverity.Error); d.source = 'W-DICT-SAVE'; if (f.left) d.code = 'save-left'; (by.get(f.file) || by.set(f.file, []).get(f.file)).push(d); }
  for (const [f, ds] of by) diag.set(vscode.Uri.file(path.join(root, f)), ds);
  p.fails.forEach(f => out.appendLine('  ' + f.text));
  if (!p.verdict) {   // it stopped before its verdict line: say where, never a bare NO-VERDICT
    const tail = r.text.trim().split('\n').slice(-12); p.why = tail.slice().reverse().find(l => /Error|stopped by/.test(l)) || tail[tail.length - 1] || 'it printed nothing';
    out.appendLine('§SAVE_PROVE stopped exit=' + r.code + ' why=' + p.why.trim()); tail.forEach(l => out.appendLine('  | ' + l.slice(0, 300)));
    vscode.window.showErrorMessage('Code Facts: the save test stopped before its verdict: ' + p.why.trim().slice(0, 200)); return p;
  }
  const line = 'verdict=' + p.verdict + ' moved_proved=' + p.moved + ' text_same=' + p.same;   /* the verdict first: VS Code cuts a long message at its end */ out.appendLine('§SAVE_PROVE ' + line);
  if (p.verdict === 'PASS') vscode.window.showInformationMessage('Code Facts: ' + line); else vscode.window.showWarningMessage('Code Facts: ' + line + (by.size ? ' · see Problems' : ''));
  return p;
}
async function recordStays(vscode, out, root, rel, line, why) {
  const said = why || await vscode.window.showInputBox({ prompt: 'Why does this save stay hand-written? (kept with the statement)' });
  if (!said) return null;
  return freeze(vscode, out, root, rel, line, ['--rev', 'HEAD', '--stays', said]);
}
module.exports = { callFor, keep, write, prove, recordStays, readProof };
