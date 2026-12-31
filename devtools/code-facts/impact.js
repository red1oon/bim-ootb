// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md A2 (`code-facts impact <file> <function>`) and A3 (`impact --changed`).
//   Witness: scripts/tests/witness_code_impact.js (W-CODE-IMPACT). Read the log after every run: exit code is not evidence.
// ISSUE: an editor follows NAMES. Our code is coupled through tables, the shared object's fields and lazy loading: two files that never call each other
//   meet in a table. This is the where-used chain over the Code Dictionary's rows: what a function changes, who reads that, who calls it, which witnesses
//   prove those files, how they reach a user. ONE lib: the terminal verb and the VS Code add-on both call impact(); the dictionary is asked through Query only.
// WHAT:  rows with named columns (Level, Kind, Name, File, Line, Function, Certainty, Why, LastVerdict), one hop: readers of what it WRITES, never readers
//   of readers. A table or field it only READS is not followed. A name with more than 40 reader functions is one summary row (--all lists them).
//   The last verdict of a witness is read live (witness_kit/results.js), never stored. Read-only; no dependency, no network, named by no page / sw.js.
// LIMITS: it follows what the text proves; a function passed as a value, an event handler, a table name built at run time have no row (as @callers).
'use strict';
const path = require('path'), cp = require('child_process'), fs = require('fs');
const MANY = 40, COLS = ['Level', 'Kind', 'Name', 'File', 'Line', 'Function', 'Certainty', 'Why', 'LastVerdict'];
const RUNTIME = /\$\{\}/;   // a table name built at run time: kept as a level-1 row, never followed by name

/** The last verdict of a witness, read live from ~/.cache/bim_witness (witness_kit/results.js). */
function lastVerdict(witnessFile) {
  let RES; try { RES = require(path.join(__dirname, '..', '..', 'witness_kit', 'results.js')); } catch (e) { return 'no run recorded'; }
  const r = RES.last(witnessFile); return r ? r.verdict + (r.from_exit ? ' (from exit code)' : '') : 'no run recorded';
}
const row = o => { const r = {}; for (const c of COLS) r[c] = o[c] == null ? null : o[c]; return r; };

/** The named functions of a file that bear this name (two of one name are told apart by their line). */
function functionsNamed(Q, file, name) {
  return new Q('CF_Function', 'CF_Module.Name=? AND CF_Function.Name=?').addJoinClause('JOIN CF_Module ON CF_Module.CF_Module_ID=CF_Function.CF_Module_ID')
    .setParameters(file, name).setSelectColumns('Name', 'Line', 'EndLine').setOrderBy('CF_Function.Line').list();
}
/** Level 1: what ONE function changes (tables it writes, fields it sets). */
function levelOne(Q, file, fn) {
  const t = new Q('CF_TableAccess', "File=? AND FunctionName=? AND FunctionLine=? AND Mode<>'R' AND TableName<>'(none)'").setParameters(file, fn.Name, fn.Line)
    .setSelectColumns('TableName', 'Mode', 'Line', 'Certainty').setOrderBy('Line, TableName').list()
    .map(a => ({ what: 'table', name: a.TableName, row: row({ Level: 1, Kind: 'writes table', Name: a.TableName, File: file, Line: a.Line, Function: fn.Name, Certainty: a.Certainty, Why: a.Mode === 'DDL' ? 'creates / alters' + (RUNTIME.test(a.TableName) ? '; name built at run time: not followed' : '') : RUNTIME.test(a.TableName) ? 'name built at run time: not followed' : '' }) }));
  const f = new Q('CF_FieldAccess', "File=? AND FunctionName=? AND FunctionLine=? AND Mode='W'").setParameters(file, fn.Name, fn.Line)
    .setSelectColumns('FieldName', 'Line', 'Certainty').setOrderBy('Line, FieldName').list()
    .map(a => ({ what: 'field', name: a.FieldName, row: row({ Level: 1, Kind: 'sets field', Name: a.FieldName, File: file, Line: a.Line, Function: fn.Name, Certainty: a.Certainty, Why: '' }) }));
  return t.concat(f);
}
/**
 * Level 2 readers: every OTHER function that reads a level-1 name. names = [{what:'table'|'field', name}].
 * @returns {{rows:object[], summarised:number}} a name with more than MANY reader functions is one summary row unless all.
 */
