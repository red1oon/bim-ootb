// ⚠ DO NOT REMOVE — WITNESS W-NL-MISS (prompts/NLP_GUIDED_CATEGORIES.md "Mobile test findings 2026-12-08", Spec M1 / M2 / M5 / M6 / M7, written BEFORE code). READ viewer/tests/witness_nl_miss.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: owner 2026-12-08 on a phone — "'I cannot hear anything/Still not clear' should right away give top 2 main phrase, and if still not clear offer another two. There is no escape to 'Menu' or
//   'Start again' … Change the '.. or type something' to '.. or touch screen'. It goes bit awry, too quick to repeat … The button to barge in and speak right away is not evident." A miss that offers nothing, offers the
//   same two again, has no escape, repeats its line on every noise burst, or a pill that never says it can be held, is the defect this must catch.
// SCOPE: the REAL viewer/find_talk.js facade + the REAL nl/voice.js over a page stub (features / clash rows declared HERE as independent truth). The ERP How To / NL tab path (no main phrases: letters kept) is W-VOICE-PKG P6.
// RUN: node viewer/tests/witness_nl_miss.js
//   X1 a miss with no question asked: "Sorry, I didn't catch that." then "Do you want to find something?" — the walk = the 2 first opening items + "Do you want to start again?" · X2 the next miss (walk ended, no word heard): the line
//   "Still not clear. Try a quieter place, or touch the screen." and the NEXT two (fly, measure) · X3 the silence line offers the same way · X4 "yes" on the escape -> "Menu." + "Do you want to find something?", depth 1 · X5 "yes" on a
//   main phrase runs it ("Take a fly tour.", the pill's own handler once) · X6 in a closed moment (walk there) a miss offers ONLY the way out "Go back to clash analysis?" · X7 a miss within 3 s of the last miss line is NOT spoken
//   (`miss quiet`) · X8 the offer wait grows with the misses (waitX 2, then 3) · X9 the pill hint: 'speaking' on before each line, off after · X10 the mic line "… You can touch the screen instead."
//   MUT (each must FAIL its check): noPairs -> X1 · noEscape -> X4 · noQuiet -> X7
// VERDICT: §W-NL-MISS checks=<n> fail=<n> red=<k>/3 missesJudged=<n> verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..'), V = require(path.join(ROOT, 'nl/voice.js'));
const FTsrc = fs.readFileSync(path.join(ROOT, 'viewer/find_talk.js'), 'utf8');
const loadFT = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: p => require(path.resolve(ROOT, 'viewer', p)), console, Math, String, Date, JSON, Object, Array, Number, RegExp, Promise, setTimeout, clearTimeout }); return m.exports; };
const LOG = path.join(__dirname, 'witness_nl_miss.log'), out = []; const S = m => { out.push(m); console.log(m); };
const sleep = ms => new Promise(r => setTimeout(r, ms)); let judged = 0;
const L = { miss1: "Sorry, I didn't catch that.", miss2: 'Still not clear. Try a quieter place, or touch the screen.', silence: "I didn't hear anything.", find: 'Do you want to find something?', walkQ: 'Do you want to walk the site?', fly: 'Do you want to take a fly tour?',
  start: 'Do you want to start again?', menu: 'Menu.', toClash: 'Go back to clash analysis?', flyIn: 'Take a fly tour.', mic: 'The microphone is not available. You can touch the screen instead.' };
const FEATURES = { find: ['Find / Navigate', 'safe'], walk: ['Walk', 'safe'], fly: ['Fly Tour', 'safe'], measure: ['Measure', 'safe'], clash: ['Clash Matrix', 'changes'], xray: ['X-Ray / Bbox', 'safe'], issues: ['Issues', 'changes'], share: ['Share', 'final'] };
const ROWS = [3, 4, 7];
function rig(FT, mut, o2) {
  o2 = o2 || {}; const logs = [], page = { runs: [], said: [], states: [], at: null, opens: 0, wtOn: false };
  const F = FT.facade({ mut, log: s => logs.push(s), terms: () => [{ t: 'clash', act: true, clash: true }, { t: 'how many doors', dq: 'count' }], run: async t => ({ verdict: 'OK', summary: '1 — ' + t, plan: null }), showMenu: () => {},
    menuFeature: id => { const f = FEATURES[id]; return f ? { ok: true, name: f[0], consequence: f[1] } : { ok: false, reason: 'not-registered' }; }, menuRail: () => [], menuRun: async id => { page.runs.push(id); return { ok: true }; },
    listOpen: async () => { page.opens++; page.at = ROWS[0]; return { ok: true, rows: ROWS.length, id: ROWS[0], text: 'Clash 1 of 3: wall and beam.' }; }, listRows: () => page.opens ? ROWS.slice() : [], listAt: () => page.at, listText: () => 'Clash 1 of 3: wall and beam.',
    listFrame: id => { page.at = id; return { id, text: 'x' }; }, rowsOnScreen: () => [], walkThere: async () => { page.wtOn = true; return { ok: true, steps: 3 }; }, walkThereOn: () => page.wtOn, glasses: () => false, keyOf: t => t });
  let eng = { prepare: async () => true, start: async () => {}, setPhrases: async () => {}, stop() {} };
  const v = V.create({ core: F, engine: eng, mut, say: async t => { page.said.push(t); }, onState: e => { if (e.kind === 'speaking') page.states.push('speaking:' + e.on); }, canSpeak: () => true, walkWhen: () => true, walkWait: o2.walkWait || 600000, ask: t => F.ask(t), log: s => logs.push(s),
    silenceMs: o2.silenceMs || 1e9, idleStopMs: 1e9, missQuietMs: o2.quiet != null ? o2.quiet : 0 });
  return { page, F, v, logs };
}
const fin = async (r, w) => { const x = await r.v.final(w); await sleep(5); return x; };
const offersLog = r => r.logs.filter(l => /§NL_VOICE miss offers /.test(l));
async function X1(FT, mut) { const r = rig(FT, mut); await r.v.start(); await fin(r, '[unk]'); const s = r.page.said.slice(), l = offersLog(r)[0] || ''; judged++; r.v.stop();
  return { ok: s[0] === L.miss1 && s[1] === L.find && /pair=\["menu find","menu walk"\]/.test(l) && /escape="offer start #\d+"/.test(l), s, l }; }
