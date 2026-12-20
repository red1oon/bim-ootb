// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md H4 (`code-facts drill`: the tool sets the exercise). Witness:
//   devtools/code-facts/tests/witness_drill.js (W-DRILL). Read the log after every run: exit code is not evidence.
// ISSUE: a page of fixed exercises is learned by heart in a week. The Code Dictionary can set a new one every day, with no AI.
// WHAT:  pick({ Q, seed, app }) -> { file, fn, line, touches, seed, candidates } | { why }: ONE function of the dictionary, the same one for the same seed.
//   The rule (RULE below): 2 to 8 touch rows (CF_Touch), at least one a write (Mode 'W'), in a function (not top-level code), not in a file of the
//   protected film / camera family, no touch named only at run time (`${}`), and its name used once in its file (@touches asks by name). answer({ Q, file, fn, line }) -> the rows of the saved questions @touches, @outline (counted) and @callers
//   (the rows that land in THIS file), asked through the same Query. Reads only; nothing is written to the tree. ONE lib: the verb `drill` calls it.
'use strict';
const path = require('path');
const FILM = /(^|\/)(fx_[^/]*|effects[^/]*|cinema_path_editor[^/]*|maxq_[^/]*|cinema_maxq[^/]*)$/;   // the protected lane (CODE_ARCHITECTURE_DESIGN.md RULES)
const RULE = { min: 2, max: 8, writes: 1, named: true };   // named: no touch row whose name is built at run time (`${}`): a learner could not answer it
/** A seed from the day (YYYYMMDD, local time): one drill a day when no seed is given. */
function daySeed(d) { d = d || new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
/** mulberry32: a small fixed generator, so a seed names the same pick on every machine. */
function rand(seed) { let a = (Number(seed) >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** The functions the rule admits, in a fixed order (file, line, name). rule = RULE unless a witness passes another (its red control). */
function candidates(Q, app, rule) {
  rule = rule || RULE;
  const by = new Map();
  for (const r of new Q('CF_Touch', "FunctionName <> '(top level)'" + (app ? ' AND App=?' : '')).setParameters(...(app ? [app] : [])).setSelectColumns('File', 'FunctionName', 'FunctionLine', 'Mode', 'Name').list()) {
    if (FILM.test(r.File)) continue;
    const k = r.File + '\u0000' + r.FunctionLine + '\u0000' + r.FunctionName, c = by.get(k) || { file: r.File, fn: r.FunctionName, line: r.FunctionLine, touches: 0, writes: 0, runtime: 0 };
    c.touches++; if (r.Mode === 'W') c.writes++; if (/\$\{/.test(String(r.Name))) c.runtime++; by.set(k, c);
  }
  const lines = new Map(); for (const c of by.values()) { const k = c.file + '\u0000' + c.fn; lines.set(k, (lines.get(k) || 0) + 1); }   // two functions of one name in a file: @touches (by name) would mix them, so neither is picked
  return [...by.values()].filter(c => lines.get(c.file + '\u0000' + c.fn) === 1 && c.touches >= rule.min && c.touches <= rule.max && c.writes >= rule.writes && !(rule.named !== false && c.runtime))
    .sort((a, b) => a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line || (a.fn < b.fn ? -1 : a.fn > b.fn ? 1 : 0));
}
function pick(o) {
  const seed = o.seed == null ? daySeed() : Number(o.seed), list = candidates(o.Q, o.app, o.rule);
  if (!Number.isFinite(seed)) return { why: 'the seed must be a number' };
  if (!list.length) return { why: 'no function of the dictionary' + (o.app ? ' in ' + o.app : '') + ' fits the rule (2 to 8 touch rows, one a write): build it, or try another --app' };
  const c = list[Math.floor(rand(seed)() * list.length)];
  return Object.assign({ seed, candidates: list.length }, c);
}
const QUESTIONS = ['Which tables does it write?', 'Which tables does it read?', 'Which shared-object fields does it set?', 'How many steps has it (the outline)?', 'Who calls it?'];
function answer(o) {
  const Q = o.Q, S = require(path.join(__dirname, 'saved.js')), saved = n => S.list().find(q => q.name === n);
  const ask = (n, args) => S.run(S.expand(saved(n), args), Q);
  const touches = ask('touches', [o.file, o.fn]);
  const steps = new Q('CF_Step', 'File=? AND FunctionName=? AND FunctionLine=?').setParameters(o.file, o.fn, o.line).count();
  const callers = ask('callers', [o.fn]).filter(r => r.TargetFile === o.file && (o.line == null || r.TargetLine === o.line));
  return { touches, steps, callers };
}
module.exports = { pick, answer, candidates, daySeed, rand, RULE, FILM, QUESTIONS };
