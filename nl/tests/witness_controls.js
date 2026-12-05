// ⚠ DO NOT REMOVE — WITNESS W-NL-CONTROLS (2026-12-05, prompts/NLP_GUIDED_CATEGORIES.md "G17 (B) — declared panel controls as twigs"). READ nl/tests/witness_controls.log AFTER EVERY RUN.
// ISSUE THIS PROVES OR DISPROVES: "a panel's declared controls are twigs the NL tab can show AND set, and the canvas answers": (a) the viewer declares the controls its code builds (N counted from the source),
//   with labels that are words the panel / its `children` text already use; (b) the REAL declaration code (panels.js / tools.js / measure.js slices, run in a vm over stubs) gets get(set(v)) == v and the underlying
//   function receives v; (c) the NL core grows exactly the twigs whose label holds a typed word, a qualifier narrows to one; (d) `set` through the port changes the viewer value and the twig shows it;
//   (e) a canvas-side change (the panel's own input event) updates the twig; (f) a refusal (out of range / not available) is a refusal turn and the twig keeps the old value.
// Node, no browser (the page probe nl/tests/probe_controls_page.js is the wiring check). Simulated port = the three message handlers of viewer/nlp.js over the REAL PanelControls registry.
//   MUT1 a twig term without the label → the typing check FAILS · MUT2 apply() never runs set() → (b)(d) FAIL · MUT3 the slider's input handler does not notify → (e) FAILS · MUT4 a label that is a synonym → provenance FAILS
//   VACUOUS: a population of 0 (no controls declared, no twigs) → INCONCLUSIVE, never PASS.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const initSqlJs = require(path.join(ROOT, 'node_modules/sql.js'));
const D = require(path.join(ROOT, 'viewer/decoder.js')), MV = require(path.join(ROOT, 'viewer/mesh_volume.js'));
const HG = require(path.join(ROOT, 'common/help/help_grammar.js')), HGuid = require(path.join(ROOT, 'common/help/help_guid.js')), PT = require(path.join(ROOT, 'viewer/provisional_totals.js'));
const rd = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const SRC = { panels: rd('viewer/panels.js'), tools: rd('viewer/tools.js'), measure: rd('viewer/measure.js'), maxq: rd('viewer/maxq_start.js'), html: rd('viewer/viewer.html'), pc: rd('viewer/panel_controls.js'), port: rd('viewer/panel_controls_port.js'), nlp: rd('viewer/nlp.js'), core: rd('nl/nl_core.js') };
const FEAT = JSON.parse(rd('viewer/help/index/en_GB.json')).records.filter(r => r.k === 'pill').map(r => ({ name: r.n, key: (r.a || [])[0] || '' }));
const LOG = fs.createWriteStream(path.join(__dirname, 'witness_controls.log')), L = s => { console.log(s); LOG.write(s + '\n'); };
const sandbox = x => Object.assign({ TalkCore: require(path.join(ROOT, 'common/talk/talk_core.js')), console, setTimeout, clearTimeout, setImmediate, Promise, Map, Set, JSON, Math, Object, Array, String, Number, RegExp, Error, Date, isFinite, parseFloat, parseInt }, x);
const loadMod = src => { const m = { exports: {} }; vm.runInNewContext(src, sandbox({ module: m, exports: m.exports }), { filename: 'mod.js' }); return m.exports; };
const between = (s, a, b, incl) => { const i = s.indexOf(a), j = i < 0 ? -1 : s.indexOf(b, i + a.length); if (i < 0 || j < 0) throw new Error('marker not found: ' + (i < 0 ? a : b).slice(0, 60)); return s.slice(i, j + (incl ? b.length : 0)); };
const memStore = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const wait = async (f, ms = 3000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return true; await new Promise(r => setTimeout(r, 5)); } return !!f(); };

// ── the SLICES of the real source that declare controls (marker → marker) ──
const SLICE = {
  palette: between(SRC.panels, 'function sliderRow(', '// §SHADOW-GROUND MERGE (PILL_DRAWER_REORGANIZATION.md): the old separate'),
  toggles: between(SRC.panels, "if (window.PanelControls) [['night', 'Night']", "console.log('§VISUALFX_EXTEND"),
  shadow: between(SRC.panels, "if (window.PanelControls) PanelControls.declare('palette', { id: 'shadow'", 'function _paint() {'),
  section: between(SRC.tools, '  // Section Cut\n  A.sectionOn = false;', '  // 4D/5D Export'),
  clash: between(SRC.measure, "if (window.PanelControls) PanelControls.declare('clash'", 'A._clashTol.apply(v); } });', true),
};
function fakeEl() { const e = { style: {}, children: [], listeners: {}, className: '', textContent: '', value: '', classList: { add() {}, remove() {}, toggle() {} }, appendChild(c) { e.children.push(c); return c; }, addEventListener(t, f) { (e.listeners[t] = e.listeners[t] || []).push(f); }, setAttribute() {}, remove() {} }; return e; }

