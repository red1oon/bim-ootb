// ⚠ DO NOT REMOVE — WITNESS W-NLP-LINK / G14 link (2026-12-04, prompts/NLP_GUIDED_CATEGORIES.md §G14 link). READ viewer/tests/witness_nlp_link.log AFTER EVERY RUN.
// ISSUE THIS PROVES OR DISPROVES: "the viewer joins BroadcastChannel('bim-nl'): a map pick runs a feature for real, and a question asked in the viewer's
//   NL bar shows on the map" — before this the map / talk box could only SAY what a feature would do; the viewer was not on the channel.
// HOW: viewer/nlp.js is loaded in a vm sandbox (a stub DOM, a stub A, a stub registry window._mainPillActions, a recording BroadcastChannel,
//   a stub BimDecoder) and setupNlp(A) runs for real; messages are delivered to the channel nlp.js opened.
//   L1  an `ask` with an exact feature name (any case) runs that feature's fn exactly once and NOT A._nlpExecute; posts one `asked` with the name
//   L1x an `ask` of 'fly' must NOT run 'Fly Tour' (exact, never substring) — it goes to the NL path
//   L2  a non-feature `ask` calls A._nlpExecute(q) exactly once and no feature
//   L3  a platform:'desktop' feature asked on a phone is NOT run — it FALLS TO THE NL PATH (A._nlpExecute(q) once); on desktop the same ask runs it
//   L4  an answered NL question (typed or from the channel) posts exactly ONE `asked` with the same q; a refusal posts none
//   L5  only hello (once, at load) / hello-back / asked are ever posted; unknown types and others' `asked` run nothing and post nothing; no eval in nlp.js
//       (G16 (1), 2026-12-04: the link block's posted set is now the G16 FIXED set — + result / selected / state of the app port, witnessed by
//       viewer/tests/witness_nl_port.js W-NL-PORT; this run still posts only hello / hello-back / asked, L5f)
//   RED CONTROL MUT1: the name match made a substring match → L1x must FAIL, else INCONCLUSIVE.  MUT2: the platform gate removed → L3 must FAIL.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const NLP = fs.readFileSync(path.join(ROOT, 'viewer/nlp.js'), 'utf8');
let fail = 0, pass = 0, inconclusive = 0;
const ok = (id, c, m) => { if (c) { pass++; console.log('PASS ' + id + ' ' + m); } else { fail++; console.log('FAIL ' + id + ' ' + m); } };

// a stub DOM element: real objects for what nlp.js reads/writes, a no-op for anything else
function fakeEl() {
  const t = { style: {}, children: [], classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, dataset: {},
    appendChild(c) { this.children.push(c); return c; }, insertBefore(c) { this.children.push(c); return c; }, removeChild() {}, remove() {},
    addEventListener() {}, removeEventListener() {}, setAttribute() {}, getAttribute() { return null; }, focus() {}, blur() {}, click() {},
    querySelector() { return null; }, querySelectorAll() { return []; }, contains() { return false; },
    getBoundingClientRect() { return { top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }; }, value: '', textContent: '', innerHTML: '' };
  return new Proxy(t, { get(o, k) { if (k in o) return o[k]; if (typeof k === 'symbol') return undefined; return function () { return fakeEl(); }; } });
}

