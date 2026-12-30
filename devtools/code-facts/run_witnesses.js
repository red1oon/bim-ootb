// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md letter R, R7 (run the witnesses of my change). Issue: bim-ootb #4319.
//   Witness: devtools/code-facts/tests/witness_run_witnesses.js (W-RUN-WITNESSES). Read the log after every run: exit code is not evidence.
// ISSUE: `impact --changed` listed 96 witnesses for two changed lines, 90 of them never run: a list that long is not an instruction, and nothing ran them.
// WHAT:  rank(rows)  -> the rows of impact.js changed() RANKED and CUT: 1 a PROVES row · 2 a NAMES row whose last recorded verdict is PASS (printed by the witness,
//                       not taken from an exit code) · 3 a NAMES row of the fast tier · the rest is the tail, counted ("and N more that only name the file").
//        run(rows)   -> runs, one at a time under `nice`, ONLY those listed in tests/ci_fast_tier.json (node only, under its limit_s); every other row comes back
//                       LISTED with why it was not run. A witness that starts a browser or writes to a database is not in that file: this is what keeps it out.
//        The verdict is the last `§` line that states one (witness_kit/results.js); no such line = NO-VERDICT, whatever the exit code; a PASS line with a
//        failing exit is FAIL. Each run is recorded in ~/.cache/bim_witness/ by the same results.js the other runners use.
//        proofOf(Q, file) -> what the editor's lens above a file's first function says.
//   ONE lib: the terminal verb (`code-facts impact --changed --run`) and the add-on's command both end here. It gates nothing.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const TOOL = path.join(__dirname, '..', '..'), RES = require(path.join(TOOL, 'witness_kit', 'results.js'));
const TIER = 'tests/ci_fast_tier.json', BROWSER = /playwright|chromium|puppeteer|launchBrowser|find_browser|e2e_harness/;   // the words scripts/gen_ci_tier.js keeps a witness out by; here they only NAME the reason

function tier(root) { let j; try { j = JSON.parse(fs.readFileSync(path.join(root, TIER), 'utf8')); } catch (e) { return { limit: 0, by: new Map(), exclude: new Map() }; } return { limit: j.limit_s, by: new Map((j.witnesses || []).map(w => [w.file, w])), exclude: new Map((j.exclude || []).map(w => [w.file, w.reason])) }; }
/** Why a witness is not run here, or '' when it may be. */
function whyNot(root, file, T) {
  const w = T.by.get(file); if (w) return w.seconds <= T.limit ? '' : 'over the limit (' + w.seconds + ' s, limit ' + T.limit + ' s)';
  if (T.exclude.has(file)) return 'left out of the fast tier: ' + String(T.exclude.get(file)).slice(0, 120);
  let src = ''; try { src = fs.readFileSync(path.join(root, file), 'utf8'); } catch (e) { return 'the file is not on disk'; }
  return BROWSER.test(src) ? 'starts a browser' : 'not in ' + TIER + ' (never measured there: it may need a database, a building or more than ' + T.limit + ' s)';
}
/** The rows ranked and cut. -> { shown: [row + Rank, NotRun], tail: [rows] } */
function rank(root, rows, last) {
  const T = tier(root), said = last || (f => { const r = RES.last(f); return r && !r.from_exit ? r.verdict : null; });
  const all = rows.map(r => { const NotRun = whyNot(root, r.Witness, T); return Object.assign({}, r, { Rank: r.Strength === 'PROVES' ? 1 : said(r.Witness) === 'PASS' ? 2 : !NotRun ? 3 : 4, NotRun }); })
    .sort((a, b) => a.Rank - b.Rank || (a.Witness < b.Witness ? -1 : 1));
  return { shown: all.filter(r => r.Rank < 4), tail: all.filter(r => r.Rank === 4) };
}
/** The verdict of one finished run, from its § line. */
function verdictOf(out, exit, timedOut) {
  if (timedOut) return { Verdict: 'TIMEOUT', Said: 'stopped by the time limit' };
  const marked = String(out).split('\n').filter(l => l.includes('§')).join('\n'), v = RES.verdictOf(marked, exit);
  if (v.from_exit) return { Verdict: 'NO-VERDICT', Said: 'it printed no verdict line (exit ' + exit + ')' };
  if (v.verdict === 'PASS' && exit !== 0) return { Verdict: 'FAIL', Said: 'its line says PASS and it ended with exit ' + exit + ': ' + v.line };
  return { Verdict: v.verdict, Said: v.line };
}
function one(root, w, timeoutMs) {
  return new Promise(done => {
    const t0 = Date.now(), node = [path.join(root, w.file)], nice = process.platform !== 'win32';
    const ch = cp.spawn(nice ? 'nice' : process.execPath, nice ? ['-n', '19', process.execPath].concat(node) : node, { cwd: path.join(root, w.cwd || ''), stdio: ['ignore', 'pipe', 'pipe'], detached: nice });
    let out = '', timedOut = false; ch.stdout.on('data', d => { out += d; }); ch.stderr.on('data', d => { out += d; });
    const timer = setTimeout(() => { timedOut = true; try { if (nice) process.kill(-ch.pid, 'SIGKILL'); else ch.kill('SIGKILL'); } catch (e) { /* it has ended */ } }, timeoutMs);
    ch.on('error', e => { clearTimeout(timer); done({ out: String(e.message), exit: null, seconds: 0, timedOut: false }); });
    ch.on('close', code => { clearTimeout(timer); done({ out, exit: code, seconds: (Date.now() - t0) / 1000, timedOut }); });
  });
}
/**
 * @param {{root:string, rows:object[], all?:boolean, onStart?:Function, timeoutMs?:number}} o  rows = impact.js changed().rows; all: the tail is listed too
 * @returns {Promise<{ran:object[], listed:object[], tail:object[], stats:object}>} ran rows carry Verdict, Said, Exit, Seconds
 */
