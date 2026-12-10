// ⚠ DO NOT REMOVE — WITNESS W-WHATS-HERE (prompts/NLP_GUIDED_CATEGORIES.md "Item 4a" = spec (c)). READ viewer/tests/witness_whats_here.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: owner 2026-12-09 "At a spot QRed, the NL says, there is a clash here and zooms to it giving the details, and offer to share it". That is only true if (a) "here" is a real
//   rule (the arrival distances, nothing from across the floor), (b) the NEAREST clash is the one framed and offered, (c) Share runs only on a yes to a question that names it (NL rule 5), (d) a second clash
//   is reachable without a new word (the confirm gate hears yes / no only), and (e) nothing near = nothing said beyond where you are.
// SCOPE: the REAL viewer/hud_cue.js nearHere + the REAL viewer/find_talk.js facade (here, cancelOf) + the REAL nl/voice.js (confirmAsk, its yes / no) over a page stub. whats_here.js's composition (nearHere over
//   the clash / issue items -> F.here -> confirmAsk) is replayed here as its calls; the page part (A._clashPoint, the Issue Log, the speech) is judged on the real page by P-WHATS-HERE.
//   H0 nearHere: 1.9 m in / 2.1 m out (ARRIVE_M), dz 2.1 in / 2.3 out (REACH_DZ), nearest first · H1 one clash near -> said == [lead + "There is a clash here." + its line + the share question], framed == it,
//   recogniser == yes / no, "yes" -> Share ONCE · H2 a clash 3 m away -> only the lead, nothing framed, nothing pending · H3 two near -> the nearer framed first; "no" -> the other framed and asked; "no" -> nothing
//   more, Share 0; (again) "no" then "yes" -> Share ONCE on the second · H4 an issue near and no clash -> "There is an issue here." said, no question
// MUTANTS (each must FAIL its check): anyDistance (hud_cue: no distance test) -> H0, H2 · farFirst (the farther framed first) -> H3 · noRequeue (a "no" ends it) -> H3
// RUN: node viewer/tests/witness_whats_here.js   VERDICT: §W-WHATS-HERE checks=<n> fail=<n> red=<k>/3 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const V = require(path.join(ROOT, 'nl/voice.js'));
const FTsrc = fs.readFileSync(path.join(ROOT, 'viewer/find_talk.js'), 'utf8'), HCsrc = fs.readFileSync(path.join(ROOT, 'viewer/hud_cue.js'), 'utf8');
const loadFT = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: p => require(path.resolve(ROOT, 'viewer', p)), console, Math, String, Date, JSON, Object, Array, Number, RegExp, Promise }, { filename: 'find_talk.js' }); return m.exports; };
const loadHC = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, console, Math, String, JSON, Object, Array, Number, RegExp, Float64Array, isFinite, performance: { now: () => 0 } }, { filename: 'hud_cue.js' }); return m.exports; };
const HMUT = { anyDistance: ['if (d < ARRIVE_M && Math.abs((it.z || 0) - (point.z || 0)) < REACH_DZ) out.push({ item: it, d: d });', 'out.push({ item: it, d: d });'] };
const LOG = path.join(__dirname, 'witness_whats_here.log'), out = []; const S = m => { out.push(m); console.log(m); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), sleep = ms => new Promise(r => setTimeout(r, ms));
const LEAD = 'You are at Door 2.', ASK = 'Do you want to share this clash?';
const line = id => 'Clash ' + id + ': wall and duct.';