// one sandbox = one viewer tab. src = the nlp.js source (real or mutant)
function boot(src, mobile) {
  const posted = [], all = [], chans = [], ran = {}, nlpCalls = [], logs = [], intervals = [];
  class BC { constructor(name) { this.name = name; chans.push(this); } postMessage(m) { const c = JSON.parse(JSON.stringify(m)); posted.push(c); all.push(c); } close() {} }
  const reg = [
    { id: 'fly', name: 'Fly Tour', fn() { ran.fly = (ran.fly || 0) + 1; } },
    { id: 'sanity', name: 'Sanity', platform: 'desktop', fn() { ran.sanity = (ran.sanity || 0) + 1; } },
    { id: 'walk', name: 'Walk', platform: 'mobile', fn() { ran.walk = (ran.walk || 0) + 1; } },
    { id: 'noname', fn() { ran.noname = (ran.noname || 0) + 1; } },   // no name → the Help palette's fallback 'Noname'
    { id: 'nofn', name: 'No Fn' },                                     // no fn → never a feature
  ];
  const store = {};
  const doc = { body: fakeEl(), head: fakeEl(), documentElement: fakeEl(), createElement: () => fakeEl(), createElementNS: () => fakeEl(),
    getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {} };
  // the decoder stub: 'how many doors' / 'Sanity' answer; anything else is refused
  const ANS = { 'how many doors': { kind: 'count', desc: 'doors' }, 'sanity': { kind: 'count', desc: 'sanity (as a question)' }, 'fly': { kind: 'count', desc: 'fly (as a question)' } };
  const BimDecoder = {
    decode(t) { const d = ANS[String(t).trim().toLowerCase()]; return d ? Object.assign({}, d) : { refuse: true, needs: 'outofscope', desc: 'not answered', alts: [] }; },
    formatResult(d) { return { summary: '3 ' + d.desc, guids: [], table: { cols: [], vals: [] } }; },
    ctxFrom() { return {}; }, suggest() { return []; }, previewOf() { return null; },
  };
  const sb = { console: { log: (...a) => logs.push(a.join(' ')), warn: (...a) => logs.push(a.join(' ')), error: (...a) => logs.push(a.join(' ')) },
    document: doc, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    BroadcastChannel: BC, BimDecoder, ProvTotals: { count: () => 'COUNT(*)' }, requestAnimationFrame: () => 0, setTimeout: () => 0, clearTimeout() {},
    innerWidth: 1280, innerHeight: 800, navigator: { userAgent: 'node' }, _mainPillActions: reg, _isMobile: !!mobile, JSON, Object, Math, String, Array, Set, Map,
    _keyRows: () => [{ seq: 'ALT+C', name: 'MaxQ Movie', action: () => { ran.maxq = (ran.maxq || 0) + 1; } }], setInterval: fn => { intervals.push(fn); return intervals.length; } };   // the keyboard-only rows (scene.js _keyRows): not pills, still features
  sb.window = sb;
  vm.createContext(sb);
  vm.runInContext(src + '\n;this.setupNlp = setupNlp;', sb, { filename: 'nlp.js' });
  const A = { db: { exec: () => [] }, activeBuilding: 'B1', collectMeshes: () => [], guidMap: {}, status: {} };
  sb.setupNlp(A);
  const real = A._nlpExecute;   // the spy calls through: L4 needs the real path to run
  A._nlpExecute = function (q) { nlpCalls.push(q); return real.apply(this, arguments); };
  const ch = chans.find(c => c.name === 'bim-nl');
  const send = m => { const before = posted.length; ch.onmessage({ data: m }); return posted.slice(before); };
  return { A, ch, chans, posted, all, ran, nlpCalls, logs, send, sb, intervals, reset() { posted.length = 0; nlpCalls.length = 0; for (const k in ran) delete ran[k]; } };
}

// the exactness case (L1x) as a function, so the mutants can be judged by it
function l1x(src) {
  const T = boot(src, false); T.reset();
  T.send({ type: 'ask', q: 'fly', from: 'map' });
  return { flyRan: T.ran.fly || 0, nlp: T.nlpCalls.slice() };
}
function l3(src) {
  const T = boot(src, true); T.reset();
  T.send({ type: 'ask', q: 'Sanity', from: 'map' });
  return { sanityRan: T.ran.sanity || 0, nlp: T.nlpCalls.slice() };
}

