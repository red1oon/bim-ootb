// ⚠ DO NOT REMOVE — WITNESS W-AUDIO-MODE (prompts/NLP_GUIDED_CATEGORIES.md §G18 (9)(c) BUILD SPEC, "the three sizes"). READ viewer/tests/witness_audio_mode.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: folding Find's panel could (a) leave a LIVE MICROPHONE with nothing on screen, (b) leave the dot up when the mic is not on, or (c) leave a user who has folded to
//   pure audio with a silent app (no spoken replies / choices / keywords). The ONE rule FindTalk.visible(size, listening, panelShown, askActive) is judged over its whole table, then fed by the REAL
//   voice state (nl/voice.js with a stub engine); the page's DOM following the rule is judged on the real page by viewer/tests/probe_find_talk.js.
// RUN: node viewer/tests/witness_audio_mode.js   (node: the real viewer/find_talk.js + nl/voice.js + talk_core.js + decoder.js over the REAL Duplex DB via sql.js)
//   A1 visible() over all 24 cases (3 sizes × listening × panelShown × askActive) == the table written from the spec (below, NOT derived from the function): audio = no panel, no pill, dot iff listening ·
//      pill = pill always, no panel, no dot · open = panel iff shown, pill iff shown and Ask on, dot iff listening and no pill; and in EVERY case listening ⇒ (a pill or the dot is visible)
//   A2 for each size, with the panel folded or not: voice "how many doors" → the sentence is spoken, the walk's first offer is spoken, "Menu" runs showMenu and says "Here is the menu."; speaker off → nothing spoken
//   A3 the size is remembered per device: write → read round-trips for all 3 sizes; an unknown stored value, no store, and a throwing store (private mode) all read `open`
//   A4 the mic state feeds the dot: a stub engine started through voice.js → state listening → the dot is ON in `audio` and OFF after stop; an engine that refuses (voice off) → no mic → no dot
//   RED CONTROLS (source mutants of find_talk.js; each must make its check FAIL, else INCONCLUSIVE): MUT1 the dot never shown (`var dot = false`) → A1 · MUT2 the dot shown when NOT listening → A1 ·
//      MUT3 no walk in audio size → A2
// VERDICT: §W-AUDIO-MODE checks=4 fail=<n> red=<k>/3 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const D = require(path.join(ROOT, 'viewer/decoder.js')), V = require(path.join(ROOT, 'nl/voice.js')), TC = require(path.join(ROOT, 'common/talk/talk_core.js'));
const FTsrc = fs.readFileSync(path.join(ROOT, 'viewer/find_talk.js'), 'utf8');
const loadFT = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, require: p => require(path.resolve(ROOT, 'viewer', p)), console, Math, String, Date, JSON, Object, Array, Number, RegExp, Promise }); return m.exports; };
const FT = loadFT(FTsrc);
const LOG = path.join(__dirname, 'witness_audio_mode.log'), out = []; const S = m => { out.push(m); console.log(m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
// ── the spec's table, written by hand: what is on screen for (size, listening, panelShown, askActive) ──
function expected(size, listening, panelShown, askActive) {
  if (size === 'audio') return { panel: false, pill: false, dot: listening };                           // "panel folded, replies spoken, ONLY a minimal listening indicator while the mic is on"
  if (size === 'pill') return { panel: false, pill: true, dot: false };                                  // "Find folded to the Talk pill" — the pill is the visible mic state
  return { panel: panelShown, pill: panelShown && askActive, dot: listening && !(panelShown && askActive) };   // open: the pill lives in the Ask pane; without it the mic still shows a dot
}
const CASES = []; ['open', 'pill', 'audio'].forEach(sz => [false, true].forEach(l => [false, true].forEach(p => [false, true].forEach(a => CASES.push([sz, l, p, a])))));
const A1 = M => { const bad = [], blind = [];
  CASES.forEach(([sz, l, p, a]) => { const got = M.visible(sz, l, p, a), want = expected(sz, l, p, a); if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(sz + (l ? ' LISTENING' : ' idle') + (p ? ' panel' : ' nopanel') + (a ? ' ask' : ' noask') + ' → ' + JSON.stringify(got) + ' want ' + JSON.stringify(want)); if (l && !got.pill && !got.dot) blind.push(sz + ' ' + p + ' ' + a); });
  return { bad, blind, ok: bad.length === 0 && blind.length === 0, n: CASES.length }; };
(async () => {
  const SQL = await initSqlJs(), db = new SQL.Database(fs.readFileSync(path.join(ROOT, 'modeller/Duplex_extracted.db'))), exec = (s, p) => db.exec(s, p || []);
  const ctx = D.ctxFrom(exec); ctx.scope = null; ctx.usage = {};
  const res = {}; let red = 0;
  { const o = A1(FT); res.A1 = o.ok; S((res.A1 ? 'PASS' : 'FAIL') + ' A1 visible() == the spec table on ' + o.n + ' cases · "listening with nothing visible" in ' + o.blind.length + ' · differs in ' + o.bad.length + (o.bad.length ? ' e.g. ' + o.bad[0] : '')); }
  // ── A2 spoken in every size ──
  const A2 = async (FTx, speaker) => { const rows = [];
    for (const size of ['open', 'pill', 'audio']) {
      const said = [], calls = { menu: 0 }, dq = FTx.dqTermsOf(D, ctx), tx = FTx.termsOf(dq, [], []);
      const F = FTx.facade({ terms: () => tx, run: async t => { const d = D.decode(t, ctx), f = D.formatResult(d, exec, {}); return { verdict: 'OK', summary: f.summary, plan: d }; }, keyOf: t => TC.setKey(D.decode(t, ctx)), showMenu: () => calls.menu++, clear: () => {}, close: () => {}, log: () => {} });
      const vc = V.create({ core: F, ask: t => F.ask(t), say: t => { said.push(t); return Promise.resolve(); }, log: () => {}, canSpeak: () => speaker, walkWhen: () => FTx.walkWhen(size, speaker), walkWait: 5000 });
      await vc.final('how many doors'); await sleep(25); const afterAnswer = said.slice(); vc.walk([]); await vc.final('Menu'); await sleep(15); vc.walk([]);
      rows.push({ size, said: afterAnswer, menu: calls.menu, menuSaid: said.includes('Here is the menu.'), ok: speaker ? /^There (are|is) \d/.test(afterAnswer[0] || '') && /^Do you want to /.test(afterAnswer[1] || '') && calls.menu === 1 && said.includes('Here is the menu.') : said.length === 0 && calls.menu === 1 });
    } return rows; };
  { const on = await A2(FT, true), off = await A2(FT, false); res.A2 = on.every(x => x.ok) && off.every(x => x.ok);
    S((res.A2 ? 'PASS' : 'FAIL') + ' A2 speaker on: ' + on.map(x => x.size + ' ' + JSON.stringify(x.said.slice(0, 2)) + ' menu=' + x.menu).join(' · ') + ' · speaker off: ' + off.map(x => x.size + ' spoken ' + x.said.length + ' menu=' + x.menu).join(' · ')); }
  // ── A3 remembered ──
  { const mem = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; }, st = mem(), rt = FT.SIZES.map(z => { FT.writeSize(st, z); return FT.readSize(st); });
    st.setItem(FT.SIZE_KEY, 'sideways'); const bad = FT.readSize(st), none = FT.readSize(null), thrower = { getItem() { throw new Error('private'); }, setItem() { throw new Error('private'); } }, thrown = FT.readSize(thrower); FT.writeSize(thrower, 'audio');
    res.A3 = JSON.stringify(rt) === JSON.stringify(['open', 'pill', 'audio']) && bad === 'open' && none === 'open' && thrown === 'open';
    S((res.A3 ? 'PASS' : 'FAIL') + ' A3 round-trip ' + JSON.stringify(rt) + ' · unknown value → ' + bad + ' · no store → ' + none + ' · throwing store → ' + thrown + ' (key ' + FT.SIZE_KEY + ')'); }
  // ── A4 the real voice state feeds the dot ──
  { const mk = (prep) => { const F = FT.facade({ terms: () => [], run: async () => null, log: () => {} }); const eng = { name: 'stub', prepare: async () => prep, start: async () => {}, stop() {}, setPhrases: async () => {} };
      return { vc: V.create({ core: F, ask: t => F.ask(t), say: () => Promise.resolve(), log: () => {}, engine: eng, preferNative: false, SR: null, canSpeak: () => true, walkWhen: () => false }) }; };
    const dotNow = (size, vc) => FT.visible(size, vc.state().phase === 'listening', false, false).dot;
    const a = mk(true), idle0 = dotNow('audio', a.vc); const started = await a.vc.start(); const on = dotNow('audio', a.vc), phaseOn = a.vc.state().phase; a.vc.stop(); const off = dotNow('audio', a.vc), phaseOff = a.vc.state().phase;
    const b = mk('on-device-unavailable'); const ok2 = await b.vc.start(); const refused = dotNow('audio', b.vc), phaseB = b.vc.state().phase;
    res.A4 = idle0 === false && started === true && phaseOn === 'listening' && on === true && off === false && phaseOff !== 'listening' && ok2 === false && refused === false;
    S((res.A4 ? 'PASS' : 'FAIL') + ' A4 audio size: idle dot ' + idle0 + ' → mic on (' + phaseOn + ') dot ' + on + ' → stopped (' + phaseOff + ') dot ' + off + ' · an engine that refuses (' + phaseB + ') → no mic, dot ' + refused); }
  // ── red controls ──
  const mutate = (from, to) => { const s = FTsrc.replace(from, to); return s === FTsrc ? null : loadFT(s); };
  { const M = mutate('dot = (!!listening || !!paused) && !pill;', 'dot = false;'); if (!M) S('FAIL MUT1 did not apply — INCONCLUSIVE'); else { const o = A1(M), det = !o.ok; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT1 the dot never shown: A1 ' + (det ? 'FAILS as it must — ' + o.blind.length + ' cases "listening with nothing visible", e.g. ' + o.bad[0] : 'passed')); } }
  { const M = mutate('dot = (!!listening || !!paused) && !pill;', 'dot = !pill;'); if (!M) S('FAIL MUT2 did not apply — INCONCLUSIVE'); else { const o = A1(M), det = !o.ok; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT2 the dot shown while the mic is off: A1 ' + (det ? 'FAILS as it must — ' + o.bad.length + ' cases differ, e.g. ' + o.bad[0] : 'passed')); } }
  { const M = mutate('function walkWhen(size, speaker) { return !!speaker; }', "function walkWhen(size, speaker) { return !!speaker && size !== 'audio'; }"); if (!M) S('FAIL MUT3 did not apply — INCONCLUSIVE'); else { const on = await A2(M, true), det = !on.every(x => x.ok); if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT3 no walk in audio size: A2 ' + (det ? 'FAILS as it must — audio spoke ' + JSON.stringify(on.find(x => x.size === 'audio').said) : 'passed')); } }
  const ks = ['A1', 'A2', 'A3', 'A4'], fail = ks.filter(k => res[k] !== true).length, v = red < 3 ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS';
  S('§W-AUDIO-MODE checks=4 fail=' + fail + ' red=' + red + '/3 verdict=' + v); fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exitCode = v === 'PASS' ? 0 : 1; setTimeout(() => process.exit(process.exitCode), 50);
})();
