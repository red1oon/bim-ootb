// Copyright (c) 2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// draw_together.js — §DRAW-TOGETHER (prompts/SPEC_MOVE_GRID.md §6 — Witness: W-DRAW-TOGETHER): the ONE owner of "small elements are painted by one draw call".
// Read the log after every run. Every element stays its own mesh in the authored group: picking, tinting, hiding, dragging, folding and the export read and write that mesh and know nothing of this file.
// paint(group, draw): for the length of draw() the small elements are switched off and merged meshes stand in for them; then everything is put back as it was.
// THE RULE: an element is painted merged only while it is exactly what was merged (same shape, look, place). It is compared before every paint, so a tint, a hide, a drag or a new fold needs no call here.
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.DrawTogether = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var TAG = '§DRAW-TOGETHER';
  var MAX_VERTS = 2000;      // a bigger element is worth its own draw call (Hospital: 13,000 of 14,400 are under it)
  var CHUNK_VERTS = 65536, CELL = 25;   // one merged mesh: at most this many vertices, its elements near each other (metres), so what is out of view is still skipped
  var MIN_NEW = 64, QUIET = 10;         // merge again when this many wait and no element changed for this many paints
  var S = { chunks: [], waiting: 0, quiet: 0, last: null, holder: null, on: true };

  function mergeable(m) {
    var g = m.geometry, t = m.material, p = g && g.attributes && g.attributes.position;
    return !!(p && g.index && g.attributes.normal && p.count <= MAX_VERTS && t && t.isMeshStandardMaterial && !t.map && !g.groups.length && g.drawRange.count === Infinity && !m.children.length &&
      m.layers.mask === 1 && (!t.transparent || (m._xrayOwn && !t.depthWrite && t.depthTest)));   // glass is painted far to near, one by one; the x-ray's faint shell is all one colour and needs no order
  }
  function still(m) { var p = m.position, q = m.quaternion, s = m.scale, e; if (!m.matrixAutoUpdate) { e = m.matrix.elements; return e[0] === 1 && e[5] === 1 && e[10] === 1 && !e[12] && !e[13] && !e[14] && !e[1] && !e[2] && !e[4] && !e[6]; }
    return !p.x && !p.y && !p.z && !q.x && !q.y && !q.z && s.x === 1 && s.y === 1 && s.z === 1; }
  function look(m) { var t = m.material, c = t.color, e = t.emissive; return [c.r, c.g, c.b, e.r, e.g, e.b, t.emissiveIntensity, t.opacity, t.transparent, t.depthWrite, t.depthTest, t.side, t.metalness, t.roughness, t.wireframe, t.visible, m.castShadow, m.receiveShadow, m.renderOrder]; }
  // the same fields as look(), compared without building anything: this runs for every element at every paint
  function same(m, b) {
    var t = m.material, k = b.look; if (m.geometry !== b.geo || b.geo.attributes.position.version !== b.pv || m.children.length || !still(m)) return false;
    var c = t.color, e = t.emissive; if (!c || !e) return false;
    return c.r === k[0] && c.g === k[1] && c.b === k[2] && e.r === k[3] && e.g === k[4] && e.b === k[5] && t.emissiveIntensity === k[6] && t.opacity === k[7] && t.transparent === k[8] && t.depthWrite === k[9] &&
      t.depthTest === k[10] && t.side === k[11] && t.metalness === k[12] && t.roughness === k[13] && t.wireframe === k[14] && t.visible === k[15] && m.castShadow === k[16] && m.receiveShadow === k[17] && m.renderOrder === k[18] && !t.map;
  }
  // an element's triangles inside its merged mesh: written when it joins, zeroed (no area, nothing painted) while it is painted by itself
  function show(b, on) {
    var ix = b.chunk.mesh.geometry.index, a = ix.array, own = b.geo.index.array, i; if (b.on === on) return;
    for (i = 0; i < b.n; i++) a[b.at + i] = on ? own[i] + b.base : 0;
    b.on = on; ix.addUpdateRange(b.at, b.n); ix.needsUpdate = true;
  }
  function drop(c) { c.members.forEach(function (m) { if (m.__tg && m.__tg.chunk === c) m.__tg = null; }); c.mesh.geometry.dispose(); c.mesh.material.dispose(); if (S.holder) S.holder.remove(c.mesh); }
  function merge(list) {
    var THREE = window.THREE, by = {}, t0 = performance.now(), made = 0, verts = 0;
    list.forEach(function (m) { var g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); var b = g.boundingBox; m.__k = [b.min.x, b.min.y, b.min.z].map(function (v) { return Math.floor(v / CELL) + 5000; }).join(); var k = look(m).join(); (by[k] = by[k] || []).push(m); });
    Object.keys(by).forEach(function (k) {
      var L = by[k].sort(function (a, b) { return a.__k < b.__k ? -1 : a.__k > b.__k ? 1 : 0; }), i = 0;
      while (i < L.length) {
        var part = [], nv = 0, ni = 0; while (i < L.length && (!part.length || nv + L[i].geometry.attributes.position.count <= CHUNK_VERTS)) { part.push(L[i]); nv += L[i].geometry.attributes.position.count; ni += L[i].geometry.index.count; i++; }
        var P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), I = new Uint32Array(ni), v = 0, x = 0, box = new THREE.Box3(), c = { members: part, size: part.length, mesh: null };
        part.forEach(function (m) {
          var g = m.geometry, p = g.attributes.position, n = g.attributes.normal, o = g.index.array, cnt = p.count, q;
          P.set(p.array, v * 3); N.set(n.array, v * 3); for (q = 0; q < o.length; q++) I[x + q] = o[q] + v;
          // the element now reads its own stretch of the merged buffer: one copy in memory, not two
          g.setAttribute('position', new THREE.BufferAttribute(P.subarray(v * 3, (v + cnt) * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N.subarray(v * 3, (v + cnt) * 3), 3));
          m.__tg = { chunk: c, geo: g, pv: g.attributes.position.version, look: look(m), base: v, at: x, n: o.length, on: true }; box.union(g.boundingBox); v += cnt; x += o.length; delete m.__k;
        });
        var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setIndex(new THREE.BufferAttribute(I, 1));
        geo.boundingBox = box; geo.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
        var f = part[0], mesh = new THREE.Mesh(geo, f.material.clone()); mesh.castShadow = f.castShadow; mesh.receiveShadow = f.receiveShadow; mesh.renderOrder = f.renderOrder; mesh.name = 'together'; c.mesh = mesh; S.holder.add(mesh); S.chunks.push(c); made++; verts += nv;
      }
    });
    console.log(TAG + ' merged elements=' + list.length + ' into=' + made + ' verts=' + verts + ' ms=' + (performance.now() - t0).toFixed(0) + ' chunks=' + S.chunks.length);
  }
  // Which elements are painted merged now. Returns them: the caller switches them off for one paint.
  function sync(group) {
    var off = [], wait = [], kids = group.children, i, m, b, changed = 0, here = null; if (!S.holder) { S.holder = new window.THREE.Group(); S.holder.name = 'DrawTogether'; }
    S.chunks.forEach(function (c) { c.seen = 0; });
    for (i = 0; i < kids.length; i++) {
      m = kids[i]; if (!m.isMesh || m.isInstancedMesh) continue; b = m.__tg; if (b) b.chunk.seen++; if (!m.visible) { if (b && b.on) { show(b, false); changed++; } continue; }
      if (b && same(m, b)) { if (!b.on) { show(b, true); changed++; } off.push(m); continue; }
      if (b && b.on) { show(b, false); changed++; }
      if (mergeable(m) && still(m)) wait.push(m);
    }
    // elements taken out of the group (a fold made them anew, a delete) or merged elsewhere: their triangles go; a merged mesh that lost half of its elements is let go and the rest waits again
    S.chunks = S.chunks.filter(function (c) {
      if (c.seen === c.members.length) return true; here = here || new Set(kids); changed++;
      c.members = c.members.filter(function (x) { var t = x.__tg; if (t && t.chunk === c && here.has(x)) return true; if (t && t.chunk === c) { show(t, false); x.__tg = null; } return false; });
      if (c.members.length * 2 > c.size) return true; drop(c); off = off.filter(function (x) { return x.__tg; }); return false;
    });
    S.quiet = changed || wait.length !== S.waiting ? 0 : S.quiet + 1; S.waiting = wait.length;
    if (wait.length >= MIN_NEW && S.quiet >= QUIET) { merge(wait); S.waiting = 0; S.quiet = 0; off = off.concat(wait); }
    return off;
  }
  function paint(group, draw) {
    if (!S.on || !group || !group.visible) return draw();
    var off = sync(group), i, n = off.length; S.last = { merged: n, chunks: S.chunks.length, waiting: S.waiting }; if (!n) return draw();
    for (i = 0; i < n; i++) off[i].visible = false; group.children.push(S.holder); S.holder.parent = group;   // no events: nobody else sees it come or go
    try { draw(); } finally { group.children.pop(); S.holder.parent = null; for (i = 0; i < n; i++) off[i].visible = true; }
  }
  return { paint: paint, state: S, MAX_VERTS: MAX_VERTS, QUIET: QUIET };
});