// ── load ──
let T;
try { T = boot(NLP, false); } catch (e) { console.log('INCONCLUSIVE LOAD nlp.js did not load in the vm sandbox: ' + e.message); process.exitCode = 2; return; }
ok('L0', !!T.ch && T.chans.filter(c => c.name === 'bim-nl').length === 1, 'nlp.js opens exactly one BroadcastChannel(\'bim-nl\') at load');
ok('L0b', T.posted.length === 1 && T.posted[0].type === 'hello' && T.posted[0].from === 'viewer', 'one hello sent at load: ' + JSON.stringify(T.posted));

// L7 (2026-12-05): a keyboard-only feature (scene.js _keyRows: MaxQ Movie, Populate, Zoom, Hover Name) is runnable by its exact name — before, `run` searched only the pills and
//   silently did nothing for them; an unknown name runs nothing and answers with an error
{ T.reset(); const out = T.send({ type: 'run', name: 'MaxQ Movie' });
  ok('L7', T.ran.maxq === 1 && out.some(m => m.type === 'asked' && m.q === 'MaxQ Movie' && !m.error), '"MaxQ Movie" (a key row, not a pill) runs once: ran=' + (T.ran.maxq || 0) + ' · ' + JSON.stringify(out));
  T.reset(); const out2 = T.send({ type: 'run', name: 'No Such Feature' });
  ok('L7b', !Object.keys(T.ran).length && out2.some(m => m.type === 'asked' && m.error === 'no such feature'), 'an unknown name runs nothing and answers asked{error}: ' + JSON.stringify(out2)); }

// L8 (G17 (6) routing, 2026-12-05): a message addressed to the ERP is never answered by the viewer (two open apps must not both answer)
{ T.reset(); const out = T.send({ type: 'run', name: 'MaxQ Movie', to: 'erp' }).concat(T.send({ type: 'query', id: 'q1', sql: 'SELECT 1', params: [], to: 'erp' }));
  ok('L8', !Object.keys(T.ran).length && out.length === 0, 'addressed to the erp → ran ' + JSON.stringify(T.ran) + ', replies ' + out.length); }

// L9 ("Help me", G17): `help` is routed to the lazy panel_controls_port.js (its handle does the work: witness_controls C8)
{ T.reset(); const lz = [], got = []; T.A.lazy = n => { lz.push(n); return Promise.resolve(); }; T.sb.NlControls = { handle: (m) => { got.push(m.type); } };
  T.send({ type: 'help', to: 'viewer' });
  ok('L9', lz.indexOf('nlcontrols') >= 0, 'help → lazy row requested ' + JSON.stringify(lz) + ' · handled ' + JSON.stringify(got)); }

// L10 (2026-12-05, the Part 2 film take): the viewer announces a building that loads AFTER it answered hello — a 1.5 s tick posts `state`, nobody has to ask
{ const V = boot(NLP, false); V.reset(); V.send({ type: 'hello', from: 'nl' }); V.A.activeBuilding = 'B2'; V.reset();
  V.intervals.forEach(f => f()); const st = V.posted.filter(m => m.type === 'state');
  ok('L10', V.intervals.length === 1 && st.length === 1 && st[0].building === 'B2', 'a building change with no NL message → ' + st.length + ' state post(s) ' + JSON.stringify(st.map(m => m.building))); }

// L1
{ T.reset(); const out = T.send({ type: 'ask', q: 'Fly Tour', from: 'map' });
  ok('L1', T.ran.fly === 1 && T.nlpCalls.length === 0, '"Fly Tour" runs the feature once (ran=' + (T.ran.fly || 0) + '), A._nlpExecute calls=' + T.nlpCalls.length);
  ok('L1a', out.length === 1 && out[0].type === 'asked' && out[0].q === 'Fly Tour' && out[0].from === 'viewer', 'feature run posts one asked with the name: ' + JSON.stringify(out));
  T.reset(); T.send({ type: 'ask', q: '  fly TOUR ', from: 'talk' });
  ok('L1b', T.ran.fly === 1 && T.nlpCalls.length === 0, 'case-insensitive + trimmed: "  fly TOUR " runs it once, nlp calls=' + T.nlpCalls.length);
  T.reset(); T.send({ type: 'ask', q: 'Noname', from: 'map' });
  ok('L1c', T.ran.noname === 1 && T.nlpCalls.length === 0, 'a nameless entry matches by the Help palette fallback name ("Noname")');
  T.reset(); T.send({ type: 'ask', q: 'No Fn', from: 'map' });
  ok('L1d', T.nlpCalls.length === 1 && T.nlpCalls[0] === 'No Fn', 'an entry without fn is never a feature → NL path'); }
