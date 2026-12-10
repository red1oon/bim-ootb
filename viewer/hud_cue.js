// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — viewer/hud_cue.js: the HUD cue on the PHONE (bim-compiler prompts/HUD_GLASSES_CUES.md "Step 1 BUILD NOTES"). Witnesses: viewer/tests/witness_hud_cue.js (W-HUD-CUE, pure),
//   viewer/tests/probe_hud_cue.js (P-HUD-CUE, the real page) — READ THEIR LOGS. Lazy row `hudcue` (viewer/main.js), loaded only with `?hud=1`: off = no module bytes, no timer, no DOM.
// Step 1b (2026-12-06, owner: "help decide for me"): in WALK mode the target is the NEAREST selected element (its centre, horizontal distance from the pose; label = its class: "Door · 12 m"); with the orbit camera it stays the selection's
//   centroid (label = the selection). `§HUD_CUE ... target=nearest|centroid`. chooseTarget() is the pure rule.
// Step 1d (2026-12-07, "walk there"): while a route is being walked (A._walkThere, made by viewer/go_there.js A.goThereWalk) the target is the NEXT door of the route (stairs likewise), then the clash pair at the end — never
//   a straight line at the clash. routeTarget()/advanceIdx() are the pure rule. The glasses SEAM: A.hudDevice (null until a device adapter calls A.registerHudDevice(dev)); the "Are you ready?" offer depends on nothing else;
//   emitted cues are pushed to dev.push(cue) once A.hudDeviceLive (A.hudGoLive: the first confirmed point — the wearer's "yes" recalibration, a pick bin confirmed, or a known label read). `§HUD_DEVICE registered name=`, target=route in `§HUD_CUE`.
// One pure function cueOf(pose, target) -> { arrowDeg, distanceM, label, target } (UMD, no DOM) + setupHudCue(A): the pose (walk camera or orbit camera), the target (Find's own selection centroid),
//   the small overlay and the A.hudCue() / `hudcue` event exports. Axes: IFC X east, Y north (model north, true-north angle NOT applied); heading/bearing = degrees CLOCKWISE from +Y;
//   arrowDeg = bearing - heading in (-180, 180]: 0 ahead, +90 right, 180 behind. The cue is COMPUTED from the model's own positions, never drawn.
(function (root) {
  'use strict';
  var EMIT_DEG = 2, EMIT_M = 0.5, TICK_MS = 200, CHUNK = 400, REACH_M = 1.5, REACH_DZ = 2.2;
  var ARRIVE_M = 2.0;   // P3 (prompts/NLP_GUIDED_CATEGORIES.md "P3 build spec"): AT the clash within 2.0 m horizontally (a clash sits in a wall or a ceiling, not on the floor), dz < REACH_DZ
  function r1(v) { return Math.round(v * 10) / 10; }
  // an angle in degrees -> (-180, 180]
  function wrap180(a) { a = ((a % 360) + 360) % 360; return a > 180 ? a - 360 : a; }
  // bearing from (px,py) to (tx,ty), degrees clockwise from +Y (north): atan2(dx, dy)
  function bearingDeg(px, py, tx, ty) { return Math.atan2(tx - px, ty - py) * 180 / Math.PI; }
  function words(s, n) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().split(' ').filter(Boolean).slice(0, n).join(' '); }
  // pose {x,y,z,headingDeg,src?} (IFC metres, heading clockwise from +Y; src = 'walk' | 'camera', passed through), target {x,y,z,kind,id,label}
  function cueOf(o) {
    var p = o.pose, t = o.target, dx = t.x - p.x, dy = t.y - p.y, d = Math.sqrt(dx * dx + dy * dy);
    return { arrowDeg: d < 0.05 ? 0 : r1(wrap180(bearingDeg(p.x, p.y, t.x, t.y) - p.headingDeg)), distanceM: r1(d), dzM: r1((t.z || 0) - (p.z || 0)),
      label: words(t.label, 3), target: { kind: t.kind || 'selection', id: t.id == null ? '' : String(t.id) }, pose: p.src || null, mode: t.mode || 'centroid' };
  }
  // Step 1b: the NEAREST of the selected element centres, by HORIZONTAL (IFC x,y) distance from the pose — the same plane as the cue's distance (height is dzM, apart). Ties: the lowest index. -1 = none.
  function nearestIndex(p, xs, ys) {
    var best = -1, bd = Infinity, i, dx, dy, d;
    for (i = 0; i < xs.length; i++) { dx = xs[i] - p.x; dy = ys[i] - p.y; d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } }
    return best;
  }
  // "IfcDoor" -> "Door", "IfcBuildingElementProxy" -> "Building Element Proxy" (the class, as words)
  function classLabel(c) { return String(c == null ? '' : c).replace(/^Ifc/, '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').trim(); }
  // the target rule (one place, pure): o = { walk, pose, label (the selection's tagged label), centroid() -> {x,y,z,ids}|null, centres() -> {ids,xs,ys,zs}|null (read only in walk mode), classOf(id) }
  //   walk  -> the nearest selected element: kind 'item', id = its guid, label = its class, mode 'nearest'
  //   else  -> the selection's centroid, labelled by the selection (an ITEM when only one element is selected), mode 'centroid'
  function chooseTarget(o) {
    if (o.walk) {
      var c = o.centres(), i = c && c.ids.length ? nearestIndex(o.pose, c.xs, c.ys) : -1;
      if (i >= 0) return { x: c.xs[i], y: c.ys[i], z: c.zs[i], kind: 'item', id: c.ids[i], label: classLabel(o.classOf(c.ids[i])) || 'Element', mode: 'nearest' };
    }
    var g = o.centroid(); if (!g) return null; var sp = splitLabel(o.label), one = g.ids.length === 1;
    return { x: g.x, y: g.y, z: g.z, kind: one ? 'item' : sp.kind, id: one ? g.ids[0] : sp.text, label: sp.text, mode: 'centroid' };
  }
  // Step 1d: the walker has REACHED a step when it is within REACH_M horizontally (and REACH_DZ vertically: another storey does not count) — then the next one is the target. Monotone (never goes back); the clash (last) is never "reached".
  function advanceIdx(idx, pose, T) {
    var i = Math.max(0, idx | 0), last = T.length - 1, s;
    while (i < last) { s = T[i]; if (Math.hypot(s.x - pose.x, s.y - pose.y) < REACH_M && Math.abs((s.z || 0) - (pose.z || 0)) < REACH_DZ) i++; else break; }
    return i;
  }
  // o = { pose, steps (go_there.js stepsOf, in order), idx } -> { idx, target } ; rooms are text steps only, never targets
  function routeTarget(o) {
    var T = (o.steps || []).filter(function (s) { return s.kind !== 'room'; }); if (!T.length) return null;
    var i = advanceIdx(Math.min(o.idx || 0, T.length - 1), o.pose, T), s = T[i];
    return { idx: i, target: { x: s.x, y: s.y, z: s.z, kind: s.kind, id: s.guid, label: s.cue || s.kind, mode: 'route' } };
  }
  // P3: the step TEXTS said when the cue moves from route target `from` to a later `to` (indexes into the non-room targets, as routeTarget's idx): the steps in between, in order, the box's own
  //   texts (go_there.js stepsOf); the first advance (from the entrance) includes the entrance step; the clash's place text is never said (the arrival line is). [] when nothing moved.
  function stepWords(steps, from, to) {
    var S = steps || [], T = S.filter(function (s) { return s.kind !== 'room'; }); from = from | 0; to = Math.min(to | 0, T.length - 1); if (!T.length || to <= from) return [];
    var a = S.indexOf(T[from]), b = S.indexOf(T[to]), out = [];
    for (var k = from === 0 ? a : a + 1; k <= b; k++) if (S[k] && S[k].kind !== 'clash' && S[k].text) out.push(S[k].text);
    return out;
  }
  // Item 4a WHAT'S HERE (prompts/NLP_GUIDED_CATEGORIES.md): the items AT a point — the arrival rule, applied to any item: within ARRIVE_M horizontally AND |dz| < REACH_DZ, nearest first (ties: id). PURE.
  //   items = [{ id, x, y, z, … }] IFC metres -> [{ item, d }]
  function nearHere(point, items) {
    if (!point || !items) return [];
    var out = [];
    items.forEach(function (it) { if (!it || !isFinite(it.x) || !isFinite(it.y)) return; var d = Math.hypot(it.x - point.x, it.y - point.y);
      if (d < ARRIVE_M && Math.abs((it.z || 0) - (point.z || 0)) < REACH_DZ) out.push({ item: it, d: d }); });
    return out.sort(function (a, b) { return a.d - b.d || (String(a.item.id) < String(b.item.id) ? -1 : String(a.item.id) > String(b.item.id) ? 1 : 0); });
  }
  // P3: the walker is AT the clash: the cue is on the LAST target, which is the clash, within ARRIVE_M horizontally and REACH_DZ vertically
  function arrivedAt(pose, steps, idx) {
    var T = (steps || []).filter(function (s) { return s.kind !== 'room'; }), last = T.length - 1; if (last < 0 || idx !== last || T[last].kind !== 'clash' || !pose) return false;
    var c = T[last]; return Math.hypot(c.x - pose.x, c.y - pose.y) < ARRIVE_M && Math.abs((c.z || 0) - (pose.z || 0)) < REACH_DZ;
  }
  // circular difference of two arrow angles, degrees
  // PICK (prompts/NLP_GUIDED_CATEGORIES.md "PICK build spec", the arrow): target = the current step's bin (its model centre, guid == m_locator_id), label = the bin name (3 words), pose = the LAST CONFIRMED bin
  //   (the anchor "check" + "yes" fixed) with the heading given — never the flown camera (wh_walk.js focusStep flies the VIEW to the bin; the view is not the person). o = { step: {bin, binName}, bins: {id: {x,y,z}},
  //   anchor: id|null, headingDeg } -> { pose, target } | null (no anchor yet, or a bin without a position: no arrow, never a guess)
  function pickTarget(o) {
    var B = (o && o.bins) || {}, st = o && o.step, t = st && B[String(st.bin)], a = o && o.anchor != null ? B[String(o.anchor)] : null; if (!t || !a) return null;
    return { pose: { x: a.x, y: a.y, z: a.z || 0, headingDeg: o.headingDeg || 0, src: 'anchor' }, target: { x: t.x, y: t.y, z: t.z || 0, kind: 'bin', id: String(st.bin), label: words(st.binName || st.bin, 3), mode: 'pick' } };
  }
  // the pose a cue is computed from: a target that carries its own pose (the pick anchor) wins over the camera's
  function cuePose(p, t, mut) { return t && t.pose && mut !== 'camPose' ? t.pose : p; }
  function angDiff(a, b) { return Math.abs(wrap180(a - b)); }
  // the change rule: a first cue, another target / label / pose source, an arrow moved >= EMIT_DEG, a distance moved >= EMIT_M; and ONCE more when the pose has stopped (settled = the inputs
  //   did not change since the previous tick) and the cue still differs from the last emitted one at all, so the hysteresis band never leaves a stale cue on screen
  function shouldEmit(prev, next, settled) {
    if (!next) return false; if (!prev) return true;
    if (prev.label !== next.label || prev.pose !== next.pose || prev.mode !== next.mode || prev.target.kind !== next.target.kind || prev.target.id !== next.target.id || angDiff(prev.arrowDeg, next.arrowDeg) >= EMIT_DEG || Math.abs(prev.distanceM - next.distanceM) >= EMIT_M) return true;
    return !!settled && (prev.arrowDeg !== next.arrowDeg || prev.distanceM !== next.distanceM);
  }
  // "STOREY:Level 2" -> { kind:'storey', text:'Level 2' } ; a label without a tag -> kind 'selection'
  function splitLabel(raw) {
    var m = /^([A-Za-z_]+):(.*)$/.exec(String(raw == null ? '' : raw).trim());
    return m ? { kind: m[1].toLowerCase(), text: m[2].trim() } : { kind: 'selection', text: String(raw == null ? '' : raw).trim() };
  }
  function distText(m) { return m >= 1000 ? (m / 1000).toFixed(1) + ' km' : (m < 10 ? m.toFixed(1) : String(Math.round(m))) + ' m'; }
  // GLASSES GO LIVE AT THE FIRST CONFIRMED POINT (prompts/NLP_GUIDED_CATEGORIES.md, 2026-12-10): a "yes" that fixes the point or a label the model knows makes a registered device live ONCE; true only on the change.
  function goLive(A, why, log) { if (!A || !A.hudDevice || A.hudDeviceLive) return false; A.hudDeviceLive = true; (log || console.log)('§HUD_DEVICE live why=' + why); return true; }
  var api = { goLive: goLive, nearHere: nearHere, pickTarget: pickTarget, cuePose: cuePose, routeTarget: routeTarget, advanceIdx: advanceIdx, stepWords: stepWords, arrivedAt: arrivedAt, ARRIVE_M: ARRIVE_M, REACH_M: REACH_M, REACH_DZ: REACH_DZ, cueOf: cueOf, nearestIndex: nearestIndex, classLabel: classLabel, chooseTarget: chooseTarget, wrap180: wrap180, bearingDeg: bearingDeg, shouldEmit: shouldEmit, splitLabel: splitLabel, distText: distText, EMIT_DEG: EMIT_DEG, EMIT_M: EMIT_M, TICK_MS: TICK_MS };

  function setupHudCue(A) {
    if (A.hudCue) return;
    var D = root.document, last = null, box = null, arrow = null, dEl = null, lEl = null, timer = 0, lastKey = '', dir = null, lastHeading = 0, memo = { set: null, c: null }, cmemo = { set: null, c: null }, clsMemo = {}, emits = 0, ticks = 0, t0 = performance.now();
    // the selection's centroid: mean of the element centres in chunks (the one SQL a Find zoom uses: element_transforms.center_x/y/z), memoised per selection set
    function centroid(set) {
      if (memo.set === set) return memo.c;
      var ids = Array.from(set), sx = 0, sy = 0, sz = 0, n = 0, i, ph, rows, c0 = performance.now();
      for (i = 0; i < ids.length; i += CHUNK) {
        var ch = ids.slice(i, i + CHUNK); ph = ch.map(function () { return '?'; }).join(',');
        rows = A.dbQuery('SELECT SUM(center_x), SUM(center_y), SUM(center_z), COUNT(*) FROM element_transforms WHERE center_x IS NOT NULL AND guid IN (' + ph + ')', ch);
        if (rows.length && rows[0][3]) { sx += rows[0][0]; sy += rows[0][1]; sz += rows[0][2]; n += rows[0][3]; }
      }
      memo = { set: set, c: n ? { x: sx / n, y: sy / n, z: sz / n, n: n, ids: ids } : null };
      console.log('§HUD_CUE_CENTROID selected=' + ids.length + ' with_centre=' + n + ' chunks=' + Math.ceil(ids.length / CHUNK) + ' ms=' + (performance.now() - c0).toFixed(1));
      return memo.c;
    }
    function pose() {
      var cam = A.camera; if (!cam) return null;
      if (!dir) dir = new root.THREE.Vector3();
      cam.getWorldDirection(dir);
      if (Math.sqrt(dir.x * dir.x + dir.z * dir.z) > 1e-3) lastHeading = Math.atan2(dir.x, -dir.z) * 180 / Math.PI;   // IFC (dx, dy) = (d.x, -d.z); straight down keeps the last heading
      var q = A.three2ifc(cam.position.x, cam.position.y, cam.position.z);
      return { x: q.ix, y: q.iy, z: q.iz, headingDeg: lastHeading, src: A.walkModeActive ? 'walk' : 'camera' };
    }
    // the per-element centres of the selection (walk mode only, memoised per selection set): Float64Array x / y / z + the guids, in the order read
    function centres(set) {
      if (cmemo.set === set) return cmemo.c;
      var ids = Array.from(set), out = { ids: [], xs: [], ys: [], zs: [] }, i, ph, rows, r, c0 = performance.now();
      for (i = 0; i < ids.length; i += CHUNK) {
        var ch = ids.slice(i, i + CHUNK); ph = ch.map(function () { return '?'; }).join(',');
        rows = A.dbQuery('SELECT guid, center_x, center_y, center_z FROM element_transforms WHERE center_x IS NOT NULL AND center_y IS NOT NULL AND guid IN (' + ph + ')', ch);
        for (r = 0; r < rows.length; r++) { out.ids.push(rows[r][0]); out.xs.push(rows[r][1]); out.ys.push(rows[r][2]); out.zs.push(rows[r][3] == null ? 0 : rows[r][3]); }
      }
      out.xs = Float64Array.from(out.xs); out.ys = Float64Array.from(out.ys); out.zs = Float64Array.from(out.zs);
      cmemo = { set: set, c: out.ids.length ? out : null };
      console.log('§HUD_CUE_CENTRES selected=' + ids.length + ' with_centre=' + out.ids.length + ' ms=' + (performance.now() - c0).toFixed(1));
      return cmemo.c;
    }
    function classOf(id) {
      if (!(id in clsMemo)) { var r = A.dbQuery('SELECT ifc_class FROM elements_meta WHERE guid = ?', [id]); clsMemo[id] = r.length ? r[0][0] : null; }
      return clsMemo[id];
    }
    function target(p) {
      var pk = A._pickCue ? A._pickCue() : null; if (pk) return pickTarget({ step: pk.step, bins: pk.bins, anchor: pk.anchor, headingDeg: p.headingDeg });   // PICK: the bin from the last confirmed bin (null = no anchor yet: no arrow)
      var wt = A._walkThere;   // Step 1d: a route is being walked -> the next door of the route (then the clash pair), whatever is selected
      if (wt && wt.steps && p.src === 'walk') { var prev = wt.idx | 0, rt = routeTarget({ pose: p, steps: wt.steps, idx: wt.idx }); if (rt) { wt.idx = rt.idx;
        if (rt.idx > prev) { var said = stepWords(wt.steps, prev, rt.idx); console.log('§WALK_THERE_SAY from=' + prev + ' to=' + rt.idx + ' lines=' + said.length); if (said.length && A._walkThereStep) A._walkThereStep(said); }   // P3: the steps in between, spoken
        if (!wt.arrived && arrivedAt(p, wt.steps, rt.idx)) { wt.arrived = true; console.log('§WALK_THERE_ARRIVED m=' + Math.hypot(rt.target.x - p.x, rt.target.y - p.y).toFixed(2) + ' dz=' + Math.abs((rt.target.z || 0) - (p.z || 0)).toFixed(2)); if (A._walkThereArrived) A._walkThereArrived(); }   // P3: once per route
        return rt.target; } }
      var s = A.findSelection ? A.findSelection() : null; if (!s || !s.set || !s.set.size) return null;
      return chooseTarget({ walk: p.src === 'walk', pose: p, label: s.label, centroid: function () { return centroid(s.set); }, centres: function () { return centres(s.set); }, classOf: classOf });
    }
    function mount() {
      if (box) return; box = D.createElement('div'); box.id = 'hud-cue';   // NOT .bim-panel: §PANEL-AUTOPLACE refits those
      box.style.cssText = 'position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:60;display:none;align-items:center;gap:10px;padding:6px 12px;border-radius:12px;background:rgba(10,14,12,0.78);color:#7CFC9A;font:600 15px/1.2 system-ui,sans-serif;pointer-events:none;border:1px solid rgba(124,252,154,0.35)';
      box.setAttribute('aria-live', 'off'); box.setAttribute('role', 'img');
      box.innerHTML = '<svg id="hud-cue-arrow" viewBox="-12 -12 24 24" width="30" height="30" style="flex:none"><path d="M0 -10 L8 8 L0 4 L-8 8 Z" fill="#7CFC9A"/></svg><span id="hud-cue-dist"></span><span id="hud-cue-label" style="color:#cfe;font-weight:500"></span>';
      D.body.appendChild(box); arrow = box.querySelector('#hud-cue-arrow'); dEl = box.querySelector('#hud-cue-dist'); lEl = box.querySelector('#hud-cue-label');
    }
    function paint(c) {
      mount();
      if (!c) { box.style.display = 'none'; return; }
      box.style.display = 'flex'; arrow.style.transform = 'rotate(' + c.arrowDeg + 'deg)'; dEl.textContent = distText(c.distanceM); lEl.textContent = c.label;
      box.setAttribute('aria-label', 'Target ' + c.label + ', ' + distText(c.distanceM) + ', ' + Math.round(c.arrowDeg) + ' degrees');
    }
    // one pass: read pose + selection, compute, emit only on change
    function tick() {
      ticks++;
      var p0 = pose(), t0 = p0 && target(p0), p = cuePose(p0, t0), t = t0 && t0.pose ? t0.target : t0, c = t ? cueOf({ pose: p, target: t }) : null, key = t ? [p.x, p.y, p.z, p.headingDeg, t.x, t.y, t.z].map(function (v) { return v.toFixed(3); }).join() : '', settled = !!key && key === lastKey; lastKey = key;
      if (!c) { if (last) { last = null; paint(null); console.log('§HUD_CUE none (no selection)'); } return last; }
      if (!shouldEmit(last, c, settled)) return last;
      last = c; emits++; paint(c);
      console.log('§HUD_CUE arrowDeg=' + c.arrowDeg + ' distanceM=' + c.distanceM + ' dzM=' + c.dzM + ' label="' + c.label + '" pose=' + p.src + ' target=' + c.mode + ' id=' + c.target.kind + ':' + c.target.id);
      try { root.dispatchEvent(new root.CustomEvent('hudcue', { detail: c })); } catch (e) { /* no CustomEvent */ }
      var dv = A.hudDevice; if (dv && A.hudDeviceLive && typeof dv.push === 'function') { try { dv.push(c); } catch (e2) { console.log('§HUD_DEVICE push_err ' + (e2 && e2.message)); } }   // Step 1d: the glasses show what the phone pushes
      return last;
    }
    A.hudCue = function () { return last; };
    A.hudCueReset = function () { last = null; lastKey = ''; };   // Step 1d: after a recalibration the next tick always emits (the eyepiece starts at step 0)
    A.hudGoLive = function (why) { var ch = goLive(A, why); if (ch) { last = null; lastKey = ''; } return ch; };   // on the change the next tick re-emits: the glasses get the cue the phone shows NOW (as the ready-yes's hudCueReset)
    A.hudDevice = null; A.hudDeviceLive = false;   // the glasses seam: no transport exists yet (no device is chosen); an adapter registers here
    A.registerHudDevice = function (dev) {
      A.hudDevice = dev || null; A.hudDeviceLive = false; console.log('§HUD_DEVICE registered name=' + (dev && dev.name || ''));
      try { root.dispatchEvent(new root.CustomEvent('huddevice', { detail: { name: dev && dev.name || '' } })); } catch (e) { /* no CustomEvent */ }
    };
    A.hudCueTick = tick;   // one pass now (the witness drives it; the interval is the same call)
    A.hudCueOff = function () { if (timer) { clearInterval(timer); timer = 0; } if (box) box.style.display = 'none'; last = null; console.log('§HUD_CUE_OFF emits=' + emits + ' ticks=' + ticks); };
    A.hudCueStats = function () { return { emits: emits, ticks: ticks, on: !!timer }; };
    timer = setInterval(function () { if (!D.hidden) tick(); }, TICK_MS);
    mount();
    console.log('§HUD_CUE_ON interval=' + TICK_MS + 'ms emit>=' + EMIT_DEG + 'deg/' + EMIT_M + 'm axes=IFC+Y_north heading=cw_from_north ms=' + Math.round(performance.now() - t0));
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) { root.HudCue = api; root.setupHudCue = setupHudCue; }
})(typeof window !== 'undefined' ? window : null);