// ── the viewer's world: the REAL registry + the REAL declaration code over stubs. mut = { pc, palette, ... } replacement sources ──
function world(mut) {
  mut = mut || {};
  const PC = loadMod(mut.pc || SRC.pc), calls = [], created = [], byId = {};
  const pills = Object.keys(ACT).filter(n => FEATS.includes(ACT[n])).map(n => ({ id: ACT[n], name: n }));   // window._mainPillActions: the action's id and name, read from panels.js
  const NC = (() => { const m = { exports: {} }; vm.runInNewContext(mut.port || SRC.port, sandbox({ module: m, exports: m.exports, window: { PanelControls: PC, _mainPillActions: pills, _isMobile: false } }), { filename: 'panel_controls_port.js' }); return m.exports; })();
  const A = { icon: () => fakeEl(), _ambienceTick: 0, sun: { intensity: 1.4 }, ambient: { intensity: 0.25 }, hemi: { intensity: 0.4 }, renderer: { toneMappingExposure: 0.45 }, markDirty() {}, _shadowGroundKey: 'off',
    buildingCentres: { b: { ix: 0, iy: 0, iz: 0, envelope: 50 } }, ifc2three: (x, y, z) => ({ x, y, z }), collectMeshes: () => [], status: {}, sectionModes: {} };
  const win = { PanelControls: PC, _isMobile: false }, doc = { createElement: () => { const e = fakeEl(); created.push(e); return e; }, getElementById: id => byId[id] || (byId[id] = fakeEl()), addEventListener() {} };
  const stubs = { A, window: win, PanelControls: PC, document: doc, THREE: { Plane: function () { return { normal: { set() {} }, constant: 0 }; }, Vector3: function () {} }, _isMobile: false,
    updateAmbience: v => { calls.push(['ambience', v]); A._ambienceTick = Math.round(Number(v)); },
    updateLighting: (w, v) => { calls.push([w, v]); const x = parseFloat(v); if (w === 'sun') A.sun.intensity = x; else if (w === 'exposure') A.renderer.toneMappingExposure = x; else if (w === 'ambient') A.ambient.intensity = x; else A.hemi.intensity = x; } };
  // Palette sliders (real sliderRow + the five real rows)
  const exist = fakeEl(); vm.runInNewContext('var existing = __e;\n' + (mut.palette || SLICE.palette), sandbox(Object.assign({ __e: exist }, stubs)));
  const slider = id => created.find(e => e.id === id);
  // Palette toggles (real wrapper + declare) over stub actions
  const ACTS = {}; ['night', 'background', 'audio'].forEach(id => { ACTS[id] = { id, platform: id === 'audio' ? 'desktop' : undefined, isActive: () => !!A['_on_' + id], fn: () => { calls.push(['toggle', id]); A['_on_' + id] = !A['_on_' + id]; } }; });
  vm.runInNewContext(SLICE.toggles, sandbox(Object.assign({ _actionById: id => ACTS[id] }, stubs)));
  // Palette Shadow + Ground choice (real declare; cycle = the real _SG_CYCLE order, act.fn = A.toggleShadow)
  const CYC = ['off', 'earth', 'grass', 'paved'], sact = { fn: () => { calls.push(['shadow', 'cycle']); A._shadowGroundKey = CYC[(CYC.indexOf(A._shadowGroundKey) + 1) % 4]; } };
  vm.runInNewContext('var act = __a; function _paint() { calls.push(["paint"]); }\n' + SLICE.shadow, sandbox(Object.assign({ __a: sact }, stubs, { calls })));
  // Section Cut: the REAL tools.js section block (setSectionAxis / applySectionAxis / toggleSection / updateSectionPlane + the declare)
  vm.runInNewContext(SLICE.section, sandbox(stubs));
  // Clash Matrix: the real declare over a stub pair list
  const rule = { tolerance_m: 0.025 }; A._clashTol = { rule, apply: mm => { calls.push(['clash', mm]); rule.tolerance_m = mm / 1000; } }; A._clashListDiv = {};
  vm.runInNewContext(SLICE.clash, sandbox(stubs));
  return { PC, NC, A, calls, slider, byId, ACTS, rule, exist };
}
// feature id ⇄ name, read from the _actions table of panels.js (the same pairs viewer/nlp.js uses: the action's id and its name)
const ACT = {}; for (const m of SRC.panels.matchAll(/\{ id: '([a-z0-9-]+)', consequence: '[a-z]+',\s+name: '([^']+)'/g)) ACT[m[2]] = m[1];
const NAME_OF = {}; Object.keys(ACT).forEach(n => { NAME_OF[ACT[n]] = n; });
const FEATS = ['palette', 'section', 'clash'];

// the simulated port = the three handlers of viewer/nlp.js (controls / set / controls-state on change), over a world's REAL registry
function fakeViewer(ep, b, w) {
  ep.onmessage = e => { const m = e.data; if (m.to && m.to !== 'viewer') return;
    if (m.type === 'hello') ep.postMessage({ type: 'hello-back', from: 'viewer', app: 'viewer', building: b.name, dbUrl: b.url, elements: b.N });
    if (m.type === 'query') { try { const r = b.db.exec(m.sql, m.params || []), x = r[0], rows = x ? x.values : []; ep.postMessage({ type: 'result', id: m.id, columns: x ? x.columns : [], rows, capped: false, total: rows.length }); } catch (err) { ep.postMessage({ type: 'result', id: m.id, error: err.message }); } }
    if (m.type === 'controls' || m.type === 'set') w.NC.handle(m, x => ep.postMessage(x)); } };   // the REAL lazy port code (viewer/panel_controls_port.js): the same call viewer/nlp.js makes
function hub() { const eps = []; return { ep() { const e = { onmessage: null, postMessage(m) { const c = structuredClone(m); eps.forEach(o => { if (o !== e && o.onmessage) setImmediate(() => o.onmessage({ data: c })); }); }, close() {} }; eps.push(e); return e; } }; }
async function linked(coreSrc, b, w) {
  const Core = loadMod(coreSrc), h = hub(); fakeViewer(h.ep(), b, w);
  const core = Core.create({ D, MV, HG, HGuid, PT, channel: h.ep(), storage: memStore(), features: FEAT, helloMs: 2000, log: () => {}, ctlMs: 1500 });
  const st = await core.start(); await core.treeReady(); await core.controlsReady(); return { core, st };
}
const wordsOf = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean);
// the typing truth, independent of the core: the controls whose term has a word starting with each typed word (all but the last must also match a word)
const termsFor = (all, typed) => { const p = wordsOf(typed), lw = p[p.length - 1]; return all.filter(t => { const ws = wordsOf(t); return p.slice(0, -1).every(w => ws.some(x => x.indexOf(w) === 0)) && ws.some(x => x.indexOf(lw) === 0); }); };

