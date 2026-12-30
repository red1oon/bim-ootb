// Copyright (c) 2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-FILE-SERVICES. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-FILE-SERVICES. Read the §FILE-SERVICES line after every run: exit code is not evidence.
// file_services.js — the ONE owner of "show what the opened file holds and the scene does not": its own pipes, ducts, electrical parts. Seen, not edited: no op-log row, no pick, nothing added to an export.
// Which rows, and which are refused: ArcEditable.buildSeedOps({rest:true}) (the seed's own rule). Their shape and place: Bonsai.library.foldInsert (the renderer's own). Here they are only merged and painted.
(function (window) {
  'use strict';
  var TAG = '§FILE-SERVICES', CHUNK = 65536, CELL = 25;   // one merged mesh: at most this many vertices, its parts near each other (metres), so what is out of view is skipped
  var S = { root: null, by: {}, n: 0 };                   // by: guid -> { mesh, at, n, ix (its own indices), on, disc }
  function render() { if (window.A && window.A.requestRender) window.A.requestRender(); }
  function clear() {
    if (S.root) { if (S.root.parent) S.root.parent.remove(S.root); S.root.children.forEach(function (m) { m.geometry.dispose(); m.material.dispose(); }); }
    S = { root: null, by: {}, n: 0 };
  }
  // db: the opened building; held: guid -> feature id of what the scene holds already
  function show(db, geoDb, name, held) {
    clear();
    var A = window.ArcEditable, L = window.Bonsai && window.Bonsai.library, g = window.Bonsai && window.Bonsai.group && window.Bonsai.group(), T = window.THREE, t0 = performance.now();
    if (!A || !L || !g || !g.parent) { console.warn(TAG + ' INCONCLUSIVE building=' + name + ' (the page is not ready)'); return null; }
    var built = A.buildSeedOps(db, geoDb || undefined, { rest: true, building: name, except: held || {} }), disc = {};
    var q = db.exec('SELECT guid, discipline FROM elements_meta'); (q.length ? q[0].values : []).forEach(function (v) { disc[v[0]] = v[1] || '?'; });
    var ops = built.ops.filter(function (o) { return !(o.params && o.params.anchorOnly) && o.params.realGeomHash; });
    var added = built.geomAssets.filter(function (a) { return !L.hasRealGeometry(a.hash); }).map(function (a) { return a.hash; }), groups = {}, failed = 0, verts = 0, count = {};
    L.registerRealGeometry(built.geomAssets);
    ops.forEach(function (o) {
      var d; try { d = L.foldInsert({ id: 'fs:' + o.outputGuid, op_type: 'GEOM_INSERT', parameters: o.params }); } catch (e) { failed++; if (failed === 1) console.warn(TAG + ' first part not folded: ' + e.message); return; }
      var P = d.positions, c = d.color != null ? d.color : 0x9fb4c8, a = d.opacity != null && d.opacity < 1 ? d.opacity : 1, dd = disc[o.outputGuid] || '?';
      var k = [dd, c, a, Math.floor(P[0] / CELL), Math.floor(P[1] / CELL), Math.floor(P[2] / CELL)].join('|');
      (groups[k] = groups[k] || { disc: dd, color: c, opacity: a, parts: [] }).parts.push({ guid: o.outputGuid, P: P, I: d.indices }); count[dd] = (count[dd] || 0) + 1; verts += P.length / 3;
    });
    L.releaseRealGeometry(added);
    var root = new T.Group(); root.name = 'file_services'; root.userData = { fileServices: true };
    Object.keys(groups).forEach(function (k) {
      var G = groups[k], i = 0;
      while (i < G.parts.length) {
        var part = [], nv = 0, ni = 0;
        while (i < G.parts.length && (!part.length || nv + G.parts[i].P.length / 3 <= CHUNK)) { part.push(G.parts[i]); nv += G.parts[i].P.length / 3; ni += G.parts[i].I.length; i++; }
        var pos = new Float32Array(nv * 3), idx = new Uint32Array(ni), v = 0, x = 0, geo = new T.BufferGeometry(), mat = new T.MeshStandardMaterial({ color: G.color, metalness: 0.1, roughness: 0.85, side: T.DoubleSide, transparent: G.opacity < 1, opacity: G.opacity }), m = new T.Mesh(geo, mat);
        part.forEach(function (p) { var own = new Uint32Array(p.I.length), c = [p.P[0], p.P[1], p.P[2]]; pos.set(p.P, v * 3); for (var j = 0; j < p.I.length; j++) own[j] = p.I[j] + v; idx.set(own, x); S.by[p.guid] = { c: c, mesh: m, at: x, ix: own, on: true, disc: G.disc }; v += p.P.length / 3; x += p.I.length; });
        geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setIndex(new T.BufferAttribute(idx, 1)); geo.computeVertexNormals(); geo.computeBoundingBox(); geo.computeBoundingSphere();
        m.name = 'file_services:' + G.disc; m.userData = { fileDisc: G.disc }; m.raycast = function () {}; m.matrixAutoUpdate = false; root.add(m);
      }
    });
    S.root = root; S.n = Object.keys(S.by).length;
    if (S.n) { g.parent.add(root); render(); }
    console.log(TAG + ' building=' + name + ' drawn=' + S.n + ' of=' + (built.ops.length + built.skipped.length) + ' refused=' + built.skipped.length + ' not_folded=' + failed + ' by=' + JSON.stringify(count) + ' meshes=' + root.children.length + ' verts=' + verts +
      ' heapMB=' + (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 'n/a') + ' ms=' + Math.round(performance.now() - t0) + (S.n ? '' : ' NO-OP (the scene holds everything the file has)'));
    return { drawn: S.n, refused: built.skipped.length, failed: failed, verts: verts, by: count };
  }
  // one part: its own triangles are zeroed in the merged mesh (no area, nothing painted) and written back
  function setVisible(guid, on) {
    var b = S.by[guid]; if (!b) return false; if (b.on === !!on) return true;
    var ia = b.mesh.geometry.index; if (on) ia.array.set(b.ix, b.at); else ia.array.fill(0, b.at, b.at + b.ix.length);
    b.on = !!on; ia.needsUpdate = true; render(); return true;
  }
  function setDisc(disc, on) { var n = 0; if (S.root) S.root.children.forEach(function (m) { if (m.userData.fileDisc === disc) { m.visible = !!on; n++; } }); if (n) render(); return n; }
  function showAll() { if (S.root) S.root.children.forEach(function (m) { m.visible = !m.userData.byWalk; }); Object.keys(S.by).forEach(function (g) { if (!S.by[g].on) setVisible(g, true); }); }
  // a discipline the walker has walked stands in the scene: the file's own of that name steps back
  function yieldTo(walked) { if (!S.root) return; var hid = {}; S.root.children.forEach(function (m) { var w = walked.indexOf(m.userData.fileDisc) >= 0; if (m.userData.byWalk !== w) { m.userData.byWalk = w; m.visible = !w; } if (w) hid[m.userData.fileDisc] = 1; }); var k = Object.keys(hid).sort().join(); if (k !== S.said) { S.said = k; if (k) console.log(TAG + ' hidden for the walked: ' + k); render(); } }
  // for the first view: all of it, but for a part standing far off the rest (a detector left 750 m up in a real model): it is drawn, and does not decide the view
  function box() {
    if (!S.root || !S.n) return null;
    var T = window.THREE, B = new T.Box3().setFromObject(S.root), L = Object.keys(S.by).map(function (g) { return S.by[g].c; }), cut = Math.floor(L.length / 100); if (!cut) return B;
    var q = [0, 1, 2].map(function (k) { var v = L.map(function (c) { return c[k]; }).sort(function (a, b) { return a - b; }); return [v[cut], v[v.length - 1 - cut]]; }), far = 0;
    var room = Math.max.apply(null, q.map(function (r) { return r[1] - r[0]; })) + 50, lo = B.min.toArray(), hi = B.max.toArray();   // as far again as the bulk is wide, and 50 m
    [0, 1, 2].forEach(function (k) { if (lo[k] < q[k][0] - room) { lo[k] = q[k][0]; far++; } if (hi[k] > q[k][1] + room) { hi[k] = q[k][1]; far++; } });
    if (far && S.farSaid !== far) { S.farSaid = far; console.log(TAG + ' the view leaves out a part far off the rest (' + far + ' side(s)); it is drawn'); }
    return new T.Box3(new T.Vector3().fromArray(lo), new T.Vector3().fromArray(hi));
  }
  window.FileServices = { show: show, clear: clear, has: function (g) { return !!S.by[g]; }, setVisible: setVisible, setDisc: setDisc, showAll: showAll, yieldTo: yieldTo, box: box, state: function () { return S; } };
})(window);