function levelTwo(Q, file, fn, names, all) {
  const out = [], seen = new Set(); let summarised = 0;
  for (const n of names) {
    const k = n.what + '|' + n.name; if (seen.has(k) || (n.what === 'table' && RUNTIME.test(n.name))) continue; seen.add(k);
    const rs = (n.what === 'table'
      ? new Q('CF_TableAccess', "TableName=? AND Mode='R'").setParameters(n.name).setSelectColumns('File', 'Line', 'FunctionName', 'FunctionLine', 'Certainty')
      : new Q('CF_FieldAccess', "FieldName=? AND Mode='R'").setParameters(n.name).setSelectColumns('File', 'Line', 'FunctionName', 'FunctionLine', 'Certainty'))
      .setOrderBy('File, Line').list().filter(r => !(r.File === file && r.FunctionName === fn.Name && r.FunctionLine === fn.Line));
    const kind = n.what === 'table' ? 'reads that table' : 'reads that field', readers = new Set(rs.map(r => r.File + '|' + r.FunctionName + '|' + r.FunctionLine));
    if (!all && readers.size > MANY) { summarised++;
      out.push(row({ Level: 2, Kind: kind, Name: n.name, File: null, Line: null, Function: null, Certainty: null, Why: n.name + ': ' + rs.length + ' places in ' + new Set(rs.map(r => r.File)).size + ' files (' + readers.size + ' functions); --all lists them' }));
      out[out.length - 1].Summary = { places: rs.length, files: new Set(rs.map(r => r.File)).size, functions: readers.size }; continue; }
    for (const r of rs) out.push(row({ Level: 2, Kind: kind, Name: n.name, File: r.File, Line: r.Line, Function: r.FunctionName, Certainty: r.Certainty, Why: n.name }));
  }
  return { rows: out, summarised };
}
/** Level 2 callers: every proven call that lands on this very function. */
function callers(Q, file, fn) {
  return new Q('CF_Call', 'TargetFile=? AND TargetFunction=? AND TargetLine=?').setParameters(file, fn.Name, fn.Line).setSelectColumns('File', 'Line', 'FunctionName', 'Callee', 'How', 'Certainty').setOrderBy('File, Line').list()
    .map(c => row({ Level: 2, Kind: 'called by', Name: c.Callee, File: c.File, Line: c.Line, Function: c.FunctionName, Certainty: c.Certainty, Why: 'calls ' + fn.Name + ' (' + c.How + ')' }));
}
/** Level 3 proof: the witnesses of each file, PROVES before NAMES; why = the level-1 name (or the function) that led to that file. */
function provedBy(Q, filesWhy, verdict) {
  const out = [];
  for (const [file, why] of filesWhy) {
    let rs = []; try { rs = new Q('CF_WitnessProof', 'File=?').setParameters(file).setSelectColumns('WitnessFile', 'Strength', 'Rules').setOrderBy("CASE Strength WHEN 'PROVES' THEN 0 ELSE 1 END, WitnessFile").list(); } catch (e) { /* a dictionary built before A1: no proof rows */ }
    for (const r of rs) out.push(row({ Level: 3, Kind: 'proved by', Name: r.WitnessFile, File: file, Line: null, Function: null, Certainty: r.Strength, Why: why + (r.Rules ? ' · rules ' + r.Rules : ''), LastVerdict: verdict(r.WitnessFile) }));
  }
  return out.sort((a, b) => (a.Certainty === b.Certainty ? 0 : a.Certainty === 'PROVES' ? -1 : 1));
}
function reaches(Q, filesWhy) {
  return [...filesWhy.keys()].map(file => { const m = new Q('CF_Module', 'Name=?').setParameters(file).setSelectColumns('LoadMode', 'IsInManifest').first();
    return row({ Level: 3, Kind: 'reaches users as', Name: !m ? 'not an app file' : m.IsInManifest === 'Y' ? (m.LoadMode || 'in modules.json, no load mode') : 'not in modules.json', File: file, Why: filesWhy.get(file) }); });
}

/**
 * The where-used chain of ONE function.
 * @param {Function} Q a Query bound to the Code Dictionary (Query.on(db), or the add-on's st.Query)
 * @param {{file:string, fn:string, line?:number, all?:boolean, verdict?:(w:string)=>string}} o
 * @returns {{ok:boolean, why?:string, fn?:object, rows?:object[], quiet?:string|null, candidates?:object[], stats?:object}}
 */
