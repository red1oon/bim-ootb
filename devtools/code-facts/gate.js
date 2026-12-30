// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md letter Y, Y1 (the change gate blocks on what it could not run) and Y3 (one runner).
//   Witness: devtools/code-facts/tests/witness_impact_gate.js (W-IMPACT-GATE). Read the log after every run: exit code is not evidence.
// ISSUE: `impact --changed --run` listed 45 witnesses of a change, ran 0 (none in the fast tier), said INCONCLUSIVE and gated nothing; the change merged and
//        broke a published guide whose witness was on that list. And a witness started by hand without the repo's module path was read as a broken module.
// WHAT:  tree(root, files)   -> a short hash of the changed app files as they stand on disk: a recorded run counts only for the tree it ran on.
//        gate(o)             -> for every PROVES witness of the change: PASS (a recorded PASS on this tree) · KNOWN-RED (a row of tests/known_red.json, listed
//                               every time) · NIGHTLY (a row of tests/nightly_heavy.json with no run on this tree: the night run judges it, on main; CI-NEXT item 1) ·
//                               MISSING (no record) · STALE (recorded on another tree) · NOT-PASS (its last line on this tree said something else). One row
//                               that is MISSING, STALE or NOT-PASS = verdict BLOCKED. It RUNS NOTHING: a browser witness is asked for, with the command.
//        run(o)              -> runs the named witnesses one at a time (any kind, a browser one too), with the repo's own module folders on NODE_PATH, and
//                               records each with the tree. A witness that dies on a missing module is NOT-STARTED, never a FAIL of the code under test.
//   The verdict of a run is the witness's own last § line (run_witnesses.js verdictOf); records are witness_kit/results.js's, the store every runner shares.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const TOOL = path.join(__dirname, '..', '..'), RES = require(path.join(TOOL, 'witness_kit', 'results.js')), RW = require(path.join(__dirname, 'run_witnesses.js'));
const KNOWN = 'tests/known_red.json', NIGHTLY = 'tests/nightly_heavy.json';

/** @param {string} root @param {string[]} files root-relative @returns {string} 12 hex digits; '' for no file */
function tree(root, files) {
  const fs_ = [...new Set(files)].sort(); if (!fs_.length) return '';
  const h = crypto.createHash('sha256'); for (const f of fs_) { let b = ''; try { b = crypto.createHash('sha1').update(fs.readFileSync(path.join(root, f))).digest('hex'); } catch (e) { b = 'gone'; } h.update(f + ':' + b + '\n'); }
  return h.digest('hex').slice(0, 12);
}
function knownRed(root) { try { const j = JSON.parse(fs.readFileSync(path.join(root, KNOWN), 'utf8')); return new Map((j.rows || []).map(r => [r.witness, r])); } catch (e) { return new Map(); } }
function nightly(root) { try { const j = JSON.parse(fs.readFileSync(path.join(root, NIGHTLY), 'utf8')); return new Set((j.witnesses || []).map(w => w.file)); } catch (e) { return new Set(); } }
/** Is base an ancestor of HEAD? A tree behind its base lists the base's own changes as its own (impact.js diffs the working tree against the base). */
function behind(root, base) { try { cp.execFileSync('git', ['-C', root, 'merge-base', '--is-ancestor', base, 'HEAD'], { stdio: 'ignore' }); return false; } catch (e) { return e.status === 1; } }

/**
 * @param {{root:string, rows:object[], functions:object[], base?:string, last?:Function}} o  rows / functions = impact.js changed()
 * @returns {{rows:object[], tree:string, stats:object}} rows: {Witness, State, Said, Command}
 */
function gate(o) {
  const files = [...new Set(o.functions.map(f => f.file))], t = tree(o.root, files), red = knownRed(o.root), night = nightly(o.root), last = o.last || RES.last, late = o.base ? behind(o.root, o.base) : false;
  const rows = o.rows.filter(r => r.Strength === 'PROVES').map(r => {
    const rec = last(r.Witness), k = red.get(r.Witness), cmd = 'node devtools/code-facts/code-facts.js run ' + r.Witness;
    if (k) return { Witness: r.Witness, State: 'KNOWN-RED', Said: 'since ' + (k.since || '?') + ': ' + (k.reason || 'no reason given'), Command: '' };
    if (night.has(r.Witness) && (!rec || rec.tree !== t)) return { Witness: r.Witness, State: 'NIGHTLY', Said: 'no run on this tree: the night run judges it on main', Command: '' };
    if (!rec) return { Witness: r.Witness, State: 'MISSING', Said: 'no run recorded', Command: cmd };
    if (rec.tree !== t) return { Witness: r.Witness, State: 'STALE', Said: 'its last run (' + String(rec.at).slice(0, 16) + ', ' + rec.verdict + ') was on ' + (rec.tree ? 'another state of the changed files' : 'no stated tree'), Command: cmd };
    if (rec.verdict !== 'PASS' || rec.from_exit) return { Witness: r.Witness, State: 'NOT-PASS', Said: rec.from_exit ? 'it printed no verdict line' : rec.verdict + ': ' + rec.line, Command: cmd };
    return { Witness: r.Witness, State: 'PASS', Said: String(rec.at).slice(0, 16) + ' ' + rec.line.slice(0, 120), Command: '' };
  });
  const n = s => rows.filter(r => r.State === s).length, bad = rows.length - n('PASS') - n('KNOWN-RED') - n('NIGHTLY');
  return { rows, tree: t, stats: { files: files.length, need: rows.length, pass: n('PASS'), known_red: n('KNOWN-RED'), nightly: n('NIGHTLY'), missing: n('MISSING'), stale: n('STALE'), not_pass: n('NOT-PASS'), behind: late, tree: t,
    verdict: late ? 'BLOCKED' : bad ? 'BLOCKED' : !rows.length ? 'NOT-JUDGED' : n('PASS') ? 'PASS' : 'NOT-JUDGED' } };
}
const line = s => '§IMPACT_GATE changed_files=' + s.files + ' need=' + s.need + ' pass=' + s.pass + ' known_red=' + s.known_red + ' nightly=' + s.nightly + ' missing=' + s.missing + ' stale=' + s.stale + ' not_pass=' + s.not_pass + (s.behind ? ' behind_base=Y (merge the base first)' : '') + ' tree=' + (s.tree || '-') + ' verdict=' + s.verdict;