// L1x
{ const r = l1x(NLP);
  ok('L1x', r.flyRan === 0 && r.nlp.length === 1 && r.nlp[0] === 'fly', '"fly" does NOT run "Fly Tour" (ran=' + r.flyRan + '); NL path calls=' + JSON.stringify(r.nlp)); }
// L2
{ T.reset(); const out = T.send({ type: 'ask', q: 'how many doors', from: 'map' });
  ok('L2', T.nlpCalls.length === 1 && T.nlpCalls[0] === 'how many doors' && !Object.keys(T.ran).length, 'a non-feature ask → A._nlpExecute("how many doors") once, no feature ran');
  ok('L4b', out.filter(m => m.type === 'asked').length === 1 && out[0].q === 'how many doors' && out[0].summary === 'doors' && out[0].from === 'viewer',
    'the channel-asked question, answered, posts exactly one asked with the same q: ' + JSON.stringify(out)); }
// L3
{ const r = l3(NLP);
  ok('L3', r.sanityRan === 0 && r.nlp.length === 1 && r.nlp[0] === 'Sanity', 'on a phone "Sanity" (platform:desktop) is NOT run (ran=' + r.sanityRan + ') → falls to the NL path ' + JSON.stringify(r.nlp));
  T.reset(); T.send({ type: 'ask', q: 'Sanity', from: 'map' });
  ok('L3b', T.ran.sanity === 1 && T.nlpCalls.length === 0, 'on desktop the same ask runs Sanity once');
  const M = boot(NLP, true); M.reset(); M.send({ type: 'ask', q: 'Walk', from: 'map' });
  ok('L3c', M.ran.walk === 1, 'a platform:mobile entry runs on a phone'); }
// L4
{ T.reset(); T.A._nlpExecute('how many doors'); const a = T.posted.filter(m => m.type === 'asked');
  ok('L4', a.length === 1 && a[0].q === 'how many doors' && a[0].summary === 'doors', 'a typed answered question posts exactly one asked: ' + JSON.stringify(T.posted));
  T.reset(); T.A._nlpExecute('make me a sandwich');
  ok('L4c', T.posted.length === 0, 'a refused question posts nothing: ' + JSON.stringify(T.posted));
  T.reset(); T.send({ type: 'ask', q: 'make me a sandwich', from: 'map' });
  ok('L4d', T.nlpCalls.length === 1 && T.posted.length === 0, 'a refused channel question runs the NL path once and posts nothing'); }
