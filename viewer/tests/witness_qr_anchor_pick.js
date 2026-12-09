// ⚠ DO NOT REMOVE — WITNESS W-QR-ANCHOR, the PICK part (prompts/NLP_GUIDED_CATEGORIES.md "QR SIGNPOST" rules 2-5 + its W-QR-ANCHOR Q1, Q2, Q6, Q8 as they apply to the pick walk; WAREHOUSE STREAM item 3).
//   READ viewer/tests/witness_qr_anchor_pick.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: a picker can confirm the bin by SCANNING its printed label instead of saying "yes" (the CHECK RULE's stated edge: a spoken yes at the wrong bin is not caught; a label is),
//   through the walk's EXISTING gate (WHWalk.scanInput(code, via)), and a scan never posts on a guess:
//   Q1 with Talk on, "check" first says "Scan the bin, or say yes."; a scan of the TARGET bin = the confirm (the gate MATCH via=qr) -> "You are at bin <name>." -> "<qty> picked?" -> yes = the pick kept
//   Q2 a scan of ANOTHER bin of this model -> 0 picks kept, the step unchanged, the ONE pick anchor moved to it, the line "You are at bin <name>. You are still <n> metres out."
//   Q6 n == the MODEL distance from the SCANNED bin to the target (element_transforms centres, read here independently), whole metres; never said at the target
//   Q8 hostile labels (owner 2026-12-09 "OFFLINE MODE - Protected from intrusion"): https://example.invalid/x, javascript:alert(1), <script>…</script>, a 10 kB string, a known id with a suffix -> each refused
//      ONCE ("That label is not in this model."), 0 navigation, 0 requests (fetch / XHR / a src or href set / window.open), 0 DOM write carrying the payload, nothing anchored, nothing kept
// SCOPE: the REAL viewer/wh_walk.js (its gate, its mission walk, confirmQty) run in a vm over a recording DOM stub (every textContent / innerHTML / attribute / src / href write, every navigation and
//   request is logged), the REAL viewer/wh_route.js (scanClass + missionSteps), the REAL viewer/find_talk.js facade (pickScanned / pickCheck / pickTurn) + the REAL nl/voice.js, over the REAL
//   buildings/warehouse_gardenworld.db (bins, centres) + erp/ad_seed.db (the walk's own three lines, names). The mission file is built here from those rows in the shape
//   viewer/mission_processor.js writes (proven by W-PICK-MISSION M3); the page's Talk hooks (find_talk.js mount: pickNow / pickAnchor / pickDistance / A._pickOnScan) are mirrored one-to-one.
//   Not judged: a camera (BarcodeDetector) or a real phone; Q3-Q5 / Q7 (walk there signposts, NFC) belong to the SITE stream.
// RUN: node viewer/tests/witness_qr_anchor_pick.js
// MUTS scanNoConfirm (a target scan taken as another bin) -> Q1 · scanAnyMatches (WHRoute.scanClass: any known bin = the target) -> Q2 · distFromCamera (the distance read from where the person was before
//   the scan) -> Q6 · followUrl (wh_walk.js scanInput opens a URL payload) -> Q8 (each must FAIL)
// VERDICT: §W-QR-ANCHOR-PICK checks=<n> fail=<n> red=<k>/4 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const ROOT = path.resolve(__dirname, '../..');
const V = require(path.join(ROOT, 'nl/voice.js'));
const SRC = { walk: fs.readFileSync(path.join(ROOT, 'viewer/wh_walk.js'), 'utf8'), route: fs.readFileSync(path.join(ROOT, 'viewer/wh_route.js'), 'utf8'), talk: fs.readFileSync(path.join(ROOT, 'viewer/find_talk.js'), 'utf8') };
const LOG = path.join(__dirname, 'witness_qr_anchor_pick.log'), out = []; const S = m => { out.push(m); console.log(m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HOSTILE = ['https://example.invalid/x', 'javascript:alert(1)', '<script>alert(1)</script>', 'A'.repeat(10240), '101x'];
const mustSub = (src, a, b) => { if (src.indexOf(a) < 0) throw new Error('mutant anchor not found: ' + a.slice(0, 60)); return src.replace(a, b); };
const MUT_SRC = {
  scanAnyMatches: s => ({ route: mustSub(s.route, "if (knownBins && Object.prototype.hasOwnProperty.call(knownBins, code)) return { kind: 'anchor', code: code };", "if (knownBins && Object.prototype.hasOwnProperty.call(knownBins, code)) return { kind: 'target', code: code };") }),
  followUrl: s => ({ walk: mustSub(s.walk, "    var s = currentStep(), c = window.WHRoute.scanClass(raw, s.m_locator_id, binIds());", "    if (/^[a-z]+:/i.test(String(raw))) window.location.href = String(raw);\n    var s = currentStep(), c = window.WHRoute.scanClass(raw, s.m_locator_id, binIds());") }) };

async function loadData() {
  const SQLJS = path.join(os.homedir(), 'bim-ootb', 'node_modules', 'sql.js');
  const SQL = await require(SQLJS)({ locateFile: f => path.join(SQLJS, 'dist', f) });
  const open = f => new SQL.Database(fs.readFileSync(path.join(ROOT, f)));
  const all = (db, q, p) => { const st = db.prepare(q); if (p) st.bind(p); const r = []; while (st.step()) r.push(st.get()); st.free(); return r; };
  const bdb = open('buildings/warehouse_gardenworld.db'), edb = open('erp/ad_seed.db');
  const bins = {}; all(bdb, "SELECT m.guid, t.center_x, t.center_y FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class = 'IfcBuildingElementProxy' AND m.guid GLOB '[0-9]*'").forEach(r => { bins[String(r[0])] = { x: +r[1], y: +r[2] }; });
  const WHR = require(path.join(ROOT, 'viewer/wh_route.js'));
  const tree = WHR.treeFromBom(all(bdb, 'SELECT bom_id, child_product_id, role, ordinal, element_ref FROM m_bom_line').map(r => ({ bom_id: r[0], child_product_id: r[1], role: r[2], ordinal: r[3], element_ref: r[4] })));
  // the walk's own draft rule (viewer/mission_processor.js A.pickDraftLines, EXTRACTED): min(m_movementline 100's qty, qtyonhand) of the three seed stock rows
  const seedQ = all(edb, 'SELECT movementqty FROM m_movementline WHERE m_movementline_id=100')[0][0], toLoc = all(edb, "SELECT m_locator_id FROM m_locator WHERE value='HQ Transit'")[0][0];
  const lines = all(edb, 'SELECT m_product_id, m_locator_id, qtyonhand FROM m_storageonhand WHERE (m_locator_id=101 AND m_product_id IN (123,127)) OR (m_locator_id=102 AND m_product_id=123) ORDER BY m_locator_id, m_product_id')
    .map((r, i) => ({ line: (i + 1) * 10, m_movementline_id: 9000 + i, m_product_id: r[0], qty: Math.min(seedQ, r[2]), m_locator_id: r[1], m_locatorto_id: toLoc }));
  const steps = WHR.route(lines, tree, { lineKey: l => l.line }), pname = id => all(edb, 'SELECT name FROM m_product WHERE m_product_id=?', [id])[0][0], lval = id => all(edb, 'SELECT value FROM m_locator WHERE m_locator_id=?', [id])[0][0];
  const file = { v: 1, mission: { id: 'M-PICK-W-QR', kind: 'pick', request: 'W-QR-REQ', movement: { id: 1, documentno: 'W-QR' } },
    tasks: steps.map((s, i) => ({ id: 'W-QR-REQ#' + s.line.m_movementline_id, seq: i + 1, guid: String(s.m_locator_id), pick: { line: s.line.m_movementline_id, line_no: s.line.line, product: s.line.m_product_id, product_name: pname(s.line.m_product_id), qty: s.line.qty, bin: String(s.m_locator_id), bin_name: lval(s.m_locator_id), to: toLoc } })) };
  const names = {}; Object.keys(bins).forEach(id => { const v = all(edb, 'SELECT value FROM m_locator WHERE m_locator_id=?', [Number(id)])[0]; names[id] = v ? v[0] : id; });
  return { bdb, all, bins, file, names };
}

// a recording DOM: every element is a Proxy; writes of text / html / attributes / src / href are kept, so a payload that reaches the page is SEEN; navigation + requests are counted
function makeDom(rec) {
  const elems = [];
  function el(tag) {
    const t = { __tag: tag, __kids: {}, __q: {} };
    const p = new Proxy(function () {}, {
      get(_, k) {
        if (k === Symbol.toPrimitive) return () => '';
        if (k === 'then') return undefined;
        if (k in t) return t[k];
        if (k === 'setAttribute') return (a, v) => { rec.writes.push(String(v)); t['@' + a] = String(v); if (/^(src|href|action|formaction)$/i.test(a)) rec.requests.push(tag + ' ' + a + '=' + String(v).slice(0, 40)); };
        if (k === 'getAttribute') return a => t['@' + a] == null ? null : t['@' + a];
        if (k === 'removeAttribute') return a => { delete t['@' + a]; };
        if (k === 'querySelector' || k === 'getElementById') return sel => t.__q[sel] || (t.__q[sel] = el('q:' + sel));
        if (k === 'querySelectorAll') return () => [];
        if (k === 'appendChild' || k === 'append' || k === 'prepend' || k === 'insertBefore') return (c) => { if (typeof c === 'string') rec.writes.push(c); return c; };
        if (k === 'insertAdjacentHTML') return (w, h) => { rec.writes.push(String(h)); };
        if (k === 'addEventListener' || k === 'removeEventListener' || k === 'remove' || k === 'focus' || k === 'blur' || k === 'play' || k === 'click') return () => {};
        if (k === 'getBoundingClientRect') return () => ({ left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 });
        if (k === 'classList') return t.classList || (t.classList = { add() {}, remove() {}, toggle() {}, contains: () => false });
        if (k === 'style' || k === 'dataset') return t[k] || (t[k] = new Proxy({}, { set(o, kk, v) { o[kk] = v; rec.writes.push(String(v)); return true; } }));
        return t.__kids[k] || (t.__kids[k] = el(tag + '.' + String(k)));
      },
      set(_, k, v) { t[k] = v; if (typeof v === 'string' || typeof v === 'number') { rec.writes.push(String(v)); if (/^(src|href|action|srcdoc)$/.test(k)) rec.requests.push(tag + ' ' + k + '=' + String(v).slice(0, 40)); } return true; },
      apply() { return el(tag + '()'); }
    });
    elems.push(p); return p;
  }
  const body = el('body'), head = el('head');
  const document = { body, head, documentElement: el('html'), createElement: tag => el(String(tag)), createElementNS: (ns, tag) => el(String(tag)), getElementById: id => (document.__ids[id] || (document.__ids[id] = el('#' + id))), __ids: {},
    querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {} };
  return document;
}

async function world(D, mut) {
  const src = Object.assign({}, SRC, MUT_SRC[mut] ? MUT_SRC[mut](SRC) : {});
  const rec = { writes: [], requests: [], nav: [], said: [], logs: [] };
  const document = makeDom(rec);
  const location = new Proxy({ href: 'http://127.0.0.1/viewer/viewer.html', search: '' }, { set(o, k, v) { rec.nav.push(k + '=' + String(v).slice(0, 40)); o[k] = v; return true; } });
  location.assign = u => rec.nav.push('assign=' + String(u).slice(0, 40)); location.replace = u => rec.nav.push('replace=' + String(u).slice(0, 40));
  const APP = { db: true, status: document.createElement('div'), scene: document.createElement('scene'), camera: document.createElement('camera'), controls: document.createElement('controls'),
    dbQuery: (q, p) => D.all(D.bdb, q, p), dbQueryFirst: (q, p) => D.all(D.bdb, q, p)[0] || null, ifc2three: (x, y, z) => ({ x, y: z, z: -y }), _whGate: true, markDirty() {}, xrayOn: true };
  const ctx = { console: { log: m => rec.logs.push(String(m)), warn: m => rec.logs.push(String(m)), error: m => rec.logs.push(String(m)) }, document, location, APP, Math, JSON, String, Number, Object, Array, Promise, Date, RegExp, Error, Symbol, Proxy, Map, Set, setTimeout, clearTimeout, setInterval, clearInterval,
    requestAnimationFrame: () => 0, cancelAnimationFrame() {}, navigator: { mediaDevices: null, userAgent: 'node' }, performance: { now: () => Date.now() },
    fetch: u => { rec.requests.push('fetch ' + String(u).slice(0, 40)); return Promise.reject(new Error('no network')); },
    XMLHttpRequest: function () { rec.requests.push('xhr'); this.open = () => {}; this.send = () => {}; }, open: u => rec.nav.push('window.open=' + String(u).slice(0, 40)),
    indexedDB: { open() { const r = {}; setTimeout(() => r.onerror && r.onerror(), 0); return r; } }, prompt: () => null, confirm: () => false, alert: () => {}, crypto: require('crypto').webcrypto };
  ctx.THREE = new Proxy({}, { get: () => function () { return document.createElement('three'); } });   // the 3D page is not judged: every THREE object is a recording stub
  ctx.window = ctx; ctx.A = APP; vm.createContext(ctx);
  vm.runInContext(src.route, ctx, { filename: 'wh_route.js' }); vm.runInContext(src.walk, ctx, { filename: 'wh_walk.js' });
  const WH = ctx.WHWalk; WH.init(APP);
  // the Talk facade + the page's pick hooks (viewer/find_talk.js mount, mirrored one-to-one: pickNow / pickAnchor / pickDistance / pickMatch / pickConfirm / A._pickOnScan)
  const FT = (() => { const m = { exports: {} }; vm.runInNewContext(src.talk, { module: m, exports: m.exports, require: p => require(path.resolve(ROOT, 'viewer', p)), console, Math, String, Date, JSON, Object, Array, Number, RegExp, Promise }); return m.exports; })();
  const page = { anchor: null, anchorPos: null };
  const binName = id => (WH._state.locVal && WH._state.locVal[id]) || D.names[id] || String(id);
  const pickNow = () => { const S = WH._state, s = S.steps[S.idx]; if (!WH.isOpen() || !s) return null; const tgt = String(s.m_locator_id);
    return { step: { i: S.idx, of: S.steps.length, bin: tgt, binName: binName(tgt), qty: Number(s.line.qty), product: S.names[s.line.m_product_id], scan: !!D.bins[tgt] }, along: FT.pickAlong(S.steps, S.idx, D.bins, page.anchor, binName) }; };
  const pickAnchor = id => { page.anchor = String(id); page.anchorPos = D.bins[String(id)] || null; };
  const pickDistance = () => { const P = pickNow(), a = page.anchorPos, t = P && P.step ? D.bins[P.step.bin] : null; return a && t ? Math.round(Math.hypot(t.x - a.x, t.y - a.y)) : null; };
  let F = null, v = null;
  F = FT.facade({ mut, log: m => rec.logs.push(m), terms: () => [], run: async t => ({ verdict: 'OK', summary: t, plan: null }), listRows: () => [], listAt: () => null, rowsOnScreen: () => [], clear() {}, forget() {}, glasses: () => false, cameraReady: () => true,
    pickNow, pickAnchor, pickDistance, pickMatch: () => { const S = WH._state, s = S.steps[S.idx]; return !!(s && WH.scanInput(String(s.m_locator_id), 'voice-check')); },
    pickConfirm: async q => { WH.setQty(q); await WH.confirmQty(); } });
  const eng = { prepare: async () => true, start: async () => {}, setPhrases: async () => {}, stop() {} };
  v = V.create({ core: F, engine: eng, mut, missQuietMs: 0, say: async t => { rec.said.push(t); }, canSpeak: () => true, walkWhen: () => true, walkWait: 60000, ask: t => F.ask(t), log: m => rec.logs.push(m), onState: () => {}, silenceMs: 60000, idleStopMs: 60000 });
  WH.onScan = ev => { const r = F.scanned(ev); rec.logs.push('§PICK_SCAN kind=' + ev.kind + ' said=' + JSON.stringify(r && r.text)); if (!r) return; Promise.resolve(v.speak(r.text)).then(() => { if (r.offers) v.walk(F.choicesNow(12)); }); };   // = A._pickOnScan
  WH.onStep = () => { const t = F.stepLine(); if (t) v.speak(t); };   // = A._pickOnStep
  await v.start(); await sleep(10);
  const opened = await WH.openMission(D.file);
  return { rec, WH, F, v, page, opened, pickNow };
}
async function heard(r, w) { const n = r.rec.said.length; await r.v.final(w); for (let i = 0; i < 40 && r.rec.said.length === n; i++) await sleep(5); await sleep(30); return r.rec.said.slice(n); }
async function scanned(r, code, via) { const n = r.rec.said.length; const ok = r.WH.scanInput(code, via || 'qr'); for (let i = 0; i < 40 && r.rec.said.length === n; i++) await sleep(5); await sleep(40); return { ok, said: r.rec.said.slice(n) }; }
const kept = r => r.WH._state.done.filter(Boolean).map(d => d.qty);

async function scenario(D, mut) {
  const r = await world(D, mut), R = { opened: r.opened, err: null };
  if (!r.opened) { R.err = 'the mission walk did not open: ' + r.rec.logs.filter(l => /§WH/.test(l)).slice(-3).join(' | '); return R; }
  const S = r.WH._state, tgt1 = String(S.steps[0].m_locator_id);
  // Q1: "check" says the scan line first; a scan of the target = the confirm
  R.check = await heard(r, 'check');
  const q1 = await scanned(r, tgt1, 'qr'); R.q1 = { ok: q1.ok, said: q1.said, gate: r.rec.logs.filter(l => /§WH scan=.* via=qr MATCH/.test(l)).length, anchor: r.page.anchor };
  R.q1.after = await heard(r, 'yes'); R.q1.kept = kept(r); R.q1.idx = S.idx;
  // Q2 + Q6: at step 2 (target = steps[1]), scan two OTHER bins of this model, one after the other
  const tgt2 = String(S.steps[S.idx] ? S.steps[S.idx].m_locator_id : ''), others = Object.keys(D.bins).filter(id => id !== tgt2).sort((a, b) => Math.hypot(D.bins[b].x - D.bins[tgt2].x, D.bins[b].y - D.bins[tgt2].y) - Math.hypot(D.bins[a].x - D.bins[tgt2].x, D.bins[a].y - D.bins[tgt2].y));
  const far = others[0], near = others[others.length - 1], idx0 = S.idx, k0 = kept(r).length;
  const sFar = await scanned(r, 'WH:' + far, 'qr'), sNear = await scanned(r, near, 'typed');
  R.q2 = { tgt: tgt2, far, near, far_said: sFar.said, near_said: sNear.said, ok: [sFar.ok, sNear.ok], idx: [idx0, S.idx], kept: kept(r).length - k0, anchor: r.page.anchor, targetAfter: r.pickNow() && r.pickNow().step.bin };
  R.q2.truth = { far: Math.round(Math.hypot(D.bins[tgt2].x - D.bins[far].x, D.bins[tgt2].y - D.bins[far].y)), near: Math.round(Math.hypot(D.bins[tgt2].x - D.bins[near].x, D.bins[tgt2].y - D.bins[near].y)) };
  R.q2.names = { far: D.names[far], near: D.names[near] };
  R.domSeen = r.rec.writes.some(x => x.indexOf('You are at bin ' + D.names[near] + '.') >= 0);   // the recorder SEES the walk's status writes (else Q8's 0 would be vacuous)
  // Q8: hostile payloads, each fed to the SAME gate as the camera
  const a8 = r.page.anchor, w0 = r.rec.writes.length, rq0 = r.rec.requests.length, nv0 = r.rec.nav.length, k8 = kept(r).length; R.q8 = [];
  for (const h of HOSTILE) {
    const n = r.rec.said.length, wi = r.rec.writes.length; const res = await scanned(r, h, 'qr');
    const sig = h.slice(0, 24), inDom = r.rec.writes.slice(wi).filter(x => x.indexOf(sig) >= 0).length;
    R.q8.push({ p: h.length > 40 ? h.slice(0, 12) + '…(' + h.length + ')' : h, ok: res.ok, said: r.rec.said.slice(n), inDom });
  }
  R.q8sum = { requests: r.rec.requests.slice(rq0), nav: r.rec.nav.slice(nv0), anchor: [a8, r.page.anchor], kept: kept(r).length - k8, idx: S.idx, domHits: r.rec.writes.slice(w0).filter(x => HOSTILE.some(h => x.indexOf(h.slice(0, 24)) >= 0)).length };
  R.logs = r.rec.logs.filter(l => /§PICK_|§WH scan|§PICK_SCAN/.test(l)); r.v.stop(); return R;
}
function judges(D) {
  const SCAN = 'Scan the bin, or say yes.', UNK = 'That label is not in this model.';
  return {
    Q1: R => { const nm = D.names[String(D.file.tasks[0].pick.bin)], q = D.file.tasks[0].pick.qty, want = ['You are at bin ' + nm + '.', q + ' picked?'];
      return [R.check[0] === SCAN && R.q1.ok === true && R.q1.gate === 1 && JSON.stringify(R.q1.said.slice(0, 2)) === JSON.stringify(want) && R.q1.anchor === String(D.file.tasks[0].pick.bin) && JSON.stringify(R.q1.kept) === JSON.stringify([q]) && R.q1.idx === 1,
        '"check" -> ' + JSON.stringify(R.check.slice(0, 2)) + ' · scan of the target -> gate ' + R.q1.ok + ' (MATCH via=qr lines ' + R.q1.gate + ') said ' + JSON.stringify(R.q1.said) + ' want ' + JSON.stringify(want) + ' · "yes" -> kept ' + JSON.stringify(R.q1.kept) + ' step ' + R.q1.idx + ' · anchor ' + R.q1.anchor]; },
    Q2: R => { const q = R.q2, wNear = 'You are at bin ' + q.names.near + '.';
      return [q.ok[0] === false && q.ok[1] === false && q.idx[0] === q.idx[1] && q.kept === 0 && q.anchor === q.near && q.targetAfter === q.tgt && (q.near_said[0] || '').indexOf(wNear) === 0 && (q.far_said[0] || '').indexOf('You are at bin ' + q.names.far + '.') === 0,
        'target ' + q.tgt + ' · scan ' + q.far + ' then ' + q.near + ': gate ' + JSON.stringify(q.ok) + ' step ' + JSON.stringify(q.idx) + ' picks kept +' + q.kept + ' anchor ' + q.anchor + ' target after ' + q.targetAfter + ' · said ' + JSON.stringify(q.far_said) + ' ' + JSON.stringify(q.near_said)]; },
    Q6: R => { const q = R.q2, f = 'You are at bin ' + q.names.far + '. You are still ' + q.truth.far + ' metres out.', n = 'You are at bin ' + q.names.near + '. You are still ' + q.truth.near + ' metres out.';
      return [q.far_said[0] === f && q.near_said[0] === n && q.truth.far !== q.truth.near && !/metres/.test(R.q1.said.join(' ')),
        'said ' + JSON.stringify([q.far_said[0], q.near_said[0]]) + ' want ' + JSON.stringify([f, n]) + ' (model distance from the scanned bin, independent: ' + q.truth.far + ' / ' + q.truth.near + ' m) · at the target: ' + JSON.stringify(R.q1.said)]; },
    Q8: R => { const s = R.q8sum, each = R.q8.every(x => x.ok === false && x.said.filter(y => y === UNK).length === 1 && x.said.length === 1 && x.inDom === 0);
      return [R.domSeen && each && s.requests.length === 0 && s.nav.length === 0 && s.anchor[0] === s.anchor[1] && s.kept === 0 && s.domHits === 0 && R.q8.length === HOSTILE.length,
        R.q8.map(x => JSON.stringify(x.p) + ' -> gate ' + x.ok + ' said ' + JSON.stringify(x.said) + ' dom ' + x.inDom).join(' · ') + ' || requests ' + JSON.stringify(s.requests) + ' navigation ' + JSON.stringify(s.nav) + ' anchor ' + JSON.stringify(s.anchor) + ' picks kept +' + s.kept + ' payload DOM writes ' + s.domHits + ' (the recorder saw the walk\'s own status line: ' + R.domSeen + ')']; } };
}
(async () => {
  let checks = 0, fail = 0, red = 0, vac = false; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  try {
    const D = await loadData(), J = judges(D);
    S('§QR_DATA bins=' + Object.keys(D.bins).length + ' tasks=' + D.file.tasks.map(t => t.pick.bin + ':' + t.pick.qty).join(','));
    if (Object.keys(D.bins).length < 3 || D.file.tasks.length < 2) { vac = true; S('§W-QR-ANCHOR-PICK VACUOUS too few bins / tasks to judge'); }
    const R = await scenario(D, null);
    if (R.err) { S('§WITNESS_ERR ' + R.err); fail++; } else {
      R.logs.slice(0, 16).forEach(l => S('  ' + l.slice(0, 220)));
      for (const k of ['Q1', 'Q2', 'Q6', 'Q8']) { let v; try { v = J[k](R); } catch (e) { v = [false, 'not judged: ' + e.message]; } ck(k, v[0], v[1]); }
      for (const [mut, k] of [['scanNoConfirm', 'Q1'], ['scanAnyMatches', 'Q2'], ['distFromCamera', 'Q6'], ['followUrl', 'Q8']]) {
        let v; try { const M = await scenario(D, mut); v = M.err ? [false, M.err] : J[k](M); } catch (e) { v = [false, 'threw ' + e.message]; }
        if (!v[0]) red++; S('RED ' + mut + ' ' + k + ' ' + (!v[0] ? 'caught' : 'NOT CAUGHT') + ' :: ' + v[1].slice(0, 700));
      }
    }
  } catch (e) { S('§WITNESS_ERR ' + e.stack); fail++; }
  S('§W-QR-ANCHOR-PICK checks=' + checks + ' fail=' + fail + ' red=' + red + '/4 verdict=' + (vac || !checks ? 'INCONCLUSIVE' : fail || red < 4 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0);
})();