const MISSING_MODULE = /Cannot find module '([^']+)'/;
function one(root, file, cwd, timeoutMs, onChild) {
  return new Promise(done => {
    const t0 = Date.now(), nice = process.platform !== 'win32', node = [path.join(root, file)];
    const env = Object.assign({}, process.env, { WITNESS_GATE: '1',   // a witness that can judge this checkout in place of the live site does so (witness_proposer_guide.js)
      NODE_PATH: [path.join(root, 'tests', 'node_modules'), path.join(root, 'node_modules'), process.env.NODE_PATH || ''].filter(Boolean).join(path.delimiter) });
    const ch = cp.spawn(nice ? 'nice' : process.execPath, nice ? ['-n', '19', process.execPath].concat(node) : node, { cwd: path.join(root, cwd), env, stdio: ['ignore', 'pipe', 'pipe'], detached: nice }); if (onChild) onChild(ch);
    let out = '', timedOut = false; ch.stdout.on('data', d => { out += d; }); ch.stderr.on('data', d => { out += d; });
    const timer = setTimeout(() => { timedOut = true; try { if (nice) process.kill(-ch.pid, 'SIGKILL'); else ch.kill('SIGKILL'); } catch (e) { /* it has ended */ } }, timeoutMs);
    ch.on('error', e => { clearTimeout(timer); done({ out: String(e.message), exit: null, seconds: 0, timedOut: false }); });
    ch.on('close', code => { clearTimeout(timer); done({ out, exit: code, seconds: (Date.now() - t0) / 1000, timedOut }); });
  });
}
/**
 * @param {{root:string, witnesses:string[], tree:string, cwd?:string, timeoutMs?:number, onStart?:Function, onChild?:Function}} o  witnesses root-relative
 * @returns {Promise<object[]>} {Witness, Verdict, Said, Exit, Seconds, Log}
 */
async function run(o) {
  const T = RW.tier(o.root), out = [], dir = path.join(RES.DIR(), 'logs'); fs.mkdirSync(dir, { recursive: true });
  for (const w of o.witnesses) {
    const rel = path.relative(o.root, path.resolve(o.root, w)).split(path.sep).join('/');
    if (!fs.existsSync(path.join(o.root, rel))) { out.push({ Witness: rel, Verdict: 'NOT-STARTED', Said: 'the file is not on disk', Exit: null, Seconds: 0, Log: '' }); continue; }
    if (o.onStart) o.onStart(rel, out.length + 1, o.witnesses.length);
    const t = T.by.get(rel), cwd = o.cwd != null ? o.cwd : t && t.cwd != null ? t.cwd : path.dirname(rel), x = await one(o.root, rel, cwd, o.timeoutMs || 30 * 60 * 1000, o.onChild); let v = RW.verdictOf(x.out, x.exit, x.timedOut);
    const mm = MISSING_MODULE.exec(x.out); if (mm && v.Verdict === 'NO-VERDICT') v = { Verdict: 'NOT-STARTED', Said: 'it could not load the module ' + mm[1] + ': the code under test was not asked' };
    const log = path.join(dir, rel.replace(/[\/\\]/g, '__') + '.log'); fs.writeFileSync(log, x.out);
    RES.record(o.root, rel, { out: x.out, exit: x.exit, seconds: x.seconds, cwd, tree: o.tree || '', verdict: v.Verdict, line: v.Said });
    out.push({ Witness: rel, Verdict: v.Verdict, Said: v.Said, Exit: x.exit, Seconds: Math.round(x.seconds * 10) / 10, Log: log });
  }
  return out;
}
const ranLine = r => '§WITNESS_RAN file=' + r.Witness + ' seconds=' + r.Seconds + ' exit=' + r.Exit + ' log=' + (r.Log || '-') + ' verdict=' + r.Verdict;

module.exports = { tree, gate, line, run, ranLine, knownRed, nightly, KNOWN, NIGHTLY };
