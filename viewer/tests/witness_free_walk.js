// ⚠ DO NOT REMOVE — WITNESS W-FREE-WALK (prompts/NLP_GUIDED_CATEGORIES.md "FREE WALK moment — SPEC", 2026-12-12, written BEFORE code).
//   READ viewer/tests/witness_free_walk.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: owner 2026-12-12 — "during Walk, it still talks as if you are on Menu, when it should only accept Go, Move,
//   within Walk commands or layers". In walk mode with no route, Talk's recogniser held the Menu / Find words and no spoken word moved the walker.
// SCOPE: the REAL viewer/find_talk.js facade + the REAL nl/voice.js over a page stub that only COUNTS what the page is told (steps, glide, turns).
// RUN: node viewer/tests/witness_free_walk.js
//   F1 walk mode on (phone: no turn) → the recogniser's moment list = move / go / stop, + any-time words only; no Menu / Find term ("clash", "share")
//   F2 desktop walk (walkCanTurn) → + left / right
//   F3 "move" → exactly one step, no glide
//   F4 "go" → gliding; "stop" → glide stopped; walkingNow = 'walking' while gliding (no silence line)
//   F5 walk mode off → the moment is gone (momentNow null) and "go" is not a walk action
//   F6 "left" on a phone (no walkCanTurn) is not heard as a walk word (no turn)
//   MUT (each must FAIL its check): freeWalkIgnored -> F1 · goIsStep -> F4 · turnOnPhone -> F6
// VERDICT: §W-FREE-WALK checks=<n> fail=<n> red=<k>/<m> verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const V = require(path.join(ROOT, 'nl/voice.js'));
const FTsrc = fs.readFileSync(path.join(ROOT, 'viewer/find_talk.js'), 'utf8');
const loadFT = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: p => require(path.resolve(ROOT, 'viewer', p)), console, Math, String, Date, JSON, Object, Array, Number, RegExp, Promise, setTimeout, clearTimeout }); return m.exports; };
const LOG = path.join(__dirname, 'witness_free_walk.log'), out = []; const S = m => { out.push(m); console.log(m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function rig(FT, mut, o2) {
  o2 = o2 || {}; const logs = [];
  const page = { walk: true, canTurn: !!o2.canTurn, steps: 0, glide: false, glides: 0, turns: [], said: [] };
  const F = FT.facade({ mut, log: s => logs.push(s),
    terms: () => [{ t: 'clash', act: true, clash: true }, { t: 'share', act: true, share: true }],
    run: async t => ({ verdict: 'OK', summary: '1 — ' + t, plan: null }), showMenu: () => {},
    menuFeature: () => ({ ok: false, reason: 'not-registered' }), menuRail: () => [], menuRun: async () => ({ ok: true }),
    listOpen: async () => ({ ok: false }), listRows: () => [], listAt: () => null, listText: () => '', listFrame: () => null, rowsOnScreen: () => [],
    walkThere: async () => ({ ok: false }), walkThereOn: () => false, glasses: () => false, walkStep: async () => ({ steps: 0 }),
    walkModeOn: () => page.walk, walkCanTurn: () => page.walk && page.canTurn,
    walkFree: (k, d) => { if (!page.walk) return false; if (k === 'step') { page.glide = false; page.steps++; } else if (k === 'glide') { page.glide = true; page.glides++; } else if (k === 'turn') { page.glide = false; page.turns.push(d); } return true; },
    walkFreeStop: () => { page.glide = false; }, walkGliding: () => page.glide,
    runCategory: async () => ({ text: '', cost: '', title: '' }), share: async () => ({ ok: true, text: 'x' }), sayLater: () => true, close: () => {}, keyOf: t => t });
  let phr = []; const eng = { prepare: async () => true, start: async o => { phr = o.phrases; }, setPhrases: async p => { phr = p; }, stop() {} };
  const v = V.create({ core: F, engine: eng, mut, missQuietMs: 0, say: async t => { page.said.push(t); }, canSpeak: () => true, walkWhen: () => false, walkWait: 600000, ask: t => F.ask(t), log: s => logs.push(s), silenceMs: 1e9, idleStopMs: 1e9 });
  return { page, F, v, logs, phrases: () => phr.slice() };
}
const fin = async (r, w) => { const x = await r.v.final(w); await sleep(5); return x; };
const MENU_WORDS = ['clash', 'share', 'next', 'yes', 'no'];

async function checks(FT, mut) {
  const res = {};
  { const r = rig(FT, mut); await r.v.start(); await sleep(5); const mn = r.F.momentNow ? r.F.momentNow() : null, ph = r.phrases().map(x => x.toLowerCase());
    const okList = Array.isArray(mn) && ['move', 'go', 'stop'].every(w => mn.indexOf(w) >= 0) && mn.indexOf('left') < 0;
    const noMenu = MENU_WORDS.every(w => ph.indexOf(w) < 0) && ['move', 'go', 'stop'].every(w => ph.indexOf(w) >= 0);
    res.F1 = { ok: okList && noMenu, msg: 'phone walk: moment=' + JSON.stringify(mn) + ' recogniser=' + JSON.stringify(ph) }; }
  { const r = rig(FT, mut, { canTurn: true }); await r.v.start(); await sleep(5); const mn = r.F.momentNow ? r.F.momentNow() : null;
    res.F2 = { ok: Array.isArray(mn) && mn.indexOf('left') >= 0 && mn.indexOf('right') >= 0, msg: 'desktop walk: moment=' + JSON.stringify(mn) }; }
  { const r = rig(FT, mut); await r.v.start(); await fin(r, 'move'); res.F3 = { ok: r.page.steps === 1 && !r.page.glide && r.page.glides === 0, msg: '"move": steps=' + r.page.steps + ' glide=' + r.page.glide }; }
  { const r = rig(FT, mut); await r.v.start(); await fin(r, 'go'); const g1 = r.page.glide, wk = r.F.walkingNow ? r.F.walkingNow() : null; await fin(r, 'stop');
    res.F4 = { ok: g1 === true && wk === 'walking' && r.page.glide === false && r.page.steps === 0, msg: '"go": gliding=' + g1 + ' walkingNow=' + wk + ' then "stop": gliding=' + r.page.glide + ' steps=' + r.page.steps }; }
  { const r = rig(FT, mut); r.page.walk = false; await r.v.start(); const mn = r.F.momentNow ? r.F.momentNow() : null; await fin(r, 'go');
    res.F5 = { ok: mn === null && r.page.glides === 0 && r.page.steps === 0, msg: 'walk off: moment=' + JSON.stringify(mn) + ' glides=' + r.page.glides }; }
  { const r = rig(FT, mut); await r.v.start(); await fin(r, 'left'); res.F6 = { ok: r.page.turns.length === 0, msg: 'phone "left": turns=' + JSON.stringify(r.page.turns) }; }
  return res;
}

(async () => {
  const FT = loadFT(FTsrc); let fail = 0, red = 0, redN = 0;
  const base = await checks(FT, null);
  Object.keys(base).forEach(k => { if (!base[k].ok) fail++; S((base[k].ok ? 'PASS ' : 'FAIL ') + k + ' ' + base[k].msg); });
  for (const [m, id] of [['freeWalkIgnored', 'F1'], ['goIsStep', 'F4'], ['turnOnPhone', 'F6']]) {
    redN++; const r = await checks(FT, m); const killed = !r[id].ok; if (killed) red++; S((killed ? 'PASS' : 'FAIL') + ' MUT ' + m + ' → ' + id + (killed ? ' FAILS as it must' : ' STILL PASSES — the check cannot see this defect') + ' (' + r[id].msg + ')');
  }
  const v = fail ? 'FAIL' : red < redN ? 'INCONCLUSIVE' : 'PASS';
  S(`§W-FREE-WALK checks=${Object.keys(base).length} fail=${fail} red=${red}/${redN} verdict=${v}`);
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(v === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
