// Copyright (c) 2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-FILE-SERVICES, W-SERVICE-HELD. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-FILE-SERVICES, §RVT-SERVICE-HELD. Read the §FILE-SERVICES and §SERVICE-HELD lines after every run: exit code is not evidence.
// file_services.js — the ONE owner of "show what the opened file holds and the scene does not": its own pipes, ducts, electrical parts. Seen, not edited: no op-log row, nothing added to an export.
// A part a person clicks is taken hold of (hold): then it is one seeded element of the scene like any wall, and leaves this file's care.
// Which rows, and which are refused: ArcEditable.buildSeedOps({rest:true}) (the seed's own rule). Their shape and place: Bonsai.library.foldInsert (the renderer's own). Here they are only merged and painted.
(function (window) {
  'use strict';
  var TAG = '§FILE-SERVICES', HTAG = '§SERVICE-HELD', HELD = 'heldseed-', CHUNK = 65536, CELL = 25;   // one merged mesh: at most this many vertices, its parts near each other (metres), so what is out of view is skipped
  var S = { root: null, by: {}, n: 0, held: {} };         // by: guid -> { mesh, at, n, ix (its own indices), on, disc }; held: guid -> feature id of a part taken hold of
  function render() { if (window.A && window.A.requestRender) window.A.requestRender(); }
  function clear() {
    if (S.root) { if (S.root.parent) S.root.parent.remove(S.root); S.root.children.forEach(function (m) { m.geometry.dispose(); m.material.dispose(); }); }
    S = { root: null, by: {}, n: 0, held: {} };
  }
  // db: the opened building; held: guid -> feature id of what the scene holds already
  function show(db, geoDb, name, held) {
    clear();
    var A = window.ArcEditable, L = window.Bonsai && window.Bonsai.library, g = window.Bonsai && window.Bonsai.group && window.Bonsai.group(), T = window.THREE, t0 = performance.now();
    if (!A || !L || !g || !g.parent) { console.warn(TAG + ' INCONCLUSIVE building=' + name + ' (the page is not ready)'); return null; }
    var kept = keptHolds(), nKept = Object.keys(kept).length, except = held || {};
    if (nKept) { except = Object.assign({}, except, kept); again(db, geoDb, name, kept); }   // parts taken hold of before: the scene has them, this file's copy is never drawn
    var built = A.buildSeedOps(db, geoDb || undefined, { rest: true, building: name, except: except }), disc = {};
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
        m.name = 'file_services:' + G.disc; m.userData = { fileDisc: G.disc, parts: part.map(function (p) { return { guid: p.guid, at: S.by[p.guid].at }; }) }; m.raycast = function () {}; m.matrixAutoUpdate = false; root.add(m);   // the scene's own rays pass through it; hitBy() asks it by name
      }
    });
    S.root = root; S.n = Object.keys(S.by).length; S.name = name; S.held = kept;
    if (S.n) { g.parent.add(root); render(); }
    console.log(TAG + ' building=' + name + ' drawn=' + S.n + ' of=' + (built.ops.length + built.skipped.length) + ' refused=' + built.skipped.length + ' not_folded=' + failed + ' by=' + JSON.stringify(count) + ' meshes=' + root.children.length + ' verts=' + verts +
      ' heapMB=' + (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 'n/a') + ' ms=' + Math.round(performance.now() - t0) + (S.n ? '' : ' NO-OP (the scene holds everything the file has)'));
    return { drawn: S.n, refused: built.skipped.length, failed: failed, verts: verts, by: count, held: nKept };
  }
  // §RVT-SERVICE-HELD ---------------------------------------------------------------------------------------------------------------------
  function learn(guid, fid) { (window.__arcFidByGuid = window.__arcFidByGuid || {})[guid] = fid; (window.__arcGuidByFid = window.__arcGuidByFid || {})[fid] = guid; }   // added to the bridge, never replacing it
  // the parts this building's kept log says were taken hold of: guid -> feature id
  function keptHolds() {
    var O = window.Bonsai && window.Bonsai.oplog, out = {}; if (!O || !O.db) return out;
    try { var q = O.db.exec("SELECT id, output_guid FROM kernel_ops WHERE gid LIKE 'heldseed-%'"); (q.length ? q[0].values : []).forEach(function (v) { if (v[1]) out[v[1]] = v[0]; }); } catch (e) { console.warn(HTAG + ' the kept log could not be read: ' + e.message); }
    return out;
  }
  // one part's op and shape, from the seed's own rule, the index narrowed to these parts
  function seedOf(db, geoDb, name, guids) {
    var only = {}; guids.forEach(function (g) { only[g] = 1; });
    return window.ArcEditable.buildSeedOps(db, geoDb || undefined, { rest: true, building: name, only: only, geoIndex: window.RealGeometry.indexOf(db, geoDb || db, guids) });
  }
  // a building opened again: the held parts are in the log, their shapes are not in this page yet. Bridge, shapes, then the fold made again.
  function again(db, geoDb, name, kept) {
    var O = window.Bonsai.oplog, L = window.Bonsai.library, guids = Object.keys(kept), built = seedOf(db, geoDb, name, guids), miss = built.geomAssets.filter(function (a) { return !L.hasRealGeometry(a.hash); }).length;
    guids.forEach(function (g) { learn(g, kept[g]); });
    L.registerRealGeometry(built.geomAssets);
    console.log(HTAG + ' building=' + name + ' kept=' + guids.length + ' shapes=' + built.geomAssets.length + ' newly_registered=' + miss + ' refused=' + built.skipped.length + (built.skipped.length ? ' FAIL a held part has no shape in this file now' : ''));
    if (miss) S.refold = O.scrubTo(O.cursor).catch(function (e) { console.error(HTAG + ' FAIL the fold after the held shapes: ' + (e && e.message)); });
  }
  // the nearest part of the file the ray meets before `nearer` metres (the scene's own nearest hit); kept(point) = the section cut's say
  function hitBy(rc, nearer, kept) {
    if (!S.root || !S.n) return null;
    var T = window.THREE, best = null, lim = nearer == null ? Infinity : nearer;
    S.root.children.forEach(function (m) {
      if (!m.visible) return; var h = []; T.Mesh.prototype.raycast.call(m, rc, h);
      h.forEach(function (x) { if (x.distance < (best ? best.distance : lim) && (!kept || kept(x.point))) best = x; });
    });
    if (!best) return null;
    var at = best.faceIndex * 3, P = best.object.userData.parts, lo = 0, hi = P.length - 1;
    while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (P[mid].at <= at) lo = mid; else hi = mid - 1; }
    return S.by[P[lo].guid] ? { guid: P[lo].guid, distance: best.distance, point: best.point, face: best.face, object: best.object, ix: S.by[P[lo].guid].ix } : null;   // ix = its own triangles in the shape it shares
  }
  // take hold of one part: its seed op as one row in a group of its own, its shape registered, the bridge told, this file's copy gone. Returns its feature id, or null (said in the log).
  async function hold(guid) {
    var b = S.by[guid], O = window.Bonsai && window.Bonsai.oplog, L = window.Bonsai && window.Bonsai.library, t0 = performance.now(), gdb = null;
    if (S.off || !b || S.busy) return null;
    if (!O || !O.commitSeedGroup || !L || !window.ArcEditable || !window.RealGeometry || !window.RealGeometry.indexOf || !window.OpenBuildingDb) { console.warn(HTAG + ' INCONCLUSIVE guid=' + guid + ' (the page is not ready)'); return null; }
    S.busy = true;
    try {
      var db = await window.OpenBuildingDb.get(); if (!db) { console.warn(HTAG + ' INCONCLUSIVE guid=' + guid + ' (no opened building)'); return null; }
      if (window.__dwGeoBuf && window.SQL) gdb = new window.SQL.Database(new Uint8Array(window.__dwGeoBuf));
      var built = seedOf(db, gdb, S.name, [guid]), o = built.ops.filter(function (x) { return x.outputGuid === guid && !(x.params && x.params.anchorOnly) && x.params.realGeomHash; })[0];
      if (!o) { console.warn(HTAG + ' INCONCLUSIVE guid=' + guid + ' (the seed gives no shape for it: left as seen)'); return null; }
      L.registerRealGeometry(built.geomAssets);
      var r = await O.commitSeedGroup([{ op_type: o.op_type, params: o.params, outputGuid: guid }], HELD + S.name + '-' + guid), fid = r.ids[0];
      if (fid == null) { console.error(HTAG + ' FAIL guid=' + guid + ' the row was not written'); return null; }
      learn(guid, fid); setVisible(guid, false); delete S.by[guid]; S.n--; S.held[guid] = fid;
      console.log(HTAG + ' guid=' + guid + ' class=' + o.params.ifc_class + ' fid=' + fid + ' again=' + !!r.idempotent + ' verts=' + (built.geomAssets[0] ? built.geomAssets[0].v.length / 3 : 0) + ' held_now=' + Object.keys(S.held).length +
        ' ms=' + Math.round(performance.now() - t0) + ' heapMB=' + (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 'n/a'));
      if (window.Bonsai.outliner) window.Bonsai.outliner.refresh();
      return fid;
    } catch (e) { console.error(HTAG + ' FAIL guid=' + guid + ' ' + (e && e.message)); return null; }
    finally { S.busy = false; try { if (gdb) gdb.close(); } catch (e) { } }
  }
  // one part: its own triangles are zeroed in the merged mesh (no area, nothing painted) and written back
  function setVisible(guid, on) {
    var b = S.by[guid]; if (!b) return false; if (b.on === !!on) return true;
    var ia = b.mesh.geometry.index; if (on) ia.array.set(b.ix, b.at); else ia.array.fill(0, b.at, b.at + b.ix.length);
    b.on = !!on; ia.needsUpdate = true; render(); return true;
  }
  // §CABLING: another colour for the parts of the file, as a walker needs it. colorOf(guid) -> 0xrrggbb; null = every part its own again; only = these guids alone, the others stay as they are
  function paint(colorOf, only) {
    if (!S.root || !S.n) return 0; var T = window.THREE, c = new T.Color(), n = 0;
    S.root.children.forEach(function (m) {
      if (!colorOf) { if (m.userData.own != null) { m.material.vertexColors = false; m.material.color.setHex(m.userData.own); m.material.needsUpdate = true; m.userData.own = null; } return; }
      if (m.userData.own == null) { m.userData.own = m.material.color.getHex(); if (!m.geometry.getAttribute('color')) m.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(m.geometry.getAttribute('position').count * 3), 3)); m.material.vertexColors = true; m.material.color.setHex(0xffffff); m.material.needsUpdate = true; }
    });
    if (colorOf) (only || Object.keys(S.by)).forEach(function (g) { var b = S.by[g]; if (!b) return; c.setHex(colorOf(g)); var a = b.mesh.geometry.getAttribute('color'), A = a.array; for (var i = 0; i < b.ix.length; i++) { var v = b.ix[i] * 3; A[v] = c.r; A[v + 1] = c.g; A[v + 2] = c.b; } a.needsUpdate = true; n++; });
    render(); return n;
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
  window.FileServices = { show: show, clear: clear, has: function (g) { return !!S.by[g]; }, hitBy: hitBy, hold: hold, setVisible: setVisible, paint: paint, setDisc: setDisc, showAll: showAll, yieldTo: yieldTo, box: box, state: function () { return S; } };
})(window);
