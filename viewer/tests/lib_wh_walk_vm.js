// ⚠ DO NOT REMOVE — the shared rig of the pick walk's node witnesses (W-QR-ANCHOR-PICK viewer/tests/witness_qr_anchor_pick.js, W-LOC-OVERLAY viewer/tests/witness_loc_overlay.js).
// WHAT: the REAL viewer/wh_walk.js (+ wh_route.js, route_line.js) run in a vm over a RECORDING DOM (every text / html / attribute / src / href write kept; navigation + requests counted; scene meshes
//   tracked add/remove), APP.dbQuery over the REAL buildings/warehouse_gardenworld.db, the REAL viewer/find_talk.js facade + nl/voice.js, and the page's pick hooks (find_talk.js mount: pickNow /
//   pickAnchor / pickDistance / pickMatch / pickConfirm / A._pickOnScan / A._pickOnStep) mirrored one-to-one. The mission file is built from the real rows in the shape viewer/mission_processor.js
//   writes (W-PICK-MISSION M3 proves that shape), its ABL labels by the SAME WHRoute.ablOf HQ calls.
// world(D, { mut, src: {walk?, route?, talk?, line?}, hud: device|null }) -> { rec, WH, F, v, page, opened, pickNow, live }
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const ROOT = path.resolve(__dirname, '../..');
const V = require(path.join(ROOT, 'nl/voice.js'));
const SRC = { walk: fs.readFileSync(path.join(ROOT, 'viewer/wh_walk.js'), 'utf8'), route: fs.readFileSync(path.join(ROOT, 'viewer/wh_route.js'), 'utf8'), talk: fs.readFileSync(path.join(ROOT, 'viewer/find_talk.js'), 'utf8'), line: fs.readFileSync(path.join(ROOT, 'viewer/route_line.js'), 'utf8') };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const mustSub = (src, a, b) => { if (src.indexOf(a) < 0) throw new Error('mutant anchor not found: ' + a.slice(0, 60)); return src.replace(a, b); };

