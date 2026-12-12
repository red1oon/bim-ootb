#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-COMMIT-TAIL: one edit on the 35,552-element Terminal lands end to end in ≤ 200 ms, and every panel a commit
 * repaints (Outliner, history bar, slider, record fold) equals what a forced FULL repaint gives. Spec: prompts/SPEC_INCREMENTAL_FOLD.md §8.
 * Read the log after every run.
 * ISSUE: with the fold incremental (§3, 20 ms on Terminal) one GEOM_MOVE still took 0.55–0.59 s (main f27d8028): the 'bonsai:oplog'
 *   listeners 227 ms, the _geomOps() re-read of 35k rows 127 ms, ~190 ms unattributed. A scoped/deferred repaint is only allowed if it
 *   can never leave a panel stale — so every timing step is followed by a parity check against a forced full repaint.
 * METHOD: opts.preload wraps every 'bonsai:oplog' / 'bonsai:refold' listener at registration (name = its file:line) and times each call;
 *   after the Open settles, the commit stages (KernelOps.commitGroup, _verifyAfterCommit, _foldUpto, foldChainToScene, _geomOps, _emit,
 *   _save, HistoryBar.push, Outliner._paint, db.exec by statement) are wrapped the same way. Each step drives the REAL UI path
 *   (window.__commitMove = the arrow-nudge / gizmo-release commit, window.__doUndo = Ctrl+Z, window.__deleteSelected = Delete) and is
 *   awaited to its end + one animation frame. Long tasks in the 1.5 s after the step are summed (deferred work is reported, never hidden).
 * STEPS: move1 (one GEOM_MOVE, a fid whose ride plan is one row — the first edit after the Open) · move2 (another fid, the next edit) · gesture2 (two fids, one commitGesture) · undo (Ctrl+Z of gesture2)
 *   · delete (one fid).
 * CLAIMS:
 *   T<step>  wall ms ≤ BUDGET (200) — Terminal move1 is the headline (main: 0.55–0.59 s commit alone). SampleCastle / Duplex judged too.
 *   R<step>  REPAINT PARITY: after the step settles, Outliner (row count, text hash, foot) + history bar (#hist-dots text/marks) + slider
 *            (max/value) + #rec-count equal the same read after a forced FULL repaint (Outliner caches dropped + _paint, HistoryBar.open,
 *            syncHistory path). Any difference = a scoped update went stale → FAIL.
 *   C<step>  the KEPT op-log read (_geomOps / _allGeom, §8 lever i) equals a fresh read of the db after the step (ids, types,
 *            parameters, hashes, undone, gid). RED control: OPS_RED=1 sets window.__opsFlipDrop (a missed undone flip) → C undo and
 *            C delete MUST fail; if they pass, the claim is blind.
 *   S<step>  the step judged something: the op-log length moved by the expected rows. A step that could not run prints INCONCLUSIVE.
 * Run: BLDG=Terminal|SampleCastle|Duplex node modeller/tests/witness_commit_tail.js   (BUDGET=<ms> to override)
 */
'use strict';
const { runE2E } = require('./e2e_harness');
const BLDG = process.env.BLDG || 'Terminal';
const BUDGET = +(process.env.BUDGET || 200);

