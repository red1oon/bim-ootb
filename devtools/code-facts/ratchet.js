// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md C1 (`code-facts ratchet` + ONE baseline file); sources: prompts/SCALE_SUSTAIN_RATCHETS.md
//   §ASSESSMENT 2026-12-19 and CODE_ARCHITECTURE_DESIGN.md §F.3 (DECIDED F-2). Witness: devtools/code-facts/tests/witness_ratchet.js (W-RATCHET).
//   Read the log after every run: exit code is not evidence.
// ISSUE: numbers the repo's own tools print (phantom fields, parse errors, undeclared writers, boot bytes, witnesses with a PROVES: line …) can get worse
//   unseen: nothing compares them with what they were. This keeps ONE baseline file (ratchets.json beside this file) and compares.
// WHAT:  each ratchet = { name, what, how (a command of THIS repo that prints the number), read (the regular expression that takes the number from its
//   output; "sum": true adds every match), value | baseline ("<file>#<key>": the value lives in that file, e.g. scripts/boot_weight_baseline.json, so there is
//   ONE baseline), direction ("down" = may only fall, "up" = may only rise), tolerance (a count, or "1%"), measured_at }. A `how` that starts "manual:"
//   needs a browser or GPU run: it is reported NOT MEASURED, never guessed. A command that prints no number is FAIL, not 0.
//   --write moves a BETTER value into the baseline (never a worse one). Static measurement only; nothing here reaches a browser.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const FILE = path.join(__dirname, 'ratchets.json');