// L5
{ T.reset(); const outs = [];
  outs.push(...T.send({ type: 'hello', from: 'map' }));
  ok('L5a', outs.length === 1 && outs[0].type === 'hello-back' && outs[0].from === 'viewer', 'hello → one hello-back: ' + JSON.stringify(outs));
  T.reset();
  [{ type: 'hello-back', from: 'talk' }, { type: 'asked', q: 'Fly Tour', from: 'talk' }, { type: 'run', q: 'Fly Tour' }, { type: 'eval', code: 'globalThis.x=1' },
   { type: 'ASK', q: 'Fly Tour' }, { type: 'ask', q: '' }, { type: 'ask', q: 42 }, { type: 'ask' }, {}, null].forEach(m => T.send(m));
  ok('L5b', T.posted.length === 0 && T.nlpCalls.length === 0 && !Object.keys(T.ran).length, 'hello-back / others\' asked / unknown types / bad q: nothing ran, nothing posted (posted=' + T.posted.length + ', nlp=' + T.nlpCalls.length + ', ran=' + JSON.stringify(T.ran) + ')');
  const blk = (NLP.split('// ── G14 link: the viewer joins')[1] || '').split('// FIND_ASK_ANSWERS.md §H')[0] + (NLP.match(/function _linkAsked\([\s\S]*?\n  \}\n/) || [''])[0];
  const types = Array.from(new Set(Array.from(blk.matchAll(/(?:type: |_portSend\(|r\.type = )'([^']+)'/g)).map(x => x[1]))).sort();
  ok('L5c', blk.length > 0 && types.join(',') === 'asked,bye,hello,hello-back,result,selected,state', 'the only message types the link code posts (the G16 fixed set + bye, G17 2026-12-05): ' + types.join(','));
  const allT = Array.from(new Set(T.all.map(m => m.type))).sort();
  ok('L5f', allT.every(t => ['asked', 'hello', 'hello-back'].includes(t)), 'every message posted in this whole run is hello / hello-back / asked: ' + allT.join(','));
  ok('L5d', !/\beval\s*\(|new Function\s*\(/.test(NLP), 'no eval / new Function in nlp.js');
  const lines = T.logs.filter(l => /§NLP_LINK/.test(l));
  ok('L5e', lines.some(l => /§NLP_LINK ask "Fly Tour" -> feature/.test(l)) && lines.some(l => /§NLP_LINK ask "how many doors" -> question/.test(l)) && lines.some(l => /§NLP_LINK asked "how many doors"/.test(l)) && lines.some(l => /§NLP_LINK recv hello-back/.test(l)),
    'console lines per received ask / sent asked / other received type (' + lines.length + ' §NLP_LINK lines)'); }

// ── RED CONTROLS ──
{ const A1 = 'if (nm && nm.toLowerCase() === k)', B1 = 'if (nm && nm.toLowerCase().indexOf(k) >= 0)';
  const mut = NLP.replace(A1, B1);
  if (mut === NLP) { inconclusive++; console.log('INCONCLUSIVE MUT1 the exact-name match line was not found — the mutant could not be built'); }
  else { const r = l1x(mut); ok('MUT1', r.flyRan > 0, 'substring match → L1x FAILS ("fly" ran "Fly Tour" ' + r.flyRan + 'x) — the witness discriminates'); } }
{ const A2 = "if (act.platform === 'desktop' && window._isMobile) continue;", mut = NLP.replace(A2, '');
  if (mut === NLP) { inconclusive++; console.log('INCONCLUSIVE MUT2 the platform gate line was not found'); }
  else { const r = l3(mut); ok('MUT2', r.sanityRan > 0, 'platform gate removed → L3 FAILS (Sanity ran on a phone ' + r.sanityRan + 'x)'); } }

console.log('\n§NLP_LINK lines seen (sample): ' + T.logs.filter(l => /§NLP_LINK/.test(l)).slice(0, 4).join(' | '));
// MUT3: the key-row fallback removed (the bug as it was) → L7 must FAIL
{ const cut = NLP.replace("const keys = typeof window._keyRows === 'function' ? window._keyRows() : [];", 'const keys = [];');
  if (cut === NLP) { inconclusive++; console.log('INCONCLUSIVE MUT3 mutation did not apply'); }
  else { const M = boot(cut, false); M.reset(); M.send({ type: 'run', name: 'MaxQ Movie' }); ok('MUT3', !M.ran.maxq, 'no key-row fallback → "MaxQ Movie" does not run (ran=' + (M.ran.maxq || 0) + ') — L7 discriminates'); } }
console.log(`\nW-NLP-LINK ${fail ? 'FAIL' : inconclusive ? 'INCONCLUSIVE' : 'PASS'} ${pass}/${pass + fail}${inconclusive ? ' inconclusive=' + inconclusive : ''}`);
process.exitCode = fail ? 1 : inconclusive ? 2 : 0;