// the data, from the real DBs; o.route = a (mutated) wh_route.js source: HQ's ABL comes from ITS ablOf
function routeMod(src) { if (!src) return require(path.join(ROOT, 'viewer/wh_route.js')); const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, window: undefined }); return m.exports; }
async function loadData(o) {
  o = o || {};
  const SQLJS = path.join(os.homedir(), 'bim-ootb', 'node_modules', 'sql.js');
  const SQL = await require(SQLJS)({ locateFile: f => path.join(SQLJS, 'dist', f) });
  const open = f => new SQL.Database(fs.readFileSync(path.join(ROOT, f)));
  const all = (db, q, p) => { const st = db.prepare(q); if (p) st.bind(p); const r = []; while (st.step()) r.push(st.get()); st.free(); return r; };
  const bdb = open('buildings/warehouse_gardenworld.db'), edb = open('erp/ad_seed.db');
  const bins = {}; all(bdb, "SELECT m.guid, t.center_x, t.center_y FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class = 'IfcBuildingElementProxy' AND m.guid GLOB '[0-9]*'").forEach(r => { bins[String(r[0])] = { x: +r[1], y: +r[2] }; });
  const WHR = routeMod(o.route);
  const tree = WHR.treeFromBom(all(bdb, 'SELECT bom_id, child_product_id, role, ordinal, element_ref FROM m_bom_line').map(r => ({ bom_id: r[0], child_product_id: r[1], role: r[2], ordinal: r[3], element_ref: r[4] })));
  // the walk's own draft rule (viewer/mission_processor.js A.pickDraftLines, EXTRACTED): min(m_movementline 100's qty, qtyonhand) of the three seed stock rows
  const seedQ = all(edb, 'SELECT movementqty FROM m_movementline WHERE m_movementline_id=100')[0][0], toLoc = all(edb, "SELECT m_locator_id FROM m_locator WHERE value='HQ Transit'")[0][0];
  const lines = all(edb, 'SELECT m_product_id, m_locator_id, qtyonhand FROM m_storageonhand WHERE (m_locator_id=101 AND m_product_id IN (123,127)) OR (m_locator_id=102 AND m_product_id=123) ORDER BY m_locator_id, m_product_id')
    .map((r, i) => ({ line: (i + 1) * 10, m_movementline_id: 9000 + i, m_product_id: r[0], qty: Math.min(seedQ, r[2]), m_locator_id: r[1], m_locatorto_id: toLoc }));
  const steps = WHR.route(lines, tree, { lineKey: l => l.line }), lrow = id => { const r = all(edb, 'SELECT value, x, y, z FROM m_locator WHERE m_locator_id=?', [id])[0]; return r && { value: r[0], x: r[1], y: r[2], z: r[3] }; }, pname = id => all(edb, 'SELECT name FROM m_product WHERE m_product_id=?', [id])[0][0], lval = id => all(edb, 'SELECT value FROM m_locator WHERE m_locator_id=?', [id])[0][0];
  const file = { v: 1, mission: { id: 'M-PICK-W-QR', kind: 'pick', request: 'W-QR-REQ', movement: { id: 1, documentno: 'W-QR' } },
    tasks: steps.map((s, i) => ({ id: 'W-QR-REQ#' + s.line.m_movementline_id, seq: i + 1, guid: String(s.m_locator_id), pick: { line: s.line.m_movementline_id, line_no: s.line.line, product: s.line.m_product_id, product_name: pname(s.line.m_product_id), qty: s.line.qty, bin: String(s.m_locator_id), bin_name: lval(s.m_locator_id), abl: WHR.ablOf(tree, s.m_locator_id, WHR.realLevel(lrow(s.m_locator_id))), to: toLoc } })) };
  const names = {}; Object.keys(bins).forEach(id => { const v = all(edb, 'SELECT value FROM m_locator WHERE m_locator_id=?', [Number(id)])[0]; names[id] = v ? v[0] : id; });
  return { bdb, edb, all, bins, file, names, steps, tree };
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

async function world(D, o) {
  o = o || {}; const mut = o.mut || null, src = Object.assign({}, SRC, o.src || {});
  const rec = { writes: [], requests: [], nav: [], said: [], logs: [] };
  const document = makeDom(rec);
  const location = new Proxy({ href: 'http://127.0.0.1/viewer/viewer.html', search: '' }, { set(o, k, v) { rec.nav.push(k + '=' + String(v).slice(0, 40)); o[k] = v; return true; } });
  location.assign = u => rec.nav.push('assign=' + String(u).slice(0, 40)); location.replace = u => rec.nav.push('replace=' + String(u).slice(0, 40));
  const live = new Set(), scene = { add(m) { live.add(m); m.parent = scene; }, remove(m) { live.delete(m); }, traverse() {}, children: [] };   // the meshes on screen now
  const APP = { db: true, status: document.createElement('div'), scene, camera: document.createElement('camera'), controls: document.createElement('controls'),
    dbQuery: (q, p) => D.all(D.bdb, q, p), dbQueryFirst: (q, p) => D.all(D.bdb, q, p)[0] || null, ifc2three: (x, y, z) => ({ x, y: z, z: -y }), _whGate: true, markDirty() {}, xrayOn: true };
  const ctx = { console: { log: m => rec.logs.push(String(m)), warn: m => rec.logs.push(String(m)), error: m => rec.logs.push(String(m)) }, document, location, APP, Math, JSON, String, Number, Object, Array, Promise, Date, RegExp, Error, Symbol, Proxy, Map, Set, setTimeout, clearTimeout, setInterval, clearInterval,
    requestAnimationFrame: () => 0, cancelAnimationFrame() {}, navigator: { mediaDevices: null, userAgent: 'node' }, performance: { now: () => Date.now() },
    fetch: u => { rec.requests.push('fetch ' + String(u).slice(0, 40)); return Promise.reject(new Error('no network')); },
    XMLHttpRequest: function () { rec.requests.push('xhr'); this.open = () => {}; this.send = () => {}; }, open: u => rec.nav.push('window.open=' + String(u).slice(0, 40)),
    indexedDB: { open() { const r = {}; setTimeout(() => r.onerror && r.onerror(), 0); return r; } }, prompt: () => null, confirm: () => false, alert: () => {}, crypto: require('crypto').webcrypto };
  ctx.THREE = new Proxy({}, { get: () => function () { return document.createElement('three'); } });   // the 3D page is not judged: every THREE object is a recording stub
  ctx.window = ctx; ctx.A = APP; vm.createContext(ctx);
  vm.runInContext(src.route, ctx, { filename: 'wh_route.js' }); vm.runInContext(src.line, ctx, { filename: 'route_line.js' }); vm.runInContext(src.walk, ctx, { filename: 'wh_walk.js' });
  ctx.setupRouteLine(APP); if (o.hud) { APP.hudDevice = o.hud; APP.hudDeviceLive = false; const HC = require(path.join(ROOT, 'viewer/hud_cue.js')); APP.hudGoLive = why => HC.goLive(APP, why, m => rec.logs.push(m)); }   // registered NOT live, as the page (hud_cue.js registerHudDevice); the REAL goLive (GLASSES GO LIVE, 2026-12-10)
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
  return { rec, WH, F, v, page, opened, pickNow, live, APP };
}
async function heard(r, w) { const n = r.rec.said.length; await r.v.final(w); for (let i = 0; i < 40 && r.rec.said.length === n; i++) await sleep(5); await sleep(30); return r.rec.said.slice(n); }
module.exports = { ROOT, SRC, sleep, mustSub, loadData, makeDom, world, heard };
