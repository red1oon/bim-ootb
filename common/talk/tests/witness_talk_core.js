// ⚠ DO NOT REMOVE — WITNESS W-TALK-CORE (prompts/NLP_GUIDED_CATEGORIES.md §G18 (9)(b) BUILD SPEC). READ common/talk/tests/witness_talk_core.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: "moving the keyword words, the twice-close and the spoken choices line out of nl/nl_core.js and erp/howto_talk.js into ONE module changed NO behaviour"
//   — each shared function == the code it replaced (frozen below from origin/main 1b1d0d1c-era nl/nl_core.js ask() / sayOf() and ESC) on the same inputs.
// RUN: node common/talk/tests/witness_talk_core.js   (node, no browser, no DB)
//   K1 keywordOf == the four old regexes on 24 inputs · K2 closer == the old twice-close on 6 timed sequences (+ the closeOnFirst mutant hook) · K3 choicesLine == the old NL mk loop on 8 lists
//   K4 nl_core.js's ESC (loaded from the file) == the old 8-word list, same order · K5 erp/howto_talk.js's KEYS == talk_core's KEYS (one list, not a copy)
//   RED CONTROLS (source mutants of talk_core.js; each must make its check FAIL, else INCONCLUSIVE): MUT1 a closer that never disarms → K2 · MUT2 a choices line without "or another one on the screen" → K3
// VERDICT: §W-TALK-CORE checks=<n> fail=<f> red=<k>/4 (N2 followOf, D-A) verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../../..'), SRC = fs.readFileSync(path.join(ROOT, 'common/talk/talk_core.js'), 'utf8');
const LOG = path.join(__dirname, 'witness_talk_core.log'), out = []; const L = m => { out.push(m); console.log(m); };
const load = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, console, Math, String, Date }); return m.exports; };
// ── the OLD code (frozen) ──
const OLD_ESC = ['start over', 'what can I say', 'help me', 'type it', 'Menu', 'reset', 'shutdown', 'close all'];
const oldKw = q => { q = String(q == null ? '' : q).trim(); return /^(shutdown|shut down|close all)$/i.test(q) ? 'close' : /^menu$/i.test(q) ? 'menu' : /^(start over|reset)$/i.test(q) ? 'reset' : /^what can i say$/i.test(q) ? 'what' : null; };
function oldCloser(now, mut) { let armed = 0; return { step(closeWord) {   // nl_core.js ask(), before the move: S.closeArmed
  if (!closeWord && armed) { armed = 0; return 'disarmed'; }
  if (closeWord) { if (mut !== 'closeOnFirst' && !(armed && now() - armed <= 20000)) { armed = now(); return 'armed'; } armed = 0; return 'go'; }
  return null; } }; }
function oldLine(choices) { var k = Math.min(3, choices.length), mk = function (j) { var more = choices.length - j; return 'Say ' + choices.slice(0, j).join(' or ') + (more > 0 ? ', or another one on the screen' : '') + '.'; }; while (k > 1 && mk(k).split(/\s+/).length > 20) k--; return mk(k); }
// ── inputs ──
const KW_IN = ['shutdown', 'Shutdown', ' shut down ', 'SHUT DOWN', 'shut  down', 'close all', 'Close All', 'close', 'menu', 'Menu', 'MENU', 'menus', 'the menu', 'start over', 'Start Over', 'reset', 'reset it', 'restart', 'what can I say', 'What can i say', 'what can i say?', '', null, 'how many doors'];
const SEQ = [   // [isCloseWord, clock ms]
  { n: 'twice fast', s: [[1, 0], [1, 5000]] }, { n: 'twice slow', s: [[1, 0], [1, 25000], [1, 26000]] }, { n: 'other word between', s: [[1, 0], [0, 1000], [1, 2000], [1, 3000]] },
  { n: 'other words only', s: [[0, 0], [0, 10]] }, { n: 'go then again', s: [[1, 0], [1, 10], [1, 20], [1, 30]] }, { n: 'edge 20 s', s: [[1, 0], [1, 20000], [1, 40001]] }];