function impact(Q, o) {
  const verdict = o.verdict || lastVerdict, file = o.file;
  const cands = functionsNamed(Q, file, o.fn);
  if (!cands.length) return { ok: false, why: 'no named function "' + o.fn + '" in ' + file + ' (the Code Dictionary holds viewer / modeller / erp / common files; run: code-facts q @functions-of ' + file + ')' };
  const fn = (o.line != null ? cands.find(c => c.Line === +o.line) || cands.find(c => c.Line <= +o.line && +o.line <= c.EndLine) : null) || cands[0];
  const rows = [row({ Level: 0, Kind: 'function', Name: fn.Name, File: file, Line: fn.Line, Function: fn.Name, Certainty: 'EXACT', Why: cands.length > 1 ? cands.length + ' functions of this name in the file; this is the one at line ' + fn.Line + ' (--line picks another)' : '' })];
  const one = levelOne(Q, file, fn), two = levelTwo(Q, file, fn, one, !!o.all), calls = callers(Q, file, fn);
  rows.push(...one.map(x => x.row), ...two.rows, ...calls);
  const filesWhy = new Map([[file, fn.Name]]);
  for (const r of two.rows.concat(calls)) if (r.File && !filesWhy.has(r.File)) filesWhy.set(r.File, r.Kind === 'called by' ? 'calls ' + fn.Name : r.Why);
  rows.push(...provedBy(Q, filesWhy, verdict), ...reaches(Q, filesWhy));
  const quiet = !one.length && !calls.length ? fn.Name + ' writes no table, sets no field of the shared object, and no call to it is proven: a change to it reaches no other function the dictionary can see (its own file\'s witnesses are listed)' : null;
  const stats = { writes: one.length, readers: new Set(two.rows.filter(r => r.File).map(r => r.File + '|' + r.Function)).size, summarised: two.summarised, callers: calls.length,
    proves: rows.filter(r => r.Kind === 'proved by' && r.Certainty === 'PROVES').length, names: rows.filter(r => r.Kind === 'proved by' && r.Certainty === 'NAMES').length };
  return { ok: true, fn, rows, quiet, candidates: cands, stats };
}