function judgeH0(H) {
  const P = { x: 10, y: 10, z: 1.5 }, items = [{ id: 'a', x: 11.9, y: 10, z: 1.5 }, { id: 'b', x: 12.1, y: 10, z: 1.5 }, { id: 'c', x: 10, y: 10.5, z: 3.6 }, { id: 'd', x: 10, y: 10.5, z: 3.8 }, { id: 'e', x: 10.3, y: 10, z: 1.5 }];
  const got = H.nearHere(P, items).map(o => o.item.id), want = ['e', 'c', 'a'];   // e 0.3 m, c 0.5 m (dz 2.1), a 1.9 m; b 2.1 m out, d dz 2.3 out
  return [eq(got, want), 'near ' + JSON.stringify(got) + ' want ' + JSON.stringify(want) + ' (ARRIVE_M=' + H.ARRIVE_M + ' REACH_DZ=' + H.REACH_DZ + ')'];
}
function rig(FT, mut) {
  const page = { framed: [], said: [], shares: 0, logs: [] };
  let v = null;
  const F = FT.facade({ mut, log: m => page.logs.push(m), terms: () => [{ t: 'clash', act: true, clash: true }, { t: 'share', act: true, share: true }],
    run: async t => ({ verdict: 'OK', summary: t, plan: null }), listRows: () => [], listAt: () => null,
    listFrame: id => { page.framed.push(id); return { id, pos: 1, of: 2, text: line(id) }; }, rowsOnScreen: () => [], clear() {}, forget() {},
    share: async () => { page.shares++; return { ok: true, text: 'Sharing this clash.' }; }, glasses: () => false,
    hereAsk: t => setTimeout(() => v.confirmAsk('share', t), 0) });   // = the page's o.hereAsk
  const eng = { prepare: async () => true, start: async () => {}, setPhrases: async () => {}, stop() {} };
  v = V.create({ core: F, engine: eng, mut, missQuietMs: 0, say: async t => { page.said.push(t); }, canSpeak: () => true, walkWhen: () => true, walkWait: 1, ask: t => F.ask(t), log: m => page.logs.push(m), silenceMs: 1e9, idleStopMs: 1e9 });
  return { page, F, v };
}
// = whats_here.js A.whatsHere(point, lead): nearHere over the clash / issue items -> F.here -> confirmAsk (a clash) or a line
async function here(r, H, point, clashes, issues) {
  const cl = H.nearHere(point, clashes), is = H.nearHere(point, issues || []);
  const t = r.F.here({ lead: [LEAD], clashes: cl.map(o => ({ id: o.item.id, d: o.d, text: null })), issues: is.length });
  const asked = t && t.confirm ? r.v.confirmAsk(t.confirm, t.text) : (t ? (r.page.said.push(t.text), false) : false);
  await sleep(20); return { t, asked };
}
async function judgeVoice(FT, H, mut) {
  const P = { x: 0, y: 0, z: 1.2 }, R = {};
  // H1
  const a = rig(FT, mut); await a.v.start(); const r1 = await here(a, H, P, [{ id: 7, x: 1.0, y: 0.5, z: 2.4 }, { id: 9, x: 6, y: 0, z: 1.2 }]); const ph = a.v.phrases().slice().sort(), said1 = a.page.said.slice();
  await a.v.final('yes'); await sleep(30);
  R.H1 = [!!r1.t && r1.asked && eq(said1, [LEAD + ' There is a clash here. ' + line(7) + ' ' + ASK]) && eq(a.page.framed, [7]) && eq(ph, ['no', 'yes']) && a.page.shares === 1,
    'said ' + JSON.stringify(said1) + ' framed ' + JSON.stringify(a.page.framed) + ' phrases ' + JSON.stringify(ph) + ' shares after yes=' + a.page.shares]; a.v.stop();
  // H2
  const b = rig(FT, mut); await b.v.start(); const r2 = await here(b, H, P, [{ id: 3, x: 3, y: 0, z: 1.2 }]);
  R.H2 = [eq(b.page.said, [LEAD]) && !b.page.framed.length && !(b.v.state().pending), 'a clash 3 m away -> said ' + JSON.stringify(b.page.said) + ' framed ' + JSON.stringify(b.page.framed) + ' pending=' + b.v.state().pending]; b.v.stop();
  // H3: two near (5 at 1.5 m, 4 at 0.5 m) -> 4 first; no -> 5; no -> nothing
  const two = [{ id: 5, x: 1.5, y: 0, z: 1.2 }, { id: 4, x: 0.5, y: 0, z: 1.2 }];
  const c = rig(FT, mut); await c.v.start(); await here(c, H, P, two); await c.v.final('no'); await sleep(40); const said3 = c.page.said.slice(), fr3 = c.page.framed.slice(); await c.v.final('no'); await sleep(40);
  const after = c.page.said.length, fr3b = c.page.framed.slice(); c.v.stop();
  const d = rig(FT, mut); await d.v.start(); await here(d, H, P, two); await d.v.final('no'); await sleep(40); await d.v.final('yes'); await sleep(40); d.v.stop();
  R.H3 = [eq(fr3, [4, 5]) && said3.length === 2 && said3[0].indexOf('There are 2 clashes here. ' + line(4)) >= 0 && said3[1] === line(5) + ' ' + ASK && eq(fr3b, [4, 5]) && after === 2 && c.page.shares === 0 && d.page.shares === 1 && eq(d.page.framed, [4, 5]),
    'framed ' + JSON.stringify(fr3) + ' said ' + JSON.stringify(said3) + ' · a second "no" -> said count ' + after + ' framed ' + JSON.stringify(fr3b) + ' shares ' + c.page.shares + ' · no then yes -> shares ' + d.page.shares];
  // H4
  const e = rig(FT, mut); await e.v.start(); const r4 = await here(e, H, P, [], [{ id: 'issue:1', x: 0.4, y: 0.2, z: 1.0 }]);
  R.H4 = [eq(e.page.said, [LEAD + ' There is an issue here.']) && !r4.asked && !e.v.state().pending, 'said ' + JSON.stringify(e.page.said) + ' asked=' + r4.asked]; e.v.stop();
  return R;
}

(async () => {
  let checks = 0, fail = 0, red = 0; const ck = (id, v) => { checks++; if (!v[0]) fail++; S((v[0] ? 'PASS ' : 'FAIL ') + id + ' ' + v[1]); };
  try {
    const H = loadHC(HCsrc), FT = loadFT(FTsrc);
    ck('H0', judgeH0(H)); const Q = await judgeVoice(FT, H, null); ['H1', 'H2', 'H3', 'H4'].forEach(k => ck(k, Q[k]));
    { const src = HCsrc.replace(HMUT.anyDistance[0], () => HMUT.anyDistance[1]), applied = src !== HCsrc, H2 = loadHC(src), h0 = judgeH0(H2), q = await judgeVoice(FT, H2, null); const caught = applied && !h0[0] && !q.H2[0]; if (caught) red++; S('RED anyDistance applied=' + applied + ' H0+H2 ' + (caught ? 'caught' : 'NOT CAUGHT') + ' :: ' + h0[1] + ' | ' + q.H2[1]); }
    for (const mut of ['farFirst', 'noRequeue']) { const q = await judgeVoice(FT, H, mut); const caught = !q.H3[0]; if (caught) red++; S('RED ' + mut + ' H3 ' + (caught ? 'caught' : 'NOT CAUGHT') + ' :: ' + q.H3[1]); }
  } catch (e) { S('§WITNESS_ERR ' + e.stack); fail++; }
  S('§W-WHATS-HERE checks=' + checks + ' fail=' + fail + ' red=' + red + '/3 verdict=' + (!checks ? 'INCONCLUSIVE' : fail || red < 3 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0);
})();
