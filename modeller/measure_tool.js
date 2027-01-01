// SPDX-License-Identifier: MIT
// measure_tool.js — §MEASURE the way between two clicked points: its length and its X, Y and Z parts (prompts/SPEC_REVIT_LENS.md §10.5 — Witness: W-MEASURE). Read the log after every run.
// Loaded at the first press of the Measure button. A view, not an edit: nothing goes into the log. It stands until the next measure or Escape.
// A click on the model takes a corner of what it hits, else its edge, else the point itself; on a floor or the ground also what the drawing tools take there: a wall's corner or face, a column's middle, the grid (designer_wall.js _ground, wall_geom.js snapPlan).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MeasureTool = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TAG = '§MEASURE', OFF = { corner: 12, edge: 9 }, BIG = 60000;   // OFF: screen points a click may be off; above BIG corners a shape is measured at the point hit
  var m3 = function (v) { return (Math.round(v * 1000) / 1000).toFixed(3); };
  /** The way from p to q: { len, x, y, z } in metres, the parts without a sign. */
  function between(p, q) { var d = [0, 1, 2].map(function (k) { return Math.abs(q[k] - p[k]); }); return { len: Math.hypot(d[0], d[1], d[2]), x: d[0], y: d[1], z: d[2] }; }
  function text(m) { return m3(m.len) + ' m   X ' + m3(m.x) + '   Y ' + m3(m.y) + '   Z ' + m3(m.z); }
  /** The nearest corner within rc of h, else the nearest point of an edge within re, else null. pts = flat xyz, segs = flat pairs of ends. */
  function nearest(h, pts, segs, rc, re) {
    var b = null, i, d; for (i = 0; i < pts.length; i += 3) { d = Math.hypot(pts[i] - h[0], pts[i + 1] - h[1], pts[i + 2] - h[2]); if (d <= rc && (!b || d < b.d)) b = { p: [pts[i], pts[i + 1], pts[i + 2]], d: d, kind: 'corner' }; } if (b) return b;
    for (i = 0; i < segs.length; i += 6) { var e = [segs[i + 3] - segs[i], segs[i + 4] - segs[i + 1], segs[i + 5] - segs[i + 2]], l = e[0] * e[0] + e[1] * e[1] + e[2] * e[2]; if (l < 1e-12) continue; var t = Math.max(0, Math.min(1, ((h[0] - segs[i]) * e[0] + (h[1] - segs[i + 1]) * e[1] + (h[2] - segs[i + 2]) * e[2]) / l)), p = [segs[i] + t * e[0], segs[i + 1] + t * e[1], segs[i + 2] + t * e[2]]; d = Math.hypot(p[0] - h[0], p[1] - h[1], p[2] - h[2]); if (d <= re && (!b || d < b.d)) b = { p: p, d: d, kind: 'edge' }; }
    return b;
  }

  // ---- browser only below ----
  var ctx = null, on = false, from = null, last = null, grp = null, box = null, down = null, edges = new WeakMap(), own = new WeakMap();
  /** The edges of a shape where two faces meet at an angle, in world metres. */
  function edgesOf(m, g) { var e = edges.get(g); if (!e) { var E = new ctx.THREE.EdgesGeometry(g, 20); E.applyMatrix4(m.matrixWorld); e = E.attributes.position.array; edges.set(g, e); E.dispose(); } return e; }
  /** The shape a ray met, alone: a part of the opened file stands in one shape with others, so its own triangles are taken out of it. */
  function shapeOf(h) { if (!h.ix) return h.object.geometry; var g = own.get(h.ix); if (!g) { g = new ctx.THREE.BufferGeometry(); g.setAttribute('position', h.object.geometry.attributes.position); g.setIndex(new ctx.THREE.BufferAttribute(h.ix, 1)); g = g.toNonIndexed(); own.set(h.ix, g); } return g; }
  /** The point a click at (x, y) means: { p, kind } or null. */
  function at(x, y) {
    var h = ctx.pickAt(x, y), T = ctx.THREE, W = window.DesignerWall; if (!h) { var g = W._ground(x, y), s = W._lastSnap; return g ? { p: [g[0], g[1], W._planeZ()], kind: s ? s.kind : 'ground' } : null; }
    var p = h.point.toArray(), cv = ctx.canvas.getBoundingClientRect(), px = 2 * h.distance * Math.tan(ctx.camera.fov * Math.PI / 360) / cv.height, m = h.object, g = m.geometry && !m.isInstancedMesh ? shapeOf(h) : null, pos = g && g.attributes.position, n = null;
    if (pos && pos.count <= BIG) { m.updateMatrixWorld(true); var v = new T.Vector3(), P = new Float32Array(pos.count * 3); for (var i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); P[3 * i] = v.x; P[3 * i + 1] = v.y; P[3 * i + 2] = v.z; } n = nearest(p, P, edgesOf(m, g), OFF.corner * px, OFF.edge * px); }
    if (n) return n; var up = h.face && !m.isInstancedMesh ? h.face.normal.clone().transformDirection(m.matrixWorld).z : 0;
    if (up > 0.99) { var q = W.WG.snapPlan(W._snapIndex(), p[0], p[1]); if (q) return { p: [q.x, q.y, p[2]], kind: q.kind }; } return { p: p, kind: 'face' };
  }
  function wipe() { if (grp) { ctx.scene.remove(grp); grp.traverse(function (o) { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); grp = null; } ctx.dimLabelHide(); if (window.A && window.A.requestRender) window.A.requestRender(); }
  /** The line, its three parts one after the other (x red, y green, z blue), and the numbers. */
  function draw(a, b, done) {
    wipe(); var T = ctx.THREE, V = function (p) { return new T.Vector3(p[0], p[1], p[2]); }, L = function (p, q, c) { var l = new T.Line(new T.BufferGeometry().setFromPoints([V(p), V(q)]), new T.LineBasicMaterial({ color: c, depthTest: false })); l.renderOrder = 6; grp.add(l); }, m = between(a, b); grp = new T.Group(); grp.name = 'measure';
    var c1 = [b[0], a[1], a[2]], c2 = [b[0], b[1], a[2]]; L(a, c1, 0xe57373); L(c1, c2, 0x81c784); L(c2, b, 0x64b5f6); L(a, b, 0xffffff);
    var k = new T.Points(new T.BufferGeometry().setFromPoints([V(a), V(b)]), new T.PointsMaterial({ color: 0xffb74d, size: 7, sizeAttenuation: false, depthTest: false })); k.renderOrder = 7; grp.add(k); ctx.scene.add(grp); label(a, b, m); box.textContent = text(m); box.style.display = ''; box.style.opacity = done ? '1' : '.7'; return m;
  }
  function label(a, b, m) { ctx.dimLabelShow(m3(m.len) + ' m', new ctx.THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)); }
  function click(x, y) {
    var s = at(x, y); if (!s) { ctx.setStat('Measure: there is nothing to take there'); return; } ctx.clearSnapMarker();
    if (!from) { wipe(); last = null; from = s; box.style.display = 'none'; dot(s.p); ctx.setStat('Measure: from ' + word(s) + '; click the second point'); console.log(TAG + ' from=' + s.p.map(m3) + ' on=' + s.kind); return; }
    var a = from; from = null; last = { a: a.p, b: s.p, m: draw(a.p, s.p, true), on: [a.kind, s.kind] }; ctx.setStat('Measured ' + text(last.m) + ', from ' + word(a) + ' to ' + word(s) + ' (Escape clears it)'); console.log(TAG + ' to=' + s.p.map(m3) + ' on=' + s.kind + ' len=' + last.m.len.toFixed(4) + ' x=' + last.m.x.toFixed(4) + ' y=' + last.m.y.toFixed(4) + ' z=' + last.m.z.toFixed(4));
  }
  function dot(p) { var T = ctx.THREE; grp = new T.Group(); grp.name = 'measure'; var k = new T.Points(new T.BufferGeometry().setFromPoints([new T.Vector3(p[0], p[1], p[2])]), new T.PointsMaterial({ color: 0xffb74d, size: 7, sizeAttenuation: false, depthTest: false })); k.renderOrder = 7; grp.add(k); ctx.scene.add(grp); if (window.A && window.A.requestRender) window.A.requestRender(); }
  function word(s) { return { corner: 'a corner', edge: 'an edge', column: 'a column\'s middle', grid: 'the grid', face: 'a face', ground: 'the ground' }[s.kind] || s.kind; }
  /** Escape: first the half-made or standing measure, then the tool. */
  function clear() { if (!from && !last) return false; from = last = null; wipe(); ctx.clearSnapMarker(); box.style.display = 'none'; ctx.setStat('Measure: cleared; click the first point'); console.log(TAG + ' cleared'); return true; }
  function init(c) {
    ctx = c; box = document.createElement('div'); box.id = 'dim-measure'; box.style.cssText = 'display:none;pointer-events:none;background:#13151a;border:1px solid #ffb74d;border-radius:5px;padding:6px 9px;color:#e6e9f0;font:11px ui-monospace,monospace;white-space:pre'; c.row.insertBefore(box, c.row.firstChild);
    var cv = c.canvas; cv.addEventListener('pointerdown', function (e) { down = on && e.button === 0 ? [e.clientX, e.clientY] : null; });   // the view may still be turned by a drag: only a click measures
    cv.addEventListener('pointerup', function (e) { var d = down; down = null; if (on && d && Math.abs(e.clientX - d[0]) + Math.abs(e.clientY - d[1]) <= 4) click(e.clientX, e.clientY); });
    cv.addEventListener('pointermove', function (e) { if (!on || e.buttons) return; var s = at(e.clientX, e.clientY); if (s && s.kind !== 'face' && s.kind !== 'ground' && s.kind !== 'grid') c.showSnapMarker(new c.THREE.Vector3(s.p[0], s.p[1], s.p[2])); else c.clearSnapMarker(); if (from && s) draw(from.p, s.p, false); });
    window.addEventListener('keydown', function (e) { if (!on || e.key !== 'Escape' || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return; e.preventDefault(); e.stopImmediatePropagation(); if (!clear()) toggle(false); }, true);
    c.controls.addEventListener('change', function () { if (last) label(last.a, last.b, last.m); });   // the number keeps its size on the screen as the view moves
  }
  /** @param {boolean} [v] @returns {boolean} on */
  function toggle(v) { on = v === undefined ? !on : v; if (!on) { from = last = null; wipe(); ctx.clearSnapMarker(); box.style.display = 'none'; } ctx.btn.classList.toggle('on', on); ctx.applyCursor(); ctx.setStat(on ? 'Measure: click the first point; a drag still turns the view' : 'measure off'); console.log(TAG + ' tool ' + (on ? 'on' : 'off')); return on; }
  return { OFF: OFF, between: between, text: text, nearest: nearest, init: init, toggle: toggle, get active() { return on; }, get last() { return last; } };
});
