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
/** Run every ratchet. A `how` shared by several ratchets runs once. -> { rows:[{Name, Baseline, Now, Verdict, What, How, Where, Seconds}], stats } */
function run(o) {
  const root = o.root, doc = load(o.file), cache = new Map(), rows = [], dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'cfratchet-run-'));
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
  if (W === 'parse_errors') for (const l of text.split('\n')) { const m = /^§CODE_DICT_PARSE_ERROR (\S+): (.*)/.exec(l); if (m && lines.has(m[1])) rows.push({ File: m[1], Line: null, Function: '', What: 'does not parse: ' + m[2] }); }
  if (W === 'undeclared') for (const l of text.split('\n')) { const m = /UNDECLARED writer: (\S+) writes (\S+)/.exec(l); if (m) rows.push({ File: m[1], Line: null, Function: '', What: 'writes ' + m[2] + ', not on its line in questions.json' }); }
  if (W === 'phantom' || W === 'untied') { let idx = null; try { idx = require(path.join(__dirname, '..', 'vscode', 'code-facts', 'lib', 'app_surface_index.js')).parseSurface(fs.readFileSync(path.join(dir, 'APP_SURFACE.md'), 'utf8')); } catch (e) { /* no index */ }
    if (idx) for (const f of idx.fields.values()) { const at = W === 'untied' ? f.untied : f.phantom ? f.firstRead : null; if (at && onChanged(at.file, at.line)) rows.push({ File: at.file, Line: at.line, Function: '', What: (W === 'untied' ? 'a use of the shared object the index cannot tie: ' : 'read, set nowhere: ') + f.name }); } }
  if (['dynamic', 'handles', 'ambiguous', 'outline'].includes(W)) {
    let db = null; try { db = SQL ? new SQL.Database(fs.readFileSync(path.join(dir, 'code_facts.db'))) : null; } catch (e) { db = null; }
    const all = (q, p) => { const x = db.exec(q, p || [])[0]; return x ? x.values.map(v => Object.fromEntries(x.columns.map((c, i) => [c, v[i]]))) : []; };
    if (!db) rows.push({ File: '', Line: null, Function: '', What: 'the dictionary of this run could not be read: the new rows cannot be named' });
    else {
      if (W === 'dynamic') all("SELECT File, Line, FunctionName, SqlText FROM CF_TableAccess WHERE Certainty='DYNAMIC' ORDER BY File, Line").filter(x => onChanged(x.File, x.Line)).forEach(x => rows.push({ File: x.File, Line: x.Line, Function: x.FunctionName, What: 'a table name built at run time: ' + String(x.SqlText).slice(0, 80) }));
      if (W === 'handles') { const by = new Map(); all("SELECT DbHandle, File, Line, FunctionName FROM CF_TableAccess WHERE DbHandle <> '' ORDER BY File, Line").forEach(x => { (by.get(x.DbHandle) || by.set(x.DbHandle, []).get(x.DbHandle)).push(x); });
        for (const [h, xs] of by) if (xs.every(x => onChanged(x.File, x.Line))) rows.push({ File: xs[0].File, Line: xs[0].Line, Function: xs[0].FunctionName, What: 'a new database handle name: ' + h }); }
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

// ── SUSTAIN numbers nothing else prints (SCALE_SUSTAIN_RATCHETS.md §ASSESSMENT group 3; owner 2026-12-20): small, static, read from the tree and git ──
const APP_JS = f => /^(viewer|modeller|erp|common)\//.test(f) && /\.m?js$/.test(f) && !/(?:^|\/)(?:tests|lib|node_modules|locales|sqljs|vendor)\//.test(f) && !/\.min\.js$/.test(f);   // the dictionary's own rule (gen_code_dict listFiles)
const tracked = root => cp.execFileSync('git', ['-C', root, 'ls-files'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter(Boolean);
const MEASURES = {
  /** libraries vendored in more than one version: the copies of one vendored file name whose own header names different versions (bytes when the header names none) */
  vendored_versions(root) {
    const by = new Map(); for (const f of tracked(root)) { if (!/\.(?:m?js|wasm)$/.test(f) || !(/(?:^|\/)(?:lib|vendor|sqljs)\//.test(f) || /\.min\.js$/.test(f))) continue; (by.get(path.basename(f)) || by.set(path.basename(f), []).get(path.basename(f))).push(f); }
    const out = [];
    for (const [name, files] of by) { if (files.length < 2) continue;
      const ver = files.map(f => { let h = ''; try { const b = fs.readFileSync(path.join(root, f)); h = /\.wasm$/.test(f) ? '' : b.slice(0, 4000).toString('utf8'); const m = /REVISION\s*=\s*['"](\d+)['"]/.exec(h) || /^\s*\/\*[!*]?\s*[\w.@\/-]+\s+v(\d+\.\d+\.\d+)\b/.exec(h) || /@version\s+v?(\d+\.\d+(?:\.\d+)?)/.exec(h); return m ? 'v' + m[1] + ' sha:' + require('crypto').createHash('sha1').update(b).digest('hex').slice(0, 8) : 'sha:' + require('crypto').createHash('sha1').update(b).digest('hex').slice(0, 8); } catch (e) { return '?'; } });
      if (new Set(ver).size > 1) out.push({ what: name + ': ' + files.map((f, i) => f + ' ' + ver[i]).join(' · ') }); }
    return { value: out.length, rows: out };
  },
  /** app files over 2,000 lines (the task's step 2A names no number: 2,000 is this lane's choice, said in the line) */
  files_over_2000(root) { const out = []; for (const f of tracked(root).filter(APP_JS)) { let n = 0; try { n = fs.readFileSync(path.join(root, f), 'utf8').split('\n').length; } catch (e) { continue; } if (n > 2000) out.push({ what: f + ' ' + n + ' lines', n }); }
    out.sort((a, b) => b.n - a.n); return { value: out.length, rows: out }; },
  /** app file pairs changed together in more than half of either file's commits over 90 days (files with at least 3 commits in the window) */
  cochanged_pairs(root) {
    const log = cp.execFileSync('git', ['-C', root, 'log', '--since=90.days', '--name-only', '--format=@@%H', '--no-merges'], { encoding: 'utf8', maxBuffer: 1 << 28 });
    const APP = f => APP_JS(f) && !/\/sw\.js$/.test(f);   // sw.js is the cache list every deploy bumps (the conflict magnet), not a design coupling
    const commits = log.split('@@').map(c => c.split('\n').slice(1).filter(APP)).filter(c => c.length > 1 && c.length <= 50);   // a commit of more than 50 app files is a sweep, not a change of a pair
    const n = new Map(), co = new Map(); for (const c of commits) { const u = [...new Set(c)].sort(); u.forEach(f => n.set(f, (n.get(f) || 0) + 1)); for (let i = 0; i < u.length; i++) for (let j = i + 1; j < u.length; j++) { const k = u[i] + '|' + u[j]; co.set(k, (co.get(k) || 0) + 1); } }
    for (const c of log.split('@@').map(c => c.split('\n').slice(1).filter(APP))) if (c.length === 1) n.set(c[0], (n.get(c[0]) || 0) + 1);
    const out = []; for (const [k, c] of co) { const [a, b] = k.split('|'), na = n.get(a), nb = n.get(b); if (na < 3 || nb < 3) continue; if (c > na / 2 || c > nb / 2) out.push({ what: a + ' + ' + b + ': together ' + c + ' times (' + a.split('/').pop() + ' ' + na + ', ' + b.split('/').pop() + ' ' + nb + ' commits)', c }); }
    out.sort((x, y) => y.c - x.c); return { value: out.length, rows: out };
  },
};
const gateLine = s => '§RATCHET_GATE' + line(s).slice('§RATCHET'.length);
module.exports = { MEASURES, run, gate, write, accept, whereOf, judge, load, serialize, baselineOf, line, gateLine, FILE };

// node devtools/code-facts/ratchet.js --measure <name> [--root DIR]: one SUSTAIN number, its rows (the first 5) and its § line (a ratchet's `how`)
if (require.main === module) {
  const a = process.argv, i = a.indexOf('--measure'), ri = a.indexOf('--root'), root = ri > 0 ? path.resolve(a[ri + 1]) : path.join(__dirname, '..', '..'), m = i > 0 ? MEASURES[a[i + 1]] : null;
  if (!m) { process.stderr.write('usage: node devtools/code-facts/ratchet.js --measure ' + Object.keys(MEASURES).join('|') + '\n'); process.exit(1); }
  const r = m(root); r.rows.slice(0, 5).forEach(x => console.log('  ' + x.what)); console.log('§RATCHET_MEASURE name=' + a[i + 1] + ' value=' + r.value + ' rows=' + r.rows.length);
}