(async () => {
  const SQL = await initSqlJs(), db = new SQL.Database(fs.readFileSync(path.join(ROOT, 'modeller/Duplex_extracted.db')));
  const B = { db, name: 'Duplex', url: '../modeller/Duplex_extracted.db', N: db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0] };
  let fail = 0, pass = 0, vac = 0; const ok = (id, c, m) => { if (c) pass++; else fail++; L((c ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  const W = world(), all = W.NC.all();

  // P0: the page's inline scripts compile (a node witness never loads the page; a trailing // comment swallowed code twice)
  { const html = rd('nl/index.html'), blocks = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]), bad = [];
    blocks.forEach((b, i) => { try { new vm.Script('(async () => {' + b + '\n})', { filename: 'nl/index.html#script' + i }); } catch (e) { bad.push(i + ': ' + e.message); } });
    if (!blocks.length) vac++; ok('P0', blocks.length > 0 && !bad.length, `${blocks.length - bad.length} of ${blocks.length} inline script block(s) of nl/index.html compile${bad.length ? ' · ' + bad.join(' | ') : ''}`); }

  // C1 the registry: the controls the CODE builds, counted from the source — Palette = its sliderRow calls + its on/off drawer rows + the Shadow+Ground row; Section = the axis buttons + the slider; Clash = its range input; MaxQ = its inputs
  const nSliderCalls = (SLICE.palette.match(/existing\.appendChild\(sliderRow\(/g) || []).length;
  const extend = between(SRC.panels, 'function _extendVisualFxPanel() {', "console.log('§VISUALFX_EXTEND"), nRows = (extend.match(/_buildDrawerActionRow\(/g) || []).length, nSG = (extend.match(/_buildShadowGroundRow\(/g) || []).length;
  const secBlock = between(SRC.html, '<div id="section-slider-panel">', '<script>'), nAxis = (secBlock.match(/id="sec-axis-[xyz]"/g) || []).length, nRange = (secBlock.match(/type="range"/g) || []).length;
  const nClashRange = (SRC.measure.match(/id="clash-tol-slider" type="range"/g) || []).length;
  const nMaxqInputs = (SRC.maxq.match(/type\s*=\s*['"](range|checkbox|number)['"]|createElement\(['"]input['"]\)|createElement\(['"]select['"]\)/g) || []).length;
  const want = { palette: nSliderCalls + nRows + nSG, section: (nAxis ? 1 : 0) + nRange, clash: nClashRange };
  const got = {}; FEATS.forEach(f => { got[f] = (all[f] || []).length; });
  L(`§CONTROLS counted from the source: Palette ${nSliderCalls} sliders + ${nRows} on/off rows + ${nSG} Shadow+Ground = ${want.palette} · Section ${nAxis} axis buttons (1 choice) + ${nRange} slider = ${want.section} · Clash ${nClashRange} · MaxQ Movie inputs ${nMaxqInputs}`);
  L(`§CONTROLS declared (real code, stubs): ${FEATS.map(f => f + ' ' + got[f] + ' [' + (all[f] || []).map(c => c.id + ':' + c.type).join(', ') + ']').join(' · ')} · maxq ${(all.maxq || []).length}`);
  vac += FEATS.filter(f => !want[f]).length;
  ok('C1', FEATS.every(f => want[f] > 0 && got[f] === want[f]) && (all.maxq || []).length === nMaxqInputs && nMaxqInputs === 0 && !/PanelControls/.test(SRC.maxq),
    `declared == built: ${FEATS.map(f => f + ' ' + got[f] + ' of ${' + want[f] + '}').join(', ').replace(/\$\{|\}/g, '')} · MaxQ Movie: ${nMaxqInputs} option inputs in its code, ${(all.maxq || []).length} declared (it declares none)`);
  ok('C1b', FEATS.every(f => (all[f] || []).every(c => c.label && /\S/.test(c.label) && ['toggle', 'range', 'choice'].includes(c.type) && c.value !== undefined)) && /m\.type === 'controls' \|\| m\.type === 'set'/.test(SRC.nlp) && /A\.lazy\('nlcontrols'\)/.test(SRC.nlp) && /'controls-result'/.test(SRC.port) && /'controls-state'/.test(SRC.port) && /nlcontrols:|_LAZY\.nlcontrols/.test(rd('viewer/main.js')),
    'every control has a non-empty label, a known type and a readable value · viewer/nlp.js routes controls / set to the lazy row nlcontrols (main.js), whose file answers controls-result / controls-state');

  // C2 provenance: a label is words the panel or its `children` text already uses — never a synonym
  const childrenOf = id => { const m = new RegExp("\\{ id: '" + id + "',[^\\n]*\\n(?:[^\\n]*\\n)??[^\\n]*?children: \\[(.*?)\\] \\}", 's').exec(SRC.panels); return m ? [...m[1].matchAll(/name: '([^']+)'/g)].map(x => x[1]).join(' ') : ''; };
  const sgTitle = (/_trlD\('ui_tt_shadow_ground_cycle', '([^']+)'\)/.exec(SRC.panels) || [0, ''])[1], secText = [...secBlock.matchAll(/>([^<>]+)</g)].map(m => m[1]).concat([...secBlock.matchAll(/title="([^"]+)"/g)].map(m => m[1])).join(' ');   // the panel's own visible words: text nodes + titles
  const corpus = { palette: childrenOf('palette') + ' ' + sgTitle, section: childrenOf('section') + ' ' + secText, clash: childrenOf('clash') };
  const prov = (allx, c) => { const out = []; FEATS.forEach(f => { const cw = new Set(wordsOf(c[f])); (allx[f] || []).forEach(x => { const ws = wordsOf(x.label).concat((x.options || []).flatMap(o => wordsOf(o.label))); ws.forEach(w => { if (!cw.has(w)) out.push(f + ' › ' + x.label + ': "' + w + '"'); }); }); }); return out; };
  { const bad = prov(all, corpus); FEATS.forEach(f => { if (!corpus[f].trim()) vac++; });
    ok('C2', FEATS.every(f => corpus[f].trim()) && !bad.length, `every label / option word is in its feature's children text or panel markup (${FEATS.map(f => f + ' corpus ' + wordsOf(corpus[f]).length + ' words').join(', ')})${bad.length ? ' · NOT FOUND: ' + bad.slice(0, 5).join(' | ') : ''}`);
    const W4 = world({ palette: SLICE.palette.replace("label: 'Sun'", "label: 'Brightness'") }), b4 = prov(W4.NC.all(), corpus);
    if (W4.NC.all().palette.map(c => c.label).join() === all.palette.map(c => c.label).join()) { vac++; ok('MUT4', false, 'mutation did not apply — INCONCLUSIVE'); } else ok('MUT4', b4.length > 0, `label "Brightness" (a synonym) → provenance finds ${b4.length} word(s) not in the text: ${b4[0] || ''} (C2 FAILS as it must)`); }

  // C3 (b): for every control: set a value → get() reads it back AND the underlying function received it (stub record)
  const pick = c => c.type === 'toggle' ? !c.value : c.type === 'choice' ? c.options.find(o => o.value !== c.value).value : (() => { const lo = c.min, hi = c.max, st = c.step; return Math.round((lo + (hi - lo) * 0.6) / st) * st; })();
  const c3 = w => { const rows = []; let n = 0, bad = [];
    // the section position needs the cut ON; the clash tolerance needs its list (stub present)
    if (!w.A.sectionOn) w.A.toggleSection();
    FEATS.forEach(f => w.NC.list(f).forEach(c => { n++; const v = pick(c), n0 = w.calls.length, r = w.NC.apply(f, c.id, v), now = w.NC.list(f).find(x => x.id === c.id).value;
      const sameV = c.type === 'range' ? Math.abs(now - v) <= c.step / 2 + 1e-9 : now === v;
      const recv = f === 'section' ? (c.id === 'axis' ? w.A.sectionAxis === v : w.A.sectionPlane.constant === v) : w.calls.length > n0 && w.calls[n0].slice(-1)[0] !== undefined;   // the section block is the REAL tools.js code: its own state is the receipt
      rows.push(`${f}›${c.id}(${c.type}) set ${JSON.stringify(v)} → reads ${JSON.stringify(now)}${w.calls.length > n0 ? ' · fn got ' + JSON.stringify(w.calls[n0].slice(-1)[0]) : ''}`); if (r.error || !sameV || !recv) bad.push(f + '›' + c.id + ' ' + (r.error || 'read ' + now)); }));
    return { n, rows, bad }; };
  { const r = c3(world()); r.rows.forEach(x => L('  §CONTROLS_SET ' + x)); if (!r.n) vac++;
    ok('C3', r.n > 0 && !r.bad.length, `${r.n - r.bad.length} of ${r.n} controls: get(set(v)) == v and the underlying function received v${r.bad.length ? ' · BAD: ' + r.bad.join(' | ') : ''}`);
    const MP = SRC.port.replace('PC().q++; try { c.set(v); }', 'PC().q++; try { /* mutant */ }'), m = c3(world({ port: MP })), srcSame = MP === SRC.port;
    if (srcSame) { vac++; ok('MUT2', false, 'mutation did not apply — INCONCLUSIVE'); } else ok('MUT2', m.bad.length > 0, `apply() never runs set() → ${m.bad.length} of ${m.n} controls fail (C3 FAILS as it must)`); }
  // C3b refusals: out of range / wrong type / not available are errors, the value is unchanged, set() never ran
  { const w = world(), n0 = w.calls.length, v0 = w.NC.list('palette').find(c => c.id === 'sun').value, r1 = w.NC.apply('palette', 'sun', 99), r2 = w.NC.apply('palette', 'night', 'yes'), r3 = w.NC.apply('palette', 'shadow', 'lava'), r4 = w.NC.apply('section', 'position', 3);
    w.A.sectionOn = false; const r5 = w.NC.apply('section', 'position', 3); w.A._clashListDiv = null; const r6 = w.NC.apply('clash', 'tolerance', 10);
    ok('C3b', [r1, r2, r3, r5, r6].every(r => r.error) && w.calls.length === n0 && w.NC.list('palette').find(c => c.id === 'sun').value === v0, `refused without running set: sun 99 → "${r1.error}" · night "yes" → "${r2.error}" · shadow "lava" → "${r3.error}" · section position while the cut is off → "${r5.error}" · clash tolerance with no pair list → "${r6.error}" · calls ${w.calls.length - n0}`); }

  // C4 (c): typing — the core grows exactly the twigs whose label holds a typed word; a qualifier narrows to one; a word in no label grows none
  const c4 = async coreSrc => { const w = world(), { core, st } = await linked(coreSrc, B, w); if (st !== 'linked') return { vac: true };
    const nodes = core.controlNodes(), terms = nodes.map(n => n.term), idx = core.treeIndex(), out = { n: nodes.length, bad: [], rows: [] };
    const listed = FEATS.reduce((a, f) => a + w.NC.list(f).length, 0); out.listed = listed;
    const probes = new Set(); all_words(w).forEach(x => probes.add(x)); probes.add('sun palette'); probes.add('zzqx');
    for (const typed of probes) { const r = core.unfold(typed), got = (r ? r.cands : []).filter(n => n.ctl).map(n => n.term).sort(), all9 = termsFor(core.flat(), typed), want = all9.slice(0, 9).filter(t => terms.indexOf(t) >= 0).sort();   // list 1 shows at most 9 terms (core.narrow's own cap): the truth takes the same first 9 of the independently matched list-2 terms
      if (all9.length > 9) out.capped = (out.capped || []).concat(typed + ' (' + all9.length + ' match, 9 shown)');
      const sprouted = got.every(t => { const nd = idx.get(core.keyFor(t)); return nd && nd.parent && nd.parent.open && nd.parent._kids.includes(nd); }); core.unfold('');
      out.rows.push(`"${typed}" → ${got.length} twig(s) ${JSON.stringify(got)}`); if (JSON.stringify(got) !== JSON.stringify(want) || !sprouted) out.bad.push(`"${typed}" got ${JSON.stringify(got)} want ${JSON.stringify(want)} sprouted=${sprouted}`); }
    const q1 = core.unfold('sun palette'); out.one = q1 ? q1.cands.filter(n => n.ctl).length : -1; core.unfold(''); out.none = core.unfold('zzqx') ? core.unfold('zzqx').cands.filter(n => n.ctl).length : -1; core.unfold('');
    if (out.capped) L('  §CONTROLS_TYPE_CAP list 1 holds 9 terms at most: ' + out.capped.join(' · '));
    out.groups = core.l2().map(g => g.name + ' ' + g.terms.length); core.close(); return out; };
  const all_words = w => { const s = new Set(); FEATS.forEach(f => w.NC.list(f).forEach(c => wordsOf(c.label).forEach(x => s.add(x)))); ['palette', 'section', 'clash'].forEach(x => s.add(x)); return s; };
  { const r = await c4(SRC.core); r.rows.forEach(x => L('  §CONTROLS_TYPE ' + x)); if (r.vac || !r.n) vac++;
    ok('C4', !r.vac && r.n > 0 && r.n === r.listed && !r.bad.length && r.one === 1 && r.none === 0, `${r.n} twigs == ${r.listed} declared · ${r.rows.length} typed words: twigs == the labels' own words (independent) and sprouted under their feature · "sun palette" → ${r.one} twig · "zzqx" → ${r.none} · list 2 groups ${r.groups}${r.bad.length ? ' · BAD ' + r.bad.slice(0, 3).join(' | ') : ''}`);
    const mut = SRC.core.replace("var term = c.label + ' \\u00b7 ' + f.name", "var term = f.name + ' \\u00b7 ' + f.name");
    if (mut === SRC.core) { vac++; ok('MUT1', false, 'mutation did not apply — INCONCLUSIVE'); } else { const m = await c4(mut); ok('MUT1', m.bad.length > 0 || m.one !== 1, `twig term without the label → ${m.bad.length} typed word(s) mismatch (e.g. ${m.bad[0] || 'sun palette → ' + m.one + ' twig(s)'}) (C4 FAILS as it must)`); } }

  // C5 (d): `set` through the port — the viewer value changes, the twig shows it, the conversation records it; a refusal keeps the old value
  const c5 = async coreSrc => { const w = world(), { core } = await linked(coreSrc, B, w), res = {};
    const nd = t => core.controlNodes().find(n => n.term === t);
    const sun = nd('Sun · Palette'), night = nd('Night · Palette'), sg = nd('Shadow + Ground · Palette'), tol = nd('Tolerance · Clash Matrix'), axis = nd('Axis · Section Cut');
    res.have = !!(sun && night && sg && tol && axis);
    if (!res.have) { core.close(); return res; }
    core.setControl(sun, 3); await wait(() => core.S.log.some(t => t.q === sun.term && t.kind === 'heard')); res.sun = [w.A.sun.intensity, sun.sub, core.S.log.slice(-1)[0].text];
    core.setControl(night, true); await wait(() => night.sub === 'ON'); res.night = [!!w.A._on_night, night.sub];
    core.setControl(sg, 'paved'); await wait(() => sg.sub === 'Paved'); res.sg = [w.A._shadowGroundKey, sg.sub];
    core.setControl(tol, 40); await wait(() => tol.sub === '40'); res.tol = [w.rule.tolerance_m * 1000, tol.sub];
    core.setControl(axis, 'Z'); await wait(() => axis.sub === 'Z axis (depth)'); res.axis = [w.A.sectionAxis, axis.sub];
    const n0 = core.S.log.length; core.setControl(sun, 99); await wait(() => core.S.log.length > n0); const last = core.S.log.slice(-1)[0]; res.refuse = [last.kind, last.text, w.A.sun.intensity, sun.sub];
    core.close(); return res; };
  { const r = await c5(SRC.core); if (!r.have) { vac++; ok('C5', false, 'twigs missing — INCONCLUSIVE'); } else {
    L('  §CONTROLS_PORT ' + JSON.stringify(r));
    ok('C5', r.sun[0] === 3 && r.sun[1] === '3.00' && /Sun . Palette = 3.00/.test(r.sun[2]) && r.night[0] === true && r.night[1] === 'ON' && r.sg[0] === 'paved' && r.sg[1] === 'Paved' && r.tol[0] === 40 && r.tol[1] === '40' && r.axis[0] === 'Z' && r.refuse[0] === 'refusal' && r.refuse[2] === 3 && r.refuse[3] === '3.00',
      `NL set → viewer: sun ${r.sun[0]} (twig "${r.sun[1]}") · night ${r.night[0]} (twig ${r.night[1]}) · shadow ${r.sg[0]} (twig ${r.sg[1]}) · clash tol ${r.tol[0]} mm · section axis ${r.axis[0]} · set sun 99 → ${r.refuse[0]} "${r.refuse[1]}", viewer still ${r.refuse[2]}, twig ${r.refuse[3]}`); }
    const mut = SRC.port.replace('PC().q++; try { c.set(v); }', 'PC().q++; try { /* mutant */ }'); const wm = world({ port: mut });
    { const { core } = await linked(SRC.core, B, wm), sun = core.controlNodes().find(n => n.term === 'Sun · Palette'); core.setControl(sun, 3); await wait(() => core.S.log.some(t => t.q === sun.term), 800);
      ok('MUT2b', wm.A.sun.intensity !== 3 && sun.sub !== '3.00', `apply() never runs set() → viewer sun ${wm.A.sun.intensity}, twig "${sun.sub}" (C5 FAILS as it must)`); core.close(); } }

  // C6 (e): a canvas-side change (the panel's own slider input event / the row's own fn) → the twig shows it
  const c6 = async (mutSlice, mutPort) => { const w = world(Object.assign(mutSlice ? { palette: mutSlice } : {}, mutPort ? { port: mutPort } : {})), { core } = await linked(SRC.core, B, w), nd = t => core.controlNodes().find(n => n.term === t), sun = nd('Sun · Palette'), night = nd('Night · Palette'), pos = nd('Cut position · Section Cut'), res = {};
    const sl = w.slider('sl-sun'); sl.value = '2.5'; (sl.listeners.input || []).forEach(f => f()); await wait(() => sun.sub === '2.50', 800); res.sun = [w.A.sun.intensity, sun.sub];
    // the row's own fn flips it (a key / click); sync() is what the key / pointer listeners run
    w.NC.sync(); w.ACTS.night.fn(); w.NC.sync(); await wait(() => night.sub === 'ON', 800); res.night = [!!w.A._on_night, night.sub];
    w.A.toggleSection(); w.A.updateSectionPlane('12.5'); await wait(() => pos.ctl.available === true && /^12\.\d/.test(pos.sub), 800); res.pos = [w.A.sectionPlane.constant, pos.sub, pos.ctl.available];
    core.close(); return res; };
  { const r = await c6();
    ok('C6', r.sun[0] === 2.5 && r.sun[1] === '2.50' && r.night[0] === true && r.night[1] === 'ON' && r.pos[0] === 12.5 && /^12\.\d/.test(r.pos[1]) && r.pos[2] === true, `canvas → twig: slider moved to 2.5 → twig "${r.sun[1]}" · Night row clicked → twig ${r.night[1]} · cut slider 12.5 (cut turned on) → twig "${r.pos[1]}" available ${r.pos[2]}`);
    const listens = /\['keyup', 'pointerup'\]/.test(SRC.port) && /addEventListener\(t,/.test(SRC.port);
    ok('C6b', listens, 'panel_controls_port.js listens to keyup + pointerup (debounced) and runs sync() once the NL tab has asked: a key, a row click or other code that flips a control is announced');
    const mutP = SRC.port.replace('if (k in seen && seen[k] !== v) PC().notify(f, c.id); else seen[k] = v;', 'seen[k] = v;');
    if (mutP === SRC.port) { vac++; ok('MUT5', false, 'mutation did not apply — INCONCLUSIVE'); } else { const m = await c6(null, mutP); ok('MUT5', m.night[1] !== 'ON', `sync() announces nothing → Night flipped on the canvas (viewer ${m.night[0]}) but twig "${m.night[1]}" (C6 FAILS as it must)`); }
    const mutS = SLICE.palette.replace("if (ctl && window.PanelControls) PanelControls.notify('palette', ctl.id);", '');
    if (mutS === SLICE.palette) { vac++; ok('MUT3', false, 'mutation did not apply — INCONCLUSIVE'); } else { const m = await c6(mutS); ok('MUT3', m.sun[1] !== '2.50', `the slider's input handler does not notify → viewer ${m.sun[0]} but twig "${m.sun[1]}" (C6 FAILS as it must)`); } }

  // C7: the whole existing set must not be disturbed — a viewer that answers no `controls` (an older viewer) leaves the tree as before: zero control twigs, no extra group
  { const Core = loadMod(SRC.core), h = hub(), ep = h.ep(); const base = fakeViewer(ep, B, world()); const orig = ep.onmessage; ep.onmessage = e => { if (e.data.type === 'controls') return; orig(e); };
    const core = Core.create({ D, MV, HG, HGuid, PT, channel: h.ep(), storage: memStore(), features: FEAT, helloMs: 2000, log: () => {}, ctlMs: 300 }); await core.start(); await core.treeReady(); await core.controlsReady();
    ok('C7', core.controlNodes().length === 0 && !core.l2().some(g => g.name === 'Controls'), `an app that does not answer \`controls\` → ${core.controlNodes().length} twigs, group Controls ${core.l2().some(g => g.name === 'Controls') ? 'PRESENT' : 'absent'} (the tree is not held up: treeReady already resolved)`); core.close(); }
    // C8 ("Help me", G17): the lazy port answers `help` with the viewer's own help for questions — Find, in Ask mode
    { const c8 = (src) => { const fc = { find: 0, ask: 0 }, out = []; const m = { exports: {} };
        vm.runInNewContext(src, sandbox({ module: m, exports: m.exports, window: { PanelControls: null, _mainPillActions: [], APP: { openFindPanel: () => { fc.find++; } }, document: { querySelector: q => (q === '#find-mode-ask' ? { click: () => { fc.ask++; } } : null), addEventListener() {} } } }), { filename: 'panel_controls_port.js' });
        try { m.exports.handle({ type: 'help', to: 'viewer' }, x => out.push(x)); } catch (e) { out.push({ error: 'threw ' + e.message }); }
        return { fc, out }; };
      const r = c8(SRC.port);
      ok('C8', r.fc.find === 1 && r.fc.ask === 1 && r.out.length === 1 && r.out[0].type === 'asked' && r.out[0].q === 'help me' && /Find/.test(r.out[0].summary || ''), `help → openFindPanel ${r.fc.find}x, Ask clicked ${r.fc.ask}x · ${JSON.stringify(r.out)}`);
      const cut = SRC.port.replace("if (m.type === 'help') {", "if (false) {");
      const m8 = cut === SRC.port ? null : c8(cut); ok('MUT6', !!m8 && m8.fc.find === 0, `help branch removed → openFindPanel ${m8 ? m8.fc.find : '?'}x (C8 FAILS as it must)`); }

  const verdict = vac ? 'INCONCLUSIVE (' + vac + ' vacuous / unapplied)' : fail ? 'FAIL' : 'PASS';
  L(`\nW-NL-CONTROLS ${verdict} ${pass}/${pass + fail}`);
  process.exitCode = verdict === 'PASS' ? 0 : 1; LOG.end(() => process.exit(process.exitCode));
})().catch(e => { L('FAIL CRASH ' + (e && e.stack || e)); L('\nW-NL-CONTROLS FAIL crash'); setTimeout(() => process.exit(1), 50); });
