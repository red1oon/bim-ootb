// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — viewer/hud_cue.js: the HUD cue on the PHONE (bim-compiler prompts/HUD_GLASSES_CUES.md "Step 1 BUILD NOTES"). Witnesses: viewer/tests/witness_hud_cue.js (W-HUD-CUE, pure),
//   viewer/tests/probe_hud_cue.js (P-HUD-CUE, the real page) — READ THEIR LOGS. Lazy row `hudcue` (viewer/main.js), loaded only with `?hud=1`: off = no module bytes, no timer, no DOM.
// One pure function cueOf(pose, target) -> { arrowDeg, distanceM, label, target } (UMD, no DOM) + setupHudCue(A): the pose (walk camera or orbit camera), the target (Find's own selection centroid),
//   the small overlay and the A.hudCue() / `hudcue` event exports. Axes: IFC X east, Y north (model north, true-north angle NOT applied); heading/bearing = degrees CLOCKWISE from +Y;
//   arrowDeg = bearing - heading in (-180, 180]: 0 ahead, +90 right, 180 behind. The cue is COMPUTED from the model's own positions, never drawn.
(function (root) {
  'use strict';
  var EMIT_DEG = 2, EMIT_M = 0.5, TICK_MS = 200, CHUNK = 400;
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
      label: words(t.label, 3), target: { kind: t.kind || 'selection', id: t.id == null ? '' : String(t.id) }, pose: p.src || null };
  }
  // circular difference of two arrow angles, degrees
  function angDiff(a, b) { return Math.abs(wrap180(a - b)); }
  // the change rule: a first cue, another target / label / pose source, an arrow moved >= EMIT_DEG, a distance moved >= EMIT_M; and ONCE more when the pose has stopped (settled = the inputs
  //   did not change since the previous tick) and the cue still differs from the last emitted one at all, so the hysteresis band never leaves a stale cue on screen
  function shouldEmit(prev, next, settled) {
    if (!next) return false; if (!prev) return true;
    if (prev.label !== next.label || prev.pose !== next.pose || prev.target.kind !== next.target.kind || prev.target.id !== next.target.id || angDiff(prev.arrowDeg, next.arrowDeg) >= EMIT_DEG || Math.abs(prev.distanceM - next.distanceM) >= EMIT_M) return true;
    return !!settled && (prev.arrowDeg !== next.arrowDeg || prev.distanceM !== next.distanceM);
  }
  // "STOREY:Level 2" -> { kind:'storey', text:'Level 2' } ; a label without a tag -> kind 'selection'
  function splitLabel(raw) {
    var m = /^([A-Za-z_]+):(.*)$/.exec(String(raw == null ? '' : raw).trim());
    return m ? { kind: m[1].toLowerCase(), text: m[2].trim() } : { kind: 'selection', text: String(raw == null ? '' : raw).trim() };
  }
  function distText(m) { return m >= 1000 ? (m / 1000).toFixed(1) + ' km' : (m < 10 ? m.toFixed(1) : String(Math.round(m))) + ' m'; }
  var api = { cueOf: cueOf, wrap180: wrap180, bearingDeg: bearingDeg, shouldEmit: shouldEmit, splitLabel: splitLabel, distText: distText, EMIT_DEG: EMIT_DEG, EMIT_M: EMIT_M, TICK_MS: TICK_MS };

  function setupHudCue(A) {
    if (A.hudCue) return;
    var D = root.document, last = null, box = null, arrow = null, dEl = null, lEl = null, timer = 0, lastKey = '', dir = null, lastHeading = 0, memo = { set: null, c: null }, emits = 0, ticks = 0, t0 = performance.now();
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
    function target() {
      var s = A.findSelection ? A.findSelection() : null; if (!s || !s.set || !s.set.size) return null;
      var c = centroid(s.set); if (!c) return null; var sp = splitLabel(s.label);
      var one = c.ids.length === 1;
      return { x: c.x, y: c.y, z: c.z, kind: one ? 'item' : sp.kind, id: one ? c.ids[0] : sp.text, label: sp.text };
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
      var p = pose(), t = p && target(), c = t ? cueOf({ pose: p, target: t }) : null, key = t ? [p.x, p.y, p.z, p.headingDeg, t.x, t.y, t.z].map(function (v) { return v.toFixed(3); }).join() : '', settled = !!key && key === lastKey; lastKey = key;
      if (!c) { if (last) { last = null; paint(null); console.log('§HUD_CUE none (no selection)'); } return last; }
      if (!shouldEmit(last, c, settled)) return last;
      last = c; emits++; paint(c);
      console.log('§HUD_CUE arrowDeg=' + c.arrowDeg + ' distanceM=' + c.distanceM + ' dzM=' + c.dzM + ' label="' + c.label + '" pose=' + p.src + ' target=' + c.target.kind + ':' + c.target.id);
      try { root.dispatchEvent(new root.CustomEvent('hudcue', { detail: c })); } catch (e) { /* no CustomEvent */ }
      return last;
    }
    A.hudCue = function () { return last; };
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