function load(file) { return JSON.parse(fs.readFileSync(file || FILE, 'utf8')); }
/** Where a ratchet's baseline value lives: its own `value`, or the key of another file ("scripts/boot_weight_baseline.json#eager_bytes"). */
function baselineOf(root, r) {
  if (!r.baseline) return { value: r.value, where: 'ratchets.json' };
  const [f, k] = String(r.baseline).split('#'); let j = {}; try { j = JSON.parse(fs.readFileSync(path.join(root, f), 'utf8')); } catch (e) { return { value: null, where: f, error: e.message }; }
  return { value: j[k] == null ? null : j[k], where: f + '#' + k };
}
/** The tolerance as an absolute amount at this baseline. */
const tolOf = (r, base) => { const t = r.tolerance == null ? 0 : r.tolerance; return typeof t === 'string' && /%$/.test(t) ? Math.abs(base) * parseFloat(t) / 100 : +t || 0; };
/** SAME / BETTER / WORSE for a value now against its baseline. */
function judge(r, base, now) {
  const tol = tolOf(r, base), up = r.direction === 'up';
  if (up ? now < base - tol : now > base + tol) return 'WORSE';
  if (up ? now > base + tol || (tol === 0 && now > base) : now < base - tol || (tol === 0 && now < base)) return 'BETTER';
  return 'SAME';
}
/** Run every ratchet. A `how` shared by several ratchets runs once; o.outs: a Map how -> { text, status, seconds } of commands whose output the caller already holds (review.js). -> { rows:[{Name, Baseline, Now, Verdict, What, How, Where, Seconds}], stats } */
function run(o) {
  const root = o.root, doc = load(o.file), cache = new Map(o.outs || []), rows = [], dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'cfratchet-run-'));
  const env = Object.assign({}, process.env, o.env || {}, { RATCHET_DIR: dir });   // C2: ONE private folder per run: one dictionary build, one surface index, shared by the ratchets that read them
  try { const res = runIn(o, root, doc, cache, rows, dir, env); res.dir = dir; res.outs = cache; return res; } finally { if (!o.keepDir) try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { /* temp */ } }
}
function runIn(o, root, doc, cache, rows, dir, env) {
  for (const r of (doc.ratchets || []).filter(x => (!o.gate || x.gate) && (!o.only || x.name === o.only))) {
    const b = baselineOf(root, r), row = { Name: r.name, Baseline: b.value, Now: null, Verdict: '', What: r.what, How: r.how, Where: b.where, Seconds: 0 };
    if (/^manual:/.test(r.how || '')) { row.Verdict = 'NOT MEASURED'; rows.push(row); continue; }
    let out = cache.get(r.how);
    if (!out) { const t0 = Date.now(), p = cp.spawnSync('sh', ['-c', r.how], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, env });
      out = { text: String(p.stdout || '') + '\n' + String(p.stderr || ''), status: p.status, seconds: Math.round((Date.now() - t0) / 100) / 10 }; cache.set(r.how, out); row.Seconds = out.seconds; }
    const re = new RegExp(r.read, 'gm'), nums = []; let m; while ((m = re.exec(out.text))) { if (m[1] != null && /^-?\d+(\.\d+)?$/.test(m[1])) nums.push(+m[1]); if (m[0] === '') re.lastIndex++; }
    // a command that says it measured nothing (`NOT MEASURED: <why>`, e.g. code-facts scale on a machine with no saved bake log) is NOT MEASURED, never a 0 and never a FAIL
    const nm = !nums.length && /^NOT MEASURED: (.*)$/m.exec(out.text); if (nm) { row.Verdict = 'NOT MEASURED'; row.Why = nm[1]; rows.push(row); continue; }
    if (!nums.length || (!r.sum && nums.length > 1 && new Set(nums).size > 1)) { row.Verdict = 'FAIL'; row.Why = !nums.length ? 'the command printed no number for ' + r.read + ' (exit ' + out.status + ')' : 'the command printed ' + nums.length + ' different numbers (set "sum": true, or a narrower read)'; rows.push(row); continue; }
    if (r.ratio) { const m2 = [...out.text.matchAll(new RegExp(r.read, 'gm'))].pop(); nums.splice(0, nums.length, m2 && +m2[1] ? Math.round(10000 * +m2[2] / +m2[1]) / 100 : NaN); if (!isFinite(nums[0])) { row.Verdict = 'FAIL'; row.Why = 'the ratio needs two numbers'; rows.push(row); continue; } }   // a share in percent: 100 * group 2 / group 1
    row.Now = r.sum ? nums.reduce((a, x) => a + x, 0) : nums[nums.length - 1];
    row.Verdict = b.value == null ? 'NO BASELINE' : judge(r, +b.value, row.Now);
    rows.push(row);
  }
  const n = v => rows.filter(x => x.Verdict === v).length;
  const stats = { ratchets: rows.length, measured: rows.filter(x => x.Now != null).length, not_measured: n('NOT MEASURED'), same: n('SAME'), better: n('BETTER'), worse: n('WORSE'), failed: n('FAIL'), no_baseline: n('NO BASELINE') };
  return { rows, stats, doc };
}
/**
 * C2 WHERE: for a WORSE gated ratchet, the rows that are new against the base: the dictionary rows (or index rows) on lines the tree changed
 * (git diff <base>, the same reader as `impact --changed`). -> [{File, Line, Function, What}]
 */