async function run(o) {
  const T = tier(o.root), k = rank(o.root, o.rows), ran = [], listed = k.shown.filter(r => r.NotRun).concat(o.all ? k.tail : []), todo = k.shown.filter(r => !r.NotRun);
  for (const r of todo) {
    if (o.onStart) o.onStart(r, ran.length + 1, todo.length);
    const w = T.by.get(r.Witness), x = await one(o.root, w, o.timeoutMs || 1000 * 6 * T.limit), v = verdictOf(x.out, x.exit, x.timedOut);   // six times the limit: a loaded machine is not a red
    RES.record(o.root, r.Witness, { out: x.out, exit: x.exit, seconds: x.seconds, cwd: w.cwd || '' });
    ran.push(Object.assign({}, r, v, { Exit: x.exit, Seconds: Math.round(x.seconds * 10) / 10 }));
  }
  const n = v => ran.filter(r => r.Verdict === v).length, pass = n('PASS'), failed = n('FAIL') + n('TIMEOUT') + n('HARNESS-FAIL');
  return { ran, listed, tail: k.tail, stats: { witnesses: o.rows.length, ran: ran.length, pass, fail: failed, no_verdict: n('NO-VERDICT'), inconclusive: ran.length - pass - failed - n('NO-VERDICT'), listed: k.shown.length - todo.length, more: k.tail.length,
    verdict: failed ? 'FAIL' : ran.length && pass === ran.length ? 'PASS' : 'INCONCLUSIVE' } };
}
const line = s => '§WITNESS_RUN witnesses=' + s.witnesses + ' ran=' + s.ran + ' pass=' + s.pass + ' fail=' + s.fail + ' inconclusive=' + s.inconclusive + ' no_verdict_line=' + s.no_verdict + ' listed_not_run=' + s.listed + ' more_that_only_name_the_file=' + s.more + ' verdict=' + s.verdict;
const say = r => r.Verdict.padEnd(12) + ' ' + r.Witness + ' (' + r.Strength + ' ' + r.Target + ', ' + r.Seconds + ' s) ' + r.Said;
const tailLine = n => n ? 'and ' + n + ' more that only name the file (--all prints them)' : '';

/** One file's proof, for the lens: { proves, names, last: the day of the newest recorded PASS among its PROVES witnesses, or '' }. */
function proofOf(Q, file, lastRun) {
  const rs = new Q('CF_WitnessProof', 'File=?').setParameters(file).setSelectColumns('WitnessFile', 'Strength').list(), get = lastRun || RES.last, proves = [...new Set(rs.filter(r => r.Strength === 'PROVES').map(r => r.WitnessFile))];
  const days = proves.map(get).filter(r => r && r.verdict === 'PASS' && !r.from_exit).map(r => String(r.at).slice(0, 10)).sort();
  return { proves: proves.length, names: new Set(rs.filter(r => r.Strength !== 'PROVES').map(r => r.WitnessFile)).size, last: days.pop() || '' };
}
const lensTitle = p => 'this file is proved by ' + p.proves + ' · ' + (p.last ? 'last PASS ' + p.last : 'no PASS recorded here');

module.exports = { rank, run, whyNot, verdictOf, proofOf, lensTitle, line, say, tailLine, tier, TIER };