async function X2(FT, mut) { const r = rig(FT, mut, { walkWait: 5 }); await r.v.start(); await fin(r, '[unk]'); for (let i = 0; i < 100 && r.v.state().walking; i++) await sleep(10); const n = r.page.said.length; await fin(r, '[unk]'); const s = r.page.said.slice(n), l = offersLog(r)[1] || ''; judged++; r.v.stop();
  return { ok: s[0] === L.miss2 && s[1] === L.fly && /pair=\["menu fly","menu measure"\]/.test(l), s, l }; }
async function X3(FT, mut) { const r = rig(FT, mut, { silenceMs: 20 }); await r.v.start(); for (let i = 0; i < 100 && r.page.said.length < 2; i++) await sleep(10); const s = r.page.said.slice(0, 2); r.v.stop(); judged++; return { ok: s[0] === L.silence && s[1] === L.find, s }; }
async function X4(FT, mut) { const r = rig(FT, mut); await r.v.start(); await fin(r, '[unk]'); await fin(r, 'next'); await fin(r, 'next'); const at = r.page.said.slice(-1)[0], n = r.page.said.length; await fin(r, 'yes'); const s = r.page.said.slice(n), d = r.F.layers().length; r.v.stop();
  return { ok: at === L.start && s[0] === L.menu && s[1] === L.find && d === 1, at, s, d }; }
async function X5(FT, mut) { const r = rig(FT, mut, { walkWait: 5 }); await r.v.start(); await fin(r, '[unk]'); for (let i = 0; i < 100 && r.v.state().walking; i++) await sleep(10); await fin(r, '[unk]'); const n = r.page.said.length; await fin(r, 'yes'); const s = r.page.said.slice(n); r.v.stop();
  return { ok: s[0] === L.flyIn && r.page.runs.length === 1 && r.page.runs[0] === 'fly', s, runs: r.page.runs }; }
async function X6(FT, mut) { const r = rig(FT, mut); await r.v.start(); await fin(r, 'clash'); await fin(r, 'yes'); const n = r.page.said.length; await fin(r, '[unk]'); const s = r.page.said.slice(n), l = offersLog(r).slice(-1)[0] || ''; r.v.stop(); judged++;
  return { ok: s[0] === L.miss1 && s[1] === L.toClash && /pair=\[\]/.test(l), s, l }; }
async function X7(FT, mut) { const r = rig(FT, mut, { quiet: 3000 }); await r.v.start(); await fin(r, '[unk]'); const n = r.page.said.length; await fin(r, '[unk]'); const s = r.page.said.slice(n), q = r.logs.filter(l => /§NL_VOICE miss quiet/.test(l)).length; r.v.stop(); judged++;
  return { ok: s.length === 0 && q === 1, s, quiet: q }; }
async function X8(FT, mut) { const r = rig(FT, mut, { walkWait: 5 }); await r.v.start(); await fin(r, '[unk]'); for (let i = 0; i < 100 && r.v.state().walking; i++) await sleep(10); await fin(r, '[unk]'); const w = offersLog(r).map(l => +(/waitX=(\d+)/.exec(l) || [0, 0])[1]); r.v.stop();
  return { ok: w[0] === 2 && w[1] === 3, waitX: w }; }
async function X9(FT, mut) { const r = rig(FT, mut); await r.v.start(); await fin(r, '[unk]'); const st = r.page.states; r.v.stop(); return { ok: st.length >= 4 && st.every((x, i) => x === (i % 2 ? 'speaking:false' : 'speaking:true')), st: st.slice(0, 6) }; }
async function X10() { return { ok: V.LINES.mic === L.mic && V.LINES.miss2 === L.miss2, mic: V.LINES.mic }; }
(async () => {
  const FT = loadFT(FTsrc), res = {}, CASES = { X1, X2, X3, X4, X5, X6, X7, X8, X9, X10 };
  for (const k of Object.keys(CASES)) { const o = await CASES[k](FT, null); res[k] = o.ok; S((o.ok ? 'PASS ' : 'FAIL ') + k + ' ' + JSON.stringify(o).slice(0, 500)); }
  const MUTS = [['noPairs', 'X1', 'a miss offers no main phrases'], ['noEscape', 'X4', 'no escape after the main phrases'], ['noQuiet', 'X7', 'every miss line is spoken, however close']]; let red = 0;
  for (const [m, k, what] of MUTS) { const o = await CASES[k](FT, m), d = !o.ok; if (d) red++; S((d ? 'PASS' : 'NOT-DETECTED') + ' MUT ' + m + ' (' + what + '): ' + k + (d ? ' FAILS as it must — ' + JSON.stringify(o).slice(0, 200) : ' did not notice')); }
  const fail = Object.keys(res).filter(k => !res[k]).length, v = judged === 0 || red < MUTS.length ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS';
  S('§W-NL-MISS checks=' + Object.keys(res).length + ' fail=' + fail + ' red=' + red + '/' + MUTS.length + ' missesJudged=' + judged + ' verdict=' + v); fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exitCode = v === 'PASS' ? 0 : 1; setTimeout(() => process.exit(process.exitCode), 50);
})();
