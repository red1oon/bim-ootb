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
  const root = o.root, doc = load(o.file), cache = new Map(), rows = [];
  for (const r of doc.ratchets || []) {
    const b = baselineOf(root, r), row = { Name: r.name, Baseline: b.value, Now: null, Verdict: '', What: r.what, How: r.how, Where: b.where, Seconds: 0 };
    if (/^manual:/.test(r.how || '')) { row.Verdict = 'NOT MEASURED'; rows.push(row); continue; }
    let out = cache.get(r.how);
    if (!out) { const t0 = Date.now(), p = cp.spawnSync('sh', ['-c', r.how], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, env: Object.assign({}, process.env, o.env || {}) });
      out = { text: String(p.stdout || '') + '\n' + String(p.stderr || ''), status: p.status, seconds: Math.round((Date.now() - t0) / 100) / 10 }; cache.set(r.how, out); row.Seconds = out.seconds; }
    const re = new RegExp(r.read, 'gm'), nums = []; let m; while ((m = re.exec(out.text))) { if (m[1] != null && /^-?\d+(\.\d+)?$/.test(m[1])) nums.push(+m[1]); if (m[0] === '') re.lastIndex++; }
    if (!nums.length || (!r.sum && nums.length > 1 && new Set(nums).size > 1)) { row.Verdict = 'FAIL'; row.Why = !nums.length ? 'the command printed no number for ' + r.read + ' (exit ' + out.status + ')' : 'the command printed ' + nums.length + ' different numbers (set "sum": true, or a narrower read)'; rows.push(row); continue; }
    row.Now = r.sum ? nums.reduce((a, x) => a + x, 0) : nums[nums.length - 1];
    row.Verdict = b.value == null ? 'NO BASELINE' : judge(r, +b.value, row.Now);
    rows.push(row);
  }
  const n = v => rows.filter(x => x.Verdict === v).length;
  const stats = { ratchets: rows.length, measured: rows.filter(x => x.Now != null).length, not_measured: n('NOT MEASURED'), same: n('SAME'), better: n('BETTER'), worse: n('WORSE'), failed: n('FAIL'), no_baseline: n('NO BASELINE') };
  return { rows, stats, doc };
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

module.exports = { run, write, judge, load, serialize, baselineOf, line, FILE };