// ── A3: the witnesses a change should run (a list; it RUNS NOTHING: the gate running them is the owner's item G1) ─────────────────────────────────
/** The commit a change is measured from. */
function baseOf(root, base) {
  // from where the branch left the base, not the base's tip: what the base gained since is not this change (§CI-WASTE W1). No common commit found (a shallow clone): the base itself.
  try { return cp.execFileSync('git', ['-C', root, 'merge-base', base, 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(); } catch (e) { return base; }
}
/** The changed lines of the working tree against a base, per file: Map(file -> [[a, b], …]) of NEW-side line ranges (git diff -U0). A pure deletion is [a, a + 1] with `gone` set: it sits between the two. */
function changedLines(root, base) {
  const from = baseOf(root, base);
  const out = cp.execFileSync('git', ['-C', root, 'diff', '-U0', '--no-color', '--no-ext-diff', from, '--'], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
  const by = new Map(); let file = null;
  for (const l of out.split('\n')) {
    let m;
    if ((m = /^\+\+\+ (?:b\/(.*)|\/dev\/null)$/.exec(l))) { file = m[1] || null; continue; }
    if (file && (m = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(l))) { const a = +m[1], n = m[2] == null ? 1 : +m[2];
      (by.get(file) || by.set(file, []).get(file)).push(n === 0 ? Object.assign([a, a + 1], { gone: true }) : [a, a + n - 1]); }
  }
  return by;
}
// ── §SOC S2: a change is judged by what changed (bim-compiler prompts/JASAD_ROADMAP.md §SOC S2; witness: devtools/code-facts/tests/witness_judged_by_change.js) ──────────
const TOOL = path.join(__dirname, '..', '..');
/** One source as the parser reads it: its tokens (each with "does it start on a later line than the last one ended": a line break can end a statement) and its comments, each with the token it stands before. null: it does not parse. */
function codeOf(src) {
  const E = require(require(path.join(TOOL, 'witness_kit', 'paths.js')).nodeModule('espree')), text = src.replace(/^#!/, '//'); let ast = null;
  for (const sourceType of ['script', 'module']) { try { ast = E.parse(text, { ecmaVersion: 'latest', sourceType, range: true, loc: true, comment: true, tokens: true }); break; } catch (e) { ast = null; } }
  if (!ast) return null;
  let at = 0; const T = ast.tokens;
  return { tokens: T.map((t, i) => t.type + ' ' + (i && t.loc.start.line > T[i - 1].loc.end.line ? '\n' : '') + t.value), comments: ast.comments.map(c => { while (at < T.length && T[at].range[0] < c.range[0]) at++; return { at, text: c.value }; }) };
}
/** What the tools read out of a comment. MARK: a line that is an instruction to a tool, whatever changed in it. NAMES: things looked up by name
 *  (a § tag, a witness, a legacy Java line, a prompts/ file): the change counts when a name came, went or moved. The plain words of a comment (`about` searches them) are neither. */
const MARK = /\bPROVES:|@answers\b|\bKEEP:|\bLEGACY:|\bOURS:/;
function namesIn(text) {
  const own = (re, g) => [...text.matchAll(re)].map(m => m[g || 0]);
  return own(require(path.join(TOOL, 'devtools', 'vscode', 'code-facts', 'lib', 'tag_index.js')).TAG_RE).concat(require(path.join(TOOL, 'scripts', 'lib', 'ports.js')).inComment(text).map(h => h.cls + '.java:' + h.from + '-' + h.to),
    require(path.join(TOOL, 'witness_kit', 'proves.js')).namesIn(text).map(x => x.name), own(/\bprompts\/[\w.\/-]+?\.md\b/g));
}
/**
 * Does the change of one file touch nothing but comments and blank lines? Decided on the two parsed sources, never on the look of a line.
 * @returns {{only:boolean, read?:string}} read = why a comments-only change is still judged: what a tool reads in a comment that changed
 */
function commentsOnly(before, after) {
  const a = codeOf(before), b = codeOf(after); if (!a || !b) return { only: false };
  if (a.tokens.length !== b.tokens.length || a.tokens.some((t, i) => t !== b.tokens[i])) return { only: false };
  const left = (from, take) => { const n = new Map(); take.forEach(c => { const k = c.at + '|' + c.text; n.set(k, (n.get(k) || 0) + 1); }); return from.filter(c => { const k = c.at + '|' + c.text, m = n.get(k) || 0; if (m) n.set(k, m - 1); return !m; }); };
  const was = left(a.comments, b.comments), now = left(b.comments, a.comments), mark = was.concat(now).map(c => MARK.exec(c.text)).find(Boolean); if (mark) return { only: true, read: mark[0] };
  const names = cs => cs.flatMap(c => namesIn(c.text).map(n => c.at + '|' + n)).sort(), x = names(was), y = names(now), odd = x.find(n => !y.includes(n)) || y.find(n => !x.includes(n)) || (x.length !== y.length ? x.concat(y)[0] : null);
  return odd ? { only: true, read: odd.slice(odd.indexOf('|') + 1) } : { only: true };
}
/**
 * The functions a changed place belongs to: the innermost named function that holds it, and each one outside it for as long as no call to the inner one is known (its callers are unknown, so the
 * wrapper's are asked). On the first or last line of an inner function the code around it may be what changed, so the function around it is asked too.
 * @param {object[]} rs  the file's functions ({Name, Line, EndLine}) · ranges: changedLines' · called(f): does the call graph hold a call to f?
 * @returns {{own:object[], wrappers:object[]}} own: judged · wrappers: they hold a changed line too, and are left to their inner functions
 */
function innermost(rs, ranges, called) {
  const own = new Set(), size = f => f.EndLine - f.Line, hit = rs.filter(f => ranges.some(([a, b]) => a <= f.EndLine && f.Line <= b));
  const place = (a, b, between) => { const chain = hit.filter(f => f.Line <= a && b <= f.EndLine).sort((x, y) => size(x) - size(y) || y.Line - x.Line);
    for (const f of chain) { own.add(f); if (called(f) && (between || (f.Line < a && b < f.EndLine))) break; } };
  for (const r of ranges) if (r.gone) place(r[0], r[1], true); else for (let l = r[0]; l <= r[1]; l++) place(l, l);
  return { own: hit.filter(f => own.has(f)), wrappers: hit.filter(f => !own.has(f)) };
}
/**
 * The union of the `proved by` rows of every named function whose lines the working tree changed (§SOC S2: innermost() says which; a file whose change is comments and blank lines only is left out, by name).
 * o.lines: a Map as changedLines gives, judged as code changes in place of the tree's own diff (a witness asks "what if this line changed").
 * left: [{file, only, read}] the comments-only files, read = kept all the same because a tool reads that · dropped: the witnesses only a wrapper function leads to.
 * @returns {{ok:boolean, why?:string, functions:object[], rows:object[], stats:object, left:object[], wrappers:object[], dropped:object[]}}
 */
function changed(Q, o) {
  const root = o.root, base = o.base || 'origin/main', verdict = o.verdict || lastVerdict;
  let lines; try { lines = o.lines || changedLines(root, base); } catch (e) { return { ok: false, why: 'git diff against ' + base + ' failed: ' + String(e.stderr || e.message).trim().split('\n')[0] }; }
  // the dictionary must be of THIS tree: the same HEAD, and built after the last change of every changed file
  let head = '', made = '', gen = ''; try { head = cp.execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { /* no git */ }
  try { made = (new Q('CF_Meta', 'Name=?').setParameters('head').first() || {}).Value || ''; gen = (new Q('CF_Meta', 'Name=?').setParameters('generated').first() || {}).Value || ''; } catch (e) { /* not a dictionary */ }
  const newer = [...lines.keys()].filter(f => { try { return gen && fs.statSync(path.join(root, f)).mtimeMs > Date.parse(gen); } catch (e) { return false; } });
  if ((head && made && head !== made) || newer.length) return { ok: false, stale: true, why: 'stale, run dict: the dictionary was built at ' + (made || '?').slice(0, 9) + ' ' + gen + (newer.length ? '; changed after it: ' + newer.slice(0, 5).join(', ') + (newer.length > 5 ? ' …' : '') : '; this tree is at ' + head.slice(0, 9)) };
  const fns = [], wrappers = [], left = [], from = baseOf(root, base);
  const known = file => { try { return new Q('CF_Module', 'Name=?').setParameters(file).count() > 0; } catch (e) { return false; } };
  const called = file => f => { try { return new Q('CF_Call', 'TargetFile=? AND TargetFunction=? AND TargetLine=?').setParameters(file, f.Name, f.Line).count() > 0; } catch (e) { return false; } };   // a dictionary with no call table: every wrapper is asked, as before
  for (const [file, ranges] of lines) {
    if (!known(file)) continue;
    let was = null, now = null; if (!o.lines) try { was = cp.execFileSync('git', ['-C', root, 'show', from + ':' + file], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); now = fs.readFileSync(path.join(root, file), 'utf8'); } catch (e) { /* a new or a renamed file: judged */ }
    const c = was != null && now != null ? commentsOnly(was, now) : { only: false }; if (c.only) { left.push({ file, only: !c.read, read: c.read || '' }); if (!c.read) continue; }
    let rs = []; try { rs = new Q('CF_Function', 'CF_Module.Name=?').addJoinClause('JOIN CF_Module ON CF_Module.CF_Module_ID=CF_Function.CF_Module_ID').setParameters(file).setSelectColumns('Name', 'Line', 'EndLine').setOrderBy('CF_Function.Line').list(); } catch (e) { rs = []; }
    const k = innermost(rs, ranges, called(file)), say = f => ({ file, Name: f.Name, Line: f.Line, EndLine: f.EndLine }); fns.push(...k.own.map(say)); wrappers.push(...k.wrappers.map(say));
  }
  const by = new Map();
  for (const f of fns) {
    const r = impact(Q, { file: f.file, fn: f.Name, line: f.Line, all: o.all, verdict });
    if (!r.ok) continue;
    for (const p of r.rows.filter(x => x.Kind === 'proved by')) { const had = by.get(p.Name), because = f.file + ' ' + f.Name + ' → ' + p.File + ' (' + p.Why.split(' · ')[0] + ')';
      const to = { Target: p.File, TargetLine: p.File === f.file ? f.Line : 1 };   // R7: where the editor shows the verdict
      if (!had) by.set(p.Name, Object.assign({ Witness: p.Name, Strength: p.Certainty, Because: because, LastVerdict: p.LastVerdict, InFastTier: null, n: 1 }, to));
      else { if (p.Certainty === 'PROVES' && had.Strength !== 'PROVES') Object.assign(had, { Strength: 'PROVES', Because: because }, to); had.n++; } }
  }
  // nothing a wrapper leads to disappears unsaid: the witnesses today's functions no longer ask for, each with the wrapper it came from
  const dropped = new Map();
  for (const f of wrappers) { const r = impact(Q, { file: f.file, fn: f.Name, line: f.Line, all: o.all, verdict: () => '' }); if (r.ok) for (const p of r.rows) if (p.Kind === 'proved by' && !by.has(p.Name)) { const d = dropped.get(p.Name); if (!d) dropped.set(p.Name, { Witness: p.Name, Strength: p.Certainty, Wrapper: f.file + ' ' + f.Name }); else if (p.Certainty === 'PROVES') d.Strength = 'PROVES'; } }
  const gone = [...dropped.values()].sort((a, b) => (a.Strength === b.Strength ? (a.Witness < b.Witness ? -1 : 1) : a.Strength === 'PROVES' ? -1 : 1));
  const fast = new Map(); try { new Q('CF_Witness').setSelectColumns('Name', 'InFastTier').list().forEach(w => fast.set(w.Name, w.InFastTier)); } catch (e) { /* older dictionary */ }
  const rows = [...by.values()].map(w => ({ Witness: w.Witness, Strength: w.Strength, Because: w.Because + (w.n > 1 ? ' (+' + (w.n - 1) + ' more)' : ''), LastVerdict: w.LastVerdict, InFastTier: fast.get(w.Witness) || 'N', Target: w.Target, TargetLine: w.TargetLine }))
    .sort((a, b) => (a.Strength === b.Strength ? (a.Witness < b.Witness ? -1 : 1) : a.Strength === 'PROVES' ? -1 : 1));
  const stats = { functions: fns.length, witnesses: rows.length, proves: rows.filter(r => r.Strength === 'PROVES').length, names: rows.filter(r => r.Strength === 'NAMES').length, never_run: rows.filter(r => r.LastVerdict === 'no run recorded').length,
    comments_only: left.filter(x => x.only).length, wrappers: wrappers.length, dropped: gone.length, dropped_proves: gone.filter(d => d.Strength === 'PROVES').length };
  return { ok: true, functions: fns, rows, stats, base, left, wrappers, dropped: gone };
}
const changedLine = s => `§IMPACT_CHANGED functions=${s.functions} witnesses=${s.witnesses} proves=${s.proves} names=${s.names} never_run=${s.never_run} comments_only=${s.comments_only || 0} wrappers_left_out=${s.wrappers || 0} only_through_a_wrapper=${s.dropped || 0} verdict=LISTED`;
/** What was left out of a change's list, in words ('' = nothing): the comments-only files by name, the wrapper functions, and the witnesses only they lead to. */
function leftOut(r) {
  const l = [], some = (a, n) => a.slice(0, n).join(' · ') + (a.length > n ? ' · and ' + (a.length - n) + ' more (--json lists them)' : '');
  const only = r.left.filter(x => x.only), read = r.left.filter(x => !x.only), P = r.dropped.filter(d => d.Strength === 'PROVES'), N = r.dropped.length - P.length;
  if (only.length) l.push('left out, comments and blank lines only (the parsed code is the same): ' + only.map(x => x.file).join(' · '));
  if (read.length) l.push('comments only, and still judged (a tool reads what changed): ' + read.map(x => x.file + ' (' + x.read + ')').join(' · '));
  if (r.wrappers.length) l.push('left out, the function around the changed one: ' + some(r.wrappers.map(f => f.file + ' ' + f.Name), 6) + (r.dropped.length ? '; witnesses only it leads to: ' + (P.length ? 'PROVES ' + P.map(d => d.Witness).join(' · ') : '') + (P.length && N ? '; ' : '') + (N ? N + ' that only name a file' : '') : '; it leads to no further witness'));
  return l.length ? l.join('\n') + '\n' : '';
}

module.exports = { impact, changed, commentsOnly, innermost, leftOut, changedLines, changedLine, levelOne, levelTwo, callers, provedBy, functionsNamed, lastVerdict, COLS, MANY };
