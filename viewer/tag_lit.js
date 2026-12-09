// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — tag_lit.js: a tag element near you and in view lights up with the usual yellow box (prompts/NLP_GUIDED_CATEGORIES.md "Item 3b"; owner 2026-12-09:
//   "When any detection element is near and within frame, it lites up with usual yellow bbox" · "shines thru convention").
//   Witness: viewer/tests/witness_tags.js (W-TAGS T4) + viewer/tests/probe_tags.js (P-TAGS). READ THEIR LOGS after every run.
// ONE pure function TagLit.select(tags, pose, inView, max, mut) -> the tags within DIST_M horizontally AND |dz| < DZ_M (hud_cue's REACH_DZ: another storey does not count) AND inView(tag),
//   nearest first, at most max (3). tags = [{ guid, x, y, z }] IFC metres; pose = { x, y, z } IFC metres.
// setupTagLit(A): reads the model's tag elements once (BIMTAG_*, tools/tag_elements_patch.js); every TICK_MS while walk mode is on: pose = the camera, inView = the camera frustum holds the tag's point;
//   a pool of MAX LineSegments (ONE shared unit-box edges geometry, drawn with A._bboxMaterial: yellow, depthTest false = shines through walls), nothing allocated per tick (PHONE MEMORY GUARD).
//   READ THE LOG: §TAG_LIT on=<guid,…> off=<guid,…> (on change only) · §TAG_LIT none (no tags in this model) · §TAG_LIT ready tags=<n>
(function (root) {
  'use strict';
  var DIST_M = 3.0, DZ_M = 2.2, MAX = 3, TICK_MS = 250;

  function select(tags, pose, inView, max, mut) {
    if (!pose || !tags || !tags.length) return [];
    var out = [];
    for (var i = 0; i < tags.length; i++) {
      var t = tags[i], d = Math.hypot(t.x - pose.x, t.y - pose.y);
      if (d > DIST_M || Math.abs((t.z || 0) - (pose.z || 0)) >= DZ_M) continue;
      if (mut !== 'litBehind' && !inView(t)) continue;
      out.push({ t: t, d: d });
    }
    out.sort(function (a, b) { return a.d - b.d || (a.t.guid < b.t.guid ? -1 : 1); });
    return out.slice(0, max == null ? MAX : max).map(function (o) { return o.t; });
  }

  function setupTagLit(A) {
    var rows = [];
    try { rows = A.dbQuery("SELECT m.guid, t.center_x, t.center_y, t.center_z, t.bbox_x FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.guid GLOB 'BIMTAG_*' AND m.ifc_class = 'IfcCommunicationsAppliance'") || []; } catch (e) { rows = []; }
    if (!rows.length) { console.log('§TAG_LIT none (no tags in this model)'); return; }
    var T = window.THREE, tags = rows.map(function (r) { var p = A.ifc2three(r[1], r[2], r[3]); return { guid: String(r[0]), x: r[1], y: r[2], z: r[3], s: r[4] || 0.15, v: new T.Vector3(p.x, p.y, p.z) }; });
    var edges = new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1)), pool = [], frustum = new T.Frustum(), pv = new T.Matrix4(), lit = [];
    for (var i = 0; i < MAX; i++) { var ls = new T.LineSegments(edges, A._bboxMaterial); ls.visible = false; ls.renderOrder = 999; ls.userData._tagLit = true; A.scene.add(ls); pool.push(ls); }
    function inView(t) { return frustum.containsPoint(t.v); }
    function show(sel) {
      var now = sel.map(function (t) { return t.guid; }), on = now.filter(function (g) { return lit.indexOf(g) < 0; }), off = lit.filter(function (g) { return now.indexOf(g) < 0; });
      for (var k = 0; k < MAX; k++) { var t = sel[k], o = pool[k]; if (t) { o.position.copy(t.v); o.scale.setScalar(t.s); o.visible = true; o.userData.guid = t.guid; } else { o.visible = false; o.userData.guid = null; } }
      if (on.length || off.length) { console.log('§TAG_LIT on=' + on.join(',') + ' off=' + off.join(',') + ' lit=' + now.length); if (A.markDirty) A.markDirty(); }
      lit = now;
    }
    function tick() {
      if (!A.walkModeActive || !A.camera) { if (lit.length) show([]); return; }
      A.camera.updateMatrixWorld(); pv.multiplyMatrices(A.camera.projectionMatrix, A.camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pv);
      var q = A.three2ifc(A.camera.position.x, A.camera.position.y, A.camera.position.z);
      show(select(tags, { x: q.ix, y: q.iy, z: q.iz }, inView, MAX));
    }
    A.tagLitTick = tick; A.tagLitNow = function () { return lit.slice(); }; A._tagLitPool = pool;
    setInterval(tick, TICK_MS);
    console.log('§TAG_LIT ready tags=' + tags.length + ' pool=' + MAX + ' dist_m=' + DIST_M + ' dz_m=' + DZ_M);
  }

  var api = { select: select, DIST_M: DIST_M, DZ_M: DZ_M, MAX: MAX };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) { root.TagLit = api; root.setupTagLit = setupTagLit; }
})(typeof window !== 'undefined' ? window : null);