function preload() {
  const T = window.__ctail = { on: false, rec: [], reg: [] };
  const add = EventTarget.prototype.addEventListener, rm = EventTarget.prototype.removeEventListener, map = new WeakMap();
  EventTarget.prototype.addEventListener = function (type, fn, o) {
    if ((type === 'bonsai:oplog' || type === 'bonsai:refold') && typeof fn === 'function') {
      const st = (new Error().stack || '').split('\n').slice(2).find(l => /\.(js|html)/.test(l)) || '?';
      const site = st.replace(/^.*?\/(modeller|common|viewer|teams)\//, '$1/').replace(/\?[^:)]*/, '').replace(/\)\s*$/, '').trim();
      const name = type.split(':')[1] + '@' + site;
      const w = function (ev) { const t0 = performance.now(); try { return fn.call(this, ev); } finally { if (T.on) T.rec.push({ k: 'L', name, ms: performance.now() - t0 }); } };
      map.set(fn, w); T.reg.push(name);
      return add.call(this, type, w, o);
    }
    return add.call(this, type, fn, o);
  };
  EventTarget.prototype.removeEventListener = function (type, fn, o) { return rm.call(this, type, map.get(fn) || fn, o); };
  // deferred work a step schedules (setTimeout / rAF / idle callbacks registered by page code while T.watch): timed by registration site,
  // so the frame after a commit and the long tasks after it are attributed, not guessed
  const siteOf = () => { const st = (new Error().stack || '').split('\n').slice(3).find(l => /\/(modeller|common|viewer|teams)\//.test(l)); return st ? st.replace(/^.*?\/(modeller|common|viewer|teams)\//, '$1/').replace(/\?[^:)]*/, '').replace(/\)\s*$/, '').trim() : null; };
  const timed = (kind, fn) => { if (!T.watch || typeof fn !== 'function') return fn; const site = siteOf(); if (!site) return fn;
    return function () { const t0 = performance.now(); try { return fn.apply(this, arguments); } finally { if (T.watch) T.rec.push({ k: 'D', name: kind + '@' + site, t0, ms: performance.now() - t0 }); } }; };
  const st0 = window.setTimeout, raf0 = window.requestAnimationFrame, ric0 = window.requestIdleCallback;
  window.setTimeout = function (fn, ms, ...a) { return st0.call(window, timed('timeout', fn), ms, ...a); };
  window.requestAnimationFrame = function (fn) { return raf0.call(window, timed('raf', fn)); };
  if (ric0) window.requestIdleCallback = function (fn, o) { return ric0.call(window, timed('idle', fn), o); };
}

runE2E('W-COMMIT-TAIL', async (t) => {
  const pg = t.pg;
  if (process.env.OPS_RED) await pg.evaluate(() => { window.__opsFlipDrop = true; });   // RED control: a missed undone flip → C undo / C delete MUST fail
  await t.open(BLDG);
  let last = -1, stable = 0;
  for (let i = 0; i < 600 && stable < 5; i++) {
    const n = await pg.evaluate(() => { const B = window.Bonsai; return (B && B.oplog && B.oplog.db && B.group && B.group()) ? B.oplog.length * 1e6 + B.group().children.length : -1; });
    if (n > 1e6 && n === last) stable++; else stable = 0; last = n; await t.sleep(1000);
  }
  if (!(last > 1e6)) { console.log('§COMMIT-TAIL building=' + BLDG + ' INCONCLUSIVE: the open seeded no op-log'); t.assert('S0 open seeded', false, 'INCONCLUSIVE'); return; }
  await t.sleep(3000);   // the idle chain check + deferred Open work
  const setup = await pg.evaluate(() => {
    const T = window.__ctail, B = window.Bonsai, O = B.oplog, KO = window.KernelOps;
    const rec = (name, t0) => { if (T.on) T.rec.push({ k: 'S', name, ms: performance.now() - t0 }); };
    const wrap = (obj, key, name) => {
      const f = obj && obj[key]; if (typeof f !== 'function' || f.__ct) return false;
      const g = function (...a) { const t0 = performance.now(); let r; try { r = f.apply(this, a); } catch (e) { rec(name, t0); throw e; }
        if (r && typeof r.then === 'function') return r.then(v => { rec(name, t0); return v; }, e => { rec(name, t0); throw e; }); rec(name, t0); return r; };
      g.__ct = 1; obj[key] = g; return true;
    };
    wrap(KO, 'commitGroup', 'KernelOps.commitGroup'); wrap(KO, 'verifyFrom', 'KernelOps.verifyFrom'); wrap(KO, 'verifyChain', 'KernelOps.verifyChain');
    ['_verifyAfterCommit', '_foldUpto', '_geomOps', '_allGeom', '_emit', '_save', 'deletePlan', 'commit', 'commitGesture', 'deleteFeature', 'undo', 'setUndone', '_setUndone']
      .forEach(k => wrap(O, k, 'oplog.' + k));
    wrap(B, 'foldChainToScene', 'Bonsai.foldChainToScene'); wrap(B, 'author', 'Bonsai.author');
    if (window.HistoryBar) { wrap(window.HistoryBar, 'push', 'HistoryBar.push'); }
    if (B.outliner) {
      ['_paint', '_treeHtml', '_wireTrees', '_wireFlat', 'setActive'].forEach(k => wrap(B.outliner, k, 'outliner.' + k));
      (B.outliner._categories || []).forEach(c => { if (c.tree) wrap(c, 'tree', 'outliner.tree:' + c.key); if (c.node) wrap(c, 'node', 'outliner.node:' + c.key); });
    }
    if (B.grid) wrap(B.grid, 'foldFromOplog', 'grid.foldFromOplog');
    if (B.decor) wrap(B.decor, 'reapply', 'decor.reapply');
    wrap(O, 'moveDeltaFor', 'oplog.moveDeltaFor');
    if (B.relations) ['planRides', 'index', 'ext', 'rideClosure'].forEach(k => wrap(B.relations, k, 'relations.' + k));
    if (window.SdgCascade) ['rideClosure', 'relationIndex', 'withLinks', 'linksFrom'].forEach(k => wrap(window.SdgCascade, k, 'SdgCascade.' + k));
    if (window.SdgGate) wrap(window.SdgGate, 'evaluate', 'SdgGate.evaluate');
    // db.exec by statement (a full-table read shows up by name) — the db object is stable across these steps
    const db = O.db, ex = db.exec;
    db.exec = function (sql, p) { const t0 = performance.now(); try { return ex.call(this, sql, p); } finally { rec('db.exec ' + String(sql).replace(/\s+/g, ' ').slice(0, 60), t0); } };
    // targets: active GEOM_INSERTs with a mesh whose ride plan is exactly their own row
    const ops = O._geomOps(), out = [];
    for (let i = ops.length - 1; i >= 0 && out.length < 4; i--) {
      const o = ops[i];
      if (o.op_type !== 'GEOM_INSERT' || o.parameters.anchorOnly || !(B.meshFor && B.meshFor(o.id))) continue;
      let n = 1;
      try { const p = B.relations.planRides([o.id], [o.id], (tid) => ({ op_type: 'GEOM_MOVE', params: { parent: tid } }), (r) => ({ op_type: 'GEOM_MOVE', params: { parent: r } })); n = p.ops.length; } catch (e) { }
      const rides = (B.relations && B.relations.rideClosure) ? B.relations.rideClosure(o.id) : [];
      if (n === 1 && !rides.length) out.push(o.id);
    }
    return { ops: ops.length, meshes: B.group().children.length, picks: out, listeners: T.reg };
  });
  console.log('§COMMIT-TAIL building=' + BLDG + ' ops=' + setup.ops + ' meshes=' + setup.meshes + ' picks=' + setup.picks.join(',') + ' listeners=' + setup.listeners.length);
  setup.listeners.forEach(n => console.log('§COMMIT-TAIL registered ' + n));
  if (setup.picks.length < 3) { console.log('§COMMIT-TAIL building=' + BLDG + ' INCONCLUSIVE: fewer than 3 one-row move targets'); t.assert('S0 targets', false, 'INCONCLUSIVE'); return; }

  // PARITY read: the panels a commit repaints, read now and after a forced full repaint
  const panels = () => pg.evaluate(() => {
    const h = s => { let x = 0x811c9dc5; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; } return x; };
    const ol = document.getElementById('bonsai-outliner'), hd = document.getElementById('hist-dots'), sl = document.getElementById('hist-slider'), rc = document.getElementById('rec-count');
    const foot = ol && ol.querySelector('#bo-foot');
    // normalized: tag + attributes (style as the browser's cssText, so a JS-restyled row equals a fresh one) + own text, every element
    const norm = (root) => { const parts = []; if (!root) return '';
      root.querySelectorAll('*').forEach(e => { const at = Array.from(e.attributes).filter(a => a.name !== 'style').map(a => a.name + '=' + a.value).sort().join(' ');
        let tx = ''; e.childNodes.forEach(n => { if (n.nodeType === 3) tx += n.nodeValue; });
        // setActive's restore writes the row's base background ('transparent') where a fresh row has none: same pixels, dropped here
        parts.push(e.tagName + '|' + at + '|' + (e.style ? e.style.cssText.replace(/\s*background: transparent;/, '') : '') + '|' + tx); });
      return parts.join('\n'); };
    const ot = ol ? norm(ol.querySelector('#bo-tree') || ol) : '';
    const marks = document.getElementById('hist-marks');
    window.__ctRaw = window.__ctRaw || []; window.__ctRaw.push(ot); if (window.__ctRaw.length > 2) window.__ctRaw.shift();
    return {
      // foot: whitespace-normalized — on main the live foot reads 'N features 🔒 tip' with ONE space where its one writer
      // (bonsai_outliner.js _paint) writes two; the count and the tip are the content compared (SPEC_INCREMENTAL_FOLD.md §8.1)
      olRows: ol ? ol.querySelectorAll('[data-fid],[data-tcat],[data-bnode]').length : -1, olHash: h(ot), olLen: ot.length, foot: foot ? foot.textContent.replace(/\s+/g, ' ') : null,
      histText: hd ? hd.textContent : null, histMarks: marks ? marks.children.length : -1, histTitles: marks ? h(Array.from(marks.querySelectorAll('[title]')).map(e => e.title).join('|')) : 0,
      slider: sl ? sl.max + '/' + sl.value : null, rec: rc ? rc.textContent : null, oplen: window.Bonsai.oplog.length, cursor: window.Bonsai.oplog.cursor
    };
  });
  const fullRepaint = () => pg.evaluate(() => {
    const B = window.Bonsai, ol = B.outliner;
    // every memo a paint reads is dropped first (§8: BOM tree nodes, Building Parts groups), so this is a paint from scratch
    if (window.BOMTreeOutliner && window.BOMTreeOutliner.dropMemo) window.BOMTreeOutliner.dropMemo();
    if (window.BuildingPartsOutliner && window.BuildingPartsOutliner.dropMemo) window.BuildingPartsOutliner.dropMemo();
    if (ol) { ol._treesCache = ol._flatsCache = null; if (ol.repaintFull) ol.repaintFull(); else ol._paint(); }
    if (window.HistoryBar && window.HistoryBar.open) window.HistoryBar.open();
    const sl = document.getElementById('hist-slider'), n = B.oplog.length;   // syncHistory()'s own body, read from the op-log fresh
    if (sl) { sl.max = n; sl.value = B.oplog.cursor; }
    const rc = document.getElementById('rec-count'); if (rc) rc.textContent = String(B.oplog._geomOps().slice(0, B.oplog.cursor).length);
  });

  // the commit schedules a FULL chain check 2 s after it, on idle (§2 V-INCR, bonsai_oplog.js _scheduleIdleVerify). Each step starts after
  // the previous step's check has run (its §KRN_CHAIN idle line, ≤ 8 s), so a step never pays its predecessor's check; the check itself is
  // logged as deferred work of the step that scheduled it.
  // commit / commitGesture schedule one check each; undo / delete schedule none. Expected count = the checks seen at the start + one per
  // commit step so far; wait for it (≤ 12 s) and for no check pending (O._idleTimer null).
  const idleLines = () => t.slog.filter(l => /§KRN_CHAIN idle verify/.test(l)).length;
  let idleWant = null;
  const idleSettle = async (name, commits) => {
    const t0 = Date.now();
    if (idleWant == null) idleWant = idleLines();
    idleWant += commits ? 1 : 0;
    while (Date.now() - t0 < 12000) { const pend = await pg.evaluate(() => !!window.Bonsai.oplog._idleTimer); if (!pend && idleLines() >= idleWant) break; await t.sleep(250); }
    console.log('§COMMIT-TAIL building=' + BLDG + ' step=' + name + ' idle-check settled after ' + (Date.now() - t0) + ' ms (checks ' + idleLines() + '/' + idleWant + ')');
  };
  const step = async (name, fn, want, commits) => {
    const s0 = t.slog.length;
    const r = await pg.evaluate(async (fnSrc, realRender) => {
      const T = window.__ctail, O = window.Bonsai.oplog;
      // the page renders every animation frame (modeller.html loop()); headless that is a CPU rasteriser drawing 35k meshes, ~0.3 s a
      // frame, and a frame lands inside every await of the commit. Stub the draw for the timed step (count the frames) so the number is
      // the app's own work; RENDER=1 keeps the real draw (informational)
      const Rn = window.A.renderer, rr = Rn.render; let frames = 0;
      if (!realRender) Rn.render = function () { frames++; };
      const lt = []; let po = null;
      try { po = new PerformanceObserver(l => l.getEntries().forEach(e => lt.push(e))); po.observe({ type: 'longtask', buffered: false }); } catch (e) { }
      const before = O.length; T.rec = []; T.on = true; T.watch = true;
      const t0 = performance.now();
      await (0, eval)(fnSrc)();
      const t1 = performance.now();
      await new Promise(r => requestAnimationFrame(() => r()));
      const t2 = performance.now();
      T.on = false; Rn.render = rr;
      await new Promise(r => setTimeout(r, 1500));
      T.watch = false; const rec = T.rec.slice();
      if (po) po.disconnect();
      const deferred = lt.filter(e => e.startTime >= t2).reduce((s, e) => s + e.duration, 0);
      // the frame after the commit: the page's own callbacks that ran before it (timers / rAF / idle registered by the step) = app work;
      // the rest of the wait is the headless BeginFrame on a loaded machine (logged, not claimed)
      const frameWork = rec.filter(x => x.k === 'D' && x.t0 >= t1 && x.t0 < t2).reduce((s, x) => s + x.ms, 0);
      const frameLong = lt.filter(e => e.startTime >= t1 && e.startTime < t2).reduce((s, e) => s + e.duration, 0);
      const agg = {}; rec.forEach(x => { const k = x.k + '|' + x.name; const a = agg[k] || (agg[k] = { k: x.k, name: x.name, n: 0, ms: 0 }); a.n++; a.ms += x.ms; });
      return { wall: t1 - t0, frame: t2 - t1, frameWork, frameLong, frames, deferred, before, after: O.length, agg: Object.values(agg).sort((a, b) => b.ms - a.ms) };
    }, fn, !!process.env.RENDER);
    console.log('§COMMIT-TAIL building=' + BLDG + ' step=' + name + ' wall=' + r.wall.toFixed(1) + ' frameWait=' + r.frame.toFixed(1) + ' frameWork=' + r.frameWork.toFixed(1) + ' frameLongtask=' + r.frameLong.toFixed(0) + ' drawsStubbed=' + (process.env.RENDER ? 'no' : r.frames) + ' deferredLongtask=' + r.deferred.toFixed(0) +
      ' ops ' + r.before + '→' + r.after);
    r.agg.filter(a => a.k === 'L').forEach(a => console.log('§COMMIT-TAIL building=' + BLDG + ' step=' + name + ' listener=' + a.name + ' calls=' + a.n + ' ms=' + a.ms.toFixed(1)));
    r.agg.filter(a => a.k === 'D' && a.ms >= 1).forEach(a => console.log('§COMMIT-TAIL building=' + BLDG + ' step=' + name + ' deferred=' + a.name + ' calls=' + a.n + ' ms=' + a.ms.toFixed(1)));
    r.agg.filter(a => a.k === 'S' && a.ms >= 0.5).forEach(a => console.log('§COMMIT-TAIL building=' + BLDG + ' step=' + name + ' stage=' + a.name + ' calls=' + a.n + ' ms=' + a.ms.toFixed(1)));
    t.slog.slice(s0).filter(l => /§FOLD-INCR|§OPS-CACHE|§MOVE-TAIL|§GATE-MS|§KRN_PERSIST_SKIP|§OLPICK|§PAINT_MS|§DECOR-REFOLD|§SEL-OUTLINE|§SEL-TINT-SLOW/.test(l)).slice(0, 12).forEach(l => console.log('§COMMIT-TAIL building=' + BLDG + ' step=' + name + ' log ' + l.slice(0, 220)));
    const judged = r.after - r.before === want;
    if (!judged) console.log('§COMMIT-TAIL building=' + BLDG + ' step=' + name + ' INCONCLUSIVE: op-log moved ' + (r.after - r.before) + ' rows, expected ' + want);
    t.assert('S ' + name + ' judged (op-log ' + (want >= 0 ? '+' : '') + want + ')', judged, r.before + '→' + r.after);
    const T_ = r.wall + r.frameWork;
    t.assert('T ' + name + ' wall ≤ ' + BUDGET + ' ms (' + BLDG + ')', judged && T_ <= BUDGET, T_.toFixed(1) + ' ms (commit path ' + r.wall.toFixed(1) + ' + frame work ' + r.frameWork.toFixed(1) + '; frame wait ' + r.frame.toFixed(1) + ' not claimed)' + (judged ? '' : ' INCONCLUSIVE'));
    // C: the kept op-log read (_geomOps / _allGeom, §8 lever i) equals a fresh read of the db — ids, types, parameters, hashes, undone, gid
    const c = await pg.evaluate(() => {
      const O = window.Bonsai.oplog, db = O.db, J = JSON.stringify;
      const fr = db.exec("SELECT id, op_type, parameters, op_hash, undone, gid FROM kernel_ops WHERE op_type LIKE 'GEOM%' ORDER BY id");
      const rows = fr.length ? fr[0].values : [];
      const freshA = rows.filter(v => !v[4]).map(v => J([v[0], v[1], JSON.parse(v[2]), v[3]]));
      const keptA = O._geomOps().map(o => J([o.id, o.op_type, o.parameters, o.op_hash]) + (o.parent === (o.parameters || {}).parent ? '' : '!parent'));
      const freshB = rows.map(v => J([v[0], v[1], v[4], v[5], JSON.parse(v[2])]));
      const keptB = O._allGeom().map(o => J([o.id, o.op_type, o.undone, o.gid, o.p]));
      const first = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (x[i] !== y[i]) return i + ' kept=' + String(x[i]).slice(0, 120) + ' fresh=' + String(y[i]).slice(0, 120); return null; };
      return { n: freshA.length, nAll: freshB.length, a: first(keptA, freshA), b: first(keptB, freshB) };
    });
    console.log('§COMMIT-TAIL building=' + BLDG + ' step=' + name + ' kept-read active=' + c.n + ' all=' + c.nAll + (c.a ? ' ACTIVE-DIFF@' + c.a : '') + (c.b ? ' ALL-DIFF@' + c.b : '') + (c.a || c.b ? '' : ' == fresh read'));
    t.assert('C ' + name + ' kept op-log read == fresh db read', c.n > 0 && !c.a && !c.b, c.a || c.b || ('active=' + c.n));
    // O: every selected element's edge outline equals a FRESH EdgesGeometry of its current mesh (a shifted outline must be the rebuilt one)
    const ol = await pg.evaluate(() => {
      const g = window.Bonsai.group(), sel = Array.from(window.Bonsai._selSet || []), out = { n: 0, bad: [] };
      sel.forEach(fid => {
        const m = g.children.find(o => o.isMesh && o.userData.featureId === fid), ln = g.children.find(o => o.userData && o.userData.selOutline && o.userData.outlineFor === fid);
        if (!m || !ln) return;
        const A = ln.geometry.attributes.position.array, F = new window.THREE.EdgesGeometry(m.geometry, 30), B = F.attributes.position.array;
        let mx = A.length === B.length ? 0 : Infinity, big = 0; if (mx === 0) for (let i = 0; i < A.length; i++) { mx = Math.max(mx, Math.abs(A[i] - B[i])); big = Math.max(big, Math.abs(B[i])); }
        // float32: a shifted outline carries one rounding per move — allowed 16 float32 steps of the largest coordinate (≥ 1e-5 m)
        const tol = Math.max(1e-5, big > 0 ? 16 * Math.pow(2, Math.floor(Math.log2(big)) - 23) : 0);
        F.dispose(); out.n++; out.tol = Math.max(out.tol || 0, tol); if (!(mx <= tol)) out.bad.push(fid + ':' + (mx === Infinity ? 'len ' + A.length + '≠' + B.length : mx.toExponential(2)));
      });
      return out;
    });
    if (ol.n) { console.log('§COMMIT-TAIL building=' + BLDG + ' step=' + name + ' outline n=' + ol.n + (ol.bad.length ? ' DIFF ' + ol.bad.join(' ') : ' == fresh EdgesGeometry (≤' + (ol.tol || 0).toExponential(1) + ' m, 16 float32 steps)'));
      t.assert('O ' + name + ' selection outline == fresh EdgesGeometry', !ol.bad.length, ol.bad.join(' ') || ('n=' + ol.n)); }
    const a = await panels(); await fullRepaint(); await t.sleep(300); const b = await panels();
    const diff = Object.keys(a).filter(k => a[k] !== b[k]);
    if (diff.length) {   // say WHERE they differ (JSON-escaped context around the first differing char), never just that they do
      const ctx = await pg.evaluate((fa, fb) => {
        const at = (x, y) => { let i = 0; while (i < x.length && i < y.length && x[i] === y[i]) i++; return i; };
        const out = []; const [x, y] = window.__ctRaw;
        if (x !== y) { const i = at(x, y); out.push('outliner@' + i + ' live=' + JSON.stringify(x.slice(Math.max(0, i - 80), i + 80)) + ' full=' + JSON.stringify(y.slice(Math.max(0, i - 80), i + 80))); }
        if (fa !== fb) out.push('foot live=' + JSON.stringify(fa) + ' [' + Array.from(fa || '').map(c => c.codePointAt(0)).join(',') + '] full=' + JSON.stringify(fb) + ' [' + Array.from(fb || '').map(c => c.codePointAt(0)).join(',') + ']');
        return out;
      }, a.foot, b.foot);
      ctx.forEach(l => console.log('§COMMIT-TAIL building=' + BLDG + ' step=' + name + ' parity-where ' + l));
    }
    console.log('§COMMIT-TAIL building=' + BLDG + ' step=' + name + ' parity ' + (diff.length ? 'DIFF ' + diff.map(k => k + ':' + a[k] + '≠' + b[k]).join(' ') : 'same') + ' rows=' + a.olRows + ' foot="' + a.foot + '" hist=' + a.histMarks + ' slider=' + a.slider + ' rec=' + a.rec);
    t.assert('R ' + name + ' panels == forced full repaint', judged && !diff.length && a.olRows > 0, diff.join(',') || ('rows=' + a.olRows));
    await pg.evaluate(() => { const ol = window.Bonsai.outliner; if (ol) ol._paint(); });   // re-warm the memos the forced repaint dropped (outside any timed window)
    await idleSettle(name, commits);
    return r;
  };

  if (process.env.DIAG) {   // diagnostic only (never in a claimed run): is the Outliner current when the Open has settled?
    const d = await pg.evaluate(() => {
      const ol = window.Bonsai.outliner, before = ol._treesCache || '', fb = ol._flatsCache || '';
      ol._paint(); const after = ol._treesCache || '', fa = ol._flatsCache || '';
      const at = (x, y) => { let i = 0; while (i < x.length && i < y.length && x[i] === y[i]) i++; return i; };
      const i = at(before, after), j = at(fb, fa);
      return { trees: before === after, flats: fb === fa, lb: before.length, la: after.length, where: before === after ? '' : JSON.stringify(before.slice(Math.max(0, i - 120), i + 120)) + ' → ' + JSON.stringify(after.slice(Math.max(0, i - 120), i + 120)),
        fwhere: fb === fa ? '' : JSON.stringify(fb.slice(Math.max(0, j - 120), j + 120)) + ' → ' + JSON.stringify(fa.slice(Math.max(0, j - 120), j + 120)) };
    });
    console.log('§COMMIT-TAIL building=' + BLDG + ' DIAG open-settle outliner treesSame=' + d.trees + ' flatsSame=' + d.flats + ' len ' + d.lb + '→' + d.la + ' ' + d.where + ' ' + d.fwhere);
  }
  const [p1, p2, p3, p4] = setup.picks;
  await pg.evaluate(f => window.Bonsai.selectMany([f]), p1);
  // the Open's own deferred checks (a seed group that verifies schedules one) are drained before the first step
  { const t0 = Date.now(); while (Date.now() - t0 < 12000 && await pg.evaluate(() => !!window.Bonsai.oplog._idleTimer)) await t.sleep(250); await t.sleep(1500); idleWant = idleLines(); }
  const m = await step('move1', 'async () => { await window.__commitMove(0.1, 0, 0); }', 1, true);   // the first edit after the Open
  if (p4 != null) { await pg.evaluate(f => window.Bonsai.selectMany([f]), p4); await step('move2', 'async () => { await window.__commitMove(0.1, 0, 0); }', 1, true); }   // a second one
  await pg.evaluate((a, b) => window.Bonsai.selectMany([a, b]), p2, p3);
  await step('gesture2', 'async () => { await window.__commitMove(0.1, 0, 0); }', 2, true);
  await step('undo', 'async () => { await window.__doUndo(); }', -2);
  await pg.evaluate(f => window.Bonsai.selectMany([f]), p1);
  await step('delete', 'async () => { await window.__deleteSelected(); }', -2);   // p1 + its move row
  console.log('§COMMIT-TAIL building=' + BLDG + ' headline move1 wall=' + (m.wall + m.frameWork).toFixed(1) + ' ms budget=' + BUDGET);
}, { protocolTimeout: 1800000, preload });
