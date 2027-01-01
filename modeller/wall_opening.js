// SPDX-License-Identifier: MIT
// wall_opening.js — §OPENING a hole of a typed width, height and place in the selected wall (prompts/SPEC_REVIT_LENS.md §10.3 — Witness: W-WALL-OPENING). Read the log after every run.
// Loaded at the first press of the Opening button. The hole itself is judged where a door's is: bonsai_itemdrag.js planInsertWithOpening (runs past the wall, too high, over another opening, a curved wall);
// what is here is the wall's own length, the four boxes, the outline on the wall and the sentence of a refusal. ONE GEOM_CUT row, the existing kind.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.WallOpening = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TAG = '§OPENING', FIELDS = [['w', 'Width'], ['h', 'Height'], ['at', 'From the end'], ['sill', 'Above its foot']], EPS = 1e-6;
  var m2 = function (v) { return (Math.round(v * 1000) / 1000).toFixed(2) + ' m'; };

  /** The wall as a line to measure along: { len, height, z, thick, arc, at(s) → plan point on its middle line, yaw(s) }. Its zero is the end with the lower x (or y, when it runs along y).
   * Only the length where BOTH faces run counts: a mitred end is no wall to cut. c = the planner's context (Bonsai.itemdrag._insCtx), WG = WallGeom. */
  function lineOf(c, fid, WG) {
    var b = c.boxByFid[fid], d = c.wallByFid[fid]; if (!b) return null; var z = b[4], height = b[5] - b[4];
    if (!d) { var k = b[1] - b[0] >= b[3] - b[2] ? 0 : 1, mid = (b[2 * (1 - k)] + b[2 * (1 - k) + 1]) / 2; return { len: b[2 * k + 1] - b[2 * k], height: height, z: z, thick: b[2 * (1 - k) + 1] - b[2 * (1 - k)], arc: false, at: function (s) { var p = [0, 0]; p[k] = b[2 * k] + s; p[1 - k] = mid; return p; }, yaw: k * Math.PI / 2, square: true }; }
    if (!d.place) return null; var F = WG.footprint(d.P), M = function (p) { return WG.mapPt(d.place, p); };
    if (d.P.axis.arc) { var f = F.frame, rm = (f.ri + f.ro) / 2, a0 = Math.max(f.faces[0][0], f.faces[1][0]), a1 = Math.min(f.faces[0][1], f.faces[1][1]), P = function (a) { return M([f.c[0] + rm * Math.cos(a), f.c[1] + rm * Math.sin(a)]); }, back = low(P(a1), P(a0));
      return { len: rm * (a1 - a0), height: height, z: z, thick: f.ro - f.ri, arc: true, r: rm, at: function (s) { return P(back ? a1 - s / rm : a0 + s / rm); } }; }
    var R = F.ring.map(M), u = [R[1][0] - R[0][0], R[1][1] - R[0][1]], l = Math.hypot(u[0], u[1]); u = [u[0] / l, u[1] / l]; if (low([u[0], u[1]], [0, 0])) u = [-u[0], -u[1]];
    var n = [-u[1], u[0]], on = function (p, v) { return p[0] * v[0] + p[1] * v[1]; }, lo = function (a, b) { return Math.min(on(a, u), on(b, u)); }, hi = function (a, b) { return Math.max(on(a, u), on(b, u)); };
    var s0 = Math.max(lo(R[0], R[1]), lo(R[3], R[2])), s1 = Math.min(hi(R[0], R[1]), hi(R[3], R[2])), c0 = on(R[0], n), c1 = on(R[3], n), cm = (c0 + c1) / 2, yaw = Math.atan2(u[1], u[0]), q = Math.round(yaw / (Math.PI / 2));
    return { len: s1 - s0, height: height, z: z, thick: Math.abs(c1 - c0), arc: false, at: function (s) { return [u[0] * (s0 + s) + n[0] * cm, u[1] * (s0 + s) + n[1] * cm]; }, yaw: yaw, square: Math.abs(yaw - q * Math.PI / 2) < 1e-6 };
  }
  function low(a, b) { return Math.abs(a[0] - b[0]) > 1e-9 ? a[0] < b[0] : a[1] < b[1]; }
  /** Does the size fit the wall? null, or the sentence that says why not. */
  function misfit(L, v) {
    for (var i = 0; i < FIELDS.length; i++) { var x = v[FIELDS[i][0]]; if (!isFinite(x) || x < 0 || (i < 2 && !(x > 0))) return FIELDS[i][1] + ': type a size in metres, as 0.9.'; }
    if (v.at + v.w > L.len + EPS) return 'It does not fit: the wall is ' + m2(L.len) + ' long, and ' + m2(v.w) + ' wide at ' + m2(v.at) + ' from its end reaches ' + m2(v.at + v.w) + '.';
    if (v.sill + v.h > L.height + EPS) return 'It does not fit: the wall is ' + m2(L.height) + ' high, and ' + m2(v.h) + ' high at ' + m2(v.sill) + ' above its foot reaches ' + m2(v.sill + v.h) + '.';
    return null;
  }
  // what the planner refuses, in a person's words
  var SAY = { 'overlaps-opening': 'There is already an opening at that place in this wall.', 'overlaps-filling': 'A door or a window stands at that place in this wall.', 'target-oblique': 'This wall of the opened building stands at an angle: no opening can be cut in it yet.',
    'target-not-cuttable': 'This wall cannot take an opening: its shape is not one the cut can work on.', 'target-not-wall': 'Select a wall first.', 'off-wall': 'It does not fit: it runs past an end of the wall.', 'off-height': 'It does not fit the height of the wall.', 'curve-too-tight': 'The wall is bent too tightly for an opening this wide.', 'target-unmeasured': 'This wall was stretched and cannot be measured.' };

  /** The cut for a typed size: { ok, void } or { ok: false, why, reason }. */
  function plan(c, fid, v, WG, CM, planner) {
    var L = lineOf(c, fid, WG); if (!L) return { ok: false, reason: 'target-unmeasured', why: SAY['target-unmeasured'] };
    var bad = misfit(L, v); if (bad) return { ok: false, reason: 'does-not-fit', why: bad };
    if (!L.arc && !L.square) {   // a drawn wall at an angle: the turned box the kernel already cuts for a curved wall, a little past both faces
      var p = L.at(v.at + v.w / 2), t = L.thick / 2 + 0.05, vd = { c1: [p[0] - v.w / 2, p[1] - t, L.z + v.sill], c2: [p[0] + v.w / 2, p[1] + t, L.z + v.sill + v.h], yaw: L.yaw };
      if (CM.cutsOver(c.cutOps || [], fid, vd).length) return { ok: false, reason: 'overlaps-opening', why: SAY['overlaps-opening'] }; return { ok: true, void: vd, line: L };
    }
    // the planner takes a thing with its hole and its wall; here the thing IS the hole, standing in a wall along x whose foot is at 0
    var s = v.at + (L.arc ? L.r * Math.asin(Math.min(1, v.w / 2 / L.r)) : v.w / 2), a = [-v.w / 2, v.w / 2, -0.05, 0.05, v.sill, v.sill + v.h], at = L.at(s);
    var S = { cls: 'IfcDoor', params: { realGeomHash: 'none', placement: { x: 0, y: 0, z: 0, rot: 0 } }, fillingBox: a, hostBox: [-1e3, 1e3, -0.05, 0.05, 0, L.height], openingBox: { c1: [a[0], a[2], a[4]], c2: [a[1], a[3], a[5]] }, from: { palette: 'typed' } };
    var r = planner(Object.assign({}, c, { source: S, targetFid: fid, pick: [at[0], at[1], L.z + v.sill] }));
    if (!r.ok) { var kind = r.refusal.kind; return { ok: false, reason: kind, why: SAY[kind] || 'It does not fit this wall: ' + r.refusal.why }; }
    return { ok: true, void: r.void, line: L };
  }
  /** What the boxes hold at first: the middle of the wall, two fifths of its length and height. */
  function propose(L) { var r = function (v) { return Math.round(v * 100) / 100; }; return { w: r(L.len * 0.4), h: r(L.height * 0.4), at: r(L.len * 0.3), sill: r(L.height * 0.3) }; }

  /** A place that can be cut: the middle, else the free place nearest to it, first at that width, then narrower. null when the wall has none. fits(v) → true | false */
  function offer(L, fits) {
    var v = propose(L); if (fits(v)) return v;
    var W = [v.w, v.w / 2, 0.9, 0.6].filter(function (w, i, a) { return w <= v.w && w <= L.len && a.indexOf(w) === i; }), r = function (x) { return Math.round(x * 100) / 100; };
    for (var i = 0; i < W.length; i++) { var w = r(W[i]), mid = (L.len - w) / 2; for (var d = 0; d <= mid; d += 0.1) for (var s = -1; s < 2; s += 2) { var q = { w: w, h: v.h, at: r(mid + s * d), sill: v.sill }; if (q.at >= 0 && q.at + w <= L.len && fits(q)) return q; } }
    return null;
  }

  // ---- browser only below ----
  var ctx = null, box = null, fid = null, mark = null;
  function read() { var v = {}; FIELDS.forEach(function (f) { var i = box.querySelector('[data-open="' + f[0] + '"]'); v[f[0]] = i.value.trim() === '' ? NaN : ctx.metres(i.value); }); return v; }
  var kept = null;   // every row and every shape's box: read once, until the log changes
  function context() { return kept || (kept = window.Bonsai.itemdrag._insCtx({})); }
  /** The outline of the hole on both faces, and the way from the end it is measured from. */
  function draw() {
    if (mark) { ctx.scene.remove(mark); mark.traverse(function (o) { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); mark = null; } ctx.dimLabelHide(); if (fid == null) return;
    var T = ctx.THREE, L = lineOf(context(), fid, window.WallGeom), v = read(); if (!L || FIELDS.some(function (f) { return !isFinite(v[f[0]]); })) return;
    var bad = !!misfit(L, v), M = function (c) { return new T.LineBasicMaterial({ color: c, depthTest: false }); }, z = [L.z + v.sill, L.z + v.sill + v.h], P = [], end = [], N = L.arc ? 16 : 1, i; mark = new T.Group(); mark.name = 'opening-outline';
    for (i = 0; i <= N; i++) P.push(L.at(v.at + v.w * i / N)); var up = P.map(function (p) { return new T.Vector3(p[0], p[1], z[1]); }), dn = P.map(function (p) { return new T.Vector3(p[0], p[1], z[0]); }).reverse();
    for (i = 0; i <= N; i++) { var q = L.at(v.at * i / N); end.push(new T.Vector3(q[0], q[1], z[0])); }
    mark.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(up.concat(dn)), M(bad ? 0xff5252 : 0x4fc3f7)), new T.Line(new T.BufferGeometry().setFromPoints(end), M(0xffb74d))); mark.traverse(function (o) { o.renderOrder = 6; }); ctx.scene.add(mark);
    ctx.dimLabelShow(m2(v.at), end[Math.floor(N / 2)]); if (window.A && window.A.requestRender) window.A.requestRender();
  }
  function build() {
    box = document.createElement('div'); box.id = 'dim-open'; box.style.cssText = 'display:none;pointer-events:auto;gap:6px;align-items:center;background:#13151a;border:1px solid #ffb74d;border-radius:5px;padding:1px 7px;color:#9aa3b2;font-size:11px;white-space:nowrap';
    FIELDS.forEach(function (f) { var l = document.createElement('label'), i = document.createElement('input'); i.dataset.open = f[0]; i.setAttribute('aria-label', f[1] + ' of the opening in metres'); i.style.cssText = 'width:48px;box-sizing:border-box;background:#0e1014;border:1px solid #2c303a;border-radius:4px;color:#e6e9f0;padding:4px;font-size:11px;outline:none'; l.append(f[1] + ' ', i, ' m'); box.append(l);
      i.title = { w: 'How wide the opening is', h: 'How high the opening is', at: 'From the end of the wall where the orange line starts, to the near side of the opening', sill: 'From the foot of the wall to the lower edge of the opening; 0 makes a passage' }[f[0]] + ' (metres). Enter cuts it, Escape leaves';
      var fresh = false; i.addEventListener('focus', function () { fresh = true; i.select(); }); i.addEventListener('mouseup', function (e) { if (fresh) { e.preventDefault(); fresh = false; } });   // the first click marks the value, so what is typed replaces it
      i.addEventListener('input', draw);
      i.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close('left'); } else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); cut(read()); } }); });
    ctx.row.insertBefore(box, ctx.row.firstChild); window.addEventListener('dagevu:select', function (e) { if (fid != null && String(e.detail && e.detail.fid) !== String(fid)) close('another selection'); }); window.addEventListener('bonsai:oplog', function () { kept = null; if (fid != null && !window.Bonsai.meshFor(fid)) close('the wall is gone'); });
  }
  function close(why) { if (fid == null) return; fid = null; kept = null; box.style.display = 'none'; draw(); ctx.btn.classList.remove('on'); console.log(TAG + ' closed (' + why + ')'); }
  /** Open the boxes on a wall. @returns {boolean} false when it is no wall that can be measured (the caller cuts as before) */
  function open(c, f) {
    ctx = c; if (!box) build(); if (fid != null) { close('pressed again'); return true; } kept = null; var C = context(), L = /^IfcWall/.test(C.classByFid[f] || '') || C.wallByFid[f] ? lineOf(C, f, window.WallGeom) : null; if (!L) return false;
    fid = f; var free = offer(L, function (q) { return plan(C, f, q, window.WallGeom, window.CutMove, window.BonsaiItemDrag.planInsertWithOpening).ok; }), v = free || propose(L); FIELDS.forEach(function (q) { box.querySelector('[data-open="' + q[0] + '"]').value = v[q[0]]; }); box.style.display = 'flex'; ctx.btn.classList.add('on'); draw(); box.querySelector('input').focus();
    ctx.setStat((free ? 'Opening: ' : 'Opening: no free place found in this wall for one of the usual size; ') + 'type its width, height and place, then Enter. The wall is ' + m2(L.len) + ' long and ' + m2(L.height) + ' high'); console.log(TAG + ' open fid=' + f + ' len=' + L.len.toFixed(4) + ' height=' + L.height.toFixed(4) + (L.arc ? ' curved' : '')); return true;
  }
  async function cut(v) {
    var f = fid, r = plan(context(), f, v, window.WallGeom, window.CutMove, window.BonsaiItemDrag.planInsertWithOpening);
    if (!r.ok) { console.log(TAG + '-REFUSE reason=' + r.reason + ' fid=' + f + ' ' + JSON.stringify(v) + ' (nothing committed)'); ctx.setStat('⛔ ' + r.why); ctx.toast('⛔ ' + r.why, 'error'); return r; }
    close('cut'); var k = await window.Bonsai.oplog.commit({ op_type: 'GEOM_CUT', parameters: { parent: f, void: r.void, provenance: 'typed-opening' } }, { color: 0x9fd6b4 });
    console.log(TAG + ' commit fid=' + f + ' w=' + v.w + ' h=' + v.h + ' at=' + v.at + ' sill=' + v.sill + ' tris=' + k.triangleCount); ctx.audioCue('cut'); ctx.done(); ctx.setStat('Opening ' + m2(v.w) + ' × ' + m2(v.h) + ' cut in #' + f + ' (Ctrl+Z undoes it)'); return { ok: true };
  }
  return { lineOf: lineOf, misfit: misfit, plan: plan, propose: propose, offer: offer, open: open, close: close };
});