function whereOf(o, r, dir, out, SQL) {
  const base = o.base || 'origin/main'; let lines = new Map(); try { lines = require(path.join(__dirname, 'impact.js')).changedLines(o.root, base); } catch (e) { return [{ File: '', Line: null, Function: '', What: 'git diff against ' + base + ' failed: the new rows cannot be named' }]; }
  const onChanged = (f, l) => (lines.get(f) || []).some(([a, b]) => a <= l && l <= b), text = out ? out.text : '';
  const W = r.where, rows = [];
  if (W === 'verdicts') for (const l of text.split('\n')) { const m = /^§WITNESS_NO_VERDICT (\S+)/.exec(l); if (m && lines.has(m[1])) rows.push({ File: m[1], Line: null, Function: '', What: 'prints no verdict line: end with `§<NAME> pass= fail= verdict=PASS|FAIL|INCONCLUSIVE` (or use witness_kit/contract.js)' }); }
  if (W === 'parse_errors') for (const l of text.split('\n')) { const m = /^§CODE_DICT_PARSE_ERROR (\S+): (.*)/.exec(l); if (m && lines.has(m[1])) rows.push({ File: m[1], Line: null, Function: '', What: 'does not parse: ' + m[2] }); }
  if (W === 'undeclared') for (const l of text.split('\n')) { const m = /UNDECLARED writer: (\S+) writes (\S+)/.exec(l); if (m) rows.push({ File: m[1], Line: null, Function: '', What: 'writes ' + m[2] + ', not on its line in questions.json' }); }
  if (W === 'phantom' || W === 'untied') { let idx = null; try { idx = require(path.join(__dirname, '..', 'vscode', 'code-facts', 'lib', 'app_surface_index.js')).parseSurface(fs.readFileSync(path.join(dir, 'APP_SURFACE.md'), 'utf8')); } catch (e) { /* no index */ }
    if (idx) for (const f of idx.fields.values()) { const at = W === 'untied' ? f.untied : f.phantom ? f.firstRead : null; if (at && onChanged(at.file, at.line)) rows.push({ File: at.file, Line: at.line, Function: '', What: (W === 'untied' ? 'a use of the shared object the index cannot tie: ' : 'read, set nowhere: ') + f.name }); } }
  if (['cross_app', 'dynamic', 'handles', 'hand_row_saves', 'ambiguous', 'outline', 'engine_literals', 'engine_uncited'].includes(W)) {
    let db = null; try { db = SQL ? new SQL.Database(fs.readFileSync(path.join(dir, 'code_facts.db'))) : null; } catch (e) { db = null; }
    const all = (q, p) => { const x = db.exec(q, p || [])[0]; return x ? x.values.map(v => Object.fromEntries(x.columns.map((c, i) => [c, v[i]]))) : []; };
    if (!db) rows.push({ File: '', Line: null, Function: '', What: 'the dictionary of this run could not be read: the new rows cannot be named' });
    else {
      if (W === 'cross_app') all('SELECT File, Line, Name, App, TakesFrom, TakenBy FROM CF_CrossApp ORDER BY File, Line').filter(x => onChanged(x.File, x.Line)).forEach(x => rows.push({ File: x.File, Line: x.Line, Function: '', What: x.App + '/ takes ' + x.Name + ' from ' + x.TakesFrom + '/ (' + x.TakenBy + '): common/ is the home of what two apps use' }));
      if (W === 'dynamic') all("SELECT File, Line, FunctionName, SqlText FROM CF_TableAccess WHERE Certainty='DYNAMIC' ORDER BY File, Line").filter(x => onChanged(x.File, x.Line)).forEach(x => rows.push({ File: x.File, Line: x.Line, Function: x.FunctionName, What: 'a table name built at run time: ' + String(x.SqlText).slice(0, 80) }));
      if (W === 'handles') { const by = new Map(); all("SELECT DbHandle, File, Line, FunctionName FROM CF_TableAccess WHERE DbHandle <> '' ORDER BY File, Line").forEach(x => { (by.get(x.DbHandle) || by.set(x.DbHandle, []).get(x.DbHandle)).push(x); });
        for (const [h, xs] of by) if (xs.every(x => onChanged(x.File, x.Line))) rows.push({ File: xs[0].File, Line: xs[0].Line, Function: xs[0].FunctionName, What: 'a new database handle name: ' + h }); }
      if (W === 'hand_row_saves') { const gen = require(path.join(__dirname, '..', '..', 'scripts', 'gen_code_dict.js')); all("SELECT a.File, a.Line, a.FunctionName, a.DbHandle, a.SqlText, m.LoadedBy FROM CF_TableAccess a LEFT JOIN CF_Module m ON m.CF_Module_ID = a.CF_Module_ID WHERE a.Mode='W' ORDER BY a.File, a.Line").filter(x => gen.isHandRowSave({ file: x.File, mode: 'W', handle: x.DbHandle || '', sql: x.SqlText, loadedBy: x.LoadedBy }) && onChanged(x.File, x.Line)).forEach(x => rows.push({ File: x.File, Line: x.Line, Function: x.FunctionName, What: 'a hand-written row save (use DictSave, or accept): ' + String(x.SqlText).slice(0, 80) })); }
      if (W === 'engine_literals' || W === 'engine_uncited') all("SELECT File, Line, TableName, Shape, Class FROM CF_EngineLiteral ORDER BY File, Line").filter(x => onChanged(x.File, x.Line) && (W === 'engine_literals' || x.Class === 'uncited')).forEach(x => rows.push({ File: x.File, Line: x.Line, Function: '', What: 'the window engine names table ' + x.TableName + ' (' + x.Shape + ', ' + x.Class + '): a per-table rule belongs in the model, a row or a registered hook (§AD-ALIGN)' }));
      if (W === 'ambiguous') all("SELECT File, Line, FunctionName, Callee FROM CF_Call WHERE Certainty='AMBIGUOUS' ORDER BY File, Line").filter(x => onChanged(x.File, x.Line)).forEach(x => rows.push({ File: x.File, Line: x.Line, Function: x.FunctionName, What: 'a call that lands on more than one function: ' + x.Callee }));
      if (W === 'outline') all('SELECT m.Name AS File, f.Name, f.Line FROM CF_Function f JOIN CF_Module m ON m.CF_Module_ID = f.CF_Module_ID WHERE NOT EXISTS (SELECT 1 FROM CF_Step s WHERE s.File = m.Name AND s.FunctionName = f.Name AND s.FunctionLine = f.Line)').filter(x => onChanged(x.File, x.Line)).forEach(x => rows.push({ File: x.File, Line: x.Line, Function: x.Name, What: 'a function with no outline' }));
      db.close();
    }
  }
  return rows;
}
/** C2 the gate: only the `gate: true` ratchets, ONE private dictionary build, and for each WORSE the rows that are new against the base. */
async function gate(o) {
  const res = run(Object.assign({}, o, { gate: true, keepDir: true }));
  try {
    if (o.writeDict && res.rows.some(x => x.Verdict === 'WORSE')) await o.writeDict(path.join(res.dir, 'code_facts.db'));   // the caller's own dictionary of this tree (review.js), when its text came in o.outs
    if (res.rows.some(x => x.Verdict === 'WORSE')) { const SQL = await require(require(path.join(__dirname, '..', '..', 'witness_kit', 'paths.js')).nodeModule('sql.js'))();
      for (const row of res.rows) if (row.Verdict === 'WORSE') { const r = res.doc.ratchets.find(x => x.name === row.Name); row.Where = whereOf(o, r, res.dir, res.outs.get(r.how), SQL); } }
    return res;
  } finally { try { fs.rmSync(res.dir, { recursive: true, force: true }); } catch (e) { /* temp */ } }
}
/** C2 --accept <name> --why "<reason>": the baseline takes today's value AND keeps the reason and the commit on that line (a reviewed line of the PR's diff). */
function accept(o, res, name, why) {
  if (!why || !String(why).trim()) return { ok: false, why: 'an acceptance needs its reason: --why "<what changed and why the tools may read less>"' };
  const row = res.rows.find(x => x.Name === name); if (!row || row.Now == null) return { ok: false, why: 'no measured ratchet named ' + name };
  const file = o.file || FILE, doc = load(file), r = doc.ratchets.find(x => x.name === name); let head = ''; try { head = cp.execFileSync('git', ['-C', o.root, 'rev-parse', '--short=9', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { /* no git */ }
  if (r.baseline) { const [f, k] = String(r.baseline).split('#'), p = path.join(o.root, f), j = JSON.parse(fs.readFileSync(p, 'utf8')); j[k] = row.Now; fs.writeFileSync(p, JSON.stringify(j, null, 2) + '\n'); } else r.value = row.Now;
  r.why = String(why).trim(); r.accepted_at = head; r.measured_at = head; fs.writeFileSync(file, serialize(doc));
  return { ok: true, name, value: row.Now };
}
/** --write: a BETTER value goes into its baseline (ratchets.json, or the file it points at), with the commit it was measured on. Never a worse one. */
function write(o, res) {
  const file = o.file || FILE, doc = load(file); let head = ''; try { head = cp.execFileSync('git', ['-C', o.root, 'rev-parse', '--short=9', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { /* no git */ }
  const moved = [];
  for (const row of res.rows) {
    if (row.Verdict !== 'BETTER' && row.Verdict !== 'NO BASELINE') continue;
    const r = doc.ratchets.find(x => x.name === row.Name); if (!r) continue;
    if (r.baseline) { const [f, k] = String(r.baseline).split('#'), p = path.join(o.root, f), j = JSON.parse(fs.readFileSync(p, 'utf8')); j[k] = row.Now; if ('measured' in j) j.measured = new Date().toISOString().slice(0, 10); fs.writeFileSync(p, JSON.stringify(j, null, 2) + '\n'); }
    else r.value = row.Now;
    r.measured_at = head; moved.push(row.Name);
  }
  if (moved.length) fs.writeFileSync(file, serialize(doc));
  return moved;
}
/** One ratchet per line, so a diff of the baseline is one line per number. */
function serialize(doc) { return '{\n "note": ' + JSON.stringify(doc.note || '') + ',\n "ratchets": [\n' + (doc.ratchets || []).map(r => '  ' + JSON.stringify(r)).join(',\n') + '\n ]\n}\n'; }
const line = s => `§RATCHET ratchets=${s.ratchets} measured=${s.measured} not_measured=${s.not_measured} same=${s.same} better=${s.better} worse=${s.worse} failed=${s.failed} no_baseline=${s.no_baseline} verdict=${s.worse || s.failed ? 'FAIL' : !s.measured || s.no_baseline ? 'INCONCLUSIVE' : 'PASS'}`;   // a number with no baseline judged nothing

// The SUSTAIN numbers live in devtools/code-facts/sustain.js (JASAD J1, one implementation; `code-facts sustain <name> --value` is their `how`).
/** J3 the scorecard: ONE row per line of the baseline file. Kind: Scalable = how large a model / page the code carries (scale_*, f2_*, boot weight);
 *  Sustainable = how well the code can be kept up and read (the rest: read coverage, writers, witnesses, sustain_*). A number never measured is
 *  shown NOT MEASURED, never 0. -> [{ Metric, Kind, Baseline, AtCommit, How, Gated, Now, Verdict }] */
function scorecard(res, doc) {
  const by = new Map(res.rows.map(x => [x.Name, x]));
  return doc.ratchets.map(r => { const x = by.get(r.name) || {}, b = x.Baseline != null ? x.Baseline : r.value;
    return { Metric: r.name, Kind: /^(scale_|f2_|viewer_boot_)/.test(r.name) ? 'Scalable' : 'Sustainable', Baseline: b == null ? 'none yet' : b, AtCommit: r.measured_at || '-',
      How: r.how, Gated: r.gate ? 'yes' : 'no', Now: x.Now == null ? 'NOT MEASURED' : x.Now, Verdict: x.Verdict || '-', Why: x.Why || '' }; });
}
const mdCell = v => String(v).replace(/\|/g, '\\|').replace(/\n/g, ' ');
function scorecardMd(rows, head, date) {
  return '**Scorecard** (`code-facts ratchet --scorecard --md`, ' + date + ', commit `' + String(head).slice(0, 9) + '`): ' + rows.length + ' numbers, ' +
    rows.filter(r => r.Gated === 'yes').length + ' gated in CI, ' + rows.filter(r => r.Now === 'NOT MEASURED').length + ' not measured.\n\n' +
    '| Metric | Scalable or Sustainable | Baseline | At commit | How it is measured | Gated in CI | Now | Verdict |\n|---|---|---|---|---|---|---|---|\n' +
    rows.map(r => '| `' + r.Metric + '` | ' + r.Kind + ' | ' + mdCell(r.Baseline) + ' | ' + mdCell(r.AtCommit) + ' | `' + mdCell(r.How) + '` | ' + r.Gated + ' | ' + mdCell(r.Now) + ' | ' + mdCell(r.Verdict + (r.Why ? ': ' + r.Why : '')) + ' |').join('\n') + '\n';
}
const gateLine = s => '§RATCHET_GATE' + line(s).slice('§RATCHET'.length);
module.exports = { scorecard, scorecardMd, run, gate, write, accept, whereOf, judge, load, serialize, baselineOf, line, gateLine, FILE };