const LISTS = [[], ['open Sales Order'], ['how many walls', 'show slabs'], ['a', 'b', 'c'], ['a', 'b', 'c', 'd', 'e'],
  ['Create Sales Orders from Expense please now', 'Generate Purchase Orders from Sales Orders today', 'Business Partner Group'], ['one two three four five six seven eight nine ten', 'x'], ['New?', 'More?', 'Run Create Sales Orders from Expense?', 'y']];
function judge(T) {
  const r = {};
  { const d = KW_IN.filter(q => T.keywordOf(q) !== oldKw(q)); r.K1 = { ok: !d.length, m: `keywordOf == the old regexes on ${KW_IN.length} inputs${d.length ? ' — differs on ' + JSON.stringify(d) : ''}` }; }
  { const d = [];
    [undefined, 'closeOnFirst'].forEach(mut => SEQ.forEach(q => { let t = 0; const nw = () => t, a = T.closer({ now: nw, mut }), b = oldCloser(nw, mut), ga = [], gb = []; q.s.forEach(([c, at]) => { t = 1e6 + at; ga.push(a.step(!!c)); gb.push(b.step(!!c)); }); if (JSON.stringify(ga) !== JSON.stringify(gb)) d.push(`${q.n}${mut ? ' (' + mut + ')' : ''}: ${JSON.stringify(ga)} vs ${JSON.stringify(gb)}`); }));
    r.K2 = { ok: !d.length, m: `closer == the old twice-close on ${SEQ.length} sequences × 2 (plain + closeOnFirst)${d.length ? ' — ' + d.slice(0, 2).join('; ') : ''}` }; }
  { const d = LISTS.filter(l => T.choicesLine(l) !== oldLine(l)); r.K3 = { ok: !d.length, m: `choicesLine == the old line on ${LISTS.length} lists (e.g. ${JSON.stringify(T.choicesLine(LISTS[4]))})${d.length ? ' — differs on ' + JSON.stringify(d[0]) : ''}` }; }
  return r;
}
let pass = 0, fail = 0; const ok = (id, c, m) => { if (c) pass++; else fail++; L((c ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
const T = load(SRC), R = judge(T);
['K1', 'K2', 'K3'].forEach(k => ok(k, R[k].ok, R[k].m));
{ const coreSrc = fs.readFileSync(path.join(ROOT, 'nl/nl_core.js'), 'utf8'), m = { exports: {} };
  vm.runInNewContext(coreSrc, { module: m, exports: m.exports, TalkCore: T, console, setTimeout, clearTimeout, Promise, Map, Set, JSON, Math, Object, Array, String, Number, RegExp, Error, Date });
  ok('K4', JSON.stringify(m.exports.ESC) === JSON.stringify(OLD_ESC), `nl_core.js ESC ${JSON.stringify(m.exports.ESC)} == the old list, same order`); }
{ const HT = require(path.join(ROOT, 'erp/howto_talk.js')), Tq = require(path.join(ROOT, 'common/talk/talk_core.js'));
  ok('K5', HT.KEYS === Tq.KEYS, `erp/howto_talk.js KEYS is talk_core.js KEYS (the same array, not a copy): ${JSON.stringify(HT.KEYS)}`); }
// N1 (§G18 (9)(c) follow-up 2 rule 2): the spoken-number parse. ISSUE: "number <digits>" must become exactly `#<digits>`; near-misses must be null (a wrong parse opens a wrong record). A NEW function: the K1-K5 frozen expectations are unchanged.
const NUM_IN = [['number nine nine zero zero zero one', '#990001'], ['Number 990001', '#990001'], ['number 99 0001', '#990001'], ['number 9 9 zero zero zero one', '#990001'], ['  NUMBER  two  oh  five ', '#205'], ['number oh one', '#01'], ['number seven', '#7'],
  ['number', null], ['numbers 5', null], ['a number nine', null], ['number nine point five', null], ['number one hundred', null], ['number nine apples', null], ['number #5', null], ['number -5', null], ['number 5.5', null], ['nine nine', null], ['', null], [null, null], ['number 123456789012345', '#123456789012345'], ['number 1234567890123456', null]];
function judgeN(T) { const d = NUM_IN.filter(([i, w]) => T.numberTerm(i) !== w).map(([i, w]) => JSON.stringify(i) + ' -> ' + JSON.stringify(T.numberTerm(i)) + ' want ' + JSON.stringify(w)); return { ok: !d.length, m: `numberTerm on ${NUM_IN.length} inputs (${NUM_IN.filter(x => x[1]).length} numbers, ${NUM_IN.filter(x => !x[1]).length} near-misses)${d.length ? ' — ' + d.slice(0, 3).join('; ') : ''}` }; }
{ const r = judgeN(T), g = T.NUMBER_GRAMMAR; ok('N1', r.ok && g.indexOf('number') >= 0 && ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'].every(w => g.indexOf(w) >= 0), r.m + ` · grammar ${JSON.stringify(g)}`); }
// N2 (D-A, prompts/NLP_GUIDED_CATEGORIES.md "D-A"): followOf(plan) = the question a follow-up plan follows, in the DECODER'S own words (its desc carries ' (follow-up of: <desc>)'); null for a first question. ISSUE: the reply must state the follow-up, with no new wording.
const FO_IN = [[{ desc: 'count door level 2 (follow-up of: count door)' }, 'count door'], [{ desc: 'count door level 3 (follow-up of: count door level 2)  (read "dors" as "doors") \u00b7 in Level 1' }, 'count door level 2'], [{ desc: 'count door' }, null], [{ desc: '' }, null], [{}, null], [null, null]];
function judgeF(T) { const d = FO_IN.filter(([p, w]) => T.followOf(p) !== w).map(([p, w]) => JSON.stringify(p) + ' -> ' + JSON.stringify(T.followOf(p)) + ' want ' + JSON.stringify(w)); return { ok: !d.length, m: `followOf on ${FO_IN.length} plans${d.length ? ' — ' + d.join('; ') : ' (a follow-up names what it follows; a first question and a missing plan give null)'}` }; }
{ const r = judgeF(T); ok('N2', r.ok, r.m); }
let red = 0; const redOk = (id, failed, m) => { if (failed) red++; L((failed ? 'PASS ' : 'FAIL ') + id + ' ' + m + (failed ? ' (FAILS as it must)' : ' (did NOT fail)')); };
{ const mu = SRC.replace("if (!isClose) { if (armed) { armed = 0; return 'disarmed'; } return null; }", "if (!isClose) { return null; }"); const r = judge(load(mu)).K2; redOk('MUT1', mu !== SRC && !r.ok, 'a closer that never disarms → K2: ' + r.m); }
{ const mu = SRC.replace("', or another one on the screen'", "''"); const r = judge(load(mu)).K3; redOk('MUT2', mu !== SRC && !r.ok, 'a choices line without the "another one" ending → K3: ' + r.m); }
{ const mu = SRC.replace("else if (Object.prototype.hasOwnProperty.call(DIGIT_WORDS, t)) d += DIGIT_WORDS[t]; else return null;", "else d += DIGIT_WORDS[t] || '';"); const r = judgeN(load(mu)); redOk('MUT3', mu !== SRC && !r.ok, 'a parse that skips any word after "number" → N1: ' + r.m); }
{ const mu = SRC.replace("/\\(follow-up of: ([^)]+)\\)/", "/\\(follow of: ([^)]+)\\)/"); const r = judgeF(load(mu)); redOk('MUT4', mu !== SRC && !r.ok, 'a followOf that reads the wrong words → N2: ' + r.m.slice(0, 90)); }
const verdict = fail ? 'FAIL' : red < 4 ? 'INCONCLUSIVE' : 'PASS';
L(`§W-TALK-CORE checks=${pass + fail} fail=${fail} red=${red}/4 verdict=${verdict}`);
fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(fail ? 1 : 0);
